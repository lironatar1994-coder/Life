import { useMemo, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Star,
  Timer,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { addDays, boardRows, shortDays, weekStart, type Activity, type Life, type Stats } from '../model.ts'
import { fullDate, tinted, useLife, pictures } from './common'
import { useTheme } from './Appearance'
import { WinScene } from './Achievements'
import { DayPanel, Here, Keep } from './DayPanel'
import { achievements, pagesLabel, runFor, settled, weekFacts, weekdayOf } from './achievementData'
import { completions, fullDay, rangeText, spoken } from './proud'
import { saveMoments } from './summaryImage'
import { ShareButton, SharePanel } from './Share'

type Fact = { key: string; a?: Activity; icon?: LucideIcon; gold?: boolean; main: string; more: string }

// The same week in names and days, for whoever asked for fewer numbers.
function quietStory(user: Life, stats: Stats, data: ReturnType<typeof weekFacts>, today: string): Fact[] {
  const { days, bars, peak } = data
  const rows = data.rows.filter((r) => r.times).sort((a, b) => b.times - a.times)
  const read = data.rows.filter((r) => r.pages).sort((a, b) => b.pages - a.pages)[0]
  const book =
    read &&
    days
      .map((d) => stats.entry(read.a.id, d).book)
      .filter(Boolean)
      .at(-1)
  return [
    ...(days.some((d) => fullDay(user, stats, d, today))
      ? [{ key: 'full', icon: Star, gold: true, main: 'היה יום מלא', more: 'כל מה שתכננתי' }]
      : []),
    ...rows
      .slice(0, 3)
      .map(({ a }, i) => ({ key: a.id, a, main: a.name, more: i ? 'גם זה קרה השבוע' : 'הכי הרבה השבוע' })),
    ...(book ? [{ key: 'pages', a: read.a, icon: BookOpen, main: book, more: 'קראתי השבוע' }] : []),
    ...(peak > 1 && bars.filter(Boolean).length > 1
      ? [{ key: 'best', icon: CalendarDays, main: weekdayOf(days[bars.indexOf(peak)]), more: 'היום הכי מלא' }]
      : []),
  ]
}

// What the week was made of, strongest first. Every line is something that happened.
export function weekStory(user: Life, stats: Stats, data: ReturnType<typeof weekFacts>, today: string) {
  const facts: Fact[] = []
  const { days, bars, peak, prior, count } = data
  if (user.prefs?.fewNumbers) return quietStory(user, stats, data, today)
  const end = days[days.length - 1]
  const best = days[bars.indexOf(peak)]
  if (data.record)
    facts.push({
      key: 'record',
      icon: Trophy,
      gold: true,
      main: 'שיא יומי חדש',
      more: weekdayOf(best) + ' · ' + completions(peak),
    })
  const full = days.filter((d) => fullDay(user, stats, d, today)).length
  if (full)
    facts.push({
      key: 'full',
      icon: Star,
      gold: true,
      main: full === 1 ? 'יום מלא אחד' : full === 2 ? 'יומיים מלאים' : full + ' ימים מלאים',
      more: 'כל מה שתכננתי',
    })
  const streak = data.rows
    .filter((r) => r.times)
    .map((r) => ({ a: r.a, run: runFor(user, r.a, end, today) }))
    .filter(({ run }) => run.n >= 2)
    .sort((x, y) => y.run.n - x.run.n)[0]
  if (streak)
    facts.push({ key: 'streak', a: streak.a, icon: Flame, main: streak.run.text, more: streak.a.name })
  const often = data.rows
    .filter((r) => r.times > 1 && r.a.id !== streak?.a.id)
    .sort((a, b) => b.times - a.times)[0]
  if (often) facts.push({ key: 'often', a: often.a, main: often.times + ' פעמים', more: often.a.name })
  const read = data.rows.filter((r) => r.pages).sort((a, b) => b.pages - a.pages)[0]
  if (read) {
    const book = days
      .map((d) => stats.entry(read.a.id, d).book)
      .filter(Boolean)
      .at(-1)
    facts.push({
      key: 'pages',
      a: read.a,
      icon: BookOpen,
      main: 'קראתי ' + pagesLabel(data.pages),
      more: book || read.a.name,
    })
  }
  const showTime = !user.prefs?.hideDailyTotal && data.ms >= 60000
  if (showTime) {
    const top = [...data.rows].sort((a, b) => b.ms - a.ms)[0]
    facts.push({
      key: 'time',
      icon: Timer,
      main: spoken(data.ms),
      more: 'זמן פעילות' + (top.ms < data.ms ? ', הכי הרבה ' + top.a.name : ''),
    })
  }
  const diff = count - prior.count
  if (prior.count > 0 && diff > 0)
    facts.push({
      key: 'more',
      icon: TrendingUp,
      main: diff === 1 ? 'השלמה אחת יותר' : diff + ' השלמות יותר',
      more: 'לעומת אותם ימים בשבוע שעבר',
    })
  if (!data.record && peak > 1 && bars.filter(Boolean).length > 1)
    facts.push({ key: 'best', icon: CalendarDays, main: weekdayOf(best), more: completions(peak) })
  return facts
}

// Seven columns, one brick for each thing that was done.
export function DayStacks({
  rows,
  days,
  chosen,
  pick,
}: {
  rows: ReturnType<typeof achievements>['rows']
  days: string[]
  chosen: string
  pick: (day: string) => void
}) {
  const { stats, today, user } = useLife()
  const bars = days.map((d) => rows.filter(({ a }) => d <= today && stats.entry(a.id, d).done))
  const size = Math.min(13, 68 / Math.max(1, ...bars.map((b) => b.length)))
  return (
    <div className="day-stacks">
      {shortDays.map((label, i) => {
        const n = bars[i]?.length || 0
        return (
          <button
            key={label}
            disabled={!n}
            aria-expanded={n ? days[i] === chosen : undefined}
            aria-label={days[i] && n ? fullDate(days[i]) + ' · ' + completions(n) : label}
            onClick={() => pick(days[i] === chosen ? '' : days[i])}
          >
            {n > 0 && !user.prefs?.fewNumbers && <b>{n}</b>}
            <span>
              {bars[i]?.map(({ a }) => (
                <i key={a.id} {...tinted(a)} style={{ ...tinted(a).style, height: size }} />
              ))}
            </span>
            <small data-now={days[i] === today || undefined}>{label}</small>
          </button>
        )
      })}
    </div>
  )
}

export function FactRow({ fact }: { fact: Fact }) {
  const Icon = fact.icon || (fact.a ? pictures[fact.a.icon] : Star)
  return (
    <li data-gold={fact.gold || undefined} {...(fact.a ? tinted(fact.a) : {})}>
      <i aria-hidden="true">
        <Icon size={20} fill={fact.icon === Star ? 'currentColor' : 'none'} />
      </i>
      <span>
        <b>{fact.main}</b>
        <small>{fact.more}</small>
      </span>
    </li>
  )
}

// The week told through what was done. In a window, opened in the page, or beside the table.
export function WeekStory({ day, aside, head }: { day: string; aside?: boolean; head?: ReactNode }) {
  const { user, stats, today, plan } = useLife()
  const { wallpaper, intensity, reduced } = useTheme()
  const [start, move] = useState(() => weekStart(day > today ? today : day))
  const [chosen, choose] = useState('')
  const [review, showReview] = useState(false)
  const [sharing, share] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, tell] = useState('')
  const art = useRef<HTMLDivElement>(null)
  const scoped = useMemo(() => (plan ? { ...user, activities: boardRows(user, plan) } : user), [user, plan])
  const data = useMemo(() => weekFacts(scoped, stats, start, today), [scoped, stats, start, today])
  const { days, count } = data
  const end = days[days.length - 1]
  const span = rangeText(days[0], end, today)
  const facts = weekStory(scoped, stats, data, today)
  const steady = data.rows
    .filter((r) => r.times)
    .sort((a, b) => b.times - a.times)
    .map((r) => settled(scoped, r.a, end))
    .find(Boolean)
  const keeps = days.filter((d) => user.keeps?.[d])
  const scene = !aside && wallpaper !== 'none' && intensity > 0
  const go = (n: number) => {
    move(addDays(start, n))
    choose('')
    showReview(false)
    share(false)
  }
  async function save() {
    if (!art.current || saving) return
    setSaving(true)
    tell('')
    try {
      await saveMoments(
        art.current,
        [
          user.prefs?.fewNumbers
            ? 'מה שהשלמתי'
            : count === 1
              ? 'השלמתי פעילות אחת'
              : 'השלמתי ' + count + ' פעילויות',
          ...facts.slice(0, 5).map((f) => (f.key === 'pages' ? f.main : f.main + ' · ' + f.more)),
        ],
        span,
        start,
      )
    } catch {
      tell('שמירת התמונה נכשלה. אפשר לנסות שוב.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="week-story" data-aside={aside || undefined}>
      {head}
      {!aside && (
        <div className="summary-nav">
          <button className="icon" disabled={saving} aria-label="שבוע קודם" onClick={() => go(-7)}>
            <ChevronRight />
          </button>
          <strong>
            {span}
            {start === weekStart(today) && <small>השבוע</small>}
          </strong>
          <button
            className="icon"
            disabled={saving || start >= weekStart(today)}
            aria-label="שבוע הבא"
            onClick={() => go(7)}
          >
            <ChevronLeft />
          </button>
        </div>
      )}
      <div ref={art} className="moment-art" key={start} data-still={reduced}>
        {!aside && (
          <div className={'story-hero flow-scene' + (scene ? '' : ' plain')}>
            {scene && <WinScene count={count} rate={data.rate} wide />}
            {count > 0 && user.prefs?.fewNumbers ? (
              <strong>מה שהשלמתי</strong>
            ) : count > 0 ? (
              <strong>
                <b>{count}</b> {count === 1 ? 'השלמה' : 'השלמות'}
              </strong>
            ) : (
              <strong>שבוע שקט</strong>
            )}
          </div>
        )}
        {facts.length > 0 && (
          <ul className="facts">
            {facts.slice(0, aside ? 5 : 6).map((fact) => (
              <FactRow key={fact.key} fact={fact} />
            ))}
          </ul>
        )}
      </div>
      {!count && <p className="day-quiet">כל סימון השבוע יופיע כאן</p>}
      {steady && !user.prefs?.fewNumbers && <p className="steady">{steady}</p>}
      {keeps.length > 0 && (
        <div className="kept">
          <h3>הרגעים ששמרתי</h3>
          {keeps.map((d) => (
            <Keep key={d} text={user.keeps?.[d]} />
          ))}
        </div>
      )}
      {!aside && count > 0 && <DayStacks rows={data.rows} days={days} chosen={chosen} pick={choose} />}
      {chosen && <DayPanel day={chosen} close={() => choose('')} />}
      {count > 0 && (
        <div className="story-actions">
          <button
            className="soft-button"
            aria-expanded={review}
            onClick={() => {
              showReview(!review)
              share(false)
            }}
          >
            סיכום שבועי <ChevronDown size={16} />
          </button>
          <ShareButton
            open={sharing}
            toggle={() => {
              share(!sharing)
              showReview(false)
            }}
          />
          {!aside && (
            <button
              className="soft-button save-week"
              disabled={saving}
              aria-label="שמירת תמונה"
              title="שמירת תמונה"
              onClick={save}
            >
              <Download size={18} />
            </button>
          )}
        </div>
      )}
      {sharing && <SharePanel days={days} title="השבוע שלי" scope={scoped} close={() => share(false)} />}
      {review && <Here modal={{ kind: 'review', day: end }} close={() => showReview(false)} />}
      {!aside && count > 0 && !sharing && (
        <small className="story-note" role="status">
          {saving ? 'מכין תמונה…' : error || 'בתמונה נשמרים רק הנוף וההישגים, ללא הערות אישיות.'}
        </small>
      )}
    </div>
  )
}
