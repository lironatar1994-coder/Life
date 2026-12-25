import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Footprints,
  Medal,
  Quote,
  Star,
  X,
  type LucideIcon,
} from 'lucide-react'
import { dateOf, type Activity } from '../model.ts'
import { useTheme } from './Appearance'
import { WinScene } from './Achievements'
import { daysLabel, pagesLabel } from './achievementData'
import { pictures, shortDate, tinted, useLife } from './common'
import { weekdayDate } from './DayPanel'
import { activeDays, completions } from './proud'
import { ShareWin, timeSaid } from './Share'
import { brightSky, toneIn } from './summaryImage'
import { yearEntry, yearFacts, type YearFacts } from './yearData'

// Up to a year of days, each one a light in the color of what filled it. One path for every
// color, so a full year costs no more than a week.
function DayLights({ lights }: { lights: Activity[] }) {
  const n = lights.length
  const size = n <= 12 ? 15 : n <= 31 ? 12 : n <= 90 ? 10 : n <= 200 ? 8 : 6.5
  const spots = lights.map((a, i) => {
    const x = 94 - (88 * (i + 0.5)) / n
    // A string of lights for a beginning, a river of them for a full year.
    const y =
      n <= 31 ? 50 + 34 * Math.sin(i * Math.min(0.8, 9.4 / n) + 0.6) : 5 + 90 * ((i * 0.618034 + 0.2) % 1)
    return { a, at: x.toFixed(2) + ' ' + y.toFixed(2) }
  })
  const colors = [...new Map(lights.map((a) => [a.color, a])).values()]
  return (
    <svg className="year-lights" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {n > 1 && n <= 31 && <polyline className="year-string" points={spots.map((s) => s.at).join(' ')} />}
      {colors.map((a) => {
        const d = spots
          .filter((s) => s.a.color === a.color)
          .map((s) => 'M' + s.at + 'h.01')
          .join('')
        return (
          <g key={a.color} {...tinted(a)}>
            <path d={d} strokeWidth={size * 2.7} opacity=".28" />
            <path d={d} strokeWidth={size + 3.5} className="year-rim" />
            <path d={d} strokeWidth={size} />
          </g>
        )
      })}
    </svg>
  )
}

function Cover({ facts, next }: { facts: YearFacts; next: () => void }) {
  const { dark } = useTheme()
  const root = useRef<HTMLDivElement>(null)
  const [light, tell] = useState(dark)
  // The words take their color from the sky that is really there.
  useLayoutEffect(() => {
    const scene = root.current?.querySelector('.hz-scene')
    tell(scene ? !brightSky(toneIn(scene, 'var(--air)')) : dark)
  }, [dark])
  return (
    <div className="year-cover" ref={root} data-light={light || undefined}>
      <WinScene count={Math.min(24, facts.days.length)} rate={1} wide />
      <div className="year-top">
        <h2>
          השנה שלי <bdi>{facts.year}</bdi>
        </h2>
        <p>{facts.days.length === 1 ? 'כל אור הוא יום פעיל' : 'כל אור כאן הוא יום פעיל שלי'}</p>
      </div>
      <DayLights lights={facts.lights} />
      <button className="year-go" onClick={next}>
        לסיפור של השנה <ChevronLeft size={19} />
      </button>
    </div>
  )
}

function Bars({ facts }: { facts: YearFacts }) {
  const { stats } = useLife()
  // A year that has just begun is told by its days. Later on, by its months.
  const young = facts.months.length <= 2 && facts.days.length <= 14
  const columns = young
    ? facts.days.map((day) => ({
        key: day,
        n: 0,
        name: String(dateOf(day).getDate()),
        items: facts.rows
          .filter(({ a }) => stats.entry(a.id, day).done || stats.time(a.id, day) >= 60000)
          .map(({ a }) => ({ a, n: 1 })),
      }))
    : facts.months.map((m) => ({
        key: m.key,
        n: m.days,
        name: dateOf(m.key + '-01')
          .toLocaleDateString('he-IL', { month: 'short' })
          .replace('׳', ''),
        items: m.items,
      }))
  const size = (c: (typeof columns)[number]) => (young ? c.items.length : c.n)
  const peak = Math.max(1, ...columns.map(size))
  return (
    <div className="year-bars" data-young={young || undefined} aria-hidden="true">
      {columns.map((c, i) => (
        <span key={c.key}>
          {c.n > 0 && <b>{c.n}</b>}
          {size(c) > 0 && (
            <span style={{ height: Math.max(6, (100 * size(c)) / peak) + '%', '--i': i } as CSSProperties}>
              {c.items.map(({ a, n }) => (
                <i key={a.id} {...tinted(a)} style={{ ...tinted(a).style, flexGrow: n }} />
              ))}
            </span>
          )}
          <small>{c.name}</small>
        </span>
      ))}
    </div>
  )
}

