import { proudDay } from './TodayGlow'
import { useState, type ReactNode } from 'react'
import {
  Archive,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Clock3,
  History,
  LayoutGrid,
  ListChecks,
  Lock,
  LogOut,
  Pencil,
  Plus,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  Type,
  UserRound,
  Vibrate,
  Volume2,
  ChartNoAxesColumn,
  Palette,
  Zap,
} from 'lucide-react'
import { optionValues, type Feature } from '../model.ts'
import { Unfolded, useLife, type Modal } from './common'
import { ModePicker, useTheme } from './Appearance'
import { WinScene } from './Achievements'
import { DeviceSettings } from './Device'
import { Settings } from './Dialogs'
import { FeedbackPreview, FlowSettings } from './FlowSettings'
import { InkStroke } from './Living'
import { InstallButton } from './Install'
import { LookGrid, useLookName } from './Looks'
import { TextOptions } from './Personalize'
import { Advanced, Picker, PrefSwitch, Reset } from './Preferences'
import { ReminderChoices } from './Reminders'
import { play, prepareFeedback, soundNames } from './feedback'
import { themeTitle } from './themeColors'
import { TimeGoals, TimeSettings } from './Time'
import { LayoutControls } from './VisualSettings'

type Icon = typeof Star
export const groupIds = ['activities', 'look', 'clock', 'feel', 'account'] as const
export type GroupId = (typeof groupIds)[number]
export const groupNames: Record<GroupId, string> = {
  activities: 'הפעילויות שלי',
  look: 'המראה שלי',
  clock: 'זמן ותזכורות',
  feel: 'הישגים ומשוב',
  account: 'חשבון וגיבוי',
}
const groupIcons: Record<GroupId, Icon> = {
  activities: ListChecks,
  look: Palette,
  clock: Clock3,
  feel: Sparkles,
  account: UserRound,
}
// Coming back from a window finds the same row open.
let lastFold = ''

export function FeatureToggle({ k, name }: { k: Feature; name: string }) {
  const { act, user, busy } = useLife()
  return (
    <label className="tick">
      <span>{name}</span>
      <input
        type="checkbox"
        data-instant
        disabled={busy}
        checked={!!user.features?.[k]}
        onChange={(e) => act({ op: 'feature', key: k, enabled: e.target.checked })}
      />
    </label>
  )
}

function Row({ name, icon: Icon, to, value }: { name: string; icon: Icon; to: Modal; value?: string }) {
  const { open } = useLife()
  return (
    <button className="setting-line" aria-label={name} onClick={() => open(to)}>
      <i className="ve-symbol">
        <Icon size={18} />
      </i>
      <span>{name}</span>
      {value && <small>{value}</small>}
      <ChevronLeft size={18} />
    </button>
  )
}
// A short form opens inside its own row, and folds back once it is saved.
function Fold({
  name,
  icon: Icon,
  value,
  children,
}: {
  name: string
  icon: Icon
  value?: string
  children: (close: () => void) => ReactNode
}) {
  const [on, set] = useState(lastFold === name)
  const change = (next: boolean) => {
    lastFold = next ? name : ''
    set(next)
  }
  return (
    <div className="nw-fold" data-open={on || undefined}>
      <button className="setting-line" aria-label={name} aria-expanded={on} onClick={() => change(!on)}>
        <i className="ve-symbol">
          <Icon size={18} />
        </i>
        <span>{name}</span>
        {value && <small>{value}</small>}
        <ChevronDown size={18} />
      </button>
      {on && <div className="nw-fold-body">{children(() => change(false))}</div>}
    </div>
  )
}
const windowed = (view: ReactNode) => (close: () => void) => <Unfolded close={close}>{view}</Unfolded>
function More({ children, title = 'עוד אפשרויות' }: { children: ReactNode; title?: string }) {
  return (
    <details className="adv nw-more">
      <summary>{title}</summary>
      {children}
    </details>
  )
}

