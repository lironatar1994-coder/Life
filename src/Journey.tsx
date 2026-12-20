import { useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  Award,
  Check,
  ChevronLeft,
  ChevronDown,
  Flame,
  Snowflake,
  Map,
  Lock,
  Star,
  Sun,
  Target,
  Sparkles,
  Settings2,
  Trophy,
  CalendarDays,
} from 'lucide-react'
import {
  type PlanKey,
  type Life,
  addDays,
  weekStart,
  boardRows,
  blank,
  tableName,
  tableWorld,
  timed,
  counted,
  repetitions,
  remaining,
  templates,
} from '../model.ts'
import { Dialog, useLife, Badge, shortDate } from './common'
import { WorldArt, worlds } from './PlanWorld'
import {
  activeBusy,
  enabled,
  score,
  gameOn,
  modes,
  flags,
  type Mode,
  type Flag,
  weekProgress,
  dayProgress,
  streakInfo,
  dailyPick,
  lightGoal,
  lightDone,
  miniValue,
  rewards,
  challenges,
  trailScore,
  suggestion,
  type Trail,
} from './quests'
import { ToolPicker } from './Tools'
import { WeeklyGame } from './WeeklyGame'
import './Journey.css'

function useScope() {
  const { user, plan } = useLife()
  return plan ? { ...user, activities: boardRows(user, plan) } : user
}
const titles: Record<string, string> = {
  motivation: 'מוטיבציה ומשחקיות',
  journey: 'המסע שלי',
  busyDay: 'יום עמוס',
  rewards: 'אוסף הפרסים',
  weeklyGame: 'השבוע שלי',
  challenges: 'אתגרי התמדה',
}
export function JourneyDialog({ screen }: { screen: string }) {
  const { open } = useLife()
  return (
    <Dialog title={titles[screen]} close={() => open(null)}>
      <div className="journey-content">
        {screen === 'motivation' ? (
          <Options />
        ) : screen === 'rewards' ? (
          <Rewards />
        ) : screen === 'challenges' ? (
          <Challenges />
        ) : screen === 'busyDay' ? (
          <BusyDay />
        ) : screen === 'weeklyGame' ? (
          <WeeklyGame />
        ) : (
          <Dashboard />
        )}
      </div>
    </Dialog>
  )
}
function Route({
  to,
  label,
}: {
  to: 'journey' | 'motivation' | 'rewards' | 'weeklyGame' | 'challenges' | 'busyDay'
  label?: string
}) {
  const { open } = useLife()
  const Icon = {
    journey: Map,
    motivation: Settings2,
    rewards: Award,
    weeklyGame: CalendarDays,
    challenges: Trophy,
    busyDay: Sun,
  }[to]
  return (
    <button className="quest-link" onClick={() => open({ kind: to })}>
      <Icon size={18} />
      <span>{label || titles[to]}</span>
      <ChevronLeft size={16} />
    </button>
  )
}
function Options() {
  const { user, act, busy, open } = useLife()
  const mode = user.journey?.mode || 'clean'
  const descriptions = {
    clean: 'המעקב הרגיל ללא תוספות.',
    soft: 'משוב עדין ורצפים אישיים.',
    game: 'עולם חי, רמות, יעדים, אתגרים ופרסים. הכלי הראשי נשאר לבחירתך.',
    custom: 'רק מה שנוח לך לראות.',
  }
  const choose = (key: string, val: string) => act({ op: 'game', key, val })
  return (
    <>
      <div className="game-modes">
        {(Object.keys(modes) as Mode[]).map((k) => (
          <button key={k} disabled={busy} aria-pressed={mode === k} onClick={() => choose('mode', k)}>
            {modes[k]}
          </button>
        ))}
      </div>
      <p>{descriptions[mode]}</p>
      {mode !== 'clean' && <Route to="journey" />}
      {mode !== 'clean' && (
        <details className="adv" open={mode === 'custom' || undefined}>
          <summary>בחירה אישית</summary>
          {(Object.keys(flags) as Flag[]).map((k) => (
            <label key={k} className="tick">
              {flags[k]}
              <input
                type="checkbox"
                disabled={busy}
                checked={enabled(user, k)}
                onChange={() => choose('toggle', k)}
              />
            </label>
          ))}
          <p>שינוי מתג מעביר למצב אישי. כיבוי המשימה היומית מחזיר את הכלי הקודם.</p>
        </details>
      )}
      <Route to="challenges" />
      <button className="text-btn center" onClick={() => open({ kind: 'feedback' })}>
        צליל, רטט ותנועה
      </button>
      <p>הנקודות מחושבות מהיומן שלך. אפשר לחזור למצב נקי בכל עת בלי לאבד נתונים.</p>
    </>
  )
}
// All components in one render share the same immutable diary snapshot.
const cache = new WeakMap<
  Life['log'],
  {
    today: string
    activities: Life['activities']
    journey: Life['journey']
    features: Life['features']
    rests: Life['rests']
    value: ReturnType<typeof score>
  }
