import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import {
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
  range,
  shift,
  type Account,
  type Tracking,
  type Activity,
  type Period,
  type Stats,
} from '../model.ts'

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
}
export function Badge({ item }: { item: Pick<Activity, 'icon' | 'color'> }) {
  const Icon = pictures[item.icon]
  return (
    <span aria-hidden="true" className={'badge ' + item.color}>
      <Icon size={21} />
    </span>
  )
}
export type View = 'track' | 'stats' | 'journal'
export type Modal =
  | { kind: 'review'; day: string }
  | { kind: 'mood'; day: string }
  | { kind: 'entry'; id: string; day: string }
  | { kind: 'activity'; id?: string; copyFrom?: string; tracking?: Tracking }
  | { kind: 'quick'; id: string; day: string }
  | { kind: 'taps' | 'finishTimer' }
  | { kind: 'taskEdit'; id: string }
  | { kind: 'appearance' | 'home' | 'feedback' | 'tablePrefs' }
  | { kind: 'device' | 'daily' | 'rest' | 'timeSettings' | 'timeGoals' }
  | { kind: 'extras' | 'order' | 'weekly' | 'reminders' }
  | { kind: 'layout' | 'selectCounter' | 'tools' }
  | { kind: 'history'; id: string }
  | { kind: 'settings' | 'manage' | 'password' | 'select' | 'profile' }
  | { kind: 'discard' }
  | { kind: 'switch'; id: string }
  | { kind: 'auth'; mode: 'register' | 'login' }
export type Command = Record<string, unknown>
export type Request = (body: Command, message?: string, endpoint?: string) => Promise<boolean>
type Session = {
  connection: import('./connection').Connection
  formError: string
  user: Account
  today: string
  stats: Stats
  elapsed: number
  busy: boolean
  open: (v: Modal | null) => void
  act: Request
  play: (id: string) => void
  go: (v: View, p?: Period, day?: string) => void
  anchor: string
  period: Period
  setDate: (k: string, p?: Period) => void
}
export const Context = createContext<Session | null>(null)
export function useLife() {
  return useContext(Context)!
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
function caption(key: string, p: Period) {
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
export function PeriodBar() {
  const { anchor, period, today, setDate } = useLife()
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
        <h2>{caption(anchor, period)}</h2>
        <button
          className="icon next"
          aria-label="לתקופה הבאה"
          onClick={() => setDate(shift(anchor, period, 1))}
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
        {(['day', 'week', 'month'] as const).map((p) => (
          <button aria-pressed={p === period} key={p} onClick={() => setDate(current ? today : anchor, p)}>
            {periods[p]}
          </button>
        ))}
      </div>
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: ReactNode
  close: () => void
  children: ReactNode
}) {
  const { formError } = useLife()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    document.documentElement.style.scrollbarGutter =
      window.innerWidth > document.documentElement.clientWidth ? 'stable' : 'auto'
    d.showModal()
    return () => {
      d.close()
      document.documentElement.style.scrollbarGutter = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-heading"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-box">
        <div className="dialog-head">
          <h2 id="dialog-heading">{title}</h2>
          <button className="icon" onClick={close} aria-label="סגירה">
            <X />
          </button>
        </div>
        {children}
        {formError && (
          <p className="error" role="alert">
            {formError}
          </p>
        )}
      </div>
    </dialog>
  )
}
export const brand = (
  <span className="brand">
    <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
    קצב
  </span>
)
