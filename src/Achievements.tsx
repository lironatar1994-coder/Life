import { useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  BarChart3,
  BookOpen,
  Timer,
  Trophy,
  CalendarDays,
  CircleCheck,
  Droplet,
  Footprints,
  Repeat,
  ChartPie,
  CheckCheck,
} from 'lucide-react'
import {
  addDays,
  boardRows,
  remaining,
  clock,
  horizonOn,
  flowOn,
  glowOn,
  shortDays,
  weekStart,
  type Preferences,
} from '../model.ts'
import { useLife, Dialog, fullDate, readableTime, Badge } from './common'
import { useTheme } from './Appearance'
import { StoryWindow } from './TodayGlow'
import { HorizonScene } from './HorizonScene'
import { achievements, entryFact, weekFacts, tint, cardFigures, momentHighlight } from './achievementData'
import { saveMoments, saveCard } from './summaryImage'
import { dayProgress } from './horizon'
import { WeekStory } from './Moments'
import { rangeText } from './proud'

export const momentsOn = (p?: Preferences) => horizonOn(p) && !p?.plainDay && !p?.hideDayProgress && !p?.bare

export function compactTime(ms: number, precise?: boolean) {
  return precise || (ms > 0 && ms < 60000)
    ? clock(ms)
    : clock(ms)
        .slice(0, -3)
        .replace(/^0(?=\d)/, '')
}

export function WinScene({
  count,
  rate,
  studio = true,
  wide,
}: {
  count: number
  rate: number
  studio?: boolean
  wide?: boolean
}) {
  const { user } = useLife()
  const { wallpaper, intensity, wallBottom } = useTheme()
  const p = user.prefs
  if (!intensity || wallpaper === 'none' || (wallBottom && !studio)) return null
  const off = p?.hideDayProgress || p?.plainArt || p?.quietMarks
  return <HorizonScene rate={off ? 0 : rate} lights={off ? 0 : count} studio={studio} wide={wide} />
}

export function WinTitle({ count, animate }: { count: number; animate: boolean }) {
  const { reduced } = useTheme()
  return (
    <strong aria-live="polite" aria-atomic="true" className="win-title">
      {count === 1 ? (
        <span className={animate && !reduced ? 'win-pop' : ''}>השלמת פעילות אחת</span>
      ) : count ? (
        <>
          השלמת{' '}
          <b key={count} className={animate && !reduced ? 'win-pop' : ''}>
            {count}
          </b>{' '}
          פעילויות
        </>
      ) : (
        'היום שלך'
      )}
    </strong>
  )
}

export function WinTotals({ data }: { data: ReturnType<typeof achievements> }) {
  const { user } = useLife()
  const time = clock(data.ms)
  const rows = data.rows.filter((r) => r.ms > 0).sort((a, b) => b.ms - a.ms)
  return (
    <div className="win-totals">
      <div>
        <strong>{data.count}</strong>
        {data.count === 1 ? 'פעילות שהושלמה' : 'פעילויות שהושלמו'}
      </div>
      <div>
        <strong dir="ltr">
          {user.prefs?.preciseTotal || (data.ms < 60000 && data.ms > 0)
            ? time
            : time.slice(0, -3).replace(/^0(?=\d)/, '')}
        </strong>
        שעות פעילות
      </div>
      {rows.length > 0 && (
        <div className="win-strip" aria-hidden="true">
          {rows.map(({ a, ms }) => (
            <i key={a.id} style={{ flex: ms, background: tint(a) }} />
          ))}
        </div>
      )}
    </div>
  )
}

const cardIcons: Record<string, typeof Check> = {
  done: CircleCheck,
  pages: BookOpen,
  cups: Droplet,
  distance: Footprints,
  reps: Repeat,
  days: CalendarDays,
}

