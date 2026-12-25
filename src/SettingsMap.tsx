import { useState, type ComponentType, type ReactNode } from 'react'
import {
  Archive,
  CalendarOff,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  Clock3,
  LayoutGrid,
  ListChecks,
  ListOrdered,
  Lock,
  LogOut,
  Palette,
  Pencil,
  Sparkles,
  Target,
  Trophy,
  Type,
  UserRound,
  Volume2,
} from 'lucide-react'
import { optionValues, type Feature, type Preferences, type switches } from '../model.ts'
import { Dialog, Unfolded, useLife, type Modal } from './common'
import { ModePicker, useTheme } from './Appearance'
import { LookGrid, useLookName } from './Looks'
import { TextOptions } from './Personalize'
import { WinScene } from './Achievements'
import { InkStroke } from './Living'
import { ReminderChoices } from './Reminders'
import { TimeGoals, TimeSettings } from './Time'
import { DeviceSettings } from './Device'
import { Settings } from './Dialogs'
import { themeTitle } from './themeColors'
import { play, prepareFeedback, soundNames } from './feedback'

type Icon = ComponentType<{ size?: number }>
type SwitchKey = (typeof switches)[number]

// Every switch the app has. A new one needs a very good reason: a good default beats a choice.
const names: Partial<Record<SwitchKey, string>> = {
  plainTiles: 'הפעילויות כאריחי צבע',
  fewNumbers: 'פחות מספרים',
  hideEvening: 'הערב שלי',
  hideMemories: 'רגעים שחוזרים',
  tones: 'צליל בסימון',
  vibrate: 'רטט עדין בסימון',
  notifyActions: 'פעולות מהתזכורת',
  smartReminders: 'תזכורות לפי ההרגל שלי',
  eveningNote: 'סיכום הערב בהתראה',
}
// Stored as "without it", shown as the thing itself.
const inverted: SwitchKey[] = ['plainTiles', 'hideEvening', 'hideMemories']
const prefOn = (p: Preferences | undefined, key: SwitchKey) => inverted.includes(key) !== !!p?.[key]

function Switch({ name, on, change }: { name: ReactNode; on: boolean; change: (on: boolean) => void }) {
  const { busy } = useLife()
  return (
    <label className="tick">
      <span>{name}</span>
      <input
        type="checkbox"
        data-instant
        disabled={busy}
        checked={on}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  )
}
export function PrefSwitch({ name }: { name: SwitchKey }) {
  const { user, act } = useLife()
  return (
    <Switch
      name={names[name]}
      on={prefOn(user.prefs, name)}
      change={(on) => act({ op: 'pref', key: name, val: inverted.includes(name) ? !on : on })}
    />
  )
}
function FeatureSwitch({ k, name }: { k: Feature; name: string }) {
  const { user, act } = useLife()
  return (
    <Switch
      name={name}
      on={!!user.features?.[k]}
      change={(enabled) => act({ op: 'feature', key: k, enabled })}
    />
  )
}

const groupIds = ['activities', 'look', 'clock', 'feel', 'account'] as const
export type GroupId = (typeof groupIds)[number]
const groups: Record<GroupId, [string, Icon]> = {
  activities: ['הפעילויות שלי', ListChecks],
  look: ['המראה שלי', Palette],
  clock: ['זמן ותזכורות', Clock3],
  feel: ['הישגים ומשוב', Sparkles],
  account: ['חשבון וגיבוי', UserRound],
}

function Line({
  name,
  icon: Icon,
  open: on,
  value,
  onClick,
}: {
  name: string
  icon: Icon
  open?: boolean
  value?: string
  onClick: () => void
}) {
  return (
    <button className="setting-line" aria-label={name} aria-expanded={on} onClick={onClick}>
      <i className="ve-symbol">
        <Icon size={18} />
      </i>
      <span>{name}</span>
      {value && <small>{value}</small>}
      {on === undefined ? <ChevronLeft size={18} /> : <ChevronDown size={18} />}
    </button>
  )
}
// Opens a window of its own. What it needs is switched on by the same tap.
function Row({ name, icon, to, needs }: { name: string; icon: Icon; to: Modal; needs?: Feature }) {
  const { open, act, user } = useLife()
  return (
    <Line
      name={name}
      icon={icon}
      onClick={async () => {
        if (needs && !user.features?.[needs] && !(await act({ op: 'feature', key: needs, enabled: true })))
          return
        open(to)
      }}
    />
  )
}
// Coming back from a window finds the same row open.
let lastFold = ''
// A short form opens inside its own row, and folds back once it is saved.
function Fold({
  name,
  icon,
  value,
  children,
}: {
  name: string
  icon: Icon
  value?: string
  children: ReactNode
}) {
  const [on, set] = useState(lastFold === name)
  const change = (next: boolean) => {
    lastFold = next ? name : ''
    set(next)
  }
  return (
    <div className="nw-fold" data-open={on || undefined}>
      <Line name={name} icon={icon} value={value} open={on} onClick={() => change(!on)} />
      {on && (
        <div className="nw-fold-body">
          <Unfolded close={() => change(false)}>{children}</Unfolded>
        </div>
      )}
    </div>
  )
}