// Sound and touch together, with three sounds to try. Everything here is off until it is asked for.
export function TouchAndSound() {
  const { user, act, busy } = useLife()
  const p = user.prefs
  const [note, next] = useState(1)
  const set = p?.soundSet ?? 'drops'
  return (
    <section className="nw-touch">
      <h3>תחושה וצליל</h3>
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

// Switches that bring back earlier designs. Together, closed, and last.
export function EarlierVersions() {
  return (
    <details className="adv nw-more nw-earlier">
      <summary>גרסאות קודמות של קצב</summary>
      <small>הפעילויות והיומן נשארים כמו שהם בכל עיצוב. אפשר לחזור לכאן בכל רגע.</small>
      <PrefSwitch name="plainGlow" />
      <PrefSwitch name="plainFlow" />
      <PrefSwitch name="horizon" />
      <PrefSwitch name="previousLook" />
      <PrefSwitch name="classicView" />
      <PrefSwitch name="plainHub" />
      <PrefSwitch name="wideSettings" />
      <PrefSwitch name="legacyMenu" />
    </details>
  )
}

export function GroupBody({ id, live }: { id: GroupId; live?: number }) {
  const { user, act, today, connection } = useLife()
  const p = user.prefs || {}
  const count = user.activities.filter((a) => !a.archived).length
  if (id === 'activities')
    return (
      <>
        <Fold name="ניהול פעילויות" icon={Pencil} value={String(count)}>
          {windowed(<Settings kind="manage" />)}
        </Fold>
        <Row name="הוספת פעילות" icon={Plus} to={{ kind: 'activity' }} />
        <Row name="תבניות מעקב" icon={LayoutGrid} to={{ kind: 'plans' }} />
        <Row name="שגרת היום" icon={CalendarDays} to={{ kind: 'daily' }} />
        <Row name="תוספות אישיות" icon={Star} to={{ kind: 'extras' }} />
        <Row name="לחיצות וקיצורים" icon={Zap} to={{ kind: 'taps' }} />
        <More>
          <FeatureToggle k="quick" name="תפריט בלחיצה ארוכה על תא" />
          <FeatureToggle k="undo" name="ביטול פעולה" />
          <PrefSwitch name="directRows" />
          <PrefSwitch name="tapGoal" />
          <PrefSwitch name="timeDetails" />
          <PrefSwitch name="staticProgress" />
          <PrefSwitch name="fullEntry" />
          <PrefSwitch name="fullAdd" />
          <PrefSwitch name="manualIcons" />
          <Advanced part="quickAdd" />
          <Advanced part="personal" />
        </More>
      </>
    )
  if (id === 'look')
    return (
      <>
        <LookGrid />
        <ModePicker />
        {proudDay(user.prefs) && <PrefSwitch name="plainTiles" />}
        <Fold name="טקסט וגודל" icon={Type}>
          {() => <TextOptions key={p.headlineText} />}
        </Fold>
        <Row name={themeTitle} icon={Palette} to={{ kind: 'themes' }} />
        {!p.plainHub && !p.plainChoices && <LiveEditor start={live} />}
        <Row name="התאמת המסך" icon={SlidersHorizontal} to={{ kind: 'studio' }} />
        <More>
          <Row name="תצוגה בנייד" icon={Smartphone} to={{ kind: 'visual' }} />
          <Row name="הממשק שלי" icon={SlidersHorizontal} to={{ kind: 'interface' }} />
          <Row name="נייד ומחוות" icon={Smartphone} to={{ kind: 'mobile' }} />
          <Row name="תצוגת הטבלה" icon={LayoutGrid} to={{ kind: 'tablePrefs' }} />
          <Row name="מסך הבית ומועדפים" icon={Star} to={{ kind: 'home' }} />
          <Row name="סגנון שימוש" icon={ListChecks} to={{ kind: 'styles' }} />
          <Row name="רגעים" icon={Sparkles} to={{ kind: 'momentOptions' }} />
          <Picker name="start" />
          <PrefSwitch name="smartNext" />
          <PrefSwitch name="readingPrompt" />
          <PrefSwitch name="phoneHome" />
        </More>
        <EarlierVersions />
      </>
    )
  if (id === 'clock')
    return (
      <>
        <FeatureToggle k="reminders" name="תזכורות אישיות" />
        {user.features?.reminders && (
          <>
            <Row name="בחירת שעות ופעילויות" icon={Bell} to={{ kind: 'reminders' }} />
            <ReminderChoices />
          </>
        )}
        <Fold name="זמן ומדידה" icon={Clock3}>
          {windowed(<TimeSettings />)}
        </Fold>
        <Fold name="יעדי זמן" icon={Target}>
          {windowed(<TimeGoals />)}
        </Fold>
        <Fold name="תצוגת השעון" icon={Timer}>
          {() => (
            <div className="visual-editor">
              <LayoutControls part="clock" more={false} />
            </div>
          )}
        </Fold>
        <More>
          <PrefSwitch name="watchCard" />
          <PrefSwitch name="externalClock" />
          <PrefSwitch name="dockWatch" />
          {!p.dockWatch && <PrefSwitch name="floatTimer" />}
          <PrefSwitch name="runs" />
          {p.runs && <PrefSwitch name="runNotes" />}
          <PrefSwitch name="parallel" />
          {p.parallel ? <PrefSwitch name="switchSwipe" /> : <PrefSwitch name="autoSwitch" />}
          {user.features?.reminders && <Advanced part="notifications" brief />}
          <Reset category="watches" />
        </More>
      </>
    )
  if (id === 'feel')
    return (
      <>
        <TouchAndSound />
        <PrefSwitch name="hideEvening" />
        <PrefSwitch name="hideMemories" />
        <PrefSwitch name="fewNumbers" />
        <Fold
          name="אור בסימון"
          icon={Sparkles}
          value={p.quietMarks ? 'שקט' : p.plainArt ? 'סימון' : 'אור בנוף'}
        >
          {windowed(<FeedbackPreview />)}
        </Fold>
        <Row name="הרגעים שלי השבוע" icon={History} to={{ kind: 'moments', day: today }} />
        <Row name="מוטיבציה ומשחקיות" icon={Trophy} to={{ kind: 'motivation' }} />
        <Fold name="מעקב וסטטיסטיקה" icon={ChartNoAxesColumn}>
          {() => <ReportOptions />}
        </Fold>
        <More>
          <Row name="משוב ותנועה" icon={Vibrate} to={{ kind: 'feedback' }} />
          <PrefSwitch name="dayCheers" />
          <PrefSwitch name="eveningRecap" />
          <PrefSwitch name="quietUI" />
          <Picker name="messages" />
          <Picker name="motion" />
        </More>
      </>
    )
  return (
    <>
      <Fold name="הפרופיל שלי" icon={UserRound} value={user.name}>
        {windowed(<Settings kind="profile" />)}
      </Fold>
      {user.username ? (
        <Fold name="שינוי סיסמה" icon={Lock}>
          {windowed(<Settings kind="password" />)}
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
        {windowed(<DeviceSettings />)}
      </Fold>
      <More>
        <PrefSwitch name="rememberQueries" />
        <small>עד ארבעה חיפושים אחרונים נשמרים בדפדפן הזה.</small>
        <PrefSwitch name="separate" />
        <InstallButton />
      </More>
      <button className="sign-out" onClick={() => act({}, '', 'logout')}>
        <LogOut size={17} />
        {user.username ? 'יציאה מהחשבון' : 'יציאה ממצב הדגמה'}
      </button>
    </>
  )
}
function LiveEditor({ start }: { start?: number }) {
  const [on, set] = useState(start !== undefined)
  return (
    <div className="nw-fold" data-open={on || undefined}>
      <button
        className="setting-line"
        aria-label="עריכה בתצוגה חיה"
        aria-expanded={on}
        onClick={() => set(!on)}
      >
        <i className="ve-symbol">
          <Pencil size={18} />
        </i>
        <span>עריכה בתצוגה חיה</span>
        <ChevronDown size={18} />
      </button>
      {on && (
        <div className="nw-fold-body">
          <FlowSettings initial={start ?? 1} />
        </div>
      )}
    </div>
  )
}
function ReportOptions() {
  const { user } = useLife()
  return (
    <>
      <PrefSwitch name="coaching" />
      <PrefSwitch name="suggestRoutine" />
      <FeatureToggle k="review" name="סיכום שבועי חכם" />
      <FeatureToggle k="mood" name="מצב רוח ואנרגיה" />
      <PrefSwitch name="insights" />
      {user.prefs?.insights &&
        (['averages', 'comparison', 'popularHours', 'records', 'heatmap', 'forecast'] as const).map(
          (name) => <PrefSwitch key={name} name={name} />,
        )}
      <Reset category="reports" />
    </>
  )
}

// Five rows, a value on each, and everything opens right here.
export function SettingsMap({ section = -1 }: { section?: number }) {
  const { user, connection, stats, today } = useLife()
  const { wallpaper } = useTheme()
  const look = useLookName()
  const p = user.prefs
  const live = section >= 0 && section < 10 ? section : undefined
  const [part, turn] = useState<GroupId | undefined>(
    live !== undefined ? 'look' : section >= 10 ? groupIds[section - 10] : undefined,
  )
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
    <div className="nw-map" data-hub-page={part ? 10 + groupIds.indexOf(part) : -1}>
      {!p?.hideSample && (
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
      )}
      {groupIds.map((id) => {
        const Icon = groupIcons[id],
          on = part === id
        return (
          <section key={id} className="nw-group-row" data-group={id} data-open={on || undefined}>
            <button
              className="area-row"
              aria-label={groupNames[id]}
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
                <strong>{groupNames[id]}</strong>
                <small>{values[id]}</small>
              </span>
              <ChevronDown size={20} />
            </button>
            {on && (
              <div className="nw-group-body customize category-view">
                <GroupBody id={id} live={id === 'look' ? live : undefined} />
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
