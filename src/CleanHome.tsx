import { HorizonScene, useScene } from './HorizonScene'
import { WinTitle, WinScene, compactTime, momentsOn } from './Achievements'
import { InkStroke } from './Living'
import { Personalize } from './Personalize'
import { sections, titleChoice, todayTitle } from './displayText'
import { dayProgress } from './horizon'
import { BoardPicker } from './Plans'
import { DayFoot, DayHeader, SenseOffer, TodayHero, proudDay, useWide } from './TodayGlow'
import { useDropdown } from './Dropdown'
import { WeekLine, markerHeight } from './WeekLine'
import { useState, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react'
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
  ListFilter,
  List,
} from 'lucide-react'
import { Context, useLife, readableTime, caption, fullDate, hebrewDate, type View } from './common'
import {
  clock,
  flowOn,
  glowOn,
  horizonOn,
  remaining,
  dateOf,
  range,
  shift,
  shortDays,
  weekdays,
  blockOrders,
  defaultLayout,
  sum,
} from '../model.ts'
import { InlineClock, Tracker, Grid, Month, Stopwatch, Chart, MainTool } from './Tracker'
import { Journal, Reports } from './Reports'
import { ScoreBadge, TravelBar } from './Journey'
import { enabled, gameOn } from './quests'
import { InstallButton } from './Install'
import { AddButton, YesterdayHint } from './Instant'
import { MoodButton } from './Mood'
import { Here } from './DayPanel'
import { WeekStory } from './Moments'
import { AlbumSwitch, albumReady } from './Album'
import { activeDay, activeDays, completions, fullDay, rangeText, spoken } from './proud'

