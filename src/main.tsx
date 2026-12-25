import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GainFX, celebrate, playClasses, type Gain } from './Journey'
import { gameOn } from './quests'
import { Installer } from './Install'
import { createRoot } from 'react-dom/client'
import { Check, CircleAlert } from 'lucide-react'
import '@fontsource-variable/heebo/wght.css'
import '@fontsource-variable/rubik/wght.css'
import '@fontsource-variable/frank-ruhl-libre/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import './base.css'
import './premium.css'
import './premium-today.css'
import './premium-views.css'
import './premium-windows.css'
import { ReadingNote, type SavedReading } from './HorizonTools'
import { CleanHome } from './CleanHome'
import { Appearance, currentScreen } from './Appearance'

import { prepareFeedback, feedback, useCheckMotion } from './feedback'
import { request, cacheShell, type ResponseData, type Connection } from './connection'
import { TimerPrompt } from './Time'
import { ReminderBanner } from './Reminders'

import {
  boardRows,
  planKeys,
  isPlan,
  timed,
  type BoardKey,
  type Difficulty,
  isBoard,
  blank,
  counted,
  repetitions,
  dayAt,
  partsAt,
  remaining,
  statsFor,
  sessionLabel,
  sum,
  type Account,
  type Period,
} from '../model.ts'
import { Context, type Modal, type Request, type View } from './common'
import { Auth, Dialogs } from './Dialogs'
import { Loading, SafeView, SignedOut } from './Door'

