import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  Bike,
  Apple,
  Camera,
  Phone,
  House,
  Headphones,
  Dog,
  Car,
  BriefcaseBusiness,
  BookOpen,
  BookMarked,
  Coffee,
  Droplet,
  Dumbbell,
  Footprints,
  Heart,
  MoonStar,
  Music,
  PenLine,
  Star,
  Sun,
  Sunrise,
  Target,
  Bed,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  dateOf,
  clock,
  glowOn,
  range,
  shift,
  type Account,
  type Tracking,
  type Activity,
  type Period,
  type Stats,
} from '../model.ts'

import { tint } from './achievementData'
import { rangeText } from './proud'

export const pictures = {
  dawn: Sunrise,
  sun: Sun,
  moon: MoonStar,
  study: BookOpen,
  weight: Dumbbell,
  read: BookMarked,
  pen: PenLine,
  walk: Footprints,
  coffee: Coffee,
  heart: Heart,
  music: Music,
  target: Target,
  work: BriefcaseBusiness,
  water: Droplet,
  star: Star,
  rest: Bed,
  bike: Bike,
  apple: Apple,
  camera: Camera,
  phone: Phone,
  house: House,
  headphones: Headphones,
  dog: Dog,
  car: Car,
}
// Every mark of one activity, on every screen, takes its color from here.
export const tinted = (item: Pick<Activity, 'color'>) => ({
  'data-tint': true,
  style: { '--tint': tint(item) } as CSSProperties,
})
export function Badge({ item }: { item: Pick<Activity, 'icon' | 'color'> }) {
  const Icon = pictures[item.icon]
  return (
    <span aria-hidden="true" className={'badge ' + item.color} {...tinted(item)}>
      <Icon size={21} />
    </span>
  )
}
export type View = 'track' | 'stats' | 'journal'
export type Plan = import('../model.ts').BoardKey
export type Difficulty = import('../model.ts').Difficulty
export type Modal =
  | { kind: 'visual'; tab?: 'layout' | 'touch' | 'wins' }
  | { kind: 'feedbackPreview' }
  | { kind: 'momentOptions' }
  | { kind: 'continueReading'; id: string; day: string }
  | { kind: 'wins'; day: string }
  | { kind: 'moments'; day: string }
  | { kind: 'journey' | 'motivation' | 'challenges' | 'busyDay' | 'rewards' | 'weeklyGame' | 'importBook' }
  | { kind: 'book'; source?: Plan | 'current'; suggested?: import('../model.ts').Recipe }
  | { kind: 'shareBook'; key: Plan }
  | { kind: 'plans' }
  | { kind: 'fullWatch' | 'interface' }
  | { kind: 'studio' | 'styles' | 'welcome' | 'watchInfo' }
  | { kind: 'category'; id: import('./SettingsHub').SectionId }
  | {
      kind: 'instant'
      memo?: string
      action?: import('../model.ts').AddAction | 'menu'
      id?: string
      day?: string
    }
  | { kind: 'yesterday' | 'inbox' }
  | { kind: 'runs'; id: string; day: string }
  | { kind: 'advanced' }
  | { kind: 'review'; day: string }
  | { kind: 'mood'; day: string }
  | { kind: 'editNote'; id: string; day: string }
  | { kind: 'entry'; id: string; day: string }
  | { kind: 'activity'; id?: string; copyFrom?: string; tracking?: Tracking }
  | { kind: 'taps' | 'finishTimer' }
  | { kind: 'taskEdit'; id: string }
  | { kind: 'themes'; walls?: boolean; text?: boolean }
  | { kind: 'appearance' | 'home' | 'feedback' | 'tablePrefs' | 'mobile' }
  | { kind: 'device' | 'daily' | 'rest' | 'timeSettings' | 'timeGoals' }
  | { kind: 'extras' | 'order' | 'weekly' | 'reminders' }
  | { kind: 'layout' }
  | { kind: 'history'; id: string }
  | { kind: 'settings'; search?: string; section?: number }
  | { kind: 'manage' | 'password' | 'profile' }
  | { kind: 'discard' }
  | { kind: 'switch'; id: string; countdown?: boolean }
  | { kind: 'auth'; mode: 'register' | 'login' }
