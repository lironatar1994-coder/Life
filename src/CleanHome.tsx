import { WinScene } from './Achievements'

import { Personalize } from './Personalize'
import { sections } from './displayText'

import { BoardPicker, PlanWorkshop } from './Plans'
import { DayFoot, DayHeader, SenseOffer, TodayHero, useWide } from './TodayGlow'
import { useDropdown } from './Dropdown'

import { useState, useLayoutEffect, type ReactNode } from 'react'
import {
  Sunrise,
  Table2,
  Notebook,
  ChartNoAxesColumn,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  UserRound,
  Settings2,
} from 'lucide-react'
import { Context, useLife, caption, hebrewDate, type View } from './common'
import {
  remaining,
  range,
  shift,
  sum,
  type Account,
  type BoardKey,
  type Difficulty,
  type Stats,
} from '../model.ts'
import { InlineClock, Grid, Month, Stopwatch } from './Tracker'
import { Journal, Reports } from './Reports'
import { Mission, ScoreBadge } from './Journey'
import { enabled, gameOn } from './quests'
import { InstallButton } from './Install'
import { AddButton, YesterdayHint } from './Instant'

import { Here } from './DayPanel'
import { WeekStory } from './Moments'
import { AlbumSwitch, albumReady } from './Album'
import { activeDay, activeDays, completions, rangeText, spoken } from './proud'

export const homeTabs = [
  ['today', sections.today, Sunrise],
  ['week', sections.week, Table2],
  ['journal', sections.journal, Notebook],
  ['stats', sections.stats, ChartNoAxesColumn],
] as const
type Props = {
  view: View
  success: string | null
  build: { key: BoardKey; registered?: boolean; difficulty?: Difficulty } | null
  cancel: () => void
  scope: { user: Account; stats: Stats }
}

function Profile() {
  const { user, open } = useLife()
  return (
    <button
      className="kc-profile"
      aria-label="הגדרות"
      title="הגדרות"
      onClick={() => open({ kind: 'settings' })}
    >
      {enabled(user, 'levels') ? (
        <ScoreBadge />
      ) : (
        <span className="kc-letter avatar">
          {user.username ? user.name.charAt(0) : <Settings2 size={19} />}
        </span>
      )}
      <strong>{user.username ? user.name : 'הגדרות'}</strong>
    </button>
  )
}
function Guest() {
  const { user, open } = useLife()
  if (user.username) return null
  return (
    <div className="kc-guest">
      <InstallButton compact />
      <button aria-label="כניסה / הרשמה" onClick={() => open({ kind: 'auth', mode: 'register' })}>
        <UserRound size={16} />
        <span>כניסה</span>
      </button>
    </div>
  )
}