function Days({ facts }: { facts: YearFacts }) {
  const n = facts.days.length
  return (
    <div className="year-days">
      <p className="year-kicker">{facts.over ? 'הימים שלי' : 'הימים שלי עד כאן'}</p>
      <p className="year-number">
        <b>{n}</b> <span>ימים פעילים</span>
      </p>
      <p className="year-line">
        {facts.count > 0 && completions(facts.count)}
        {facts.full > 0 && (
          <span className="full-day">
            <Star size={15} fill="currentColor" />
            {facts.full === 1
              ? 'יום מלא אחד'
              : facts.full === 2
                ? 'יומיים מלאים'
                : facts.full + ' ימים מלאים'}
          </span>
        )}
      </p>
      {facts.began && n <= 45 && <p className="year-line">הכול התחיל כאן ב־{shortDate(facts.began)}</p>}
      <Bars facts={facts} />
    </div>
  )
}

function Companion({ facts }: { facts: YearFacts }) {
  const { a, times, first, last, ms, pages } = facts.companion!
  const Icon = pictures[a.icon]
  const more = [facts.ms && ms >= 60000 ? timeSaid(ms) : '', pages ? pagesLabel(pages) : ''].filter(Boolean)
  // Every time it was done is one dot around the picture of the activity.
  // A few stand in one ring, many gather like seeds.
  const ring = times <= 24
  const dots = Array.from({ length: times }, (_, i) => {
    const turn = ring ? (i / times) * 2 * Math.PI - Math.PI / 2 : i * 2.39996,
      far = ring ? 40 : 27 + 22 * Math.sqrt((i + 0.5) / times)
    return `M${(50 + far * Math.cos(turn)).toFixed(2)} ${(50 + far * Math.sin(turn)).toFixed(2)}h.01`
  }).join('')
  return (
    <div className="year-companion" {...tinted(a)}>
      <p className="year-kicker">הפעילות שליוותה אותי</p>
      <span className="year-bloom" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <path d={dots} strokeWidth={ring ? 5 : times <= 60 ? 3.2 : times <= 140 ? 2.5 : 1.8} />
        </svg>
        <Icon size={62} strokeWidth={1.8} />
      </span>
      <h2>{a.name}</h2>
      <p className="year-line">
        <b>{times}</b> פעמים שהשלמתי
      </p>
      {more.length > 0 && <p className="year-line">{more.join(' · ')}</p>}
      {first !== last && (
        <p className="year-soft">
          מ־{shortDate(first)} ועד {shortDate(last)}
        </p>
      )}
    </div>
  )
}

function Hours({ facts }: { facts: YearFacts }) {
  const main = facts.split.length > 7 ? facts.split.slice(0, 6) : facts.split
  const rest = facts.split.length - main.length
  return (
    <div className="year-hours">
      <p className="year-kicker">הזמן שהקדשתי לעצמי</p>
      <p className="year-number year-time">
        <b>{timeSaid(facts.ms)}</b>
      </p>
      <ul>
        {main.map(({ a, ms }, i) => {
          const Icon = pictures[a.icon]
          return (
            <li
              key={a.id}
              {...tinted(a)}
              style={{ ...tinted(a).style, flexGrow: ms / facts.ms, '--i': i } as CSSProperties}
            >
              <Icon size={22} aria-hidden="true" />
              <b>{a.name}</b>
              <span>{timeSaid(ms)}</span>
            </li>
          )
        })}
      </ul>
      {rest > 0 && <p className="year-soft">ועוד {rest} פעילויות</p>}
    </div>
  )
}

