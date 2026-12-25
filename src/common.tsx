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
  type RefObject,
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
  glowOn,
  clock,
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
  | { kind: 'year'; year: number }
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

// Asked only when something was typed or changed. Saving is the first answer.
function LeavePrompt({
  text,
  save,
  stay,
  leave,
}: {
  text: boolean
  save?: () => void
  stay: () => void
  leave: () => void
}) {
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
      onClose={stay}
      onClick={(e) => {
        if (e.target === ref.current) stay()
      }}
    >
      <div className="dialog-box form">
        <h2 id="leave-title">
          {!save ? 'לצאת בלי לסיים?' : text ? 'לשמור את מה שנכתב?' : 'לשמור את השינויים?'}
        </h2>
        {save && (
          <button className="primary" onClick={save}>
            שמירה
          </button>
        )}
        <button className={save ? 'secondary' : 'primary'} onClick={stay}>
          המשך עריכה
        </button>
        <button className="text-btn center" onClick={leave}>
          {save ? 'יציאה בלי לשמור' : 'יציאה'}
        </button>
      </div>
    </dialog>
  )
}

const typed = 'input:not([type=checkbox],[type=radio],[type=range]),textarea'
// Shared by a window and a panel in the page: what was typed never disappears without a question.
function useGuard(root: RefObject<HTMLElement | null>, changed: boolean, on: boolean) {
  const { user } = useLife()
  const edited = useRef<Element | null>(null)
  const text = useRef(false)
  const sent = useRef(false)
  const after = useRef<(() => void) | null>(null)
  const [pending, ask] = useState<{ go: () => void; follow: boolean } | null>(null)
  // A form that stays open after it was saved starts clean again.
  useEffect(() => {
    if (sent.current) edited.current = null
    sent.current = false
  }, [user.revision])
  useEffect(
    () => () => {
      if (after.current) setTimeout(after.current)
    },
    [],
  )
  const mark = (target: EventTarget) => {
    if (!(target instanceof Element) || target.closest('[data-instant],[type=search]')) return
    // Fields come and go while a form is filled in, so the form is what gets remembered.
    edited.current = target.closest('form') ?? target
    text.current = target.matches(typed)
    sent.current = false
  }
  const leave = (go: () => void, follow = false, always = false) => {
    after.current = null
    if ((changed || edited.current?.isConnected) && (always || on)) ask({ go, follow })
    else go()
  }
  function saver() {
    const scope = root.current
    const form =
      edited.current?.closest('form') ??
      (edited.current?.closest('.timer-save') ? null : scope?.querySelector<HTMLFormElement>('form.form'))
    if (form && !form.hasAttribute('data-ask') && form.querySelector('button:not([type=button])'))
      return () => form.requestSubmit()
    const button = scope?.querySelector<HTMLButtonElement>('[data-save]')
    return button && !button.disabled ? () => button.click() : undefined
  }
  const save = pending && saver()
  const prompt = pending && (
    <LeavePrompt
      text={text.current && !!edited.current}
      save={
        save
          ? () => {
              if (pending.follow) after.current = pending.go
              ask(null)
              setTimeout(save)
            }
          : undefined
      }
      stay={() => ask(null)}
      leave={() => {
        const draft = root.current?.querySelector('form[data-draft]')?.getAttribute('data-draft')
        if (draft) localStorage.removeItem(draft)
        ask(null)
        pending.go()
      }}
    />
  )
  const submitted = () => {
    sent.current = true
  }
  return { mark, leave, prompt, submitted }
}