function Postcard({ days, week = false, details }: { days: string[]; week?: boolean; details: () => void }) {
  const { user, stats, plan, open, go, today } = useLife()
  const scoped = plan ? { ...user, activities: boardRows(user, plan) } : user
  const data = achievements(scoped, stats, days)
  const end = days[days.length - 1]
  const [saving, save] = useState(false)
  const [error, tell] = useState('')
  const art = useRef<HTMLDivElement>(null)
  const time = !!data.ms && !user.prefs?.hideDailyTotal
  const metrics = cardFigures(data, stats, days).filter((f) => f.value > 0)
  const main = metrics[0]
  const score = time ? compactTime(data.ms, user.prefs?.preciseTotal) : main ? String(main.value) : ''
  const caption = time
    ? 'זמן שהקדשתי לעצמי'
    : !main
      ? week
        ? 'השבוע שלי'
        : 'היום שלי'
      : main.kind !== 'done'
        ? main.label
        : data.count === 1
          ? 'פעילות שהשלמתי'
          : 'פעילויות שהשלמתי'
  const figures = time ? metrics : metrics.slice(1)
  const date = week ? rangeText(days[0], end, today) : fullDate(end)
  const best = momentHighlight(scoped, stats, days, today)
  const item = best?.a
  const record = item && stats.entry(item.id, end)
  const amount = record?.page?.match(/(\d+)\s*$/)?.[1]
  const rate =
    data.count / Math.max(1, data.count + days.reduce((v, d) => v + remaining(scoped, d).length, 0))
  async function download() {
    if (!art.current || saving) return
    save(true)
    tell('')
    try {
      await saveCard(art.current, (week ? 'week-' : 'day-') + days[0], date, score, caption, figures)
    } catch {
      tell('שמירת הגלויה נכשלה. אפשר לנסות שוב.')
    } finally {
      save(false)
    }
  }
  return (
    <div className="post-content">
      <div className="post-art" ref={art}>
        <div className="post-picture flow-scene">
          <WinScene count={data.count} rate={rate} wide={week} />
          <span>{date}</span>
          <strong dir="ltr" data-precise={score.length > 5}>
            {score}
          </strong>
          <b>{caption}</b>
        </div>
        {figures.length > 0 && (
          <div className="post-figures">
            {figures.map(({ kind, value, label }) => {
              const Icon = cardIcons[kind]
              return (
                <div key={kind} data-figure={kind}>
                  <Icon size={21} />
                  <b>{value}</b>
                  <small>{label}</small>
                </div>
              )
            })}
          </div>
        )}
      </div>
      {best && item && (
        <button
          className="post-best"
          onClick={() =>
            open(week ? { kind: 'history', id: item.id } : { kind: 'entry', id: item.id, day: end })
          }
        >
          <Badge item={item} />
          <span>
            <b>{best.text}</b>
            {!week && amount && (
              <small>
                {record?.book || item.name} · הגעת לעמוד {amount}
              </small>
            )}
          </span>
          <ChevronLeft size={16} />
        </button>
      )}
      <div className="post-links">
        <button onClick={details}>
          <CheckCheck size={18} />
          כל ההישגים
          <ChevronLeft size={15} />
        </button>
        <button
          onClick={() => {
            open(null)
            go('stats', week ? 'week' : 'day', end)
          }}
        >
          <ChartPie size={17} />
          {time ? 'חלוקת הזמן' : 'כל הנתונים'}
          <ChevronLeft size={15} />
        </button>
      </div>
      {time || main ? (
        <>
          <button className="primary" disabled={saving} onClick={download}>
            <Download size={18} />
            {saving ? 'מכין גלויה…' : 'שמירת הגלויה'}
          </button>
          <small role="status">{error || 'בגלויה נשמרים רק הנוף, התאריך והמספרים'}</small>
        </>
      ) : (
        <small>ההישג הראשון יופיע כאן</small>
      )}
      {!week && !user.prefs?.hideMoments && (
        <button className="post-week" onClick={() => open({ kind: 'moments', day: end })}>
          <CalendarDays size={17} />
          הרגעים שלי השבוע
          <ChevronLeft size={14} />
        </button>
      )}
    </div>
  )
}