export type Command = Record<string, unknown>
export type Request = (body: Command, message?: string, endpoint?: string) => Promise<boolean>
type Session = {
  plan: Plan | null
  savedBoards: Plan[]
  previewPlan: (key: Plan, difficulty?: Difficulty) => void
  showPlan: (key: Plan | null) => void
  connection: import('./connection').Connection
  goBack?: () => void
  inSettings?: boolean
  formError: string
  user: Account
  beforeGoal?: { day: string; id: string; n: number; revision: number; uid: Account['uid'] }
  marks: import('./feedback').CheckMark[]
  today: string
  stats: Stats
  elapsed: number
  busy: boolean
  open: (v: Modal | null) => void
  act: Request
  play: (id: string, countdown?: boolean) => void
  go: (v: View, p?: Period, day?: string) => void
  rollingReport?: boolean
  anchor: string
  period: Period
  setDate: (k: string, p?: Period) => void
}
export const Context = createContext<Session | null>(null)
export function useLife() {
  return useContext(Context)!
}
// Draw from the short downstroke to the long upstroke at every marker size.
export function CheckStroke({ size }: { size: number }) {
  return (
    <svg
      className="check-stroke"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path pathLength="1" d="M4 12.2 9.1 17.3 20 6.3" />
    </svg>
  )
}

export function readableTime(ms: number) {
  if (ms < 3600000) return ms ? shortDuration(ms) : '0 דק׳'
  const hours = Math.floor(ms / 3600000),
    minutes = Math.floor(ms / 60000) % 60
  return (
    (hours === 1 ? 'שעה' : hours === 2 ? 'שעתיים' : hours + ' שעות') +
    (minutes ? ' ו־' + minutes + ' דק׳' : '')
  )
}
export function shortDuration(ms: number) {
  return ms >= 3600000
    ? clock(ms)
    : ms >= 60000
      ? Math.floor(ms / 60000) + ' דק׳'
      : Math.max(1, Math.floor(ms / 1000)) + ' שנ׳'
}
export const fullDate = (key: string) =>
  dateOf(key).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const shortDate = (key: string) =>
  dateOf(key).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })
