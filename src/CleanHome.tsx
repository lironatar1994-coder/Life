import { useState, useRef, type ButtonHTMLAttributes, type ComponentProps } from 'react'
import {
  Sunrise,
  Table2,
  Notebook,
  ChartNoAxesColumn,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Timer,
  Sparkles,
  UserRound,
  Settings2,
} from 'lucide-react'
import { Context, Dialog, useLife, readableTime, caption, fullDate, hebrewDate, type View } from './common'
import {
  clock,
  remaining,
  dateOf,
  range,
  shift,
  shortDays,
  tableName,
  blockOrders,
  defaultLayout,
  sum,
} from '../model.ts'
import { Tracker, Grid, Month, Stopwatch, Chart, MainTool } from './Tracker'
import { Journal, Reports } from './Reports'
import { ScoreBadge, TravelBar } from './Journey'
import { enabled, gameOn } from './quests'
import { InstallButton } from './Install'
import { YesterdayHint } from './Instant'
import { MoodButton } from './Mood'

const tabs = [
  ['today', 'היום', Sunrise],
  ['week', 'טבלה', Table2],
  ['journal', 'יומן', Notebook],
  ['stats', 'נתונים', ChartNoAxesColumn],
] as const
type Props = ComponentProps<typeof Tracker> & {
  view: View
  success: string | null
  addProps: ButtonHTMLAttributes<HTMLButtonElement>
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
function SunMark() {
  return (
    <svg
      className="kc-sun"
      width="27"
      height="27"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="currentColor"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="6" />
      <path
        d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  )
}
function DayStrip() {
  const { anchor, stats, setDate, today } = useLife()
  return (
    <div className="kc-strip" role="group" aria-label="ימי השבוע">
      {range(anchor, 'week').map((k, i) => {
        const { done, count } = stats.progress(k)
        const rate = count ? Math.min(100, (100 * done) / count) : 0
        return (
          <button
            key={k}
            className="kc-day"
            aria-label={fullDate(k) + (k <= today ? ' · ' + done + ' מתוך ' + count : '')}
            aria-current={k === anchor ? 'date' : undefined}
            disabled={k > today && anchor <= today}
            onClick={() => setDate(k, 'day')}
          >
            {shortDays[i]}
            <span className="kc-number">
              <svg width="37" height="37" viewBox="0 0 38 38" aria-hidden="true" fill="none" strokeWidth="2">
                {(k <= today || k === anchor) && <circle className="kc-groove" cx="19" cy="19" r="15.8" />}
                {rate > 0 && k <= today && (
                  <circle
                    className="kc-arc"
                    transform="rotate(-90 19 19)"
                    cx="19"
                    cy="19"
                    r="15.8"
                    pathLength="100"
                    strokeDasharray={rate + ' 100'}
                  />
                )}
              </svg>
              {dateOf(k).getDate()}
            </span>
          </button>
        )
      })}
    </div>
  )
}
export function CalendarDialog() {
  const { today, anchor, period, setDate, open } = useLife()
  function pick(day: string, p = period) {
    setDate(day, p)
    open(null)
  }
  const navigate = period === 'day' ? 'week' : period
  return (
    <Dialog title="בחירת תאריך" close={() => open(null)}>
      <div className="kc-calendar">
        <div className="kc-period">
          <button
            className="icon"
            aria-label="לתקופה הקודמת"
            onClick={() => pick(shift(anchor, navigate, -1))}
          >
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
            min="1900-01-01"
            max="9999-12-31"
            onChange={(e) => {
              const v = e.target.value
              if (e.currentTarget.validity.valid && v.length === 10) setDate(v)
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
        <button className="primary" onClick={() => pick(anchor)}>
          הצגת התאריך
        </button>
        <button className="text-btn center" onClick={() => pick(today, 'day')}>
          חזרה להיום
        </button>
      </div>
    </Dialog>
  )
}
function Heading({ view, success }: Pick<Props, 'view' | 'success'>) {
  const { user, anchor, period, today, setDate, open } = useLife()
  const p = user.prefs
  const track = view === 'track',
    day = track && period === 'day'
  const current = range(anchor, period).includes(today)
  const title =
    view === 'stats'
      ? 'נתונים'
      : view === 'journal'
        ? 'יומן'
        : period === 'week'
          ? current
            ? 'השבוע'
            : 'שבוע'
          : period === 'month'
            ? 'חודש'
            : current
              ? p?.showGreeting && !p?.hideHello
                ? 'שלום ' + user.name
                : 'היום'
              : dateOf(anchor).toLocaleDateString('he-IL', { weekday: 'long' })
  const date =
    track && period !== 'day'
      ? caption(anchor, period)
      : dateOf(track ? anchor : today).toLocaleDateString('he-IL', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })
  const hebrew = track && user.layout?.hebrew
  return (
    <div className="kc-heading">
      <div className="kc-title">
        <h1 aria-label={title}>
          {track ? (
            <button aria-label="בחירת תאריך" title="בחירת תאריך" onClick={() => open({ kind: 'calendar' })}>
              {title}
            </button>
          ) : (
            title
          )}
          {day && current && (user.features?.mood ? <MoodButton /> : <SunMark />)}
        </h1>
        {(!track || !p?.hideDate) &&
          (track ? (
            <button className="kc-date" aria-label="מעבר לתאריך" onClick={() => open({ kind: 'calendar' })}>
              {success ? (
                <span className="kc-feedback" role="status">
                  ✓ {success}
                </span>
              ) : (
                date
              )}
              {!success && hebrew ? ' · ' + hebrewDate(anchor) : ''}
            </button>
          ) : view === 'journal' ? (
            <span className="kc-date">הערות ועמודים</span>
          ) : null)}
      </div>
      {track && !day && (
        <button className="kc-pill" onClick={() => setDate(anchor, period === 'month' ? 'week' : 'month')}>
          {period === 'month' ? 'שבוע' : 'חודש'}
          <ChevronDown size={15} />
        </button>
      )}
      <div className="kc-actions">
        <Guest />
        <Profile />
      </div>
    </div>
  )
}
function TableHeader({ pending, toggle }: { pending?: boolean; toggle: () => void }) {
  const { user, plan, open, anchor, period, stats, today } = useLife()
  const { done, count } = stats.progress(anchor)
  const left = period === 'day' && pending !== undefined ? remaining(user, anchor).length : 0
  const finished = user.prefs?.dayCheers && count > 0 && !left && anchor === today
  const label = pending ? 'הצגת הכול' : left ? 'נותרו ' + left + ' מתוך ' + (left + done) : 'הכול הושלם'
  const amount =
    period === 'day'
      ? count
        ? done + ' מתוך ' + count + ' הושלמו'
        : 'אין יעד יומי'
      : sum(range(anchor, period).map((k) => stats.progress(k).done)) + ' ביצועים'
  return (
    <div className="kc-section">
      <button
        aria-label={plan ? 'החלפת טבלה · ' + tableName(user, plan) : 'תבניות מעקב'}
        onClick={() => open({ kind: 'plans' })}
      >
        <span>{plan ? tableName(user, plan) : 'שגרה יומית'}</span>
        <ChevronDown size={16} />
      </button>
      {gameOn(user) && !user.prefs?.showLandscape && (
        <button
          className="kc-game"
          aria-label="המסע שלי"
          title="המסע שלי"
          onClick={() => open({ kind: 'journey' })}
        >
          <Sparkles size={17} />
        </button>
      )}
      {!user.prefs?.hideDayProgress &&
        (pending === undefined || (!pending && !count && !left) ? (
          <span aria-live="polite">{amount}</span>
        ) : (
          <button
            className="kc-remaining"
            disabled={!pending && !left}
            aria-pressed={pending}
            onClick={toggle}
            title={pending ? 'הצגת כל הפעילויות' : left ? 'הצגת מה שנשאר' : 'הכול הושלם'}
          >
            {finished && <Sparkles className="kc-success" size={16} />}
            <span aria-live="polite">{label}</span>
          </button>
        ))}
    </div>
  )
}
function Board() {
  const { user, anchor, period, setDate, today, go, stats } = useLife()
  const touch = useRef<[number, number] | null>(null)
  const p = user.prefs,
    day = period === 'day'
  const [filter, filterBy] = useState<boolean>()
  const pending =
    day && anchor <= today && !p?.hideDayProgress && !p?.staticProgress
      ? (filter ?? (!!user.features?.focus && anchor === today))
      : undefined
  const total = stats.total(anchor)
  const detailed = period === 'week' && p?.detailedWeek
  return (
    <section
      aria-label="טבלת מעקב"
      className={(detailed ? 'board kc-detailed' : 'kc-board') + (p?.swipe ? ' can-swipe' : '')}
      onTouchStart={(ev) => {
        const first = ev.touches[0]
        touch.current = p?.swipe && ev.touches.length === 1 ? [first.clientX, first.clientY] : null
      }}
      onTouchCancel={() => (touch.current = null)}
      onTouchEnd={(ev) => {
        const pos = touch.current
        touch.current = null
        if (!pos || ev.touches.length) return
        const dx = ev.changedTouches[0].clientX - pos[0],
          dy = ev.changedTouches[0].clientY - pos[1]
        if (Math.abs(dx) > 55 && Math.abs(dx) > 2.2 * Math.abs(dy))
          setDate(shift(anchor, day ? 'week' : period, dx > 0 ? 1 : -1))
      }}
    >
      {day && !p?.hideWeekStrip && <DayStrip />}
      {(!range(anchor, period).includes(today) || period === 'month') && (
        <div className="kc-period">
          <button
            className="icon"
            aria-label="לתקופה הקודמת"
            onClick={() => setDate(shift(anchor, day ? 'week' : period, -1))}
          >
            <ChevronRight />
          </button>
          <button className="text-btn" onClick={() => setDate(today, 'day')}>
            חזרה להיום
          </button>
          <button
            className="icon"
            aria-label="לתקופה הבאה"
            onClick={() => setDate(shift(anchor, day ? 'week' : period, 1))}
          >
            <ChevronLeft />
          </button>
        </div>
      )}
      <TableHeader pending={pending} toggle={() => filterBy(!pending)} />
      {period === 'month' ? (
        <Month />
      ) : (
        <Grid pendingOnly={pending} simple={!detailed} key={period + anchor + String(p?.delayDone)} />
      )}
      {day && total > 0 && !p?.hideDailyTotal && (
        <button className="kc-total" onClick={() => go('stats', 'day', anchor)}>
          <Timer size={17} />
          {p?.preciseTotal ? clock(total) : readableTime(total)}
          {anchor === today ? ' היום' : ''}
        </button>
      )}
    </section>
  )
}
function visibleTool(user: ReturnType<typeof useLife>['user']) {
  if (enabled(user, 'mission')) return 'mission'
  const p = user.prefs
  if (p?.bare || p?.hideTool) return 'none'
  const tool = (user.layout || defaultLayout).tool
  return tool === 'timer' && !p?.watchCard && !p?.hideBoard ? 'none' : tool
}
function Track({ scope }: Pick<Props, 'scope'>) {
  const ctx = useLife(),
    { user, plan, period } = ctx
  const p = user.prefs
  const tool = visibleTool(user)
  const showTool = tool !== 'none'
  const chart = !p?.bare && !p?.hideChart && (p?.dayChart ?? (p?.hideChart === false || p?.hideBoard))
  const showBoard = plan || !p?.hideBoard || p?.bare || (!chart && !showTool) || period !== 'day'
  return (
    <div className="kc-panels">
      {p?.showLandscape && <TravelBar />}
      <YesterdayHint />
      {blockOrders[p?.order || 'default'].map((part) =>
        part === 'board'
          ? showBoard && (
              <Context.Provider key={part} value={{ ...ctx, ...scope }}>
                <Board key={period + ctx.anchor + plan + String(user.features?.focus)} />
              </Context.Provider>
            )
          : part === 'chart'
            ? chart && (
                <Context.Provider key={part} value={{ ...ctx, ...scope }}>
                  <Chart />
                </Context.Provider>
              )
            : showTool && <MainTool key={part} tool={tool} />,
      )}
    </div>
  )
}
export function CleanHome({ view, scope, addProps, build, cancel, success }: Props) {
  const { user, period, go, today, anchor, connection, open } = useLife()
  const hasWatch = view === 'track' && !build && ['timer', 'countdown'].includes(visibleTool(user))
  const tab = view === 'track' ? (period === 'day' && !build ? 'today' : 'week') : view
  const scrolls = useRef<Record<string, number>>({})
  function navigate(which: (typeof tabs)[number][0]) {
    const save = user.prefs?.keepScroll && !build
    if (save) scrolls.current[tab] = window.scrollY
    const target = save && which !== tab ? scrolls.current[which] || 0 : 0
    if (which === 'week')
      go('track', 'week', tab === 'week' && period === 'week' ? today : view === 'track' ? anchor : today)
    else if (which === 'today') go('track', 'day', today)
    else go(which)
    requestAnimationFrame(() => window.scrollTo({ top: target, behavior: 'instant' }))
  }
  return (
    <>
      <main className={'kc-main' + (view === 'stats' ? ' kc-report' : '') + (build ? ' kc-building' : '')}>
        {!build && <Heading view={view} success={success} />}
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
          <Tracker build={build} cancel={cancel} scope={scope} />
        ) : view === 'track' ? (
          <Track scope={scope} />
        ) : view === 'stats' ? (
          <Reports />
        ) : (
          <Journal />
        )}
      </main>
      {user.timer && (!hasWatch || user.prefs?.dockWatch) && <Stopwatch strip />}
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
          {tabs.map(([k, title, Icon]) => (
            <button key={k} aria-current={k === tab ? 'page' : undefined} onClick={() => navigate(k)}>
              <Icon size={22} strokeWidth={k === tab ? 2.2 : 1.8} />
              {title}
            </button>
          ))}
        </div>
        <button className="kc-add" {...addProps}>
          <Plus size={26} />
          <span>{user.prefs?.fastAdd ? 'הוספה' : 'הוספת פעילות'}</span>
        </button>
        <Guest />
        <Profile />
      </div>
    </>
  )
}