function Calendar({ close }: { close: () => void }) {
  const { today, anchor, period, setDate } = useLife()
  function pick(day: string, p = period) {
    setDate(day, p)
    close()
  }
  const navigate = period === 'day' ? 'week' : period
  return (
    <div className="kc-calendar">
      <div className="kc-period">
        <button className="icon" aria-label="לתקופה הקודמת" onClick={() => pick(shift(anchor, navigate, -1))}>
          <ChevronRight />
        </button>
        <span>{caption(anchor, navigate)}</span>
        <button className="icon" aria-label="לתקופה הבאה" onClick={() => pick(shift(anchor, navigate, 1))}>
          <ChevronLeft />
        </button>
      </div>
      <label>
        מעבר לתאריך
        <input
          type="date"
          value={anchor}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.currentTarget.validity.valid) close()
          }}
          min="1900-01-01"
          max="9999-12-31"
          onChange={(e) => {
            const v = e.target.value
            if (!e.currentTarget.validity.valid || v.length !== 10) return
            setDate(v)
            if (window.matchMedia('(pointer: coarse)').matches) close()
          }}
        />
      </label>
      <div className="segments">
        {(['day', 'week', 'month'] as const).map((p, i) => (
          <button key={p} aria-pressed={p === period} onClick={() => pick(anchor, p)}>
            {['יומי', 'שבועי', 'חודשי'][i]}
          </button>
        ))}
      </div>
      <button className="text-btn center" onClick={() => pick(today, 'day')}>
        חזרה להיום
      </button>
    </div>
  )
}
// 'י״א–י״ז בטבת תשפ״ז' for a week, 'כסלו–טבת תשפ״ז' for a month.
function hebrewRange(first: string, last: string, period: string) {
  const parts = (k: string) => {
    const [day, ...rest] = hebrewDate(k).split(' ')
    return { day, month: rest.slice(0, -1).join(' '), year: rest[rest.length - 1] }
  }
  const [a, b] = [parts(first), parts(last)]
  const bare = (month: string) => month.replace(/^ב/, '')
  const year = a.year === b.year ? '' : ' ' + a.year
  if (period === 'month')
    return (a.month === b.month ? '' : bare(a.month) + year + '–') + bare(b.month) + ' ' + b.year
  return a.month === b.month
    ? a.day + '–' + b.day + ' ' + b.month + ' ' + b.year
    : a.day + ' ' + a.month + year + ' – ' + b.day + ' ' + b.month + ' ' + b.year
}
// The name of a page, and on the table also when it is. Today has a header of its own.
function Heading({ view, success }: Pick<Props, 'view' | 'success'>) {
  const { user, anchor, period, today, setDate } = useLife()
  const calendar = useDropdown()
  const track = view === 'track',
    week = period === 'week'
  const whole = range(anchor, period)
  const current = whole.includes(today)
  function headingTitle() {
    if (view === 'stats') return sections.stats
    if (view === 'journal') return 'היומן שלי'
    if (current) return week ? 'השבוע שלי' : 'החודש שלי'
    // The neighbors of now have names of their own.
    const near = (n: number) => whole.includes(shift(today, period, n))
    if (near(-1)) return week ? 'השבוע שעבר' : 'החודש שעבר'
    if (near(1)) return week ? 'השבוע הבא' : 'החודש הבא'
    return sections.week
  }
  const title = headingTitle()
  return (
    <div className="kc-heading" data-short>
      {track && calendar.panel('בחירת תאריך', <Calendar close={calendar.close} />, 'date-popup')}
      <div className="kc-title">
        <h1 aria-label={title}>
          {track ? (
            <button aria-label="בחירת תאריך" title="בחירת תאריך" {...calendar.trigger}>
              {title}
            </button>
          ) : (
            title
          )}
        </h1>
        {track && (
          <div className="views-when">
            <button
              className="icon"
              aria-label="לתקופה הקודמת"
              onClick={() => setDate(shift(anchor, period, -1))}
            >
              <ChevronRight size={18} />
            </button>
            <button className="kc-date" aria-label="מעבר לתאריך" {...calendar.trigger}>
              {success ? (
                <span className="kc-feedback" role="status">
                  ✓ {success}
                </span>
              ) : week ? (
                rangeText(whole[0], whole[6], today)
              ) : (
                caption(anchor, period)
              )}
            </button>
            <button
              className="icon"
              aria-label="לתקופה הבאה"
              onClick={() => setDate(shift(anchor, period, 1))}
            >
              <ChevronLeft size={18} />
            </button>
            {!current && (
              <button className="views-now" onClick={() => setDate(today, period)}>
                {week ? 'לשבוע הזה' : 'לחודש הזה'}
              </button>
            )}
            {!success && user.layout?.hebrew && (
              <small>{hebrewRange(whole[0], whole[whole.length - 1], period)}</small>
            )}
          </div>
        )}
      </div>
      {track && (
        <div className="kc-range segments" role="group" aria-label="תצוגת הטבלה">
          {(['week', 'month'] as const).map((option) => (
            <button key={option} aria-pressed={period === option} onClick={() => setDate(anchor, option)}>
              {option === 'week' ? 'שבוע' : 'חודש'}
            </button>
          ))}
        </div>
      )}
      <div className="kc-actions">
        <Guest />
        <Profile />
      </div>
    </div>
  )
}
function TableHeader() {
  const { user, open, anchor, period, stats, today } = useLife()
  const days = range(anchor, period).filter((k) => k <= today)
  const done = sum(days.map((k) => stats.progress(k).done))
  // The album is a way to look at the month, so it stays beside the calendar it replaces.
  const month = period === 'month' && albumReady()
  const wide = useWide()
  const [story, tell] = useState(false)
  return (
    <>
      <div className="kc-section">
        <BoardPicker />
        {month && <AlbumSwitch />}
        {gameOn(user) && (
          <button
            className="kc-game"
            aria-label="המסע שלי"
            title="המסע שלי"
            onClick={() => open({ kind: 'journey' })}
          >
            <Sparkles size={17} />
          </button>
        )}
      </div>
      {!(month && user.prefs?.monthAlbum) && (
        <PeriodCard
          done={done}
          ms={sum(days.map(stats.total))}
          active={days.filter((k) => activeDay(user, stats, k)).length}
          rate={done / Math.max(1, done + sum(days.map((k) => remaining(user, k).length)))}
          story={story}
          tell={period === 'week' && !wide ? tell : undefined}
        />
      )}
    </>
  )
}
// What the week or the month added up to. The card keeps its place in a quiet period,
// and a tap opens the story of the week right there.
function PeriodCard({
  done,
  ms,
  active,
  rate,
  story,
  tell,
}: {
  done: number
  ms: number
  active: number
  rate: number
  story: boolean
  tell?: (open: boolean) => void
}) {
  const { anchor, period, today, go, user } = useLife()
  const few = user.prefs?.fewNumbers
  const days = range(anchor, period)
  const current = days.includes(today)
  const week = period === 'week'
  if (story && tell) return <Here modal={{ kind: 'moments', day: anchor }} close={() => tell(false)} />
  if (!done && ms < 60000)
    return (
      <div className="win-period quiet-period">
        <strong>
          {current
            ? 'הסימון הראשון ' + (week ? 'השבוע' : 'החודש') + ' יופיע כאן'
            : days[0] > today
              ? week
                ? 'השבוע הזה עוד לפנינו'
                : 'החודש הזה עוד לפנינו'
              : week
                ? 'שבוע שקט'
                : 'חודש שקט'}
        </strong>
      </div>
    )
  return (
    <button
      className="win-period flow-scene"
      aria-expanded={tell ? story : undefined}
      onClick={() => (tell ? tell(true) : go('stats', period, anchor))}
    >
      <WinScene studio={false} count={week ? done : active} rate={rate} wide />
      <strong>
        {few ? 'מה שהשלמתי' : done ? completions(done) : spoken(ms)}{' '}
        {current ? (week ? 'השבוע' : 'החודש') : week ? 'בשבוע הזה' : 'בחודש הזה'}
      </strong>
      <small>
        {active > 0 && !few && <span>{activeDays(active)}</span>}
        {done > 0 && ms >= 60000 && !few && <span>{spoken(ms)}</span>}
      </small>
      {tell ? <ChevronDown size={18} /> : <ChevronLeft size={17} />}
    </button>
  )
}
function Board({ tool }: { tool?: ReactNode }) {
  const { anchor, period, setDate, today } = useLife()
  const day = period === 'day'
  const [pending, filter] = useState(false)
  const wide = useWide()
  const beside = wide && !day
  return (
    <section aria-label="טבלת מעקב" data-beside={beside || undefined} className="kc-board">
      {day && anchor !== today && (
        <div className="kc-period">
          <button
            className="icon"
            aria-label="לתקופה הקודמת"
            onClick={() => setDate(shift(anchor, 'week', -1))}
          >
            <ChevronRight />
          </button>
          <button className="text-btn" onClick={() => setDate(today, 'day')}>
            חזרה להיום
          </button>
          <button className="icon" aria-label="לתקופה הבאה" onClick={() => setDate(shift(anchor, 'week', 1))}>
            <ChevronLeft />
          </button>
        </div>
      )}
      {day ? (
        <div className="day-tools">
          <DayHeader pending={anchor <= today ? pending : undefined} toggle={() => filter(!pending)} />
          {tool}
        </div>
      ) : (
        <TableHeader />
      )}
      {period === 'month' ? (
        <Month />
      ) : (
        <Grid pendingOnly={day && anchor <= today && pending} key={period + anchor} />
      )}
      {beside && period === 'week' && range(anchor, 'week')[0] <= today && (
        <aside className="views-side">
          <WeekStory
            key={anchor}
            day={anchor}
            aside
            head={
              <h2>{range(anchor, 'week').includes(today) ? 'הרגעים שלי השבוע' : 'הרגעים של השבוע הזה'}</h2>
            }
          />
        </aside>
      )}
    </section>
  )
}
function Track({ scope }: Pick<Props, 'scope'>) {
  const ctx = useLife(),
    { user, plan, period, anchor } = ctx
  const day = period === 'day'
  const clock = clockOn(user) && <Stopwatch />
  return (
    <div className="kc-panels">
      <YesterdayHint />
      {enabled(user, 'mission') && day && <Mission />}
      {!day && user.timer && clock}
      <Context.Provider value={{ ...ctx, ...scope }}>
        {/* The clock stands in the line of the routine, beside what it measures. */}
        <Board
          key={period + anchor + plan}
          tool={day && clock && <Context.Provider value={ctx}>{clock}</Context.Provider>}
        />
        {day && <DayFoot />}
        {day && <SenseOffer />}
      </Context.Provider>
    </div>
  )
}
// Chosen in the settings. Without it each activity still has a play key of its own.
const clockOn = (user: Account) =>
  !enabled(user, 'mission') && (user.layout?.tool === 'countdown' || !!user.prefs?.watchCard)

