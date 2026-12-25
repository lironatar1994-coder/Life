import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  CalendarDays,
  ChartPie,
  Check,
  ChevronDown,
  Heart,
  ListFilter,
  Pencil,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import {
  dateOf,
  glowOn,
  range,
  remaining,
  shortDays,
  type Account,
  type Preferences,
  type Stats,
} from '../model.ts'
import { Context, Dialog, useBack, InPlace, fullDate, hebrewDate, tinted, useLife } from './common'
import { useTheme } from './Appearance'
import { momentsOn, WinScene } from './Achievements'
import { EveningCard, MemoryCard } from './Evening'
import { InkRing } from './Finale'
import { completions, dayWins, didTitle, fullDay, lastGoodDay, spoken, type Win } from './proud'
import { useLoose } from './keeping'
import { ShareWin } from './Share'
import { dayProgress } from './horizon'
import { titleChoice, todayTitle } from './displayText'
import { Disc, WinRow } from './Glow'
import { Detail } from './Dialogs'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { MoodButton } from './Mood'
import { play, prepareFeedback } from './feedback'
import { useDropdown } from './Dropdown'
import { BoardPicker } from './Plans'

export const proudDay = (p?: Preferences) => glowOn(p) && momentsOn(p)
// The week stands inside the landscape, unless another strip was chosen.
const weekInside = (p?: Preferences) => proudDay(p) && !p?.hideWeekStrip && !p?.ringStrip && !p?.previousLook

const wideQuery = matchMedia('(min-width: 1180px)')
export function useWide() {
  return useSyncExternalStore(
    (tell) => {
      wideQuery.addEventListener('change', tell)
      return () => wideQuery.removeEventListener('change', tell)
    },
    () => wideQuery.matches,
  )
}

// Opens the full entry form under the row it belongs to. Nothing covers the day.
export function EntryPlace({ id, day, close }: { id: string; day: string; close: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const panel = box.current!
    // Newer browsers return a promise here, which an effect must not hand back to React.
    if (panel.closest('dialog, .day-side')) {
      panel.scrollIntoView({ block: 'nearest' })
      return
    }
    const { bottom } = panel.getBoundingClientRect()
    const floor = window.innerHeight - 92
    // Bring the panel into view, but never push the tapped row off the screen.
    if (bottom > floor) {
      const smooth =
        !panel.closest('.motion-reduce') && !matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollBy({
        top: Math.min(bottom - floor, panel.getBoundingClientRect().top - 130),
        behavior: smooth ? 'smooth' : 'instant',
      })
    }
  }, [])
  return (
    <div className="entry-place" ref={box}>
      <InPlace.Provider value={true}>
        <Detail id={id} day={day} close={close} />
      </InPlace.Provider>
    </div>
  )
}

function WinList({ wins, day }: { wins: Win[]; day: string }) {
  const [opened, show] = useState('')
  return (
    <div className="story-list">
      {wins.map((win) => (
        <div key={win.a.id} className="story-item">
          <WinRow
            win={win}
            day={day}
            expanded={opened === win.a.id}
            onClick={() => show(opened === win.a.id ? '' : win.a.id)}
          />
          {opened === win.a.id && <EntryPlace id={win.a.id} day={day} close={() => show('')} />}
        </div>
      ))}
    </div>
  )
}

