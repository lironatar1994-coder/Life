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
} from 'lucide-react'
import {
  addDays,
  boardRows,
  clock,
  horizonOn,
  flowOn,
  shortDays,
  weekStart,
  type Preferences,
} from '../model.ts'
import { useLife, Dialog, fullDate, readableTime, shortDate, Badge } from './common'
import { useTheme } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { achievements, entryFact, weekFacts, tint } from './achievementData'
import { saveMoments } from './summaryImage'
import { dayProgress } from './horizon'

export const momentsOn = (p?: Preferences) => horizonOn(p) && !p?.plainDay && !p?.hideDayProgress && !p?.bare

export function compactTime(ms: number, precise?: boolean) {
  return precise || (ms > 0 && ms < 60000)
    ? clock(ms)
    : clock(ms)
        .slice(0, -3)
        .replace(/^0(?=\d)/, '')
}

export function WinScene({ count, rate, studio = true }: { count: number; rate: number; studio?: boolean }) {
  const { user } = useLife()
  const { wallpaper, intensity, wallBottom } = useTheme()
  const p = user.prefs
  if (!intensity || wallpaper === 'none' || (wallBottom && !studio)) return null
  const off = p?.hideDayProgress || p?.plainArt || p?.quietMarks
  return <HorizonScene rate={off ? 0 : rate} lights={off ? 0 : count} studio={studio} />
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

export function DailyWins({ day }: { day: string }) {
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
    <Dialog title={title} close={() => open(null)}>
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
  const [saving, setSaving] = useState(false)
  const [error, tell] = useState('')
  const art = useRef<HTMLDivElement>(null)
  const data = useMemo(
    () => weekFacts(plan ? { ...user, activities: boardRows(user, plan) } : user, stats, start, today),
    [user, stats, start, today, plan],
  )
  const { days, ms, count, bars, peak, prior } = data
  const span = shortDate(start) + ' – ' + shortDate(days[days.length - 1])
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
  return (
    <Dialog title="הרגעים שלי השבוע" close={() => open(null)}>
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