function CardNav({
  day,
  week = false,
  change,
}: {
  day: string
  week?: boolean
  change: (d: string) => void
}) {
  const { today } = useLife()
  const delta = week ? 7 : 1
  return (
    <>
      <button
        className="icon"
        aria-label={week ? 'שבוע קודם' : 'יום קודם'}
        disabled={day <= '1900-01-07'}
        onClick={() => change(addDays(day, -delta))}
      >
        <ChevronRight size={18} />
      </button>
      <button
        className="icon"
        aria-label={week ? 'שבוע הבא' : 'יום הבא'}
        disabled={day >= (week ? weekStart(today) : today)}
        onClick={() => change(addDays(day, delta))}
      >
        <ChevronLeft size={18} />
      </button>
    </>
  )
}
export function DailyWins({ day }: { day: string }) {
  const { user, open, today } = useLife()
  const [full, expand] = useState(false)
  const cards = flowOn(user.prefs) && user.prefs?.dayCards && momentsOn(user.prefs) && day <= today
  if (glowOn(user.prefs) && (!cards || full)) return <StoryWindow day={day} />
  if (!cards || full) return <DailyDetails day={day} back={cards ? () => expand(false) : undefined} />
  return (
    <Dialog
      title="רגעי היום"
      close={() => open(null)}
      actions={<CardNav day={day} change={(d) => open({ kind: 'wins', day: d })} />}
    >
      <Postcard key={day} days={[day]} details={() => expand(true)} />
    </Dialog>
  )
}
function DailyDetails({ day, back }: { day: string; back?: () => void }) {
  const { user, open, stats, plan, go, today } = useLife()
  const activities = plan ? boardRows(user, plan) : user.activities
  const data = achievements({ ...user, activities }, stats, [day])
  const byTime = data.rows.filter((r) => r.ms).sort((a, b) => b.ms - a.ms)
  const logged = data.rows.filter((r) => r.times > 0)
  const duration = (ms: number) => (user.prefs?.preciseTotal ? clock(ms) : readableTime(ms))
  const entry = (id: string) => open({ kind: 'entry', id, day })
  const flow = flowOn(user.prefs) && !user.prefs?.plainDay
  const week = flow ? weekFacts({ ...user, activities }, stats, day, today) : null
  const showTime = !user.prefs?.hideDailyTotal
  const [details, expand] = useState(false)
  const read = data.rows.filter((r) => r.pages).sort((a, b) => b.pages - a.pages)[0]
  const title = day === today ? 'מה עשיתי היום' : 'סיכום היום'
  return (
    <Dialog title={title} close={back || (() => open(null))}>
      <div className="daily-wins" data-flow={flow || undefined}>
        {flow && week ? (
          <div className="flow-scene flow-recap">
            <WinScene count={data.count} rate={dayProgress({ ...user, activities }, stats, day).rate} />
            <span>{fullDate(day)}</span>
            <strong>{title}</strong>
            <span>
              {data.count === 1 ? 'השלמה אחת' : data.count + ' השלמות'}
              {showTime && data.ms > 0 && (
                <>
                  {' '}
                  · <bdi>{compactTime(data.ms, user.prefs?.preciseTotal)}</bdi> שעות
                </>
              )}
            </span>
          </div>
        ) : (
          <>
            <p className="win-stamp">{fullDate(day)}</p>
            <WinTotals data={data} />
          </>
        )}
        {flow && (
          <div className="flow-line">
            <h3>ההישגים שלי</h3>
            {byTime.length > 0 && (
              <button aria-expanded={details} onClick={() => expand(!details)}>
                פירוט זמן <ChevronLeft size={15} />
              </button>
            )}
          </div>
        )}
        {byTime.length > 0 && (!flow || details) && (
          <>
            <h3>במה השקעתי זמן</h3>
            {byTime.map(({ a, ms }) => (
              <button className="win-bar" key={a.id} onClick={() => entry(a.id)}>
                <strong>
                  <i style={{ background: tint(a) }} />
                  {a.name}
                </strong>
                <bdi>{duration(ms)}</bdi>
                <span>
                  <i style={{ background: tint(a), width: (100 * ms) / data.ms + '%' }} />
                </span>
              </button>
            ))}
          </>
        )}
        {logged.length > 0 && (
          <>
            {!flow && <h3>ההצלחות שלי</h3>}
            {(flow ? [...logged].sort((a, b) => b.ms - a.ms) : logged).map(({ a, ms }) => (
              <button className="win-fact" key={a.id} onClick={() => entry(a.id)}>
                {flow ? (
                  <Badge item={a} />
                ) : (
                  <i>
                    <Check size={16} strokeWidth={3} />
                  </i>
                )}
                <b>{a.name}</b>
                <small>
                  {flow && ms > 0 && showTime ? duration(ms) : entryFact(stats.entry(a.id, day), a.unit)}
                </small>
                {flow && <Check size={16} />}
              </button>
            ))}
          </>
        )}
        {!logged.length && !byTime.length && <p className="win-stamp">כל סימון ומדידה יופיעו כאן</p>}
        {flow && read && (
          <button className="flow-insight" onClick={() => entry(read.a.id)}>
            <BookOpen size={18} />
            <span>
              {read.pages === 1 ? 'עמוד אחד' : read.pages + ' עמודים'} מתוך ״
              {stats.entry(read.a.id, day).book || read.a.name}״
            </span>
            <ChevronLeft size={16} />
          </button>
        )}
        {flow && week && !user.prefs?.hideMoments && (
          <>
            <div className="flow-line">
              <h3>השבוע שלי</h3>
              <button onClick={() => open({ kind: 'moments', day })}>
                {week.count === 1 ? 'השלמה אחת' : week.count + ' השלמות'} <ChevronLeft size={15} />
              </button>
            </div>
            <div className="moment-days recap-days">
              {shortDays.map((label, i) => (
                <button
                  key={label}
                  disabled={!week.days[i]}
                  aria-pressed={week.days[i] === day}
                  aria-label={
                    week.days[i] ? fullDate(week.days[i]) + ' · ' + week.bars[i] + ' השלמות' : label
                  }
                  onClick={() => open({ kind: 'wins', day: week.days[i] })}
                >
                  <b>{week.bars[i] || ''}</b>
                  <i style={{ height: ((week.bars[i] || 0) / Math.max(1, week.peak)) * 38 + 2 }} />
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="win-links">
          {!user.prefs?.hideMoments && (
            <button onClick={() => open({ kind: 'moments', day })}>
              <CalendarDays size={17} />
              הרגעים שלי השבוע
            </button>
          )}
          <button
            onClick={() => {
              open(null)
              go('stats', 'day', day)
            }}
          >
            <BarChart3 size={17} />
            כל הנתונים
          </button>
        </div>
      </div>
    </Dialog>
  )
}

export function WeekMoments({ day }: { day: string }) {
  const { user, stats, open, today, plan } = useLife()
  const { wallpaper, intensity, reduced } = useTheme()
  const [start, setStart] = useState(() => weekStart(day > today ? today : day))
  const [full, expand] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, tell] = useState('')
  const art = useRef<HTMLDivElement>(null)
  const data = useMemo(
    () => weekFacts(plan ? { ...user, activities: boardRows(user, plan) } : user, stats, start, today),
    [user, stats, start, today, plan],
  )
  const { days, ms, count, bars, peak, prior } = data
  const span = rangeText(start, days[days.length - 1], today)
  const duration = (n: number) => (user.prefs?.preciseTotal ? clock(n) : readableTime(n))
  const timed = data.rows.filter((r) => r.ms).sort((a, b) => b.ms - a.ms)[0]
  const repeated = data.rows
    .filter((r) => r.times > 0 && r.a.id !== timed?.a.id)
    .sort((a, b) => b.times - a.times)[0]
  const facts = [
    ...(count
      ? [{ icon: Check, text: count === 1 ? 'השלמת פעילות אחת' : 'השלמת ' + count + ' פעילויות' }]
      : []),
    ...(ms ? [{ icon: Timer, text: 'זמן פעילות · ' + duration(ms) }] : []),
    ...(data.pages
      ? [{ icon: BookOpen, text: data.pages === 1 ? 'קראת עמוד אחד' : 'קראת ' + data.pages + ' עמודים' }]
      : []),
    ...(timed ? [{ icon: Timer, text: timed.a.name + ' · ' + duration(timed.ms) }] : []),
    ...(repeated
      ? [
          {
            icon: CalendarDays,
            text: repeated.a.name + ' · ' + (repeated.times === 1 ? 'פעם אחת' : repeated.times + ' פעמים'),
          },
        ]
      : []),
    ...(data.record
      ? [{ icon: Trophy, text: 'שיא יומי חדש · ' + peak + ' השלמות' }]
      : prior.count > 0 && count > prior.count
        ? [
            {
              icon: Trophy,
              text:
                (count - prior.count === 1 ? 'השלמה אחת' : count - prior.count + ' השלמות') +
                ' יותר מבאותם ימים בשבוע שעבר',
            },
          ]
        : []),
  ]
  async function save() {
    if (!art.current || saving) return
    setSaving(true)
    tell('')
    try {
      await saveMoments(
        art.current,
        facts.map((f) => f.text),
        span,
        start,
      )
    } catch {
      tell('שמירת התמונה נכשלה. אפשר לנסות שוב.')
    } finally {
      setSaving(false)
    }
  }
  const cards = flowOn(user.prefs) && user.prefs?.dayCards && !user.prefs.hideDayProgress
  if (cards && !full)
    return (
      <Dialog
        title="רגעי השבוע"
        close={() => open(null)}
        actions={<CardNav week day={start} change={setStart} />}
      >
        <Postcard key={start} days={days} week details={() => expand(true)} />
        <div className="post-days">
          {shortDays.map((label, i) => (
            <button key={label} disabled={!days[i]} onClick={() => open({ kind: 'wins', day: days[i] })}>
              {label}
              <b>{bars[i] ?? ''}</b>
            </button>
          ))}
        </div>
      </Dialog>
    )
  if (glowOn(user.prefs))
    return (
      <Dialog title="הרגעים שלי" close={() => (cards ? expand(false) : open(null))}>
        <WeekStory day={start} />
      </Dialog>
    )
  return (
    <Dialog title="הרגעים שלי השבוע" close={() => (cards ? expand(false) : open(null))}>
      <div className="moments">
        <div className="summary-nav">
          <button
            className="icon"
            disabled={saving}
            aria-label="שבוע קודם"
            onClick={() => setStart(addDays(start, -7))}
          >
            <ChevronRight />
          </button>
          <strong>{span}</strong>
          <button
            className="icon"
            disabled={saving || start >= weekStart(today)}
            aria-label="שבוע הבא"
            onClick={() => setStart(addDays(start, 7))}
          >
            <ChevronLeft />
          </button>
        </div>
        <div ref={art} className="moment-art" key={start} data-still={reduced}>
          {wallpaper !== 'none' && intensity > 0 && (
            <div className="moment-scene">
              {flowOn(user.prefs) ? (
                <WinScene count={count} rate={data.rate} />
              ) : (
                <HorizonScene studio rate={user.prefs?.plainArt ? 0 : data.rate} />
              )}
            </div>
          )}
          {facts.map(({ icon: Icon, text }, i) => (
            <div className="moment-fact" key={i} style={{ animationDelay: i * 65 + 'ms' }}>
              <Icon size={19} />
              {text}
            </div>
          ))}
        </div>
        <div className="moment-days">
          {shortDays.map((d, i) => (
            <button key={d} disabled={i >= days.length} onClick={() => open({ kind: 'wins', day: days[i] })}>
              <b>{bars[i] ?? '·'}</b>
              <i style={{ height: ((bars[i] || 0) / Math.max(1, peak)) * 34 + 3 }} />
              {d}
            </button>
          ))}
        </div>
        {facts.length > 0 ? (
          <>
            <button className="primary" disabled={saving} onClick={save}>
              <Download size={17} />
              {saving ? 'מכין תמונה…' : 'שמירת תמונה'}
            </button>
            <small role="status">{error || 'התמונה כוללת את ההישגים המוצגים כאן, ללא הערות אישיות.'}</small>
          </>
        ) : (
          <small>כאן יופיעו ההישגים שיתועדו השבוע</small>
        )}
        <button className="text-btn" onClick={() => open({ kind: 'review', day: days[days.length - 1] })}>
          דוח הפעילויות המלא <ChevronLeft size={15} />
        </button>
      </div>
    </Dialog>
  )
}