const prompts = ['ממה נהניתי היום?', 'מה עשה לי טוב היום?', 'על מה טוב לי בלב?', 'מה עזר לי היום?']
export function KeepSentence({ day }: { day: string }) {
  const { user, act, busy, today } = useLife()
  const saved = user.keeps?.[day] ?? ''
  const { text, write, clear, waiting } = useLoose(user.uid + 'keep' + day, saved)
  const [editing, edit] = useState(waiting)
  const prompt = day === today ? prompts[dateOf(day).getDate() % prompts.length] : 'רגע אחד מהיום הזה'
  if (saved && !editing)
    return (
      <button className="keep-saved" onClick={() => (write(saved), edit(true))}>
        <Heart size={17} fill="currentColor" />
        <q>{saved}</q>
        <Pencil size={14} aria-label="עריכה" />
      </button>
    )
  return (
    <form
      className="keep-form"
      onSubmit={async (e) => {
        e.preventDefault()
        if (await act({ op: 'keep', day, text })) {
          clear()
          edit(false)
        }
      }}
    >
      <label>
        <Heart size={16} />
        {prompt}
        <input
          value={text}
          maxLength={280}
          placeholder="משפט אחד מספיק"
          onChange={(e) => write(e.target.value)}
          enterKeyHint="done"
        />
      </label>
      {text.trim() !== saved && <button disabled={busy}>שמירה</button>}
    </form>
  )
}

// What happened on one day. The same story opens under the header, stands beside the list on a
// wide screen, and fills the summary window when it is opened from another view.
export function DayStory({
  day,
  change,
  children,
  bare = false,
}: {
  day: string
  change?: (day: string) => void
  children?: ReactNode
  // Under the header of the day, which already shows the week.
  bare?: boolean
}) {
  const { user, stats, today, open, go } = useLife()
  const { done, started, ms } = dayWins(user, stats, day)
  const days = range(day, 'week')
  const week = days.map((k) => (k > today ? [] : dayWins(user, stats, k).done))
  const peak = Math.max(4, ...week.map((w) => w.length))
  const weekCount = week.reduce((n, w) => n + w.length, 0)
  const few = user.prefs?.fewNumbers
  const longest =
    !few && done.length > 1 && !user.prefs?.hideDailyTotal ? [...done].sort((a, b) => b.ms - a.ms)[0] : null
  return (
    <div className="day-story">
      {children}
      {done.length > 0 && <WinList key={'done' + day} wins={done} day={day} />}
      {longest && longest.ms >= 60000 && (
        <p className="story-fact" {...tinted(longest.a)}>
          הכי הרבה זמן הקדשתי ל{longest.a.name}: {spoken(longest.ms)}
        </p>
      )}
      {started.length > 0 && (
        <>
          <h3>{done.length ? 'גם זה קרה' : day === today ? 'כבר התחלתי' : 'מה שקרה'}</h3>
          <WinList key={'started' + day} wins={started} day={day} />
        </>
      )}
      {!done.length && !started.length && (
        <p className="story-empty">
          {day === today ? 'הסימון הראשון ידליק כאן אור' : 'אפשר להוסיף כאן מה שנעשה ביום הזה'}
        </p>
      )}
      {(done.length > 0 || started.length > 0 || user.keeps?.[day]) && (
        <KeepSentence key={'keep' + day} day={day} />
      )}
      {weekCount > 0 && !bare && (
        <>
          <div className="story-line">
            <h3>השבוע שלי</h3>
            {!few && <span>{completions(weekCount)}</span>}
          </div>
          <div className="story-week">
            {days.map((k, i) => (
              <button
                key={k}
                disabled={k > today}
                aria-pressed={k === day}
                aria-label={fullDate(k) + (week[i].length ? ' · ' + completions(week[i].length) : '')}
                onClick={() => (change ? change(k) : open({ kind: 'wins', day: k }))}
              >
                <b>{(!few && week[i].length) || ''}</b>
                <span style={{ height: (week[i].length / peak) * 60 + 'px' }}>
                  {week[i].map((w) => (
                    <i key={w.a.id} {...tinted(w.a)} />
                  ))}
                </span>
                {shortDays[i]}
              </button>
            ))}
          </div>
        </>
      )}
      {done.length > 0 && (
        <ShareWin key={'share' + day} days={[day]} title={day === today ? 'היום שלי' : 'מה עשיתי'} />
      )}
      <div className="story-links">
        {!user.prefs?.hideMoments && weekCount > 0 && (
          <button onClick={() => open({ kind: 'moments', day })}>
            <CalendarDays size={17} />
            הרגעים שלי השבוע
          </button>
        )}
        {(done.length > 0 || ms > 0) && (
          <button
            onClick={() => {
              open(null)
              go('stats', 'day', day)
            }}
          >
            <ChartPie size={17} />
            כל הנתונים
          </button>
        )}
      </div>
    </div>
  )
}
export function StoryWindow({ day }: { day: string }) {
  const { user, stats, open, today } = useLife()
  const { count, ms } = dayWins(user, stats, day)
  const few = user.prefs?.fewNumbers
  return (
    <Dialog title={day === today ? 'מה עשיתי היום' : 'מה עשיתי ביום הזה'} close={() => open(null)}>
      <DayStory day={day}>
        <div className="flow-scene flow-recap story-scene">
          <WinScene count={count} rate={dayProgress(user, stats, day).rate} />
          <span>{fullDate(day)}</span>
          {count > 0 && !few && <b className="story-count">{count}</b>}
          <strong>
            {!count ? 'היום הזה' : few ? 'מה שהשלמתי' : count === 1 ? 'פעילות שהשלמתי' : 'פעילויות שהשלמתי'}
          </strong>
          {ms >= 60000 && !few && !user.prefs?.hideDailyTotal && <small>{spoken(ms)} שהקדשתי לעצמי</small>}
        </div>
      </DayStory>
    </Dialog>
  )
}