export const homeTabs = [
  ['today', sections.today, Sunrise],
  ['week', sections.week, Table2],
  ['journal', sections.journal, Notebook],
  ['stats', sections.stats, ChartNoAxesColumn],
] as const
type Props = ComponentProps<typeof Tracker> & {
  view: View
  success: string | null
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
export function SunMark({ sample = false }: { sample?: boolean }) {
  const { user } = useLife()
  if (sample || !user.prefs?.previousLook)
    return (
      <svg className="kc-dawn" width="38" height="34" viewBox="0 0 38 34" fill="none" aria-hidden="true">
        <circle cx="22" cy="16" r="9.5" fill="#ffb536" />
        <path
          d="M22 1.8v2.6M22 27.6v2.6M7.8 16h2.6M33.6 16h2.6M12 6l1.9 1.9M30.1 24.1 32 26M32 6l-1.9 1.9"
          stroke="#f69b23"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M6 31a5.4 5.4 0 0 1-.4-10.8 7.7 7.7 0 0 1 15-.3 5.6 5.6 0 1 1 2 11.1z"
          fill="#b9d6ff"
          stroke="var(--paper)"
          strokeWidth="2.2"
        />
        <path
          d="M2 27.8a5.4 5.4 0 0 0 4 2.1h16.8a4.5 4.5 0 0 0 4.2-3.8c-6.3 2-14 2.8-25 1.7"
          fill="#94baff"
        />
      </svg>
    )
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
function WeekPath() {
  const { anchor, today, setDate, stats, user } = useLife()
  const horizon = horizonOn(user.prefs)
  const days = range(anchor, 'week').map((day, i) => {
    const { count, done } = horizon ? dayProgress(user, stats, day) : stats.progress(day)
    const value = day <= today && count ? done / count : null
    const strength = !value ? 0 : value === 1 ? 30 : 9 + value * 15
    const label =
      fullDate(day) + (day > today ? '' : count ? ' · ' + done + ' מתוך ' + count : ' · אין יעד יומי')
    return { day, i, label, value, strength, full: fullDay(user, stats, day, today) }
  })
  const connected =
    !horizon && days.some((d, index) => index > 0 && d.value !== null && days[index - 1].value !== null)
  return (
    <div
      className="kc-strip kc-path"
      data-proud={proudDay(user.prefs) || undefined}
      role="group"
      aria-label="ימי השבוע"
      aria-description={connected ? 'גובה הנקודות מציין את שיעור ההשלמה בכל יום' : undefined}
    >
      {connected && <WeekLine rates={days.map((d) => d.value)} />}
      {days.map(({ day, i, value, label, strength, full }) => (
        <button
          key={day}
          className="kc-date-point"
          data-today={day === today || undefined}
          data-full={full || undefined}
          style={{ '--did': strength + '%' } as React.CSSProperties}
          aria-label={label}
          title={label}
          aria-current={day === anchor ? 'date' : undefined}
          disabled={day > today && anchor <= today}
          onClick={() => setDate(day, 'day')}
        >
          <span className="short">{shortDays[i]}</span>
          <span className="long">{weekdays[i]}</span>
          <b>{dateOf(day).getDate()}</b>
          {connected ? (
            <span className="kc-stem" aria-hidden="true">
              {value !== null && <i style={{ height: markerHeight(value) }} />}
            </span>
          ) : (
            value !== null && (
              <span className="kc-solo" aria-hidden="true">
                <i style={{ width: value * 100 + '%' }} />
              </span>
            )
          )}
        </button>
      ))}
    </div>
  )
}
function DayStrip() {
  const { anchor, stats, setDate, today, user } = useLife()
  if (!user.prefs?.previousLook && !user.prefs?.ringStrip) return <WeekPath />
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
function Heading({ view, success, scope }: Pick<Props, 'view' | 'success' | 'scope'>) {
  const { user, anchor, period, today, setDate, marks, open } = useLife()
  const calendar = useDropdown()
  const p = user.prefs
  const track = view === 'track',
    day = track && period === 'day'
  const current = range(anchor, period).includes(today)
  const horizon = horizonOn(p)
  const scene = useScene()
  const sceneDay = day ? anchor : today
  const { rate, done } = dayProgress(scope.user, scope.stats, sceneDay)
  const wins = day && anchor <= today && momentsOn(p)
  const total = scope.stats.total(sceneDay)
  const shortHeading = !day && horizon && (view === 'journal' ? !p?.plainNotes : !p?.plainStats)
  const mark = marks.findLast(
    (m) =>
      m.key.startsWith(sceneDay + ':') && scope.user.activities.some((a) => sceneDay + ':' + a.id === m.key),
  )
  const art = p?.hideDayProgress || p?.plainArt || p?.quietMarks
  const progress = {
    rate: art ? 0 : rate,
    lights: flowOn(p) && wins ? (art ? 0 : done) : undefined,
    mark: art ? undefined : mark,
    source: user.uid + sceneDay,
  }
  function headingTitle() {
    if (view === 'stats') return sections.stats
    if (view === 'journal') return shortHeading && !p?.plainNotes ? 'היומן שלי' : sections.journal
    if (shortHeading && current && flowOn(p)) return period === 'week' ? 'השבוע שלי' : 'החודש שלי'
    if (shortHeading && current) return period === 'week' ? 'השבוע שלך' : 'החודש שלך'
    if (track && !day && glowOn(p)) {
      // The neighbors of now have names of their own.
      const near = (n: number) => range(anchor, period).includes(shift(today, period, n))
      if (near(-1)) return period === 'week' ? 'השבוע שעבר' : 'החודש שעבר'
      if (near(1)) return period === 'week' ? 'השבוע הבא' : 'החודש הבא'
    }
    if (!day && !p?.previousLook) return sections.week
    if (period === 'week') return current ? 'השבוע' : 'שבוע'
    if (period === 'month') return 'חודש'
    if (!current) return dateOf(anchor).toLocaleDateString('he-IL', { weekday: 'long' })
    if (horizon) return todayTitle(user, dateOf(anchor), rate === 1)
    return p?.showGreeting && !p?.hideHello ? 'שלום ' + user.name : sections.today
  }
  const title = headingTitle()
  const glow = track && !day && glowOn(p)
  const whole = range(anchor, period)
  const date =
    track && period !== 'day'
      ? caption(anchor, period)
      : dateOf(track ? anchor : today).toLocaleDateString('he-IL', {
          weekday:
            day && ((!current && !p?.previousLook) || (horizon && titleChoice(p) === 'weekday'))
              ? undefined
              : 'long',
          day: 'numeric',
          month: 'long',
        })
  const hebrew = track && user.layout?.hebrew
  return (
    <div
      className="kc-heading"
      data-scene={(scene && !shortHeading) || undefined}
      data-achievements={wins || undefined}
      data-short={shortHeading || undefined}
      data-day={day || undefined}
      data-custom={(day && horizon && current && titleChoice(p) === 'custom') || undefined}
    >
      {scene && !shortHeading && <HorizonScene {...progress} />}
      {track && calendar.panel('בחירת תאריך', <Calendar close={calendar.close} />, 'date-popup')}
      <div className="kc-title">
        <h1 aria-label={title}>
          {track ? (
            <button aria-label="בחירת תאריך" title="בחירת תאריך" {...calendar.trigger}>
              {title}
              {day && horizon && <InkStroke {...progress} />}
            </button>
          ) : (
            title
          )}
          {day && current && (user.features?.mood ? <MoodButton /> : !horizon && <SunMark />)}
        </h1>
        {wins && (
          <button
            className="win-link"
            aria-label={current ? 'מה עשיתי היום' : 'סיכום היום'}
            onClick={() => open({ kind: 'wins', day: anchor })}
          >
            <WinTitle count={done} animate={!!mark} />
            <span>
              {success ? (
                <span role="status">✓ {success}</span>
              ) : total > 0 && !p?.hideDailyTotal ? (
                <>
                  <Timer size={16} />
                  {p?.preciseTotal ? <bdi>{clock(total)}</bdi> : readableTime(total).replace('דק׳', 'דקות')}
                  {current ? ' היום' : ''}
                </>
              ) : current ? (
                'סיכום היום'
              ) : (
                'סיכום הפעילויות'
              )}
              <ChevronLeft size={15} />
            </span>
          </button>
        )}
        {glow && !p?.hideDate && (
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
              ) : period === 'week' ? (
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
                {period === 'week' ? 'לשבוע הזה' : 'לחודש הזה'}
              </button>
            )}
            {!success && hebrew && <small>{hebrewRange(whole[0], whole[whole.length - 1], period)}</small>}
          </div>
        )}
        {!glow &&
          (!wins || p?.hideBoard) &&
          (!track || !p?.hideDate) &&
          (track ? (
            <button className="kc-date" aria-label="מעבר לתאריך" {...calendar.trigger}>
              {success ? (
                <span className="kc-feedback" role="status">
                  ✓ {success}
                </span>
              ) : (
                date
              )}
              {!success && hebrew ? ' · ' + hebrewDate(anchor) : ''}
              {!success && !p?.previousLook && <ChevronDown size={14} />}
            </button>
          ) : view === 'journal' && !shortHeading ? (
            <span className="kc-date">הערות ועמודים</span>
          ) : null)}
      </div>
      {track && !day && !current && !glow && !p?.previousLook && (
        <button className="kc-back" onClick={() => setDate(today, 'day')}>
          חזרה להיום
        </button>
      )}
      {track &&
        !day &&
        (!p?.previousLook ? (
          <div className="kc-range segments" role="group" aria-label="תצוגת הטבלה">
            {(['week', 'month'] as const).map((option) => (
              <button key={option} aria-pressed={period === option} onClick={() => setDate(anchor, option)}>
                {option === 'week' ? 'שבוע' : 'חודש'}
              </button>
            ))}
          </div>
        ) : (
          <button className="kc-pill" onClick={() => setDate(anchor, period === 'month' ? 'week' : 'month')}>
            {period === 'month' ? 'שבוע' : 'חודש'}
            <ChevronDown size={15} />
          </button>
        ))}
      {horizon && day && <Personalize />}
      <div className="kc-actions">
        <Guest />
        <Profile />
      </div>
    </div>
  )
}
function TableHeader({ pending, toggle }: { pending?: boolean; toggle: () => void }) {
  const { user, open, anchor, period, stats, today, setDate, go } = useLife()
  const browse = period !== 'day' && !user.prefs?.previousLook
  const horizon = horizonOn(user.prefs) && period === 'day'
  const featured = period === 'day' && anchor <= today && momentsOn(user.prefs)
  const showPeriod =
    period !== 'day' && horizonOn(user.prefs) && !user.prefs?.plainStats && !user.prefs?.hideDayProgress
  const days = showPeriod ? range(anchor, period).filter((k) => k <= today) : []
  const periodTime = sum(days.map(stats.total))
  const periodDone = sum(days.map((k) => stats.progress(k).done))
  const landscape = showPeriod && flowOn(user.prefs) && !user.prefs?.plainCalendar
  const compactSummary = landscape && user.prefs?.compactBoard
  const glow = period !== 'day' && glowOn(user.prefs)
  // The album is a way to look at the month, so it stays beside the calendar it replaces.
  const month = period === 'month' && albumReady(user.prefs)
  const album = month && !!user.prefs?.monthAlbum
  const wide = useWide()
  const [story, tell] = useState(false)
  const activeCount = days.filter((k) => activeDay(user, stats, k)).length
  const calendar = useDropdown()
  const { done, count } = horizon ? dayProgress(user, stats, anchor) : stats.progress(anchor)
  const left = period === 'day' && pending !== undefined ? remaining(user, anchor).length : 0
  const finished = user.prefs?.dayCheers && count > 0 && !left && anchor === today
  const allDone =
    period === 'day' && count > 0 && anchor <= today && done === count && !remaining(user, anchor).length
  const wins = period === 'day' && anchor <= today && done > 0
  const amount =
    period === 'day' ? (
      wins ? (
        <>
          <b>השלמת {done}</b> מתוך {count}
        </>
      ) : count === 1 ? (
        'פעילות אחת'
      ) : count ? (
        count + ' פעילויות'
      ) : (
        'אין יעד יומי'
      )
    ) : (
      sum(range(anchor, period).map((k) => stats.progress(k).done)) + ' ביצועים'
    )
  return (
    <>
      <div
        className="kc-section"
        data-finished={allDone || undefined}
        data-wins={(wins && !pending) || undefined}
      >
        <BoardPicker />
        {month && <AlbumSwitch />}
        {featured && !user.prefs?.hideBoard && !user.prefs?.hideDate && (
          <>
            <button className="win-date" aria-label="מעבר לתאריך" {...calendar.trigger}>
              <span>
                {dateOf(anchor).toLocaleDateString('he-IL', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
                {user.layout?.hebrew && <small>{hebrewDate(anchor)}</small>}
              </span>
            </button>
            {calendar.panel('בחירת תאריך', <Calendar close={calendar.close} />, 'date-popup')}
          </>
        )}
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
        {browse && !glow && (
          <button
            className="kc-browse"
            aria-label="לתקופה הקודמת"
            onClick={() => setDate(shift(anchor, period, -1))}
          >
            <ChevronRight size={18} />
          </button>
        )}
        {!user.prefs?.hideDayProgress &&
          (pending === undefined || (!pending && !count && !left) ? (
            featured || showPeriod ? null : (
              <span aria-live="polite">{amount}</span>
            )
          ) : (
            <button
              className={'kc-remaining' + (featured && !pending ? ' win-filter' : '')}
              disabled={!pending && !left}
              aria-pressed={pending}
              onClick={toggle}
              title={pending ? 'הצגת כל הפעילויות' : left ? 'הצגת מה שנשאר' : 'הכול הושלם'}
            >
              {finished && <Sparkles className="kc-success" size={16} />}
              <span aria-live="polite" aria-atomic="true">
                {pending ? 'הצגת הכול' : amount}
              </span>
              {!user.prefs?.previousLook &&
                (pending ? <List size={16} /> : left > 0 && <ListFilter size={16} />)}
            </button>
          ))}
        {browse && !glow && (
          <button
            className="kc-browse"
            aria-label="לתקופה הבאה"
            onClick={() => setDate(shift(anchor, period, 1))}
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>
      {album ? null : glow && showPeriod ? (
        <PeriodCard
          done={periodDone}
          ms={user.prefs?.hideDailyTotal ? 0 : periodTime}
          active={activeCount}
          rate={periodDone / Math.max(1, periodDone + sum(days.map((k) => remaining(user, k).length)))}
          scene={landscape && !compactSummary}
          story={story}
          tell={period === 'week' && !wide && !user.prefs?.hideMoments ? tell : undefined}
        />
      ) : (
        showPeriod &&
        (periodDone > 0 || (periodTime > 0 && !user.prefs?.hideDailyTotal)) && (
          <button
            className={
              compactSummary
                ? 'win-period moment-summary'
                : landscape
                  ? 'win-period flow-scene'
                  : 'win-period'
            }
            onClick={() =>
              period === 'week' && !user.prefs?.hideMoments
                ? open({ kind: 'moments', day: anchor })
                : go('stats', period, anchor)
            }
          >
            {landscape && !compactSummary && (
              <WinScene
                studio={false}
                count={periodDone}
                rate={periodDone / Math.max(1, periodDone + sum(days.map((k) => remaining(user, k).length)))}
              />
            )}
            <strong>
              {!periodDone ? 'זמן שהשקעת' : periodDone === 1 ? 'השלמה אחת' : periodDone + ' השלמות'}{' '}
              {!compactSummary &&
                (days.includes(today)
                  ? period === 'week'
                    ? 'השבוע'
                    : 'החודש'
                  : period === 'week'
                    ? 'בשבוע הזה'
                    : 'בחודש הזה')}
            </strong>
            {periodTime > 0 && !user.prefs?.hideDailyTotal && (
              <small>
                {landscape ? (
                  <>
                    <bdi>{compactTime(periodTime, user.prefs?.preciseTotal)}</bdi> שעות
                  </>
                ) : user.prefs?.preciseTotal ? (
                  <bdi>{clock(periodTime)}</bdi>
                ) : (
                  readableTime(periodTime).replace('דק׳', 'דקות')
                )}{' '}
                {!compactSummary && 'של פעילות'}
              </small>
            )}
            <ChevronLeft size={17} />
          </button>
        )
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
  scene,
  story,
  tell,
}: {
  done: number
  ms: number
  active: number
  rate: number
  scene?: boolean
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
      className={scene ? 'win-period flow-scene' : 'win-period moment-summary'}
      aria-expanded={tell ? story : undefined}
      onClick={() => (tell ? tell(true) : go('stats', period, anchor))}
    >
      {scene && <WinScene studio={false} count={week ? done : active} rate={rate} wide />}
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
  const { user, anchor, period, setDate, today, go, stats, open } = useLife()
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
  const wide = useWide()
  const beside =
    wide &&
    glowOn(p) &&
    (period === 'month'
      ? !p?.plainCalendar && !p?.plainStats && !p?.hideDayProgress && !p?.monthTimes
      : period === 'week' && !detailed && !p?.hideMoments && !p?.plainStats && !p?.hideDayProgress)
  return (
    <section
      aria-label="טבלת מעקב"
      data-beside={beside || undefined}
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
      {day && !p?.hideWeekStrip && (!proudDay(p) || p?.ringStrip) && <DayStrip />}
      {day &&
        anchor === today &&
        p?.eveningRecap &&
        !(glowOn(p) && !p.hideEvening) &&
        flowOn(p) &&
        !p.hideDayProgress &&
        stats.progress(anchor).done > 0 &&
        new Date().getHours() >= 18 && (
          <button className="flow-insight" onClick={() => open({ kind: 'wins', day: today })}>
            <Timer size={16} />
            סיכום הערב ·{' '}
            {stats.progress(today).done === 1 ? 'השלמה אחת' : stats.progress(today).done + ' השלמות'}{' '}
            <ChevronLeft size={15} />
          </button>
        )}
      {(day || p?.previousLook) && (!range(anchor, period).includes(today) || period === 'month') && (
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
      {day && proudDay(p) ? (
        <div className="day-tools">
          <DayHeader pending={pending} toggle={() => filterBy(!pending)} />
          {tool}
        </div>
      ) : (
        <TableHeader pending={pending} toggle={() => filterBy(!pending)} />
      )}
      {period === 'month' ? (
        <Month />
      ) : (
        <Grid pendingOnly={pending} simple={!detailed} key={period + anchor + String(p?.delayDone)} />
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
      {day && total > 0 && !p?.hideDailyTotal && !momentsOn(p) && (
        <button className="kc-total" onClick={() => go('stats', 'day', anchor)}>
          <Timer size={17} />
          {p?.preciseTotal ? clock(total) : readableTime(total)}
          {anchor === today ? ' היום' : ''}
          {!p?.previousLook && <ChevronLeft size={15} />}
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
  if (tool === 'countdown' && p?.rowCountdown && horizonOn(p) && !p.hideBoard && !p.hideActions) return 'none'
  return tool === 'timer' && !p?.watchCard && !p?.hideBoard ? 'none' : tool
}
function Track({ scope }: Pick<Props, 'scope'>) {
  const ctx = useLife(),
    { user, plan, period } = ctx
  const p = user.prefs
  const tool = visibleTool(user)
  const showTool =
    tool !== 'none' && (tool !== 'progress' || user.activities.some((a) => !a.archived) || !glowOn(p))
  const chart = !p?.bare && !p?.hideChart && (p?.dayChart ?? (p?.hideChart === false || p?.hideBoard))
  // The clock stands in the line of the routine, beside what it measures.
  const proud = period === 'day' && proudDay(p)
  const inLine = proud && ['timer', 'countdown'].includes(tool)
  const showBoard = plan || !p?.hideBoard || p?.bare || (!chart && !showTool) || period !== 'day'
  return (
    <div className="kc-panels">
      {p?.showLandscape && <TravelBar />}
      <YesterdayHint />
      {blockOrders[p?.order || 'default'].map((part) =>
        part === 'board'
          ? showBoard && (
              <Context.Provider key={part} value={{ ...ctx, ...scope }}>
                <Board
                  key={period + ctx.anchor + plan + String(user.features?.focus)}
                  tool={
                    showTool && inLine ? (
                      <Context.Provider value={ctx}>
                        <MainTool tool={tool} />
                      </Context.Provider>
                    ) : undefined
                  }
                />
                {proud && <DayFoot />}
                {proud && <SenseOffer />}
              </Context.Provider>
            )
          : part === 'chart'
            ? chart && (
                <Context.Provider key={part} value={{ ...ctx, ...scope }}>
                  <Chart />
                </Context.Provider>
              )
            : showTool &&
              !(inLine && showBoard) &&
              (period === 'day' || !glowOn(p) || user.timer) && <MainTool key={part} tool={tool} />,
      )}
    </div>
  )
}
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
  const hasWatch = view === 'track' && !build && ['timer', 'countdown'].includes(visibleTool(user))
  const tab = view === 'track' ? (period === 'day' && !build ? 'today' : 'week') : view
  const proud = tab === 'today' && proudDay(user.prefs)
  const plusNote = view === 'journal' && flowOn(user.prefs) && user.prefs?.journalSteps && !user.prefs.fastAdd
  const scrolls = useRef<Record<string, number>>({})
  function navigate(which: (typeof homeTabs)[number][0]) {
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
            <Heading view={view} success={success} scope={scope} />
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
          <Tracker build={build} cancel={cancel} scope={scope} />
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
      {user.timer && !(clockRow && inView) && (!hasWatch || user.prefs?.dockWatch) && <Stopwatch strip />}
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
        <AddButton className="kc-add" journal={plusNote}>
          <Plus size={26} />
          <span>{plusNote ? 'הערה חדשה' : user.prefs?.fastAdd ? 'הוספה' : 'הוספת פעילות'}</span>
        </AddButton>
        <Guest />
        <Profile />
      </div>
    </>
  )
}