>()
function points(u: Life, today: string) {
  const prev = cache.get(u.log)
  const { activities, journey, features, rests } = u
  if (
    prev &&
    prev.today === today &&
    prev.activities === activities &&
    prev.journey === journey &&
    prev.features === features &&
    prev.rests === rests
  )
    return prev.value
  const value = score(u, today)
  cache.set(u.log, { today, activities, journey, features, rests, value })
  return value
}
function equipped(u: Life, today: string) {
  if (!enabled(u, 'prizes') || !u.journey?.wear?.length) return []
  const level = points(u, today).level
  return u.journey.wear.filter((k) => rewards.some(([id, , , min]) => id === k && level >= min))
}
export function playClasses(u: Life, today: string) {
  return [gameOn(u) ? 'playing' : '', ...equipped(u, today).map((k) => 'wear-' + k)].join(' ')
}
const stageWords = ['יציאה לדרך', 'צעד ראשון', 'צוברים קצב', 'באמצע הדרך', 'קרוב ליעד', 'שבוע מושלם']
function WakingWorld({ name, rate, large = false }: { name: PlanKey; rate: number; large?: boolean }) {
  const n = rate === 100 ? 5 : rate ? Math.min(4, 1 + Math.floor(rate / 25)) : 0
  const dawn = name === 'morning' || name === 'general',
    city = name === 'learning' || name === 'focus',
    village = name === 'home',
    book = name === 'reading'
  return (
    <div
      className={'living-world world-' + name + (large ? ' big-world' : '')}
      style={{ '--phase': rate / 100 } as CSSProperties}
      aria-hidden="true"
    >
      <WorldArt name={name} sunrise={dawn ? 13 - 5 * n : 0} />
      <svg className="world-overlay" viewBox="0 0 240 96" preserveAspectRatio="none">
        <g className="aurora-art" fill="none">
          {Array.from({ length: 9 }, (_, j) => (
            <path
              key={j}
              d={`M-5 ${12 + j * 3} Q55 -15 100 ${35 + j * 2}T250 ${12 + j}`}
              stroke={j % 2 ? '#82fff5' : '#a5ff7d'}
              strokeOpacity={0.74 - j * 0.075}
              strokeWidth="3"
            />
          ))}
        </g>
        <g className="island-art">
          <path d="M0 65H240V96H0" fill="#174674" />
          <path d="M103 83Q140 60 215 83Z" fill="#edb76c" />
          <path d="M142 76Q156 47 149 35" fill="none" stroke="#352547" strokeWidth="5" />
          <path
            d="M149 35Q125 17 120 43Q131 33 149 35Q119 36 129 55Q140 39 149 35Q168 39 173 55Q178 32 149 35Q170 31 180 38Q170 16 149 35Q152 12 134 13Z"
            fill="#242249"
          />
        </g>
        {(city || village) &&
          Array.from({ length: n * 2 }, (_, i) => {
            const h = city ? 10 + ((i * 17) % 31) : 14
            return (
              <g key={i} transform={`translate(${14 + i * 21} ${78 - h})`}>
                <rect width="17" height={h} fill="#272955" />
                {village && <path d="M-2 0l10-9L19 0Z" fill="#e98755" />}
                {Array.from({ length: Math.floor(h / 7) }, (_, j) => (
                  <path key={j} fill="#ffd863" d={`M3 ${j * 7 + 3}h4v3H3ZM10 ${j * 7 + 3}h4v3h-4Z`} />
                ))}
              </g>
            )
          })}
        {book && (
          <g>
            <rect x="8" y="74" width="224" height="4" fill="#ffbc6b" />
            {Array.from({ length: n * 5 }, (_, i) => (
              <rect
                key={i}
                rx="1"
                x={10 + i * 9}
                y={74 - 13 - ((i * 13) % 14)}
                width="7"
                height={13 + ((i * 13) % 14)}
                fill={['#ffbe54', '#ffcbd8', '#ae99ff', '#76cdff'][i % 4]}
              />
            ))}
          </g>
        )}
        {name === 'fitness' && (
          <g>
            <path
              d="M8 81L46 66 89 70 134 43 164 44 202 19"
              stroke="#ffea8a"
              strokeWidth="2"
              fill="none"
              strokeDasharray="4 3"
            />
            <g transform={`translate(${[8, 46, 89, 134, 164, 202][n]} ${[81, 66, 70, 43, 44, 19][n]})`}>
              <path d="M0 0v-17h13l-5 5 5 4H0" fill="#ffb335" stroke="#fff2cb" strokeWidth="2" />
              <circle r="4" fill="white" />
            </g>
          </g>
        )}
        {Array.from({ length: n * 5 }, (_, i) => (
          <circle
            key={i}
            r={i % 2 ? 1.7 : 1.1}
            cx={9 + ((i * 53) % 221)}
            cy={name === 'prayer' ? 47 + ((i * 11) % 18) : 7 + ((i * 17) % 38)}
            fill="#fff5b7"
          />
        ))}
      </svg>
    </div>
  )
}
export function ScoreBadge() {
  const { user, today } = useLife()
  const s = points(user, today)
  return (
    <span
      className="xp-avatar"
      aria-label={'רמה ' + s.level}
      style={{ '--xp': (s.xp % 100) + '%' } as CSSProperties}
    >
      <b>{s.level}</b>
    </span>
  )
}
export function TravelBar() {
  const { user, open, plan, today } = useLife()
  const u = useScope()
  if (
    !gameOn(user) ||
    (user.journey?.mode === 'custom' && !user.journey.options?.some((k) => k !== 'fx' && k !== 'mission'))
  )
    return null
  const streak = enabled(user, 'streaks') && !enabled(user, 'world') ? points(user, today).streak : 0
  const w = weekProgress(u, today)
  const theme = plan ? tableWorld(user, plan) : 'general'
  const level = enabled(user, 'levels')
  const world = enabled(user, 'world')
  const urgent = activeBusy(user, today)
  const hasWeek = enabled(user, 'summary') && Object.keys(user.log).some((k) => k < weekStart(today))
  const streaks = enabled(user, 'streaks')
  const main = world ? (plan ? tableName(user, plan) : templates[theme]) : streaks ? 'רצף אישי' : 'המסע שלי'
  const extra = streaks ? streak + ' ימי פעילות' : hasWeek ? 'סיכום שבועי' : w.done + ' מתוך ' + w.goal
  return (
    <div
      className={'travel-bar' + (world ? ' with-world' : '')}
      style={{ '--realm': worlds[theme].sky[5] } as CSSProperties}
    >
      <button aria-label="המסע שלי" className="world-open" onClick={() => open({ kind: 'journey' })}>
        {world && <WakingWorld name={theme} rate={w.rate} />}
        {level ? <ScoreBadge /> : streaks ? <Flame size={21} /> : <Sparkles size={20} />}
        <span className="world-line">
          <strong>{main}</strong>
          <small>{world ? w.rate + '% השבוע' : extra}</small>
        </span>
        {world && (
          <span className="route-meter">
            <i style={{ width: w.rate + '%' }} />
          </span>
        )}
      </button>
      {hasWeek && [weekStart(today), addDays(weekStart(today), 6)].includes(today) && (
        <button
          className="busy-chip week-link"
          aria-label="סיכום שבועי אישי"
          onClick={() => open({ kind: 'weeklyGame' })}
        >
          <CalendarDays size={17} />
        </button>
      )}
      {enabled(user, 'lightDay') && (
        <button
          className="busy-chip"
          aria-pressed={urgent}
          aria-label="יום עמוס"
          onClick={() => open({ kind: 'busyDay' })}
        >
          <Sun size={16} />
          יום עמוס
        </button>
      )}
    </div>
  )
}
export type Gain = { n: number; label: string; x: number; y: number; time: number }
export function celebrate(before: Life, after: Life, day: string, pos?: DOMRect): Gain | null {
  if (
    !enabled(after, 'fx') ||
    after.prefs?.motion === 'reduce' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return null
  const now = points(after, day),
    prev = points(before, day)
  const n = now.xp - prev.xp
  if (n <= 0) return null
  const perfect = weekProgress(after, day).perfect && !weekProgress(before, day).perfect
  const daily = dayProgress(after, day).perfect && !dayProgress(before, day).perfect
  const label = perfect
    ? 'שבוע מושלם!'
    : daily
      ? 'כל המשימות להיום הושלמו!'
      : enabled(after, 'trails') && now.wins.length > prev.wins.length
        ? 'האתגר הושלם!'
        : enabled(after, 'levels') && now.level > prev.level
          ? 'עלית רמה!'
          : ''
  return {
    n: enabled(after, 'levels') ? n : 0,
    label,
    x: pos ? pos.x + pos.width / 2 : innerWidth / 2,
    y: pos ? pos.y + pos.height / 2 : innerHeight * 0.6,
    time: Date.now(),
  }
}
export function GainFX({ gain }: { gain: Gain }) {
  const bar = document.querySelector('.route-meter,.xp-avatar,.world-open')?.getBoundingClientRect()
  const left = Math.min(innerWidth - 46, Math.max(gain.x, 46)),
    top = Math.min(innerHeight - 25, Math.max(gain.y, 66))
  const toX = (bar && bar.top > 0 ? bar.x + bar.width / 2 : innerWidth / 2) - left,
    toY = (bar && bar.top > 0 ? bar.y + bar.height / 2 : 40) - top
  return (
    <div
      className={'gain-fx' + (gain.label ? ' victorious' : '')}
      style={{ left, top, '--gx': toX + 'px', '--gy': toY + 'px' } as CSSProperties}
      aria-hidden="true"
    >
      {!!gain.n && <b dir="ltr">+{gain.n} XP</b>}
      {Array.from({ length: gain.label ? 18 : 6 }, (_, i) => (
        <i key={i} style={{ '--turn': i * 137 + 'deg', '--lag': i * 17 + 'ms' } as CSSProperties} />
      ))}
      {gain.label && (
        <strong>
          <Trophy size={19} />
          {gain.label}
        </strong>
      )}
    </div>
  )
}
function Dashboard() {
  const { user, plan, today, open, busy, act } = useLife()
  const u = useScope(),
    s = points(user, today),
    w = weekProgress(u, today)
  const theme = plan ? tableWorld(user, plan) : 'general'
  const rank = w.perfect ? 5 : w.rate ? Math.min(4, 1 + Math.floor(w.rate / 25)) : 0
  const g = user.journey
  const freeze = (day: string) => act({ op: 'game', key: 'freeze', val: day })
  const yesterday = addDays(today, -1)
  return (
    <>
      {enabled(user, 'world') && (
        <div className="quest-land">
          <WakingWorld large name={theme} rate={w.rate} />
          <strong>
            {plan ? tableName(user, plan) : 'השבוע שלי'} · {stageWords[rank]}
          </strong>
          <div className="landmarks">
            {[0, 1, 25, 50, 75, 100].map((m) => (
              <i key={m} className={w.rate >= m ? 'lit' : ''}>
                {w.rate >= m ? <Star size={14} fill="currentColor" /> : <Lock size={12} />}
              </i>
            ))}
          </div>
        </div>
      )}
      {enabled(user, 'levels') && (
        <section className="rank-line">
          <ScoreBadge />
          <div>
            <strong>
              {s.title} · רמה {s.level}
            </strong>
            <p>
              <bdi>{s.xp} XP</bdi> · עוד {100 - (s.xp % 100)} לרמה הבאה
            </p>
          </div>
        </section>
      )}
      <p>
        השבוע הושלמו {w.done} מתוך {w.goal} יעדים{w.perfect ? ' · שבוע מושלם!' : ''}
      </p>
      {enabled(user, 'levels') && (
        <details className="adv">
          <summary>איך צוברים נקודות?</summary>
          <p>
            10 נקודות להשלמה או 3 על ביצוע חלקי. יום נוסף ברצף מזכה ב־5 נקודות, חזרה אחרי הפסקה ב־10, יום מלא
            ב־15, שבוע מלא ב־35 ואתגר מלא ב־100. כל פעילות נספרת פעם אחת ביום, גם כשהיא משותפת לטבלאות.
          </p>
        </details>
      )}
      {enabled(user, 'summary') && <Route to="weeklyGame" label="סיכום שבועי אישי" />}
      {enabled(user, 'advice') && <Advice />}
      {enabled(user, 'streaks') && (
        <details className="adv" open>
          <summary>רצפים ושיאים</summary>
          {u.activities
            .filter((a) => !a.archived)
            .map((a) => {
              const r = streakInfo(u, a, today)
              return (
                <div className="run-row" key={a.id}>
                  <Badge item={a} />
                  <strong>{a.name}</strong>
                  <span>
                    {r.current === 1
                      ? r.weekly
                        ? 'שבוע אחד'
                        : 'יום אחד'
                      : r.current + (r.weekly ? ' שבועות' : ' ימים')}
                  </span>
                  <small>שיא {r.best}</small>
                </div>
              )
            })}
          <p>ימי מנוחה לא שוברים רצף. אפשר להקפיא יום אחד בשבוע לשמירת הרצף האישי בלי להוסיף ביצוע.</p>
          <div className="freeze-options">
            {[today, yesterday].map((d) => (
              <button
                key={d}
                aria-pressed={!!g?.frozen?.includes(d)}
                onClick={() => freeze(d)}
                disabled={busy}
              >
                <Snowflake size={15} />
                {g?.frozen?.includes(d) ? 'ביטול הקפאה' : 'הקפאה'} · {d === today ? 'היום' : 'אתמול'}
              </button>
            ))}
          </div>
        </details>
      )}
      {enabled(user, 'lightDay') && <Route to="busyDay" />}
      {enabled(user, 'trails') && <Route to="challenges" />}
      {enabled(user, 'prizes') && <Route to="rewards" />}
      {!enabled(user, 'mission') && (
        <button className="quest-link" onClick={() => open({ kind: 'motivation' })}>
          <Target size={18} />
          בחירת משימה יומית והעדפות
          <ChevronLeft size={16} />
        </button>
      )}
      {enabled(user, 'mission') && <Route to="motivation" />}
    </>
  )
}
export function Advice() {
  const { user, act, busy, today } = useLife()
  const s = suggestion(user, today)
  if (!s || !enabled(user, 'advice')) return null
  return (
    <section className="advice">
      <strong>קצב שמתאים לך</strong>
      <p>
        בשבוע שעבר הושלמו {s.done} מתוך {s.goal} ימי ״{s.a.name}״. אפשר לקבוע יעד גמיש של {s.target} ימים
        מהשבוע הבא.
      </p>
      <button
        className="text-btn"
        disabled={busy}
        onClick={() => act({ op: 'game', key: 'advice', id: s.a.id, val: s.target }, 'היעד לשבוע הבא נשמר')}
      >
        אישור יעד שבועי גמיש
      </button>
    </section>
  )
}
export function Mission() {
  const { today, user, play, open, act, busy } = useLife()
  const u = useScope(),
    a = dailyPick(u, today)
  const current = a ? user.log[today]?.[a.id] || blank : blank
  const needed =
    a?.timeGoal?.period === 'day' ? Math.max(0, a.timeGoal.minutes - Math.floor(current.ms / 60000)) : 0
  const nudge =
    a && counted(a)
      ? 'עוד ' + Math.max(0, (a.goal || 1) - repetitions(current)) + ' ' + (a.unit || 'פעמים') + ' ליעד'
      : needed
        ? 'עוד ' + needed + ' דקות ליעד היומי'
        : a && timed(a)
          ? 'אפשר להתחיל בחמש דקות'
          : 'צעד אחד לסיום המשימה'
  return (
    <section className="panel mission-panel">
      {enabled(user, 'mission') ? (
        <button className="mission-title" onClick={() => open({ kind: 'motivation' })}>
          <Target size={18} />
          משימה יומית
          <ChevronDown size={15} />
        </button>
      ) : (
        <ToolPicker tool="mission" />
      )}
      <div>
        <strong>{a?.name || (dayProgress(u, today).perfect ? 'כל הכבוד, סיימת להיום!' : 'היום פנוי')}</strong>
        <p>{a ? nudge : 'אפשר להמשיך מחר בקצב שלך.'}</p>
      </div>
      {a && (
        <button
          className="primary"
          disabled={busy}
          onClick={() =>
            counted(a)
              ? open({ kind: 'instant', action: 'amount', id: a.id, day: today })
              : timed(a)
                ? play(a.id)
                : act({ op: 'tick', id: a.id, day: today, done: true }, a.name + ' · הושלם')
          }
        >
          {counted(a) ? 'לפעילות' : timed(a) ? 'התחלת מדידה' : 'סימון ביצוע'}
          <ArrowLeft size={16} />
        </button>
      )}
    </section>
  )
}
function BusyDay() {
  const { user, today, act, busy, open } = useLife()
  const u = useScope()
  const active = activeBusy(user, today)
  const left = remaining(u, today)
  const can = enabled(user, 'lightDay')
  return (
    <>
      <p>
        יעדים קצרים להיום בלבד. אפשר לרשום את מה שעשית בפועל. זמן וכמות חלקיים נשמרים ביומן והיעד הרגיל נשאר
        בתוקף.
      </p>
      {!can ? (
        <Route to="motivation" label="הפעלת יום עמוס במצב אישי" />
      ) : (
        <button
          disabled={busy}
          className={active ? 'secondary' : 'primary'}
          onClick={() => act({ op: 'game', key: 'busy' })}
        >
          <Sun size={17} />
          {active ? 'חזרה ליום רגיל' : 'הפעלת יום עמוס'}
        </button>
      )}
      {left.map((a) => {
        const goal = lightGoal(a),
          e = u.log[today]?.[a.id] || blank,
          ok = lightDone(a, e),
          target = goal.kind === 'check' ? 'סימון' : goal.amount + ' ' + goal.unit
        return (
          <div className="short-goal" key={a.id}>
            <Badge item={a} />
            <div>
              <strong>{a.name}</strong>
              <p>
                {goal.full > 1 ? 'רגיל ' + goal.full + ' · ' : ''}היום{' '}
                {goal.amount === 1 && goal.kind === 'count' ? 'פעם אחת' : target}
              </p>
              {ok && (
                <small>
                  יעד קצר הושג · {miniValue(a, e)} {goal.unit}
                </small>
              )}
            </div>
            <button
              aria-label={'רישום יעד קצר · ' + a.name}
              className="text-btn"
              disabled={
                busy || !active || ok || !![user.timer, ...(user.others || [])].some((t) => t?.id === a.id)
              }
              onClick={() => act({ op: 'game', key: 'mini', id: a.id }, 'הביצוע נשמר')}
            >
              {ok ? <Check /> : goal.kind === 'check' ? 'בוצע' : 'רישום ' + goal.amount}
            </button>
            <button
              className="icon"
              aria-label={'פרטי ביצוע · ' + a.name}
              onClick={() => open({ kind: 'entry', id: a.id, day: today })}
            >
              <ChevronLeft />
            </button>
          </div>
        )
      })}
      {!left.length && <p>אין עוד פעילויות מתוכננות להיום.</p>}
    </>
  )
}
function Rewards() {
  const { user, act, busy, today } = useLife()
  const s = points(user, today),
    wear = equipped(user, today)
  const badges = [
    ['צעד ראשון', s.xp > 0],
    ['שלושה ברצף', s.best >= 3],
    ['חזרתי לקצב', s.comebacks > 0],
    ['שבוע מושלם', s.perfectWeeks > 0],
    ['אתגר מלא', s.wins.length > 0],
  ] as const
  return (
    <>
      <div className="rank-line">
        <ScoreBadge />
        <strong>{s.title}</strong>
        <bdi>{s.xp} XP</bdi>
      </div>
      {!enabled(user, 'prizes') && <Route to="motivation" label="הפעלת פרסים במצב אישי" />}
      <div className="medal-wall">
        {badges.map(([name, got]) => (
          <span key={name} className={got ? 'achieved' : ''}>
            {got ? <Award /> : <Lock />}
            {name}
          </span>
        ))}
      </div>
      {s.wins.length > 0 && (
        <div className="earned-trails">
          {s.wins.map((t) => (
            <span key={t.start + t.kind}>
              <Trophy size={16} />
              {challenges[t.kind][0]} · {shortDate(t.start)}
            </span>
          ))}
        </div>
      )}
      <h3>עיצובים לבחירה</h3>
      <div className="prize-grid">
        {rewards.map(([key, name, slot, level]) => {
          const owned = s.level >= level,
            on = wear.includes(key)
          return (
            <button
              key={key}
              disabled={busy || !owned || !enabled(user, 'prizes')}
              aria-pressed={on}
              aria-label={name}
              onClick={() => act({ op: 'game', key: 'wear', val: key })}
            >
              <div className={'sample sample-' + key}>
                {key === 'island' || key === 'aurora' ? (
                  <div className={'wear-' + key}>
                    <WakingWorld name={key === 'island' ? 'general' : 'night'} rate={75} />
                  </div>
                ) : (
                  <WorldArt
                    name={
                      key === 'dunes' || key === 'amber'
                        ? 'morning'
                        : key === 'fireworks' || key === 'violet'
                          ? 'creative'
                          : key === 'ring'
                            ? 'fitness'
                            : 'night'
                    }
                  />
                )}
                <i aria-hidden="true">
                  {
                    {
                      ring: 'ל',
                      crown: '♛',
                      stamp: '★',
                      fireworks: '✦',
                      sky: '00:00',
                      dunes: '00:00',
                      amber: '✓',
                      violet: '✓',
                      island: '',
                      aurora: '',
                    }[key]
                  }
                </i>
                {!owned ? <Lock size={17} /> : on ? <Check size={18} /> : <Star size={18} />}
              </div>
              <strong>{name}</strong>
              <small>
                {slot} · {on ? 'פעיל' : owned ? 'זמין' : 'רמה ' + level}
              </small>
            </button>
          )
        })}
      </div>
    </>
  )
}
function TrailMap({ trail }: { trail: Trail }) {
  const { user, today, open, busy, act, play } = useLife()
  const t = trailScore(user, trail, today)
  const a = user.activities.find((a) => a.id === trail.id)
  const [ask, confirm] = useState(false)
  const [title] = challenges[trail.kind]
  return (
    <section className="trail">
      <div className="trail-title">
        <strong>{title}</strong>
        <bdi>
          {t.count} / {t.total}
        </bdi>
      </div>
      <p>
        {a?.name} · {shortDate(trail.start)} – {shortDate(t.days.at(-1)!)}
      </p>
      <div className="trail-map">
        {t.days.map((d, i) => (
          <span
            key={d}
            className={(t.marks[i] ? ' hit' : '') + (today === d ? ' here' : '')}
            title={shortDate(d)}
          >
            {t.marks[i] ? (
              <Check size={13} />
            ) : i === t.total - 1 || (i + 1) % 7 === 0 ? (
              <Star size={14} />
            ) : (
              i + 1
            )}
          </span>
        ))}
      </div>
      {t.complete ? (
        <strong className="achieved">
          <Trophy />
          האתגר הושלם · 100 נקודות
        </strong>
      ) : t.ended ? (
        <small>האתגר הסתיים. כל הביצועים נשמרו.</small>
      ) : (
        <>
          {a && !a.archived && (
            <button
              className="text-btn"
              onClick={() => {
                if (!user.log[today]?.[a.id]?.done && timed(a)) {
                  open(null)
                  if (user.timer?.id !== a.id || user.timer.start === null) play(a.id)
                } else open({ kind: 'entry', id: a.id, day: today })
              }}
            >
              {timed(a) && !user.log[today]?.[a.id]?.done ? 'מדידה להיום' : 'רישום להיום'}
              <ArrowLeft size={15} />
            </button>
          )}
          <button
            className="leave-trail"
            disabled={busy}
            onClick={() =>
              ask
                ? act({ op: 'game', key: 'leaveChallenge', val: trail.kind, start: trail.start })
                : confirm(true)
            }
          >
            {ask ? 'אישור יציאה, הפעילות נשארת ביומן' : 'יציאה מהאתגר'}
          </button>
        </>
      )}
    </section>
  )
}
function Challenges() {
  const { user, today, act, busy } = useLife()
  const [pick, select] = useState<number | null>(null),
    [target, choose] = useState('')
  const list = user.journey?.trails || []
  const active = list.filter((t) => !trailScore(user, t, today).ended)
  return (
    <>
      {active.map((t) => (
        <TrailMap trail={t} key={t.kind} />
      ))}
      <p>
        בוחרים פעילות ומסמנים אותה בכל יום באתגר. כל כוכב מסמן תחנה נוספת. השלמת כל הימים מזכה במדליה וב־100
        נקודות.
      </p>
      {challenges.map(([title, duration, name, icon], i) => {
        if (active.some((t) => t.kind === i)) return null
        return (
          <section key={title} className="challenge-option">
            <button
              className="quest-link"
              aria-expanded={pick === i}
              onClick={() => {
                select(pick === i ? null : i)
                choose('')
              }}
            >
              <Badge item={{ icon, color: 'blue' }} />
              <span>{title}</span>
              <small>{duration} ימים</small>
              <ChevronDown size={17} />
            </button>
            {pick === i && (
              <div className="trail-choice">
                <label>
                  פעילות לאתגר
                  <select className="quest-picker" value={target} onChange={(e) => choose(e.target.value)}>
                    <option value="">
                      {name}{' '}
                      {user.activities.some((a) => a.name === name && !a.archived)
                        ? '· קיימת'
                        : '· תתווסף לטבלה'}
                    </option>
                    {user.activities
                      .filter((a) => !a.archived && a.name !== name)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </label>
                <small>האתגר יתחיל היום. מפת האתגר תופיע במסע שלי.</small>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={async () => {
                    if (await act({ op: 'game', key: 'challenge', val: i, id: target }, 'האתגר יצא לדרך'))
                      select(null)
                  }}
                >
                  התחלת אתגר
                </button>
              </div>
            )}
          </section>
        )
      })}
      {list
        .filter((t) => trailScore(user, t, today).ended)
        .map((t) => (
          <TrailMap trail={t} key={t.kind + t.start} />
        ))}
    </>
  )
}