// Inside this provider a dialog opens in the page, right where it was called from.
// The same form serves both, so nothing is lost by not opening a window.
export const InPlace = createContext(false)
const FoldBack = createContext<(() => void) | undefined>(undefined)
// The back gesture closes the panel that was opened last, and only then its window.
const Layers = createContext<{ current: (() => void)[] } | null>(null)
type DialogProps = {
  changed?: boolean
  actions?: ReactNode
  title: ReactNode
  close: () => void
  children: ReactNode
  // The form shows its own errors, next to the button.
  ownErrors?: boolean
}
// Android's back gesture and Escape close what was opened last on the page, not the app.
type Watcher = { onclose: (() => void) | null; destroy: () => void }
export function useBack(go: () => void, on = true) {
  const run = useRef(go)
  run.current = go
  const [round, next] = useState(0)
  useEffect(() => {
    if (!on) return
    const Close = (window as { CloseWatcher?: new () => Watcher }).CloseWatcher
    if (!Close) {
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]'))
          run.current()
      }
      window.addEventListener('keydown', key)
      return () => window.removeEventListener('keydown', key)
    }
    const watcher = new Close()
    // A question may keep the panel open, so listen again afterwards.
    watcher.onclose = () => {
      run.current()
      next((n) => n + 1)
    }
    return () => {
      watcher.onclose = null
      watcher.destroy()
    }
  }, [on, round])
}
export function Dialog(props: DialogProps) {
  return useContext(InPlace) ? <PlacePanel {...props} /> : <Window {...props} />
}
function PlacePanel({ actions, title, close: shut, children, changed = false, ownErrors }: DialogProps) {
  const { formError, user } = useLife()
  const fold = useContext(FoldBack)
  // Closing always folds the row that called it, also for a window that has a parent window.
  const close = fold ?? shut
  const id = useId()
  const ref = useRef<HTMLElement>(null)
  const { mark, leave, prompt, submitted } = useGuard(ref, changed, user.prefs?.guardEdits !== false)
  const follow = (go: () => void) => leave(go, true)
  const layers = useContext(Layers)
  const back = useRef(() => {})
  back.current = () => leave(close)
  useBack(() => back.current(), !layers)
  useEffect(() => {
    const list = layers?.current
    if (!list) return
    const go = () => back.current()
    list.push(go)
    return () => {
      list.splice(list.indexOf(go), 1)
    }
  }, [layers])
  return (
    <section
      ref={ref}
      className="in-place"
      aria-labelledby={id}
      onSubmitCapture={submitted}
      onChangeCapture={(e) => {
        if (e.target instanceof Element && e.target.closest('form,.timer-save')) mark(e.target)
      }}
      onClickCapture={(e) => {
        if (e.target instanceof Element && e.target.closest('form button[aria-pressed],button[data-edit]'))
          mark(e.target)
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        e.stopPropagation()
        leave(close)
      }}
    >
      {/* A dialog opened from here is a window again. */}
      <DraftContext.Provider value={follow}>
        <div className="in-place-head">
          <h2 id={id}>{title}</h2>
          {actions}
          <button type="button" className="icon" onClick={() => leave(close)} aria-label="סגירה">
            <X size={18} />
          </button>
        </div>
        {children}
      </DraftContext.Provider>
      {formError && !ownErrors && (
        <p className="error" role="alert">
          {formError}
        </p>
      )}
      {prompt}
    </section>
  )
}
function Window({ actions, title, close, children, changed = false, ownErrors }: DialogProps) {
  const { formError, user, goBack, inSettings } = useLife()
  const p = user.prefs
  const ref = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const { mark, leave, prompt, submitted } = useGuard(ref, changed, p?.guardEdits !== false)
  const follow = (go: () => void) => leave(go, true)
  const layers = useRef<(() => void)[]>([])
  const pull = p?.pullClose ?? glowOn(p)
  const usable = p?.stickySave || glowOn(p)
  const dismiss = () => leave(close)
  // Escape and the back gesture go one step back. The background and the X close everything.
  const stepBack = () => (layers.current.length ? layers.current.at(-1)!() : leave(goBack ?? close))
  const restore = useRef(p?.keepScroll)
  const settle = () => {
    if (start.current) ref.current?.style.removeProperty('translate')
    start.current = null
    ref.current?.removeAttribute('data-pulled')
  }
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
    if (!usable && !d.querySelector('.kc-create,.kc-brief')) return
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
  }, [usable])
  return (
    <>
      <dialog
        className={inSettings ? 'settings-sheet' : undefined}
        ref={ref}
        aria-labelledby="dialog-heading"
        onSubmitCapture={submitted}
        onChangeCapture={(e) => {
          if (e.target instanceof Element && e.target.closest('form,.timer-save')) mark(e.target)
        }}
        onClickCapture={(e) => {
          if (!(e.target instanceof Element)) return
          if (e.target.closest('form button[aria-pressed],.ratings section button,button[data-edit]'))
            mark(e.target)
        }}
        onCancel={(e) => {
          if (e.target !== ref.current) return
          e.preventDefault()
          stepBack()
        }}
        onClose={(e) => {
          // A second back gesture without a tap in between closes the element itself.
          const d = ref.current
          if (e.target !== d || !d || d.open) return
          d.showModal()
          stepBack()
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
                !pull ||
                !e.isPrimary ||
                e.button !== 0 ||
                (e.target as Element).closest('button') ||
                !window.matchMedia('(max-width:700px)').matches
              )
                return
              start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              const point = start.current,
                d = ref.current
              if (!point || !d || point.id !== e.pointerId) return
              d.setAttribute('data-pulled', '')
              d.style.translate = '0 ' + Math.max(0, e.clientY - point.y) + 'px'
            }}
            onPointerUp={(e) => {
              const point = start.current
              if (!point || point.id !== e.pointerId) return
              settle()
              const dy = e.clientY - point.y
              if (dy > 64 && dy > 1.4 * Math.abs(e.clientX - point.x)) leave(close, false, true)
            }}
            onPointerCancel={settle}
          >
            {goBack && (
              <button className="icon return-btn" aria-label="חזרה" onClick={() => leave(goBack)}>
                <ChevronRight />
              </button>
            )}
            <h2 id="dialog-heading">{title}</h2>
            <DraftContext.Provider value={follow}>{actions}</DraftContext.Provider>
            <button className="icon" onClick={dismiss} aria-label="סגירה">
              <X />
            </button>
          </div>
          <DraftContext.Provider value={follow}>
            <Layers.Provider value={layers}>{children}</Layers.Provider>
          </DraftContext.Provider>
          {formError && !ownErrors && (
            <p className="error" role="alert">
              {formError}
            </p>
          )}
        </div>
      </dialog>
      {prompt}
    </>
  )
}
// Opens the content of a small window inside the row that called it. Closing or saving folds it back.
export function Unfolded({ close, children }: { close: () => void; children: ReactNode }) {
  const life = useLife()
  return (
    <Context.Provider
      value={{ ...life, goBack: undefined, open: (next) => (next ? life.open(next) : close()) }}
    >
      <FoldBack.Provider value={close}>
        <InPlace.Provider value={true}>{children}</InPlace.Provider>
      </FoldBack.Provider>
    </Context.Provider>
  )
}
export const brand = (
  <span className="brand">
    <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
    קצב
  </span>
)