type Moment = { key: string; icon: LucideIcon; a?: Activity; gold?: boolean; main: string; more: string }
function moments(facts: YearFacts) {
  const list: Moment[] = []
  const { fullest, mostPages, farthest, run, reached } = facts
  if (fullest)
    list.push({
      key: 'fullest',
      icon: Star,
      gold: true,
      main: completions(fullest.n) + ' ביום אחד',
      more: weekdayDate(fullest.day),
    })
  if (run)
    list.push({ key: 'run', icon: Flame, a: run.a, main: daysLabel(run.n) + ' ברצף', more: run.a.name })
  if (mostPages)
    list.push({
      key: 'pages',
      icon: BookOpen,
      a: mostPages.a,
      main: pagesLabel(mostPages.n) + ' ביום אחד',
      more: [mostPages.book || mostPages.a.name, shortDate(mostPages.day)].join(' · '),
    })
  if (farthest)
    list.push({
      key: 'far',
      icon: Footprints,
      a: farthest.a,
      main: farthest.n + ' ק״מ ביום אחד',
      more: farthest.a.name + ' · ' + shortDate(farthest.day),
    })
  for (const { a, n, day } of reached)
    list.push({
      key: 'round' + a.id,
      icon: Medal,
      a,
      main: 'הפעם ה־' + n,
      more: a.name + ' · ' + shortDate(day),
    })
  return list
}
function Big({ list }: { list: Moment[] }) {
  return (
    <div className="year-big">
      <h2 className="year-kicker">הרגעים הגדולים שלי</h2>
      <ul>
        {list.map(({ key, icon: Icon, a, gold, main, more }, i) => (
          <li
            key={key}
            data-gold={gold || undefined}
            {...(a ? tinted(a) : {})}
            style={{ ...(a ? tinted(a).style : {}), '--i': i } as CSSProperties}
          >
            <i aria-hidden="true">
              <Icon size={25} fill={Icon === Star ? 'currentColor' : 'none'} />
            </i>
            <span>
              <b>{main}</b>
              <small>{more}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Kept({ facts }: { facts: YearFacts }) {
  return (
    <div className="year-kept">
      <h2 className="year-kicker">{facts.keeps.length === 1 ? 'משפט ששמרתי' : 'משפטים ששמרתי'}</h2>
      {facts.keeps.map(({ day, text }) => (
        <figure key={day}>
          <Quote size={22} fill="currentColor" aria-hidden="true" />
          <blockquote>{text}</blockquote>
          <figcaption>{weekdayDate(day)}</figcaption>
        </figure>
      ))}
    </div>
  )
}

function Summary({ facts }: { facts: YearFacts }) {
  const { wallpaper, intensity } = useTheme()
  const n = facts.days.length
  const lines = [facts.count > 0 ? completions(facts.count) : '', facts.ms ? timeSaid(facts.ms) : ''].filter(
    Boolean,
  )
  const young = !!facts.began && n <= 31 && !facts.over
  return (
    <div className="year-summary">
      <h2 className="year-kicker">
        {facts.over ? 'זו הייתה השנה שלי' : young ? 'וזאת רק ההתחלה' : 'השנה שלי עד כאן'}
      </h2>
      <div className={'year-card flow-scene' + (wallpaper === 'none' || !intensity ? ' plain' : '')}>
        <WinScene count={Math.min(24, n)} rate={1} wide />
        <span>השנה שלי {facts.year}</span>
        <strong>
          <b>{n}</b> ימים פעילים
        </strong>
        {lines.length > 0 && <small>{lines.join(' · ')}</small>}
        <span className="year-strip" aria-hidden="true">
          {facts.rows
            .filter((r) => r.times)
            .sort((x, y) => y.times - x.times)
            .map((r) => (
              <i key={r.a.id} {...tinted(r.a)} style={{ ...tinted(r.a).style, flexGrow: r.times }} />
            ))}
        </span>
      </div>
      <ShareWin days={facts.days} title="השנה שלי" year={facts.year} />
    </div>
  )
}

type Page = { key: string; dark?: boolean; body: ReactNode }

// A story of the year, one page at a time. It moves only when it is moved.
export function Year({ year }: { year: number }) {
  const { user, stats, today, open } = useLife()
  const { reduced } = useTheme()
  const facts = useMemo(() => yearFacts(user, stats, year, today), [user.revision, year, today])
  const window = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [at, move] = useState(0)
  const [seen, reach] = useState(0)
  const close = () => open(null)
  const go = useCallback(
    (to: number) => {
      const el = strip.current
      if (!el) return
      // The page that was left can no longer hold the focus.
      el.focus({ preventScroll: true })
      el.scrollTo({ left: -to * el.clientWidth, behavior: reduced ? 'instant' : 'smooth' })
    },
    [reduced],
  )
  const big = useMemo(() => moments(facts), [facts])
  const pages: Page[] = [
    { key: 'cover', body: <Cover facts={facts} next={() => go(1)} /> },
    { key: 'days', body: <Days facts={facts} /> },
  ]
  if (facts.companion) pages.push({ key: 'companion', body: <Companion facts={facts} /> })
  if (facts.ms) pages.push({ key: 'time', body: <Hours facts={facts} /> })
  if (big.length) pages.push({ key: 'big', body: <Big list={big} /> })
  if (facts.keeps.length) pages.push({ key: 'kept', body: <Kept facts={facts} /> })
  pages.push({ key: 'summary', body: <Summary facts={facts} /> })
  const last = pages.length - 1
  useEffect(() => {
    const d = window.current!
    d.showModal()
    strip.current?.focus({ preventScroll: true })
    return () => d.close()
  }, [])
  // Turning the phone keeps the page that was open.
  const now = useRef(0)
  now.current = at
  useEffect(() => {
    const el = strip.current!
    const settle = new ResizeObserver(() =>
      el.scrollTo({ left: -now.current * el.clientWidth, behavior: 'instant' }),
    )
    settle.observe(el)
    return () => settle.disconnect()
  }, [])
  return (
    <dialog
      ref={window}
      className="year-window"
      aria-label={'השנה שלי ' + year}
      onCancel={(e) => {
        if (e.target !== window.current) return
        e.preventDefault()
        close()
      }}
      onClose={(e) => {
        if (e.target === window.current) close()
      }}
      onClick={(e) => {
        if (e.target === window.current) close()
      }}
      onKeyDown={(e) => {
        if (e.defaultPrevented || (e.target as Element).closest('.share-here')) return
        const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0
        if (!step) return
        e.preventDefault()
        go(Math.min(last, Math.max(0, at + step)))
      }}
    >
      <div className="year-stage" data-page={pages[Math.min(at, last)].key}>
        <div className="year-head">
          <div className="year-steps" aria-hidden="true">
            {pages.map((p, i) => (
              <i key={p.key} data-on={i <= at || undefined} />
            ))}
          </div>
          <button className="icon year-close" aria-label="סגירה" onClick={close}>
            <X size={22} />
          </button>
          <p className="sr-only" role="status">
            עמוד {at + 1} מתוך {pages.length}
          </p>
        </div>
        <div
          className="year-pages"
          ref={strip}
          tabIndex={0}
          onScroll={(e) => {
            const el = e.currentTarget
            const x = Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)
            move(Math.min(last, Math.round(x)))
            reach((before) => Math.max(before, Math.floor(x + 0.8)))
          }}
          onClick={(e) => {
            if ((e.target as Element).closest('button,a,label,input,.share-here')) return
            const box = e.currentTarget.getBoundingClientRect()
            const x = (e.clientX - box.left) / box.width
            if (x < 1 / 3) go(Math.min(last, at + 1))
            else if (x > 2 / 3) go(Math.max(0, at - 1))
          }}
        >
          {pages.map((p, i) => (
            <section
              key={p.key}
              className="year-page"
              data-kind={p.key}
              data-seen={i <= seen || undefined}
              inert={i !== at}
            >
              {p.body}
            </section>
          ))}
        </div>
      </div>
      <button
        className="year-arrow"
        data-to="back"
        aria-label="העמוד הקודם"
        disabled={!at}
        onClick={() => go(at - 1)}
      >
        <ChevronRight />
      </button>
      <button
        className="year-arrow"
        data-to="next"
        aria-label="העמוד הבא"
        disabled={at === last}
        onClick={() => go(at + 1)}
      >
        <ChevronLeft />
      </button>
    </dialog>
  )
}

// The way in: a warm card around the new year, and a quiet row the rest of the time.
export function YearEntry({ season }: { season: boolean }) {
  const { user, stats, today, open } = useLife()
  const entry = useMemo(() => yearEntry(user, stats, today), [user.revision, today])
  const facts = useMemo(
    () => (entry && entry.season === season ? yearFacts(user, stats, entry.year, today) : undefined),
    [user.revision, today, entry, season],
  )
  if (!entry || !facts) return null
  const show = () => open({ kind: 'year', year: entry.year })
  if (!season)
    return (
      <button className="year-row" onClick={show}>
        <CalendarDays size={20} aria-hidden="true" />
        <b>השנה שלי {entry.year}</b>
        <small>{activeDays(facts.days.length)}</small>
        <ChevronLeft size={17} />
      </button>
    )
  return (
    <button className="year-entry" onClick={show}>
      <DayLights lights={facts.lights.slice(-60)} />
      <span>
        <b>השנה שלי {entry.year}</b>
        <small>{activeDays(facts.days.length)}</small>
      </span>
      <ChevronLeft size={20} />
    </button>
  )
}