type Words = ReturnType<typeof dayWins> & { state: string; title: string; line: string; back?: string }
function words(user: Account, stats: Stats, day: string, today: string, hour: number): Words {
  const wins = dayWins(user, stats, day)
  const { count, ms, done, started } = wins
  const planned = dayProgress(user, stats, day).count
  const full = fullDay(user, stats, day, today)
  const few = user.prefs?.fewNumbers
  const time = ms >= 60000 && !few && !user.prefs?.hideDailyTotal ? spoken(ms) : ''
  const names = done.map((w) => w.a.name).join(', ')
  if (day > today)
    return {
      ...wins,
      state: 'none',
      title: planned === 1 ? 'פעילות אחת מתוכננת' : planned ? planned + ' פעילויות מתוכננות' : 'יום פנוי',
      line: '',
    }
  if (full && count > 1)
    return {
      ...wins,
      state: 'full',
      title: 'השלמתי הכול',
      line: [few ? '' : count + ' פעילויות', time || names].filter(Boolean).join(' · '),
    }
  if (count)
    return {
      ...wins,
      state: full ? 'full' : 'some',
      title: '',
      line: [time, names].filter(Boolean).join(' · '),
    }
  if (started.length)
    return {
      ...wins,
      state: 'started',
      title: day === today ? 'כבר התחלתי היום' : 'קרה ביום הזה',
      line: started.map((w) => [w.a.name, w.facts[0]].filter(Boolean).join(' ')).join(' · '),
    }
  if (day < today) return { ...wins, state: 'none', title: 'אפשר להוסיף מה שנעשה', line: '' }
  const focus = user.activities.find((a) => a.id === user.focus?.[day] && !a.archived)
  if (focus) return { ...wins, state: 'none', title: 'היום מתחיל כאן', line: 'הדבר הקטן שלי: ' + focus.name }
  const last = lastGoodDay(user, stats, day, 400)
  const total = Object.values(user.log).reduce((n, d) => n + Object.values(d).filter((e) => e.done).length, 0)
  const back = last && last.ago > 3
  return {
    ...wins,
    state: 'none',
    title: back
      ? 'טוב לחזור לקצב'
      : hour < 12
        ? 'היום מתחיל כאן'
        : hour < 18
          ? 'היום עוד פתוח'
          : 'יש עוד זמן לדבר קטן',
    line: !last
      ? 'הסימון הראשון ידליק כאן אור'
      : back
        ? 'כבר ' + completions(total) + ' ביומן שלי'
        : (last.ago === 1 ? 'אתמול ' : last.ago === 2 ? 'שלשום ' : 'לפני שלושה ימים ') + didTitle(last.count),
    back: last?.day,
  }
}