function profile(raw: Account) {
  return raw
}
function App() {
  const [connection, setConnection] = useState<Connection>({ enabled: false, pending: 0, offline: false })
  const [user, setUser] = useState<Account | null>()
  const [reading, setReading] = useState<SavedReading>()
  const [beforeGoal, setBeforeGoal] = useState<SavedReading & { n: number }>()
  const [marks, drawCheck] = useCheckMotion()
  const [now, setNow] = useState(Date.now())
  const [view, setView] = useState<View>('track')
  const [period, setPeriod] = useState<Period>('week')
  const [anchor, setAnchor] = useState('')
  const [gain, showGain] = useState<Gain | null>(null)
  useEffect(() => {
    if (!gain) return
    const id = setTimeout(() => showGain(null), 1700)
    return () => clearTimeout(id)
  }, [gain])
  const [selectedPlan, selectPlan] = useState<BoardKey | null>(null)
  const [build, setBuild] = useState<{ key: BoardKey; registered?: boolean; difficulty?: Difficulty } | null>(
    null,
  )
  const [modal, setModal] = useState<Modal | null>(null)
  const nav = useRef<{ modal: Modal; scroll: number; search?: string }[]>([])
  const returning = useRef(false)
  const launched = useRef(false)
  // A scoped board only contains its own rows. Build the switcher from the full account.
  const savedBoards = useMemo(() => {
    if (!user?.boards) return []
    const keys: BoardKey[] = [...(Object.keys(user.books || {}) as BoardKey[]), ...planKeys]
    return keys.filter((key) => boardRows(user, key).some((a) => !a.archived))
  }, [user])

  useEffect(() => {
    const showShared = () => {
      if (location.hash.startsWith('#table=')) setModal({ kind: 'importBook' })
    }
    window.addEventListener('hashchange', showShared)
    return () => window.removeEventListener('hashchange', showShared)
  }, [])
  function open(next: Modal | null) {
    if (modal?.kind === 'importBook' && location.hash.startsWith('#table='))
      history.replaceState(history.state, '', location.pathname + location.search)
    if (returning.current) {
      returning.current = false
      const last = nav.current.pop()
      if (last) {
        setModal(last.modal)
        setTimeout(() => {
          const d = document.querySelector('dialog[open]')
          if (d) d.scrollTop = last.scroll
        }, 65)
        return
      }
    }
    if (!next || next.kind === 'settings') nav.current = []
    else if (
      modal &&
      modal.kind !== 'importBook' &&
      modal.kind !== next.kind &&
      (nav.current.length ||
        [
          'settings',
          'wins',
          'moments',
          'themes',
          'fullWatch',
          'journey',
          'motivation',
          'plans',
          'book',
          'rewards',
          'weeklyGame',
        ].includes(modal.kind))
    ) {
      const root = document.querySelector('dialog[open]')
      nav.current.push({
        modal:
          modal.kind === 'settings'
            ? {
                kind: 'settings',
                group: root?.querySelector<HTMLElement>('[data-part]')?.dataset.part as typeof modal.group,
              }
            : modal,
        scroll: root?.scrollTop || 0,
      })
    }
    setModal(next)
  }
  useEffect(() => {
    if (!user) return
    const manifest = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
    const path = import.meta.env.BASE_URL + 'life.webmanifest'
    if (manifest && manifest.getAttribute('href') !== path) manifest.setAttribute('href', path)
    if (launched.current) return
    launched.current = true
    if (location.hash.startsWith('#table=')) {
      setModal({ kind: 'importBook' })
      return
    }
    const query = new URLSearchParams(location.search),
      launch = query.get('quick')
    if (!launch) return
    history.replaceState(null, '', location.pathname)
    if (launch === 'inbox') setModal({ kind: 'inbox' })
    else if (launch === 'wins') {
      // The evening note may be opened after midnight. It still leads to the day it told about.
      const day = query.get('day') || ''
      setModal({ kind: 'wins', day: /^\d{4}-\d\d-\d\d$/.test(day) && day <= today ? day : today })
    } else if (launch === 'check' || launch === 'play') setModal({ kind: 'instant', action: launch })
  }, [user?.uid])
  const [busy, setBusy] = useState(false)
  const [notice, toast] = useState<{
    message: string
    error: boolean
    detail?: Modal
    undo?: number
    brief?: boolean
  } | null>(null)
  const [failed, setFailed] = useState(false)
  const [formError, setError] = useState('')
  const state = useRef<Account | null>(null)
  const offset = useRef(0)
  const pending = useRef(false)
  const generation = useRef(0)
  const today = dayAt(now, user?.boundary)
  const [ack, setAck] = useState('')
  const sync = useCallback((payload: ResponseData) => {
    const next = payload.user ? profile(payload.user) : payload.user
    setConnection(payload.connection ?? { enabled: false, pending: 0, offline: false })
    if (next?.uid !== state.current?.uid) {
      open(null)
      setView('track')
      setBuild(null)
      const stored = next && localStorage.getItem('life-table-' + next.uid)
      selectPlan(next && isBoard(next, stored) ? stored : null)
      setPeriod('day')
      toast(null)
      setAnchor('')
      setError('')
    }
    if (
      payload.connection ||
      !next ||
      next.uid !== state.current?.uid ||
      next.revision >= state.current.revision
    ) {
      state.current = payload.user
      setUser(next)
    }
    offset.current = payload.now - Date.now()
    setNow(payload.now)
  }, [])
  const refresh = useCallback(
    async (initial = false) => {
      if (pending.current) return
      const version = ++generation.current
      try {
        let payload = await request('state')
        if (!payload.user && initial && !localStorage.getItem('ketzev-visited'))
          payload = await request('demo', {})
        if (version !== generation.current) return
        sync(payload)
        if (initial && payload.connection?.enabled && !payload.connection.offline)
          void cacheShell().catch(() => {})
        localStorage.setItem('ketzev-visited', 'yes')
        setFailed(false)
      } catch {
        if (initial) setFailed(true)
      }
    },
    [sync],
  )
  useEffect(() => {
    refresh(true)
    const visibility = () => {
      if (!document.hidden) refresh()
    }
    const online = () => refresh()
    const message = (e: MessageEvent) => {
      if (e.data?.kind !== 'life-reminder' || state.current?.uid !== e.data.uid) return
      refresh().then(() => {
        if (e.data.group) setModal((m) => m || { kind: 'inbox' })
        else if (e.data.wins) setModal((m) => m || { kind: 'wins', day: e.data.wins })
      })
    }
    navigator.serviceWorker?.addEventListener('message', message)
    window.addEventListener('online', online)
    window.addEventListener('offline', online)
    document.addEventListener('visibilitychange', visibility)
    const id = window.setInterval(visibility, 30000)
    return () => {
      clearInterval(id)
      navigator.serviceWorker?.removeEventListener('message', message)
      window.removeEventListener('online', online)
      window.removeEventListener('offline', online)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [refresh])
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + offset.current), user?.timer ? 300 : 10000)
    return () => clearInterval(id)
  }, [user?.timer])
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(
      () => toast(null),
      notice.undo ? 6500 : notice.error ? 4500 : notice.brief ? 1200 : 2400,
    )
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => setError(''), [modal])
  const act: Request = async (body, message, endpoint = 'action') => {
    if (pending.current) return false
    const origin =
      document.activeElement && document.activeElement !== document.body
        ? document.activeElement.getBoundingClientRect()
        : undefined
    const marking = endpoint === 'action' && ['tick', 'entry', 'stop'].includes(String(body.op))
    if (marking && user?.prefs?.tones) prepareFeedback()
    pending.current = true
    generation.current++
    setBusy(true)
    setError('')
    try {
      const payload = await request(endpoint, {
        screen: currentScreen(),
        ...body,
        revision: state.current?.revision,
        uid: state.current?.uid,
      })
      if (endpoint === 'logout') {
        for (const k of Object.keys(localStorage))
          if (k.startsWith('life-draft-' + user?.uid + '-')) localStorage.removeItem(k)
      }
      if (endpoint === 'logout' || (payload.user && payload.user.uid !== user?.uid)) {
        setReading(undefined)
        setBeforeGoal(undefined)
      }
      // Reopening a week, adding a partial count or syncing another device must not replay the stroke.
      if (
        endpoint === 'action' &&
        (body.op === 'tick' || body.op === 'entry') &&
        user &&
        payload.user?.uid === user.uid
      ) {
        const { day, id } = body
        if (typeof day === 'string' && typeof id === 'string') {
          const done = !!payload.user.log[day]?.[id]?.done
          if (body.op === 'tick' && body.reps !== undefined && done && !user.log[day]?.[id]?.done) {
            setBeforeGoal({
              day,
              id,
              uid: user.uid,
              n: user.log[day]?.[id]?.reps ?? 0,
              revision: payload.user.revision,
            })
          }
          if (done !== !!user.log[day]?.[id]?.done) drawCheck(day + ':' + id, done)
        }
      }
      if (
        body.op === 'stop' &&
        user?.timer &&
        !user.timer.rest &&
        payload.user?.uid === user.uid &&
        !payload.connection?.conflict
      ) {
        const id = user.timer.id
        const a = user.activities.find((x) => x.id === id)
        const updated = payload.user
        const day = Object.keys(updated.log)
          .filter((d) => (updated.log[d]?.[id]?.ms || 0) > (user.log[d]?.[id]?.ms || 0))
          .sort()
          .at(-1)
        if (day && a) {
          if (updated.log[day][id].done && !user.log[day]?.[id]?.done) drawCheck(day + ':' + id, true)
        }
      }
      sync(payload)
      if (endpoint === 'register' && payload.user) {
        if (body.chosen && isPlan(body.template) && !body.copy) {
          setModal(null)
          setBuild({ key: body.template, registered: true })
          selectPlan(body.template)
          localStorage.setItem('life-table-' + payload.user.uid, body.template)
          setPeriod('week')
          message = undefined
        } else setModal({ kind: 'welcome' })
      }
      const detail: Modal | undefined =
        body.op === 'tick' && body.done
          ? { kind: 'entry', day: String(body.day), id: String(body.id) }
          : undefined
      // An undo is offered only when something recorded was taken away.
      const lost =
        endpoint === 'action' &&
        (['archive', 'discard'].includes(String(body.op)) ||
          (body.op === 'tick' && !!user?.log[String(body.day)]?.[String(body.id)]?.done && !body.done))
      const undo = lost ? payload.user?.revision : undefined
      if (payload.connection?.conflict) message = 'יש שינויים שממתינים לבחירה בהגדרות המכשיר'
      if (marking && user && payload.user?.uid === user.uid) {
        // Touch and sound answer what actually changed: one more glass, a finished activity, a full day.
        const day = body.op === 'stop' || typeof body.day !== 'string' ? today : body.day
        const finished = (u: Account) => u.activities.filter((a) => u.log[day]?.[a.id]?.done).map((a) => a.id)
        const before = finished(user),
          after = finished(payload.user)
        const id = after.find((x) => !before.includes(x))
        const amount = (u: Account) => repetitions(u.log[day]?.[String(body.id)] ?? blank)
        const item = payload.user.activities.find((a) => a.id === id)
        if (id && day === today && !remaining(payload.user, day).length && remaining(user, day).length)
          feedback(payload.user.prefs, 'day')
        else if (id) feedback(payload.user.prefs, item && counted(item) ? 'goal' : 'done', after.length)
        else if (body.op === 'tick' && amount(payload.user) > amount(user))
          feedback(payload.user.prefs, 'step')
      }
      const fx =
        payload.user &&
        user &&
        endpoint === 'action' &&
        (['tick', 'stop', 'entry'].includes(String(body.op)) || body.key === 'mini')
          ? celebrate(user, payload.user, today, origin)
          : null
      if (fx) showGain(fx)
      const quiet =
        !payload.connection?.conflict &&
        ['tick', 'pause', 'start', 'resume', 'clock', 'pref'].includes(String(body.op))

      const tickActivity =
        undo && body.op === 'tick' && body.reps !== undefined
          ? user?.activities.find((a) => a.id === body.id)
          : undefined
      // Say what was recorded, so the undo button never stands alone.
      const subject = user?.activities.find((a) => a.id === body.id)?.name
      const named =
        subject && body.op === 'tick' ? subject + (body.done ? ' · נרשם' : ' · הסימון הוסר') : (subject ?? '')
      if ((!quiet && message && (!fx || detail)) || undo)
        toast({
          message:
            quiet || fx
              ? tickActivity
                ? tickActivity.repeatLimit
                  ? sessionLabel(Number(body.reps))
                  : String(body.reps) + ' מתוך ' + (tickActivity.goal || 1)
                : named
              : message || 'השינוי נשמר',
          error: false,
          detail: quiet ? undefined : detail,
          brief: false,
          undo,
        })
      else toast(null)
      return true
    } catch (e) {
      const err = e as Error & { status?: number }
      const message = err.status ? err.message : 'לא הצלחנו להתחבר לשרת. אפשר לנסות שוב'
      if (modal || !user) setError(message)
      else toast({ message, error: true })
      if ((endpoint === 'action' || endpoint === 'password') && (err.status === 409 || err.status === 401)) {
        try {
          sync(await request('state'))
        } catch {
          /* keep the last loaded state */
        }
      }
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  if (user === undefined) return <Loading failed={failed} retry={() => refresh(true)} />
  if (!user)
    return (
      <SignedOut>
        <Auth mode="login" act={act} busy={busy} guest={false} error={formError} />
      </SignedOut>
    )
  function setDate(k: string, p?: Period) {
    setAnchor(k === today ? '' : k)
    if (p) setPeriod(p)
  }
  function go(v: View, p?: Period, day: string = today) {
    if (!notice?.error && !notice?.undo) toast(null)
    setBuild(null)
    setView(v)
    setDate(day, p ?? (v === 'track' ? 'day' : 'week'))
  }
  const live = user.timer ? partsAt(user.timer, now) : {}
  const stats = statsFor(user, live, now)
  const timer = user.timer
  const prompt =
    timer &&
    timer.start !== null &&
    (timer.limit
      ? sum(Object.values(live)) >= timer.limit
      : user.checkAfter && sum(Object.values(live)) >= user.checkAfter * 60000)
  const alertKey = prompt ? timer.id + '-' + timer.start : ''
  function play(id: string, countdown = false) {
    const t = user?.timer
    if (t && t.id !== id) {
      if (user?.others?.some((item) => item.id === id)) return act({ op: 'foreground', id })

      return open({ kind: 'switch', id, countdown })
    }
    act({ op: t ? (t.start === null ? 'resume' : 'pause') : 'start', id, countdown })
  }

  const inlineSuccess =
    notice &&
    !notice.error &&
    !notice.detail &&
    !notice.undo &&
    !build &&
    !modal &&
    view === 'track' &&
    window.scrollY < 40 &&
    notice.message.length <= 26
      ? notice.message
      : null

  const members = selectedPlan ? boardRows(user, selectedPlan) : []
  const plan = members.some((a) => !a.archived) ? selectedPlan : null
  const idleDefault =
    plan &&
    !build &&
    view === 'track' &&
    !user.timer &&
    !members.some((a) => a.id === user.selected && !a.archived)
      ? members.find((a) => !a.archived && timed(a))
      : undefined
  const homeUser = idleDefault ? { ...user, selected: idleDefault.id } : user
  const scoped = plan ? { ...homeUser, activities: members } : user
  const tableStats = plan ? statsFor(scoped, live, now) : stats

  function backHome() {
    open(null)
    setView('track')
    setAnchor('')
    setPeriod('week')
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  function showPlan(key: BoardKey | null) {
    const previousPeriod = period
    backHome()
    if (!build) setPeriod(previousPeriod)
    setBuild(null)
    selectPlan(key)
    if (!build) toast(null)
    if (key) localStorage.setItem('life-table-' + user!.uid, key)
    else localStorage.removeItem('life-table-' + user!.uid)
  }
  return (
    <Context.Provider
      value={{
        user: homeUser,
        savedBoards,
        marks,
        beforeGoal,
        connection,
        plan: view === 'track' && !build ? plan : null,
        previewPlan: (key, difficulty) => {
          backHome()
          toast(null)
          setBuild({ key, difficulty })
        },
        showPlan,
        stats,
        elapsed: sum(Object.values(live)),
        busy,
        today,
        go,
        period,
        anchor: anchor || today,
        setDate,
        open,
        act,
        play,
        goBack: nav.current.length
          ? () => {
              returning.current = true
              open(null)
            }
          : undefined,
        inSettings:
          !!nav.current.length ||
          [
            'settings',
            'plans',
            'themes',
            'journey',
            'motivation',
            'challenges',
            'weeklyGame',
            'busyDay',
            'rewards',
            'book',
            'shareBook',
            'importBook',
          ].includes(modal?.kind || ''),
        formError,
      }}
    >
      <Appearance key={user.uid} className={playClasses(user, today) + ' kc-shell kc-rhythm mobile-sheets'}>
        {gain && !modal && gameOn(user) && <GainFX key={gain.time} gain={gain} />}

        <CleanHome
          key={user.uid}
          success={inlineSuccess}
          view={view}
          scope={{ user: scoped, stats: tableStats }}
          build={build}
          cancel={() => setBuild(null)}
        />

        {!modal && reading?.uid === user.uid && user.revision === reading.revision && (
          <ReadingNote saved={reading} close={() => setReading(undefined)} />
        )}
        {!modal && alertKey && ack !== alertKey && <TimerPrompt close={() => setAck(alertKey)} />}
        {modal && <Dialogs modal={modal} key={JSON.stringify(modal)} />}
        {!build && !modal && !notice && user.features?.reminders && (
          <ReminderBanner key={'reminder' + user.uid} />
        )}
        {notice && !inlineSuccess && (
          <div className={'toast' + (notice.error ? ' danger' : '')} role="status">
            {notice.error ? <CircleAlert /> : <Check />}
            {notice.message && <span>{notice.message}</span>}
            {notice.undo && notice.undo === user.revision && (
              <button onClick={() => act({ op: 'undo', expected: notice.undo }, 'הפעולה בוטלה')}>
                ביטול
              </button>
            )}
            {notice.detail && (
              <button
                onClick={() => {
                  open(notice.detail!)
                  toast(null)
                }}
              >
                הוספת הערה
              </button>
            )}
          </div>
        )}
      </Appearance>
    </Context.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <>
    <SafeView>
      <App />
    </SafeView>
    <Installer />
  </>,
)
