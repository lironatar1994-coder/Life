import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TravelBar, ScoreBadge, GainFX, celebrate, playClasses, type Gain } from './Journey'
import { enabled, gameOn } from './quests'
import { Installer, InstallButton } from './Install'
import { createRoot } from 'react-dom/client'
import {
  BookOpenText,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  CircleAlert,
  LayoutGrid,
  Plus,
  Settings,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react'
import '@fontsource-variable/heebo/wght.css'
import '@fontsource-variable/rubik/wght.css'
import '@fontsource-variable/frank-ruhl-libre/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import './style.css'
import './extras.css'
import './responsive.css'
import './personal.css'
import './optional.css'
import './daily.css'
import './device.css'
import './looks.css'
import './mobile.css'
import './more.css'
import './refine.css'
import './plans.css'
import { ReadingNote, type SavedReading } from './HorizonTools'
import { CleanHome } from './CleanHome'
import './clean.css'
import './easy.css'
import './rhythm.css'
import { Appearance, currentScreen } from './Appearance'
import './themes.css'
import './check.css'
import './dropdown.css'
import './horizon.css'
import './typography.css'
import './personalize.css'
import './living.css'
import './achievements.css'
import './flow.css'
import './moments.css'
import './glow.css'
import './views.css'
import './windows.css'
import './today.css'
import './evening.css'
import './year.css'
import './notes.css'
import { AddButton, YesterdayHint } from './Instant'
import { initialPeriod } from './Preferences'
import { prepareFeedback, feedback, useCheckMotion } from './feedback'
import { request, cacheShell, type ResponseData, type Connection } from './connection'
import { TimerPrompt } from './Time'
import { ReminderBanner } from './Reminders'
import { MoodButton } from './Mood'
import {
  horizonOn,
  boardRows,
  planKeys,
  isPlan,
  timed,
  type BoardKey,
  type Difficulty,
  isBoard,
  applyProfile,
  blank,
  counted,
  repetitions,
  defaultLayout,
  dayAt,
  partsAt,
  remaining,
  statsFor,
  sessionLabel,
  sum,
  type Account,
  type Period,
} from '../model.ts'
import { brand, Context, fullDate, hebrewDate, type Modal, type Request, type View } from './common'
import { Auth, Dialogs } from './Dialogs'
import { Loading, SafeView, SignedOut } from './Door'
import { Tracker, Stopwatch } from './Tracker'
import { Reports, Journal } from './Reports'

const links = [
  { key: 'track', label: 'המעקב שלי', Icon: LayoutGrid },
  { key: 'stats', label: 'סטטיסטיקה', Icon: ChartNoAxesColumn },
  { key: 'journal', label: 'יומן', Icon: BookOpenText },
] as const
function profile(raw: Account) {
  return raw.prefs?.separate
    ? {
        ...applyProfile(raw, raw.screens?.[currentScreen()]),
        originalDesign: raw.priorScreens?.[currentScreen()],
      }
    : raw
}
function App() {
  const [connection, setConnection] = useState<Connection>({ enabled: false, pending: 0, offline: false })
  const [user, setUser] = useState<Account | null>()
  const [reading, setReading] = useState<SavedReading>()
  const [beforeGoal, setBeforeGoal] = useState<SavedReading & { n: number }>()
  const [marks, drawCheck] = useCheckMotion(user?.prefs?.quietMarks ? 'reduce' : user?.prefs?.motion)
  const [now, setNow] = useState(Date.now())
  const [view, setView] = useState<View>('track')
  const [period, setPeriod] = useState<Period>('week')
  const [rollingReport, setRollingReport] = useState(false)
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
  const backNav = user?.prefs?.backNav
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
          'visual',
          'wins',
          'moments',
          'category',
          'interface',
          'themes',
          'appearance',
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
      const search = root?.querySelector<HTMLInputElement>('input[type=search]')?.value
      nav.current.push({
        modal:
          modal.kind === 'settings'
            ? {
                kind: 'settings',
                search,
                section:
                  next.kind === 'momentOptions'
                    ? -1
                    : Number(
                        root?.querySelector<HTMLElement>('.flow-editor')?.dataset.section ??
                          root?.querySelector<HTMLElement>('[data-hub-page]')?.dataset.hubPage ??
                          -1,
                      ),
              }
            : modal.kind === 'visual'
              ? {
                  kind: 'visual',
                  tab: root?.querySelector<HTMLElement>('.visual-editor')?.dataset.tab as typeof modal.tab,
                }
              : modal,
        scroll: root?.scrollTop || 0,
      })
    }
    setModal(next)
  }
  useEffect(() => {
    if (!modal || !backNav) return
    if (!history.state?.lifeOverlay) history.pushState({ lifeOverlay: true }, '')
    const pop = () => {
      const dialog = document.querySelector('dialog[open]:last-of-type')
      if (!dialog) return
      returning.current = !dialog.classList.contains('leave-prompt')
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
      returning.current = false
      if (document.querySelector('dialog[open]') && !history.state?.lifeOverlay)
        history.pushState({ lifeOverlay: true }, '')
    }
    window.addEventListener('popstate', pop)
    return () => {
      window.removeEventListener('popstate', pop)
      if (history.state?.lifeOverlay) history.back()
    }
  }, [!!modal, backNav])
  useEffect(() => {
    if (!user) return
    const manifest = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
    const path = import.meta.env.BASE_URL + (user.prefs?.launch ? 'quick.webmanifest' : 'life.webmanifest')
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
    } else if (
      launch === 'check' ||
      launch === 'play' ||
      (user.prefs?.launch && (launch === 'menu' || launch === 'task' || launch === 'note'))
    )
      setModal({ kind: 'instant', action: launch })
  }, [user?.uid, user?.prefs?.launch])
  useEffect(() => {
    if (!user?.prefs?.shrink && !user?.prefs?.phoneHome) return
    let y = scrollY
    const move = () => {
      if (Math.abs(scrollY - y) < 6) return
      document.querySelector('.top')?.classList.toggle('away', scrollY > y && scrollY > 99)
      y = scrollY
    }
    window.addEventListener('scroll', move, { passive: true })
    return () => {
      window.removeEventListener('scroll', move)
      document.querySelector('.top')?.classList.remove('away')
    }
  }, [user?.prefs?.shrink, user?.prefs?.phoneHome])
  useEffect(() => {
    const query = matchMedia('(max-width:700px)')
    function resize() {
      const raw = state.current
      if (raw?.prefs?.separate) {
        setUser(profile(raw))
        setPeriod(initialPeriod(profile(raw)))
      }
    }
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [])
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
      setPeriod(initialPeriod(next))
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
    const marking =
      endpoint === 'action' && ['tick', 'entry', 'stop', 'measurement'].includes(String(body.op))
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
      if (body.op === 'pref' && body.key === 'start' && body.val === 'last' && payload.user)
        localStorage.setItem('life-view-' + payload.user.uid, period)
      if (
        endpoint === 'logout' ||
        (body.op === 'pref' && body.key === 'drafts' && !body.val) ||
        (body.op === 'resetPrefs' && body.key === 'personal')
      ) {
        for (const k of Object.keys(localStorage))
          if (k.startsWith('life-draft-' + user?.uid + '-')) localStorage.removeItem(k)
      }
      if (endpoint === 'logout' || (payload.user && payload.user.uid !== user?.uid)) {
        setReading(undefined)
        setBeforeGoal(undefined)
      }
      if (endpoint === 'logout' || (body.op === 'pref' && body.key === 'rememberQueries' && !body.val))
        localStorage.removeItem('life-queries-' + user?.uid)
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
          if (horizonOn(user.prefs) && user.prefs?.readingPrompt && ['read', 'study'].includes(a.icon))
            setReading({ uid: user.uid, revision: updated.revision, id, day })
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
      if (
        payload.user &&
        (body.op === 'style' ||
          body.op === 'design' ||
          (body.op === 'pref' && body.key === 'start' && body.val !== 'last') ||
          (body.op === 'scene' && !body.save && !body.remove) ||
          (body.op === 'pref' && (body.key === 'separate' || body.key === 'classicView')) ||
          (body.op === 'resetPrefs' && body.key === 'home'))
      )
        setPeriod(initialPeriod(profile(payload.user)))
      const detail: Modal | undefined =
        body.op === 'tick' && body.done
          ? { kind: 'entry', day: String(body.day), id: String(body.id) }
          : undefined
      const undo =
        endpoint === 'action' &&
        payload.user?.features?.undo &&
        [
          'tick',
          'entry',
          'measurement',
          'jot',
          'alertAction',
          'memo',
          'rating',
          'activity',
          'task',
          'rest',
          'archive',
          'stop',
          'discard',
          'start',
          'pause',
          'resume',
        ].includes(String(body.op))
          ? payload.user.revision
          : undefined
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
        (['tick', 'stop', 'entry', 'measurement'].includes(String(body.op)) || body.key === 'mini')
          ? celebrate(user, payload.user, today, origin)
          : null
      if (fx) showGain(fx)
      const level = payload.user?.prefs?.messages
      const quiet =
        !payload.connection?.conflict &&
        (level === 'quiet' ||
          ((level === 'useful' || (!level && !user?.prefs?.classicView)) &&
            ['tick', 'counter', 'pause', 'start', 'resume', 'layout', 'pref'].includes(String(body.op))))
      const minimal =
        !!(user?.prefs?.quietUI || (user?.prefs?.phoneHome && currentScreen() === 'phone' && !level)) &&
        body.op === 'tick' &&
        !payload.connection?.conflict
      const completedToday = (u: Account) => {
        const { count, done } = statsFor(u, {}).progress(today)
        return !!count && done === count && remaining(u, today).length === 0
      }
      const celebrateDay =
        payload.user &&
        user?.prefs?.dayCheers &&
        !user.prefs.classicView &&
        level !== 'quiet' &&
        !fx &&
        (body.op === 'stop' || (['tick', 'entry'].includes(String(body.op)) && body.day === today)) &&
        !completedToday(user) &&
        completedToday(payload.user)
      const tickActivity =
        undo && body.op === 'tick' && body.reps !== undefined
          ? user?.activities.find((a) => a.id === body.id)
          : undefined
      // Say what was recorded, so the undo button never stands alone.
      const subject = user?.activities.find((a) => a.id === body.id)?.name
      const named =
        subject && body.op === 'tick' ? subject + (body.done ? ' · נרשם' : ' · הסימון הוסר') : (subject ?? '')
      if (celebrateDay || (!quiet && message && (!fx || (detail && !minimal))) || undo)
        toast({
          message: celebrateDay
            ? 'היום הושלם. כל הכבוד!'
            : quiet || fx
              ? tickActivity
                ? tickActivity.repeatLimit
                  ? sessionLabel(Number(body.reps))
                  : String(body.reps) + ' מתוך ' + (tickActivity.goal || 1)
                : named
              : minimal
                ? body.done
                  ? 'הושלם'
                  : 'עודכן'
                : message || 'השינוי נשמר',
          error: false,
          detail: quiet || minimal ? undefined : detail,
          brief: minimal,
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
  function setDate(k: string, p?: Period, remember = true) {
    setAnchor(k === today ? '' : k)
    if (p) {
      setPeriod(p)
      if (remember && user?.prefs?.start === 'last') localStorage.setItem('life-view-' + user.uid, p)
    }
  }
  function go(v: View, p?: Period, day: string = today) {
    if (!user?.prefs?.classicView && !notice?.error && !notice?.undo) toast(null)
    setBuild(null)
    setView(v)
    setRollingReport(v === 'stats' && !p)
    setDate(day, p ?? (v === 'track' ? initialPeriod(user) : 'week'), v === 'track')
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
      if (user?.prefs?.parallel && !t.limit && !countdown) return act({ op: 'start', id, parallel: true })
      if (user?.prefs?.autoSwitch && !t.rest)
        return act({ op: 'start', id, replace: true, countdown }, 'הזמן נשמר והמדידה החדשה התחילה')
      return open({ kind: 'switch', id, countdown })
    }
    act({ op: t ? (t.start === null ? 'resume' : 'pause') : 'start', id, countdown })
  }
  const guest = !user.username
  const modern = !user.prefs?.classicView
  const inlineSuccess =
    modern &&
    !user.prefs?.fullToasts &&
    notice &&
    !notice.error &&
    !notice.detail &&
    !notice.undo &&
    !build &&
    !modal &&
    view === 'track' &&
    !user.prefs?.hideDate &&
    window.scrollY < 40 &&
    notice.message.length <= 26
      ? notice.message
      : null
  const phoneHome = user.prefs?.phoneHome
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
  const progress = (view === 'track' ? tableStats : stats).progress(today)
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
    if (modern && !build) setPeriod(previousPeriod)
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
        rollingReport,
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
          modal?.kind === 'settings' ||
          modal?.kind === 'visual' ||
          modal?.kind === 'category' ||
          modal?.kind === 'mobile' ||
          modal?.kind === 'styles' ||
          [
            'interface',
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
          ].includes(modal?.kind || '') ||
          modal?.kind === 'plans' ||
          modal?.kind === 'studio',
        formError,
      }}
    >
      <Appearance
        key={user.uid}
        className={
          playClasses(user, today) +
          (modern
            ? ' kc-shell' +
              (user.prefs?.previousLook ? '' : ' kc-rhythm') +
              (user.prefs?.sheets === undefined ? ' mobile-sheets' : '') +
              (user.prefs?.topNavigation && !user.prefs?.oneHand ? ' kc-nav-top' : '') +
              (user.prefs?.oneHand ? ' kc-thumb' : '') +
              (user.prefs?.squareMarks ? ' kc-square' : '')
            : '')
        }
      >
        {gain && !modal && gameOn(user) && <GainFX key={gain.time} gain={gain} />}
        {modern ? (
          <CleanHome
            key={user.uid}
            success={inlineSuccess}
            view={view}
            scope={{ user: scoped, stats: tableStats }}
            build={build}
            cancel={() => setBuild(null)}
          />
        ) : (
          <>
            <header className="top">
              <div className="wrap top-inner">
                <button onClick={() => go('track')} aria-label="קצב, חזרה למעקב">
                  {brand}
                </button>
                <nav aria-label="ניווט ראשי">
                  {links.map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      aria-label={label}
                      aria-current={view === key ? 'page' : undefined}
                      onClick={() => {
                        if (key === 'track' && build) setBuild(null)
                        if ((user.prefs?.retap || phoneHome) && key === 'track' && view === 'track') {
                          setDate(today)
                          window.scrollTo({ top: 0 })
                          return
                        }
                        go(key)
                      }}
                    >
                      <Icon size={19} />
                      {key === 'track' && (user.prefs?.oneHand || phoneHome) ? (
                        <>
                          <span className="long-label">{label}</span>
                          <span className="short-label">מעקב</span>
                        </>
                      ) : (
                        label
                      )}
                    </button>
                  ))}
                  {(user.prefs?.oneHand || phoneHome) && (
                    <>
                      <AddButton className="hand-action add-mobile">
                        <Plus size={20} />
                        <span>הוספה</span>
                      </AddButton>
                      <button
                        className="hand-action"
                        aria-label="הגדרות"
                        onClick={() => open({ kind: 'settings' })}
                      >
                        <Settings size={19} />
                        הגדרות
                      </button>
                    </>
                  )}
                </nav>
                <div className="account">
                  {connection.offline || connection.pending ? (
                    <button className="network" onClick={() => open({ kind: 'device' })}>
                      {connection.conflict
                        ? 'נדרש סנכרון'
                        : connection.pending
                          ? 'לסנכרון · ' + connection.pending
                          : 'ללא רשת'}
                    </button>
                  ) : (
                    guest && <span className="demo">מצב הדגמה</span>
                  )}
                  {guest && <InstallButton compact />}
                  <button
                    className="icon gear"
                    aria-label="הגדרות"
                    onClick={() => open({ kind: 'settings' })}
                  >
                    <Settings />
                  </button>
                  <span className="rule" />
                  {guest ? (
                    <button className="login" onClick={() => open({ kind: 'auth', mode: 'register' })}>
                      <span className="avatar">
                        <UserRound size={18} />
                      </span>
                      כניסה / הרשמה
                    </button>
                  ) : (
                    <button className="login" onClick={() => open({ kind: 'settings' })}>
                      {enabled(user, 'levels') ? (
                        <ScoreBadge />
                      ) : (
                        <span className="avatar">{user.name.charAt(0)}</span>
                      )}
                      <strong>{user.name}</strong>
                      <ChevronDown size={16} />
                    </button>
                  )}
                </div>
              </div>
            </header>
            <main className={'wrap' + (view === 'track' && build ? ' creating-table' : '')}>
              <div className="intro">
                <div>
                  {(view !== 'track' || !user.prefs?.hideHello) && (
                    <h1>
                      {view === 'track' ? (
                        <>
                          <span>{guest ? 'היום שלי' : 'שלום ' + user.name}</span>
                          {user.features?.mood ? (
                            <MoodButton />
                          ) : (
                            <img src={import.meta.env.BASE_URL + 'sun.svg'} alt="" />
                          )}
                        </>
                      ) : view === 'stats' ? (
                        'סטטיסטיקה'
                      ) : (
                        'יומן הפעילויות'
                      )}
                    </h1>
                  )}
                  {(view !== 'track' || !user.prefs?.hideDate) && (
                    <p>
                      <CalendarDays size={16} />
                      {fullDate(today)}{' '}
                      {(user.layout ?? defaultLayout).hebrew && (
                        <>
                          <i /> {hebrewDate(today)}
                        </>
                      )}
                    </p>
                  )}
                </div>
                {view === 'track' && (
                  <div className="main-actions">
                    {phoneHome && (
                      <>
                        <span
                          className="home-progress"
                          aria-label={'הושלמו ' + progress.done + ' מתוך ' + progress.count}
                        >
                          <Check size={15} />
                          {progress.done} מתוך {progress.count}
                        </span>
                        {guest && (
                          <button
                            className="phone-account icon"
                            aria-label="כניסה / הרשמה"
                            onClick={() => open({ kind: 'auth', mode: 'register' })}
                          >
                            <UserRound size={18} />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      className="layout-btn"
                      title="התאמת המסך"
                      aria-label="התאמת המסך"
                      onClick={() => open({ kind: user.prefs?.legacyMenu ? 'layout' : 'studio' })}
                    >
                      <SlidersHorizontal size={18} />
                      <span>התאמת המסך</span>
                    </button>
                    <AddButton className="primary add">
                      <Plus size={19} />
                      {user.prefs?.fastAdd ? 'הוספה' : 'הוספת פעילות'}
                    </AddButton>
                  </div>
                )}
                {view !== 'track' && <Stopwatch compact />}
              </div>
              {view === 'track' && !build && <TravelBar />}
              {view === 'track' && !build && <YesterdayHint />}
              {view === 'track' ? (
                <Tracker
                  build={build}
                  cancel={() => setBuild(null)}
                  scope={{ user: scoped, stats: tableStats }}
                />
              ) : view === 'stats' ? (
                <Reports />
              ) : (
                <Journal />
              )}
            </main>
          </>
        )}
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