// Which clock stands above the activities. Each activity keeps its own play key either way.
function ClockChoice() {
  const { user, act, busy } = useLife()
  const now = user.layout?.tool === 'countdown' ? 'countdown' : user.prefs?.watchCard ? 'timer' : 'none'
  const choose = (key: string) => key !== now && act({ op: 'clock', key })
  return (
    <div className="nw-clock">
      <span id="clock-choice">השעון במסך היום</span>
      <div className="segments" role="group" aria-labelledby="clock-choice">
        {(
          [
            ['none', 'בלי'],
            ['timer', 'סטופר'],
            ['countdown', 'טיימר'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} disabled={busy} aria-pressed={now === id} onClick={() => choose(id)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

// Sound and touch together, with three sounds to try. Everything here is off until it is asked for.
function TouchAndSound() {
  const { user, act, busy } = useLife()
  const p = user.prefs
  const [note, next] = useState(1)
  const set = p?.soundSet ?? 'drops'
  return (
    <section className="nw-touch">
      <PrefSwitch name="vibrate" />
      <PrefSwitch name="tones" />
      <div className="nw-sounds" role="group" aria-label="גוון הצליל">
        {optionValues.soundSet.map((key, i) => (
          <button
            key={key}
            aria-pressed={!!p?.tones && set === key}
            disabled={busy}
            onClick={() => {
              prepareFeedback()
              // The first tap also wakes the speaker, so give it a moment to start.
              window.setTimeout(() => play(key, 'done', note), 40)
              next(note >= 6 ? 1 : note + 1)
              if (set !== key) void act({ op: 'pref', key: 'soundSet', val: key })
            }}
          >
            <span data-sound={key} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {soundNames[i]}
          </button>
        ))}
      </div>
      <small>
        <Volume2 size={15} />
        {p?.tones
          ? 'כל סימון ביום מנגן צליל אחד גבוה יותר.'
          : 'לחיצה משמיעה דוגמה. בלי הפעלה, הסימון נשאר שקט.'}
      </small>
    </section>
  )
}

function GroupBody({ id }: { id: GroupId }) {
  const { user, act, connection } = useLife()
  const count = user.activities.filter((a) => !a.archived).length
  if (id === 'activities')
    return (
      <>
        <Fold name="ניהול פעילויות" icon={Pencil} value={String(count)}>
          <Settings kind="manage" />
        </Fold>
        <Row name="סדר הפעילויות" icon={ListOrdered} to={{ kind: 'order' }} needs="order" />
        <Row name="יעדים שבועיים" icon={CalendarRange} to={{ kind: 'weekly' }} needs="weekly" />
        <Row name="חופשה ומנוחה" icon={CalendarOff} to={{ kind: 'rest' }} needs="vacation" />
        <Row name="תבניות מעקב" icon={LayoutGrid} to={{ kind: 'plans' }} />
      </>
    )
  if (id === 'look')
    return (
      <>
        <LookGrid />
        <ModePicker />
        <PrefSwitch name="plainTiles" />
        <Switch name="תאריך עברי" on={!!user.layout?.hebrew} change={(val) => act({ op: 'hebrew', val })} />
        <Fold name="טקסט וגודל" icon={Type}>
          <TextOptions key={user.prefs?.headlineText} />
        </Fold>
        <Row name={themeTitle} icon={Palette} to={{ kind: 'themes' }} />
      </>
    )
  if (id === 'clock')
    return (
      <>
        <ClockChoice />
        <Fold name="זמן ומדידה" icon={Clock3}>
          <TimeSettings />
        </Fold>
        <Fold name="יעדי זמן" icon={Target}>
          <TimeGoals />
        </Fold>
        <FeatureSwitch k="reminders" name="תזכורות אישיות" />
        {user.features?.reminders && (
          <>
            <Row name="בחירת שעות ופעילויות" icon={Clock3} to={{ kind: 'reminders' }} />
            <ReminderChoices />
          </>
        )}
      </>
    )
  if (id === 'feel')
    return (
      <>
        <TouchAndSound />
        <PrefSwitch name="hideEvening" />
        <PrefSwitch name="hideMemories" />
        <PrefSwitch name="fewNumbers" />
        <FeatureSwitch k="mood" name="מצב רוח ואנרגיה" />
        <Row name="מוטיבציה ומשחקיות" icon={Trophy} to={{ kind: 'motivation' }} />
      </>
    )
  return (
    <>
      <Fold name="הפרופיל שלי" icon={UserRound} value={user.name}>
        <Settings kind="profile" />
      </Fold>
      {user.username ? (
        <Fold name="שינוי סיסמה" icon={Lock}>
          <Settings kind="password" />
        </Fold>
      ) : (
        <>
          <Row name="הרשמה לחשבון אישי" icon={UserRound} to={{ kind: 'auth', mode: 'register' }} />
          <Row name="כניסה לחשבון" icon={Lock} to={{ kind: 'auth', mode: 'login' }} />
        </>
      )}
      <Fold
        name="המכשיר והנתונים"
        icon={Archive}
        value={
          connection.offline
            ? 'ללא רשת'
            : connection.conflict || connection.pending
              ? 'ממתין לסנכרון'
              : 'גיבוי וסנכרון'
        }
      >
        <DeviceSettings />
      </Fold>
      <button className="sign-out" onClick={() => act({}, '', 'logout')}>
        <LogOut size={17} />
        {user.username ? 'יציאה מהחשבון' : 'יציאה ממצב הדגמה'}
      </button>
    </>
  )
}

// Five rows, a value on each, and everything opens right here.
export function SettingsMap({ group }: { group?: GroupId }) {
  const { user, connection, stats, today, open } = useLife()
  const { wallpaper } = useTheme()
  const look = useLookName()
  const p = user.prefs
  const [part, turn] = useState(group)
  const active = user.activities.filter((a) => !a.archived).length
  const values: Record<GroupId, string> = {
    activities: active === 1 ? 'פעילות אחת' : active + ' פעילויות',
    look: look.name,
    clock: user.features?.reminders ? 'תזכורות פעילות' : 'סטופר, יעדים ותזכורות',
    feel:
      p?.tones && p.vibrate ? 'צליל ורטט' : p?.tones ? 'צליל בסימון' : p?.vibrate ? 'רטט בסימון' : 'אור בנוף',
    account: connection.offline ? 'ללא רשת' : user.username ? user.name : 'מצב הדגמה',
  }
  const { done, count } = stats.progress(today)
  return (
    <Dialog title="הגדרות" close={() => open(null)}>
      <div className="nw-map nw-hub" data-part={part}>
        <button
          className="nw-map-scene flow-scene"
          data-paper={wallpaper === 'none' || undefined}
          aria-label="החלפת המראה"
          onClick={() => turn('look')}
        >
          {wallpaper === 'none' ? (
            <InkStroke sample rate={count ? done / count : 0} />
          ) : (
            <WinScene count={done} rate={count ? done / count : 0} />
          )}
          <span>
            <strong>{look.name}</strong>
            <small>החלפת המראה</small>
          </span>
        </button>
        {groupIds.map((id) => {
          const [name, Icon] = groups[id],
            on = part === id
          return (
            <section key={id} className="nw-group-row" data-group={id} data-open={on || undefined}>
              <button
                className="area-row"
                aria-label={name}
                aria-expanded={on}
                onClick={(e) => {
                  lastFold = ''
                  turn(on ? undefined : id)
                  const row = e.currentTarget
                  // The row that was tapped stays in view when a longer one above it folds.
                  if (!on) requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest' }))
                }}
              >
                <i className="nw-group-icon">
                  <Icon size={21} />
                </i>
                <span>
                  <strong>{name}</strong>
                  <small>{values[id]}</small>
                </span>
                <ChevronDown size={20} />
              </button>
              {on && (
                <div className="nw-group-body customize category-view">
                  <GroupBody id={id} />
                </div>
              )}
            </section>
          )
        })}
      </div>
    </Dialog>
  )
}