// A light leaves the check, travels to the landscape and becomes the new token there.
function useFlight(root: RefObject<HTMLElement | null>, mark: { key: string } | undefined, day: string) {
  const { reduced } = useTheme()
  const seen = useRef(mark)
  const [arriving, land] = useState('')
  useLayoutEffect(() => {
    if (!mark || mark === seen.current) return
    seen.current = mark
    const id = mark.key.slice(day.length + 1)
    const from = document.querySelector(`[data-row="${CSS.escape(id)}"] .kc-disk`)?.getBoundingClientRect()
    const to = root.current?.querySelector<HTMLElement>(`[data-token="${CSS.escape(id)}"]`)
    const spot = to?.getBoundingClientRect()
    if (reduced || !from || !to || !spot || spot.bottom < 0 || !('animate' in to)) return
    land(id)
    const spark = document.createElement('i')
    spark.className = 'spark'
    spark.style.cssText = `left:${from.x + from.width / 2}px;top:${from.y + from.height / 2}px;--tint:${getComputedStyle(to).getPropertyValue('--tint')}`
    spark.dataset.tint = ''
    root.current!.closest('.appearance')!.append(spark)
    const dx = spot.x + spot.width / 2 - (from.x + from.width / 2),
      dy = spot.y + spot.height / 2 - (from.y + from.height / 2)
    const flight = spark.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
        { transform: `translate(-50%,-50%) translate(${dx * 0.2 - 26}px,${dy * 0.42}px) scale(1.25)`, opacity: 1, offset: 0.42 }, // prettier-ignore
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.9)`, opacity: 1 },
      ],
      { duration: 560, delay: 170, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' },
    )
    const finish = () => {
      spark.remove()
      land('')
    }
    flight.onfinish = finish
    flight.oncancel = finish
  }, [mark, day, reduced, root])
  return arriving
}

function Tokens({ wins, arriving, limit }: { wins: Win[]; arriving: string; limit: number }) {
  // Oldest first, so a new light joins the end of the string and the others stay where they are.
  const list = [...wins].sort((a, b) => Number(b.done) - Number(a.done) || (a.at ?? 0) - (b.at ?? 0))
  const hidden = Math.max(0, list.length - limit)
  return (
    <span className="tokens" aria-hidden="true">
      {hidden > 0 && (
        <bdi className="token-more" dir="ltr">
          +{hidden}
        </bdi>
      )}
      {list.slice(hidden).map((win, i) => (
        <span
          key={win.a.id}
          className="token"
          data-token={win.a.id}
          data-arriving={arriving === win.a.id || undefined}
          {...tinted(win.a)}
        >
          <span style={{ '--i': i } as React.CSSProperties}>
            <Disc win={win} size={30} icon />
          </span>
        </span>
      ))}
    </span>
  )
}

// Every day of the week holds a small light for each thing that was done in it.
function HeroWeek({ arriving }: { arriving: string }) {
  const { anchor, today, setDate, stats, user } = useLife()
  return (
    <div className="hero-week kc-strip" role="group" aria-label="ימי השבוע">
      {range(anchor, 'week').map((day, i) => {
        const { done } = day > today ? { done: [] } : dayWins(user, stats, day)
        const label = fullDate(day) + (done.length ? ' · ' + completions(done.length) : '')
        const list = [...done].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
        return (
          <button
            key={day}
            className="hero-day"
            data-today={day === today || undefined}
            data-full={fullDay(user, stats, day, today) || undefined}
            aria-label={label}
            title={label}
            aria-current={day === anchor ? 'date' : undefined}
            disabled={day > today && anchor <= today}
            onClick={() => setDate(day, 'day')}
          >
            {shortDays[i]}
            <b>{dateOf(day).getDate()}</b>
            <span className="hero-lights" data-many={list.length > 6 || undefined} aria-hidden="true">
              {list.slice(0, 12).map((win) => (
                <i
                  key={win.a.id}
                  data-token={day === anchor ? win.a.id : undefined}
                  data-arriving={(day === anchor && arriving === win.a.id) || undefined}
                  {...tinted(win.a)}
                />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// What belongs to the day as a whole, in one line under the activities.
export function DayFoot() {
  const { user, stats, today, anchor, open, go } = useLife()
  if (anchor > today || !user.activities.some((a) => !a.archived)) return null
  const { done, ms } = dayWins(user, stats, anchor)
  const week = range(anchor, 'week').some((k) => k <= today && dayWins(user, stats, k).done.length > 0)
  return (
    <section className="day-foot" aria-label="היום שלי">
      <KeepSentence key={'foot' + anchor} day={anchor} />
      <div className="day-foot-links">
        {done.length > 0 && (
          <ShareWin
            key={'share' + anchor}
            days={[anchor]}
            title={anchor === today ? 'היום שלי' : 'מה עשיתי'}
          />
        )}
        {week && !user.prefs?.hideMoments && (
          <button className="text-btn" onClick={() => open({ kind: 'moments', day: anchor })}>
            <CalendarDays size={17} />
            הרגעים שלי השבוע
          </button>
        )}
        {(done.length > 0 || ms > 0) && (
          <button className="text-btn" onClick={() => go('stats', 'day', anchor)}>
            <ChartPie size={17} />
            כל הנתונים
          </button>
        )}
      </div>
    </section>
  )
}

function useClockHour() {
  const [hour, tell] = useState(() => new Date().getHours())
  useEffect(() => {
    const id = window.setInterval(() => tell(new Date().getHours()), 60000)
    return () => clearInterval(id)
  }, [])
  return hour
}

export function TodayHero({
  scope,
  success,
  actions,
  calendarPanel,
  personalize,
}: {
  scope: { user: Account; stats: Stats }
  success: string | null
  actions: ReactNode
  calendarPanel: (close: () => void) => ReactNode
  personalize: ReactNode
}) {
  const life = useLife()
  const { user, anchor, today, marks } = life
  const { wallpaper, intensity, wallBottom, reduced } = useTheme()
  const calendar = useDropdown()
  const hour = useClockHour()
  const p = user.prefs
  const day = anchor
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const [opened, show] = useState('')
  const told = words(scope.user, scope.stats, day, today, hour)
  const { count, state } = told
  const mark = marks.findLast(
    (m) => m.key.startsWith(day + ':') && scope.user.activities.some((a) => day + ':' + a.id === m.key),
  )
  const arriving = useFlight(root, mark, day)
  // The finale plays once, on the check that completes the day, and never on opening the app.
  const before = useRef({ state, day })
  const [finale, celebrate] = useState(false)
  useEffect(() => {
    const last = before.current
    before.current = { state, day }
    if (state !== 'full') celebrate(false)
    else if (last.day === day && last.state !== 'full' && mark && !reduced) celebrate(true)
  }, [state, day, mark, reduced])
  useEffect(() => {
    if (!finale) return
    const timer = window.setTimeout(() => celebrate(false), 3200)
    return () => clearTimeout(timer)
  }, [finale])
  const scene = wallpaper !== 'none' && intensity > 0 && !wallBottom
  const art = p?.plainArt || p?.quietMarks
  const { rate } = dayProgress(scope.user, scope.stats, day)
  const progress = {
    rate: art ? 0 : rate,
    lights: art ? 0 : count,
    mark: art ? undefined : mark,
    source: user.uid + day,
  }
  const current = day === today
  const greeting = current
    ? todayTitle(user, dateOf(day), false)
    : dateOf(day).toLocaleDateString('he-IL', { weekday: 'long' })
  const date = dateOf(day).toLocaleDateString('he-IL', {
    weekday: current && titleChoice(p) !== 'weekday' ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
  })
  const tokens = [...told.done, ...told.started]
  const storyDay = opened || (told.back ?? day)
  const canOpen = day <= today && (tokens.length > 0 || !!told.back || !!user.keeps?.[day])
  const isOpen = !!opened
  const week = weekInside(p)
  useBack(() => show(''), isOpen)
  const label = current ? 'מה עשיתי היום' : 'סיכום היום'
  const content = (
    <>
      <strong className="win-title" aria-live="polite" aria-atomic="true">
        {finale && !scene && <InkRing />}
        {told.title || (p?.fewNumbers && 'השלמתי היום') || (
          <>
            {count === 1 ? (
              didTitle(1)
            ) : (
              <>
                השלמתי{' '}
                <b key={count} className={mark && !reduced ? 'win-pop' : ''}>
                  {count}
                </b>{' '}
                פעילויות
              </>
            )}
          </>
        )}
      </strong>
      {(success || told.line) && (
        <span className="hero-line">
          {success ? (
            <span role="status">
              <Check size={16} strokeWidth={3} /> {success}
            </span>
          ) : (
            <span>{told.line}</span>
          )}
          {canOpen && <ChevronDown size={17} className="hero-chevron" />}
        </span>
      )}
      {!week && <Tokens wins={tokens} arriving={arriving} limit={window.innerWidth < 360 ? 5 : 7} />}
    </>
  )
  return (
    <>
      <div
        ref={root}
        className="hero"
        data-state={state}
        data-scene={scene || undefined}
        data-week={week || undefined}
        data-finale={finale || undefined}
        data-open={isOpen || undefined}
      >
        {scene && <HorizonScene {...progress} finale={finale && !art} />}
        <div className="hero-top">
          <div className="hero-kicker">
            {!p?.hideHello && (
              <h1 aria-label={greeting}>
                <button aria-label="בחירת תאריך" title="בחירת תאריך" {...calendar.trigger}>
                  {greeting}
                  <InkStroke {...progress} />
                </button>
                {current && user.features?.mood && <MoodButton />}
              </h1>
            )}
            {!p?.hideDate && (
              <button className="hero-date" aria-label="מעבר לתאריך" {...calendar.trigger}>
                {date}
                {user.layout?.hebrew && ' · ' + hebrewDate(day).split(' ').slice(0, 2).join(' ')}
                <ChevronDown size={14} />
              </button>
            )}
          </div>
          {actions}
        </div>
        {calendar.panel('בחירת תאריך', calendarPanel(calendar.close), 'date-popup')}
        {canOpen ? (
          <button
            className="hero-main"
            aria-label={label}
            aria-expanded={isOpen}
            aria-controls={isOpen ? id : undefined}
            onClick={() =>
              p?.dayCards
                ? life.open({ kind: 'wins', day: told.back ?? day })
                : show(opened ? '' : (told.back ?? day))
            }
          >
            {content}
          </button>
        ) : (
          <div className="hero-main">{content}</div>
        )}
        {week && (
          <Context.Provider value={{ ...life, ...scope }}>
            <HeroWeek arriving={arriving} />
          </Context.Provider>
        )}
        {personalize}
      </div>
      <WinBar hero={root} tokens={tokens} count={count} time={p?.fewNumbers ? '' : spoken(told.ms)} />
      {isOpen && (
        <section className="hero-story in-place" id={id} aria-label={label}>
          <div className="in-place-head">
            <h2>
              {storyDay === today
                ? 'מה עשיתי היום'
                : dateOf(storyDay).toLocaleDateString('he-IL', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
            </h2>
            <button className="icon" aria-label="סגירה" onClick={() => show('')}>
              <X size={18} />
            </button>
          </div>
          <Context.Provider value={{ ...life, ...scope }}>
            <DayStory day={storyDay} change={show} bare={week} />
          </Context.Provider>
        </section>
      )}
      <Context.Provider value={{ ...life, ...scope }}>
        <EveningCard />
        <MemoryCard quietOnly />
      </Context.Provider>
    </>
  )
}

// Keeps the day's wins on screen while a long list scrolls, and shows each new one.
function WinBar({
  hero,
  tokens,
  count,
  time,
}: {
  hero: RefObject<HTMLElement | null>
  tokens: Win[]
  count: number
  time: string
}) {
  const { user } = useLife()
  const { reduced } = useTheme()
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!hero.current) return
    const observer = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), {
      rootMargin: '-56px 0px 0px',
    })
    observer.observe(hero.current)
    return () => observer.disconnect()
  }, [hero])
  if (!count) return null
  return (
    <button
      className="win-bar-top"
      data-shown={away || undefined}
      tabIndex={away ? 0 : -1}
      aria-hidden={!away}
      aria-label={'חזרה למעלה · ' + didTitle(count)}
      onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}
    >
      <b>{user.prefs?.fewNumbers ? 'השלמתי היום' : didTitle(count)}</b>
      <span>
        {tokens
          .filter((w) => w.done)
          .slice(0, 7)
          .map((win) => (
            <Disc key={win.a.id} win={win} size={18} />
          ))}
      </span>
      {time && !user.prefs?.hideDailyTotal && <small>{time}</small>}
    </button>
  )
}

const offerKey = 'life-sense-offer'
// Sound stays off until someone asks for it. It is offered once, where the checks happen.
export function SenseOffer() {
  const { user, act, busy, stats, today, anchor } = useLife()
  const [gone, hide] = useState(() => !!localStorage.getItem(offerKey))
  const p = user.prefs
  if (gone || p?.tones !== undefined || p?.quietMarks || anchor !== today || stats.progress(today).done < 3)
    return null
  const close = () => {
    localStorage.setItem(offerKey, '1')
    hide(true)
  }
  return (
    <div className="sense-offer" role="group" aria-label="צליל בסימון">
      <button
        className="sense-play"
        aria-label="השמעת דוגמה"
        onClick={() => {
          prepareFeedback()
          ;[1, 2, 3].forEach((n) => setTimeout(() => play(p?.soundSet, 'done', n), 60 + n * 190))
        }}
      >
        <Volume2 size={19} />
      </button>
      <span>
        <b>צליל עדין בכל סימון?</b>
        <small>עולה עם כל השלמה ביום</small>
      </span>
      <button
        className="sense-yes"
        disabled={busy}
        onClick={async () => {
          prepareFeedback()
          if (await act({ op: 'pref', key: 'tones', val: true })) {
            play(p?.soundSet, 'day')
            close()
          }
        }}
      >
        כן
      </button>
      <button className="icon" aria-label="לא עכשיו" onClick={close}>
        <X size={17} />
      </button>
    </div>
  )
}

// The list's own line: which table this is, and what is still open, as an action.
export function DayHeader({ pending, toggle }: { pending?: boolean; toggle: () => void }) {
  const { user, anchor, today, stats } = useLife()
  const left = remaining(user, anchor).length
  const full = fullDay(user, stats, anchor, today)
  if (anchor > today)
    return (
      <div className="kc-section day-line">
        <BoardPicker />
      </div>
    )
  return (
    <div className="kc-section day-line">
      <BoardPicker />
      {pending || left > 0 ? (
        pending === undefined ? null : (
          <button
            className="day-filter"
            aria-pressed={pending}
            aria-label={pending ? 'הצגת הכול' : 'הצגת מה שפתוח · ' + left}
            onClick={toggle}
          >
            <ListFilter size={16} />
            <span aria-live="polite">
              {pending
                ? 'הצגת הכול'
                : user.prefs?.fewNumbers
                  ? 'מה עוד פתוח'
                  : 'עוד ' + (left === 1 ? 'אחת' : left) + (anchor === today ? ' להיום' : '')}
            </span>
          </button>
        )
      ) : full ? (
        <span className="day-full">
          <Sparkles size={16} />
          {anchor === today ? 'הכול הושלם' : 'יום מלא'}
        </span>
      ) : null}
    </div>
  )
}