const month = (key: string) => dateOf(key).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })
function letters(n: number) {
  let text = ''
  while (n >= 400) {
    text += 'ת'
    n -= 400
  }
  if (n >= 100) {
    text += 'קרש'[Math.floor(n / 100) - 1]
    n %= 100
  }
  if (n === 15 || n === 16) text += n === 15 ? 'טו' : 'טז'
  else text += ' יכלמנסעפצ'[Math.floor(n / 10)].trim() + ' אבגדהוזחט'[n % 10].trim()
  return text.length < 2 ? text + '׳' : text.slice(0, -1) + '״' + text.slice(-1)
}
export function hebrewDate(key: string) {
  return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' })
    .formatToParts(dateOf(key))
    .map(({ type, value }) => (type === 'day' || type === 'year' ? letters(+value % 1000) : value))
    .join('')
}
export function caption(key: string, p: Period) {
  if (p === 'day') return fullDate(key).replace('יום ', '')
  if (p === 'month') return month(key)
  const days = range(key, p)
  const [first, last] = [days[0], days[6]]
  const left = first.slice(0, 7) === last.slice(0, 7) ? dateOf(first).getDate() : shortDate(first)
  return (
    <>
      {left}
      <span className="dash">–</span>
      {shortDate(last)} {last.slice(0, 4)}
    </>
  )
}
const periods = { day: 'יומי', week: 'שבועי', month: 'חודשי' }
export function PeriodBar({
  rollingStart,
  roll,
}: { rollingStart?: string; roll?: (on: boolean) => void } = {}) {
  const { anchor, period, today, setDate, user } = useLife()
  const current = range(anchor, period).includes(today)
  return (
    <div className="periodbar">
      <div className="dates">
        <button
          className="icon prev"
          aria-label="לתקופה הקודמת"
          onClick={() => setDate(shift(anchor, period, -1))}
        >
          <ChevronRight />
        </button>
        <h2>
          {rollingStart
            ? shortDate(rollingStart) + ' – ' + shortDate(anchor > today ? today : anchor)
            : period === 'week' && glowOn(user.prefs)
              ? rangeText(range(anchor, 'week')[0], range(anchor, 'week')[6], today)
              : caption(anchor, period)}
        </h2>
        <button
          className="icon next"
          aria-label="לתקופה הבאה"
          disabled={!!rollingStart && anchor >= today}
          onClick={() => {
            const next = shift(anchor, period, 1)
            setDate(rollingStart && next > today ? today : next)
          }}
        >
          <ChevronLeft />
        </button>
        {!current && (
          <button className="today-link" onClick={() => setDate(today)}>
            היום
          </button>
        )}
      </div>
      <div className="segments" role="group" aria-label="טווח זמן">
        {(['day', 'rolling', 'week', 'month'] as const).map((p) =>
          p === 'rolling' && !roll ? null : (
            <button
              aria-pressed={rollingStart ? p === 'rolling' : p === period}
              key={p}
              onClick={() => {
                roll?.(p === 'rolling')
                setDate(current ? today : anchor, p === 'rolling' ? 'week' : p)
              }}
            >
              {p === 'rolling' ? '7 ימים' : periods[p]}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
// Date and editor changes can replace a form without first closing its dialog.
export const DraftContext = createContext((go: () => void) => go())

export function LeaveButton({
  onClick,
  ...props
}: Omit<ComponentProps<'button'>, 'onClick'> & { onClick: () => void }) {
  const leave = useContext(DraftContext)
  return <button type="button" {...props} onClick={() => leave(onClick)} />
}

function LeavePrompt({ stay, leave }: { stay: () => void; leave: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const prompt = ref.current!
    prompt.showModal()
    return () => prompt.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="leave-prompt"
      aria-labelledby="leave-title"
      onCancel={(e) => {
        e.preventDefault()
        stay()
      }}
      onClick={(e) => {
        if (e.target === ref.current) stay()
      }}
    >
      <div className="dialog-box form">
        <h2 id="leave-title">יש שינויים שלא נשמרו</h2>
        <button className="primary" onClick={stay}>
          המשך עריכה
        </button>
        <button className="text-btn center" onClick={leave}>
          יציאה ללא שמירה
        </button>
      </div>
    </dialog>
  )
}

// Inside this provider a dialog opens in the page, right where it was called from.
// The same form serves both, so nothing is lost by not opening a window.
export const InPlace = createContext(false)
type DialogProps = {
  changed?: boolean
  actions?: ReactNode
  title: ReactNode
  close: () => void
  children: ReactNode
}
export function Dialog(props: DialogProps) {
  return useContext(InPlace) ? <PlacePanel {...props} /> : <Window {...props} />
}
function PlacePanel({ actions, title, close, children, changed = false }: DialogProps) {
  const { formError, user } = useLife()
  const id = useId()
  const dirty = useRef(false)
  const [pending, ask] = useState<(() => void) | null>(null)
  const requestLeave = (go: () => void) => {
    if ((changed || dirty.current) && user.prefs?.guardEdits) ask(() => go)
    else go()
  }
  return (
    <section
      className="in-place"
      aria-labelledby={id}
      onChangeCapture={(e) => {
        if (e.target instanceof HTMLElement && !e.target.hasAttribute('data-instant')) dirty.current = true
      }}
      onClickCapture={(e) => {
        if (e.target instanceof Element && e.target.closest('form button[aria-pressed],button[data-edit]'))
          dirty.current = true
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        requestLeave(close)
      }}
    >
      <DraftContext.Provider value={requestLeave}>
        <div className="in-place-head">
          <h2 id={id}>{title}</h2>
          {actions}
          <button className="icon" onClick={() => requestLeave(close)} aria-label="סגירה">
            <X size={18} />
          </button>
        </div>
        {children}
      </DraftContext.Provider>
      {formError && (
        <p className="error" role="alert">
          {formError}
        </p>
      )}
      {pending && (
        <LeavePrompt
          stay={() => ask(null)}
          leave={() => {
            ask(null)
            pending()
          }}
        />
      )}
    </section>
  )
}
function Window({ actions, title, close, children, changed = false }: DialogProps) {
  const { formError, user, goBack, inSettings } = useLife()
  const p = user.prefs
  const ref = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const dirty = useRef(false)
  const [pending, ask] = useState<(() => void) | null>(null)
  const requestLeave = (go: () => void, swipe = false) => {
    if ((changed || dirty.current) && (swipe || p?.guardEdits)) ask(() => go)
    else go()
  }
  const dismiss = () => requestLeave(close)
  const restore = useRef(p?.keepScroll)
  useEffect(() => {
    const d = ref.current!
    const y = window.scrollY
    document.documentElement.style.scrollbarGutter =
      window.innerWidth > document.documentElement.clientWidth ? 'stable' : 'auto'
    d.showModal()
    const initial = d.querySelector<HTMLInputElement>('input[data-initial]')
    if (initial) {
      initial.focus({ preventScroll: true })
      initial.select()
    }
    return () => {
      d.close()
      document.documentElement.style.scrollbarGutter = ''
      if (restore.current) window.scrollTo({ top: y, behavior: 'instant' })
    }
  }, [])
  useEffect(() => {
    const d = ref.current!
    if (!p?.stickySave && !d.querySelector('.kc-create,.kc-brief')) return
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () => {
      const keyboard =
        viewport.scale === 1 ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0
      d.style.setProperty('--usable', viewport.scale === 1 ? viewport.height + 'px' : '100dvh')
      d.style.setProperty('--keyboard', keyboard + 'px')
      d.classList.toggle('typing', keyboard > 64)
      const field = document.activeElement
      if (
        keyboard > 64 &&
        field instanceof HTMLElement &&
        d.contains(field) &&
        field.matches('input,textarea,select')
      ) {
        field.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      }
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      d.classList.remove('typing')
    }
  }, [p?.stickySave])
  return (
    <>
      <dialog
        className={inSettings ? 'settings-sheet' : undefined}
        ref={ref}
        aria-labelledby="dialog-heading"
        onChangeCapture={(e) => {
          const t = e.target
          if (t instanceof HTMLElement && t.closest('form,.timer-save') && !t.hasAttribute('data-instant'))
            dirty.current = true
        }}
        onClickCapture={(e) => {
          if (!(e.target instanceof Element)) return
          if (e.target.closest('form button[aria-pressed],.ratings section button,button[data-edit]'))
            dirty.current = true
        }}
        onCancel={(e) => {
          e.preventDefault()
          dismiss()
        }}
        onClick={(e) => {
          if (e.target === ref.current) dismiss()
        }}
      >
        <div className="dialog-box">
          <div
            className="dialog-head"
            onPointerDown={(e) => {
              if (
                !p?.pullClose ||
                !e.isPrimary ||
                e.button !== 0 ||
                (e.target as Element).closest('button') ||
                !window.matchMedia('(max-width:700px)').matches
              )
                return
              start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerUp={(e) => {
              const point = start.current
              if (!point || point.id !== e.pointerId) return
              start.current = null
              const dy = e.clientY - point.y
              if (dy > 64 && dy > 1.4 * Math.abs(e.clientX - point.x)) requestLeave(close, true)
            }}
            onPointerCancel={() => {
              start.current = null
            }}
          >
            {goBack && (
              <button className="icon return-btn" aria-label="חזרה" onClick={() => requestLeave(goBack)}>
                <ChevronRight />
              </button>
            )}
            <h2 id="dialog-heading">{title}</h2>
            <DraftContext.Provider value={requestLeave}>{actions}</DraftContext.Provider>
            <button className="icon" onClick={dismiss} aria-label="סגירה">
              <X />
            </button>
          </div>
          <DraftContext.Provider value={requestLeave}>{children}</DraftContext.Provider>
          {formError && (
            <p className="error" role="alert">
              {formError}
            </p>
          )}
        </div>
      </dialog>
      {pending && (
        <LeavePrompt
          stay={() => ask(null)}
          leave={() => {
            const draft = ref.current?.querySelector('form[data-draft]')?.getAttribute('data-draft')
            if (draft) localStorage.removeItem(draft)
            ask(null)
            pending()
          }}
        />
      )}
    </>
  )
}
export const brand = (
  <span className="brand">
    <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
    קצב
  </span>
)