export function CleanHome({ view, scope, build, cancel, success }: Props) {
  const ctx = useLife()
  const { user, period, go, today, anchor, connection, open } = ctx
  const [clockRow, attach] = useState<HTMLDivElement | null>(null)
  const [inView, visible] = useState(false)
  useLayoutEffect(() => {
    if (!clockRow || !('IntersectionObserver' in window)) {
      visible(!!clockRow)
      return
    }
    visible(true)
    const observer = new IntersectionObserver(([e]) => visible(e.intersectionRatio >= 0.5), {
      rootMargin: '-12px 0px -80px',
      threshold: 0.5,
    })
    observer.observe(clockRow)
    return () => observer.disconnect()
  }, [clockRow])
  const hasWatch = view === 'track' && !build && clockOn(user)
  const tab = view === 'track' ? (period === 'day' && !build ? 'today' : 'week') : view
  const proud = tab === 'today'
  function navigate(which: (typeof homeTabs)[number][0]) {
    if (which === 'week')
      go('track', 'week', tab === 'week' && period === 'week' ? today : view === 'track' ? anchor : today)
    else if (which === 'today') go('track', 'day', today)
    else go(which)
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  return (
    <>
      <main
        key={tab}
        data-view={tab}
        data-proud={proud || undefined}
        className={'kc-main' + (view === 'stats' ? ' kc-report' : '') + (build ? ' kc-building' : '')}
      >
        {!build &&
          (proud ? (
            <TodayHero
              key={anchor}
              scope={scope}
              success={success}
              personalize={<Personalize />}
              calendarPanel={(close) => <Calendar close={close} />}
              actions={
                <div className="kc-actions">
                  <Guest />
                  <Profile />
                </div>
              }
            />
          ) : (
            <Heading view={view} success={success} />
          ))}
        {(connection.offline || connection.pending > 0) && (
          <button className="network" onClick={() => open({ kind: 'device' })}>
            {connection.conflict
              ? 'נדרש סנכרון'
              : connection.pending
                ? 'לסנכרון · ' + connection.pending
                : 'ללא רשת'}
          </button>
        )}
        {build ? (
          <div className="dashboard building">
            <PlanWorkshop
              key={build.key}
              difficulty={build.difficulty}
              template={build.key}
              registered={build.registered}
              cancel={cancel}
            />
          </div>
        ) : view === 'track' ? (
          <InlineClock.Provider value={attach}>
            <Track scope={scope} />
          </InlineClock.Provider>
        ) : view === 'stats' ? (
          <Reports />
        ) : (
          <Journal />
        )}
      </main>
      {user.timer && !(clockRow && inView) && !hasWatch && <Stopwatch strip />}
      <div role="navigation" aria-label="ניווט ראשי" className="kc-nav">
        <div className="kc-brand">
          <svg height="26" width="26" viewBox="0 0 24 24" aria-hidden="true">
            <path
              stroke="var(--brand)"
              strokeLinecap="round"
              strokeWidth="4"
              d="m3 12 2-6m3 13 5-15m2 13 4-12"
            />
          </svg>
          קצב{!user.username && <span>הדגמה</span>}
        </div>
        <div className="kc-tabs">
          {homeTabs.map(([k, title, Icon]) => (
            <button key={k} aria-current={k === tab ? 'page' : undefined} onClick={() => navigate(k)}>
              <Icon size={22} strokeWidth={k === tab ? 2.2 : 1.8} />
              {title}
            </button>
          ))}
        </div>
        <AddButton className="kc-add">
          <Plus size={26} />
          <span>הוספת פעילות</span>
        </AddButton>
        <Guest />
        <Profile />
      </div>
    </>
  )
}
