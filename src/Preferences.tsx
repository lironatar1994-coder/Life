import { paletteNames, themeTitle, themeSearch } from './themeColors'
import { displayLabels, displayOptions } from './displayText'
import { WeekLine } from './WeekLine'
import { soundNames } from './feedback'
import { useState } from 'react'
import {
  UserRound,
  Palette,
  ListChecks,
  Clock3,
  SlidersHorizontal,
  Search,
  ChevronLeft,
  Check,
  LogOut,
  Star,
  LayoutGrid,
  CalendarCheck,
  Timer,
  PanelsTopLeft,
} from 'lucide-react'
import {
  horizonOn,
  sceneMotionOn,
  sceneModeFor,
  quickPrefs,
  type QuickPref,
  optionValues,
  toolNames,
  type Feature,
  type Preferences,
  type switches,
  type Period,
  type Account,
  glowOn,
} from '../model.ts'
import { Dialog, useLife, type Modal } from './common'
import { addLabels } from './Instant'
import { addActions, allSwipe, prefGroups } from '../model.ts'
import { ToolPicker, tools } from './Tools'
import { TouchAndSound } from './SettingsMap'
import { ReminderChoices } from './Reminders'

type Page = 'advanced' | 'home' | 'appearance' | 'feedback' | 'tablePrefs' | 'mobile'
type SwitchKey = (typeof switches)[number]
const titles = {
  advanced: 'אפשרויות מתקדמות',
  home: 'מסך הבית ומועדפים',
  appearance: 'צבעים וטקסט',
  feedback: 'משוב ותנועה',
  tablePrefs: 'תצוגת הטבלה',
  mobile: 'נייד ונגישות',
}
export const names: Record<SwitchKey, string> = {
  hideEvening: 'בלי הערב שלי',
  hideMemories: 'בלי רגעים שחוזרים',
  fewNumbers: 'פחות מספרים',
  monthAlbum: 'החודש כאלבום',
  smartReminders: 'תזכורות לפי ההרגל שלי',
  eveningNote: 'סיכום הערב בהתראה',
  plainGlow: 'העיצוב שלפני ״השלמתי״',
  plainTiles: 'הפעילויות בשורות',
  plainFlow: 'תצוגת אופק קודמת',
  momentLight: 'נוף מואר ומשוב עדין',
  dayCards: 'גלויות יומיות ושבועיות',
  compactBoard: 'טבלה קומפקטית עם סיכום יומי',
  journalSteps: 'תוספות מהירות ביומן',
  inlineCharts: 'גרף וטבעת במקום אחד',
  momentHub: 'קיצורים אישיים בהגדרות',
  plainColors: 'סימונים בצבע אחיד',
  plainHub: 'תפריט הגדרות רגיל',
  plainRing: 'נתונים ללא טבעת',
  plainBooks: 'רשימת קריאה פשוטה',
  plainCalendar: 'לוח רגיל',
  quietMarks: 'סימון שקט',
  eveningRecap: 'קיצור לסיכום היום בערב',
  plainDay: 'כותרת יום רגילה',
  plainArt: 'נוף ללא התקדמות',
  plainStats: 'נתונים ללא הדגשת הישגים',
  hideMoments: 'הסתרת קיצורי דרך לסיכום השבוע',
  plainNotes: 'יומן ללא סיכום קריאה',
  plainChoices: 'בחירות טקסט בהגדרות',
  rowCountdown: 'טיימר בשורת הפעילות',
  horizon: 'עיצוב אופק',
  wallBottom: 'טפט בתחתית המסך',
  sceneMotion: displayLabels.sceneMotion,
  externalClock: 'סטופר נפרד במקום בשורה',
  smartNext: 'הדגשת הפעולה הבאה',
  readingPrompt: 'עדכון עמוד והערה אחרי קריאה או לימוד',
  coaching: 'המלצה שבועית אישית',
  suggestRoutine: 'הצעת שגרה לפי הפעילות שלי',
  staticProgress: 'סיכום ללא סינון',
  preciseTotal: 'זמן יומי בשעות, דקות ושניות',
  flatJournal: 'תאריך נפרד בכל רשומה ביומן',
  monthTimes: 'זמנים בתצוגה החודשית',
  fullSearch: 'כל תוצאות החיפוש מיד',
  hideQuickPrefs: 'הסתרת ההגדרות המהירות',
  hideSample: 'הסתרת דוגמה חיה',
  tapGoal: 'השלמת כל היעד בלחיצה יומית',
  timeDetails: 'פתיחת פרטים בלחיצה על הזמן',
  bookNotes: 'הערת קריאה לצד שם הספר',
  fixedSpacing: 'מרווחים קבועים בנייד',
  plusRight: 'כפתור ההוספה בצד ימין',
  manualFocus: 'פתיחת מקלדת ידנית',
  fullAdd: 'טופס הוספה מפורט',
  fullEntry: 'חלונית פעילות מפורטת',
  manualIcons: 'בחירת סמל ידנית בלבד',
  dayCheers: 'חגיגה קטנה בהשלמת היום',
  fullToasts: 'הודעות הצלחה צפות',
  classicView: 'ממשק קלאסי',
  previousLook: 'העיצוב הקודם',
  ringStrip: 'טבעות במקום גרף שבועי',
  hideWeekStrip: 'הסתרת שורת הימים',
  hideDayProgress: 'הסתרת סיכום ההשלמות',
  hideRowDetails: 'הסתרת הערות בשורות',
  showActivityIcons: 'סמלים לצד הפעילויות',
  hideDailyTotal: 'הסתרת סך הזמן היומי',
  watchCard: 'סטופר מאויר קבוע במסך הבית',
  dayChart: 'גרף במסך הבית',
  showLandscape: 'פס עולם קבוע במסך הבית',
  detailedWeek: 'טבלה שבועית מפורטת',
  topNavigation: 'ניווט בחלק העליון בנייד',
  showGreeting: 'ברכה אישית בכותרת היום',
  squareMarks: 'סימונים מרובעים',
  wideSettings: 'תשע קטגוריות בהגדרות',
  legacyMenu: 'תפריט הגדרות קלאסי',
  phoneHome: 'פריסה חסכונית בנייד',
  dockWatch: 'הצמדת הסטופר מעל הניווט',
  directRows: 'פעולות ישירות בטבלה',
  switchSwipe: 'החלקה בין סטופרים פעילים',
  skipBuild: 'דילוג על הנפשת התבניות',
  quietUI: 'משוב קצר לסימונים',
  rememberQueries: 'שמירת חיפושים אחרונים במכשיר',
  hideTool: 'הסתרת הכלי הראשי',
  hideBoard: 'הסתרת הטבלה',
  separate: 'פריסה נפרדת לנייד ולמחשב',
  backNav: 'חזרה להגדרה הקודמת בטלפון',
  retap: 'לחיצה חוזרת למעקב של היום',
  shrink: 'צמצום הכותרת בגלילה',
  launch: 'קיצורי דרך מסמל האפליקציה',
  fastAdd: 'תפריט הוספה מהירה',
  autofill: 'השלמת ספר ועמוד',
  typical: 'הצעת כמות נפוצה',
  dayParts: 'התאמת פעילויות לשעת היום',
  yesterday: 'השלמות מאתמול',
  drafts: 'שמירת טיוטות במכשיר',
  ring: 'טבעת התקדמות להיום',
  bars: 'פס התקדמות לכמויות',
  moreIcons: 'צבעים וסמלים נוספים',
  groups: 'תיקיות מתקפלות',
  pinRows: 'נעיצת פעילויות',
  sortDone: 'העברת ביצועים לתחתית',
  delayDone: 'דחיית הסידור לפתיחה הבאה',
  bare: 'תצוגה נקייה',
  swipeRows: 'החלקה על שורת פעילות',
  preview: 'תצוגה מקדימה בעיצוב',
  notifyActions: 'פעולות מהתזכורת',
  bundle: 'איחוד תזכורות',
  quietHours: 'שעות שקטות',
  snoozeCustom: 'דחייה מותאמת אישית',
  increments: 'כפתורי זמן וכמות מותאמים',
  runs: 'פירוט מדידות נפרדות',
  runNotes: 'הערה בסיום מדידה',
  parallel: 'כמה סטופרים במקביל',
  autoSwitch: 'שמירה ומעבר מיידי לסטופר אחר',
  insights: 'דוחות מפורטים וסינון',
  averages: 'ממוצעים לפי פעילות ומדידה',
  comparison: 'השוואה לשבוע שעבר',
  popularHours: 'שעות פעילות נפוצות',
  records: 'שיאים אישיים',
  heatmap: 'מפת חום שנתית',
  forecast: 'תחזית ליעדים השבועיים',
  hideHello: 'הסתרת הברכה',
  hideDate: 'הסתרת התאריך',
  hideChart: 'הסתרת הגרף השבועי',
  today: 'הדגשה נוספת של היום',
  future: 'עמעום ימים עתידיים',
  soften: 'ריכוך פעילויות שהושלמו',
  sticky: 'כותרות ימים קבועות בגלילה',
  swipe: 'מעבר בין שבועות בהחלקה',
  spacious: 'שטח לחיצה מוגדל בטבלה',
  hideActions: 'הסתרת כפתורי הפעולה בשורות',
  taskEditing: 'עריכה ודחייה של משימות',
  vibrate: 'רטט עדין בסימון',
  tones: 'צליל בסימון',
  floatTimer: 'סטופר מוקטן בגלילה',
  timerEdit: 'תיקון בלחיצה על הזמן',
  extendTimer: 'כפתור להוספת חמש דקות',
  highlightRun: 'הדגשת הפעילות הנמדדת',
  finishChoice: 'בחירה מה לשמור בסיום',
  bottomNav: 'ניווט תחתון',
  oneHand: 'מצב יד אחת',
  sheets: 'פתיחת חלונות מלמטה',
  pullClose: 'סגירה בהחלקה למטה',
  stickySave: 'שמירה ליד המקלדת',
  guardEdits: 'הגנה על שינויים שלא נשמרו',
  keepScroll: 'שמירת מיקום הגלילה',
}
export const values = {
  ...displayOptions,
  start: ['שבועי', 'יומי', 'חודשי', 'כמו בפעם האחרונה'],
  order: [
    'סדר רגיל',
    'טבלה תחילה',
    'גרף תחילה',
    'כלים בצד השני',
    'כלי, גרף וטבלה',
    'גרף, כלי וטבלה',
    'טבלה, גרף וכלי',
  ],
  watchSize: ['מלא', 'קומפקטי', 'אוטומטי'],
  density: ['רגילה', 'קומפקטית', 'מרווחת'],
  motion: ['לפי המכשיר', 'אנימציות עדינות', 'הפחתת תנועה'],
  messages: ['כל ההודעות', 'רק שמירה ושינויים חשובים', 'רק שגיאות וביטול'],
  soundSet: soundNames,
  palette: optionValues.palette.map((id) => paletteNames[id]),
}
export const selectTitles = {
  typeface: displayLabels.typeface,
  headline: displayLabels.headline,
  lighting: displayLabels.lighting,
  sceneMode: displayLabels.sceneMode,
  start: 'תצוגה בפתיחה',
  order: 'סדר הרכיבים',
  watchSize: 'גודל הסטופר',
  density: 'צפיפות הטבלה',
  font: displayLabels.font,
  motion: 'תנועה',
  messages: 'הודעות הצלחה',
  soundSet: 'גוון הצליל',
  palette: 'צבע מוביל',
}
export function initialPeriod(user: Account | null | undefined): Period {
  if (user?.prefs?.start === 'last') {
    const period = localStorage.getItem('life-view-' + user.uid)
    return period === 'day' || period === 'month' ? period : 'week'
  }
  return user?.prefs?.start ?? (user?.prefs?.classicView ? 'week' : 'day')
}
export function visualClasses(p?: Preferences) {
  return [
    horizonOn(p) && !p?.plainFlow && 'flow',
    glowOn(p) && 'glow',
    p?.momentLight && 'moment-light',
    p?.compactBoard && 'moment-board',
    !p?.plainColors && 'activity-colors',
    p?.quietMarks && 'quiet-marks',
    p?.plusRight && 'plus-right',
    p?.fixedSpacing && 'fixed-spacing',
    p?.fullToasts && 'floating-notices',
    p?.phoneHome && 'phone-home',
    p?.directRows && 'direct-rows',
    p?.dockWatch && 'clock-dock',
    (p?.phoneHome || p?.shrink) && 'slim-top',
    p?.bare && 'plain-table',
    p?.swipeRows && 'row-swipes',
    p?.today && 'strong-day',
    p?.future && 'dim-future',
    p?.soften && 'dim-done',
    p?.sticky && 'pin-days',
    p?.spacious && 'wide-touch',
    (p?.bottomNav || p?.oneHand || p?.phoneHome) && 'nav-bottom',
    (p?.oneHand || p?.phoneHome) && 'hand-mode',
    p?.sheets && 'mobile-sheets',
    p?.pullClose && 'pull-close',
    p?.stickySave && 'sticky-save',
    'density-' + (p?.density || 'normal'),
    'text-' + (p?.font || 'normal'),
    'palette-' + (p?.palette || 'classic'),
    'motion-' + (p?.motion || 'system'),
  ]
    .filter(Boolean)
    .join(' ')
}
const positive: Partial<Record<SwitchKey, string>> = {
  hideEvening: 'הערב שלי',
  hideMemories: 'רגעים שחוזרים',
  plainGlow: 'מה שהשלמתי במרכז',
  plainTiles: 'הפעילויות כאריחי צבע',
  plainFlow: 'עיצוב הישגים חדש',
  plainColors: 'צבע לכל פעילות',
  plainHub: 'עריכה מתוך התצוגה',
  plainRing: 'טבעת פעילות בנתונים',
  plainBooks: 'כרטיסי ספרים והמשך קריאה',
  plainCalendar: 'נוף בטבלה ולוח צבעוני',
  plainDay: 'הישגים בכותרת היום',
  plainArt: 'נוף שמתפתח עם ההישגים',
  plainStats: 'הדגשת הישגים בטבלה ובנתונים',
  hideMoments: 'קיצורי דרך לסיכום השבוע',
  plainNotes: 'ציר זמן וסיכום קריאה ביומן',
  plainChoices: 'המחשות בהגדרות ובהוספה',
  hideWeekStrip: 'שורת הימים',
  hideDayProgress: 'סיכום ההשלמות',
  hideRowDetails: 'פרטים מתחת לשם הפעילות',
  hideDailyTotal: 'סך הזמן היומי',
  hideQuickPrefs: 'הגדרות מהירות',
  hideSample: 'תצוגה מקדימה חיה',
  hideActions: 'כפתורי פעולה בשורות',
  hideTool: 'הצגת הכלי הראשי',
  hideBoard: 'הצגת הטבלה',
  hideDate: 'הצגת התאריך',
  manualIcons: 'סמל אוטומטי לפי שם הפעילות',
  manualFocus: 'פתיחה ישירה בשדה להקלדה',
  fixedSpacing: 'ריווח אוטומטי לפי גובה המסך',
  staticProgress: 'סינון בלחיצה על סיכום היום',
  timeDetails: 'מדידה נוספת בלחיצה על הזמן',
  fullEntry: 'חלונית מותאמת לפעילות',
  fullAdd: 'טופס הוספה מקוצר',
  flatJournal: 'קיבוץ היומן לפי ימים',
  fullSearch: 'שלוש תוצאות מובילות בחיפוש',
}
export function prefOn(p: Preferences | undefined, key: SwitchKey) {
  if (key === 'sceneMotion') return sceneMotionOn(p)
  if (key === 'showGreeting' && horizonOn(p)) return !p?.hideHello && p?.showGreeting !== false
  const enabled =
    p?.[key] ??
    (key === 'guardEdits' || (key === 'sheets' && !p?.classicView) || (key === 'pullClose' && glowOn(p)))
  return !p?.classicView && positive[key] ? !enabled : enabled
}
export const preferenceName = (key: SwitchKey) => positive[key] || names[key]
export function PrefSwitch({ name }: { name: SwitchKey }) {
  const { user, act, busy } = useLife()
  const invert = !user.prefs?.classicView && !!positive[name]
  const checked = prefOn(user.prefs, name)
  return (
    <label className="tick">
      <span>{invert ? positive[name] : names[name]}</span>
      <input
        disabled={busy}
        type="checkbox"
        data-instant
        checked={checked}
        onChange={(e) => act({ op: 'pref', key: name, val: invert ? !e.target.checked : e.target.checked })}
      />
    </label>
  )
}
export function Picker({ name }: { name: keyof typeof optionValues }) {
  const { user, busy, act, open } = useLife()
  const options = optionValues[name]
  const selected =
    (name === 'sceneMode' ? sceneModeFor(user.prefs) : user.prefs?.[name]) ??
    (name === 'start' && !user.prefs?.classicView
      ? 'day'
      : name === 'messages' && !user.prefs?.classicView
        ? 'useful'
        : options[0])
  const choose = async (val: string) => {
    await act({ op: 'pref', key: name, val })
  }
  if (name === 'headline')
    return (
      <button className="setting-line" onClick={() => open({ kind: 'themes', text: true })}>
        {displayLabels.headline}
        <ChevronLeft size={17} />
      </button>
    )
  if (name === 'palette')
    return (
      <button
        type="button"
        className="setting-line"
        aria-label={themeTitle}
        onClick={() => open({ kind: 'themes' })}
      >
        <Palette size={19} />
        <span>{themeTitle}</span>
        <small>{paletteNames[user.prefs?.palette ?? 'classic']}</small>
        <ChevronLeft size={17} />
      </button>
    )
  return (
    <label className="choice-line">
      {selectTitles[name]}
      <select disabled={busy} value={selected} onChange={(e) => choose(e.target.value)}>
        {options.map((v, i) => (
          <option key={v} value={v}>
            {values[name][i]}
          </option>
        ))}
      </select>
    </label>
  )
}
export function HomeSample() {
  const { user } = useLife(),
    p = user.prefs
  if (p?.classicView || p?.hideSample) return null
  return (
    <div className="kc-sample" role="img" aria-label="דוגמה חיה למסך היום">
      {!p?.hideWeekStrip && (
        <div className="sample-days">
          {!p?.previousLook && !p?.ringStrip && (
            <WeekLine rates={[0.4, 0.95, 0.67, null, null, null, null]} />
          )}
          {['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'].map((v, i) => (
            <span key={v} className={i === 2 ? 'selected' : ''}>
              {v}
            </span>
          ))}
        </div>
      )}
      <div className="sample-row">
        <i>
          <Check size={15} />
        </i>
        {p?.showActivityIcons && <ListChecks size={18} />}
        <span>קריאה{!p?.hideRowDetails && <small>הרגלים אטומיים · עמ׳ 55</small>}</span>
        {!p?.hideActions && <bdi>15 דק׳</bdi>}
      </div>
      {!p?.hideDailyTotal && (
        <small>
          <Timer size={14} />
          {p?.preciseTotal ? '01:45:00' : 'שעה ו־45 דק׳'} היום
        </small>
      )}
    </div>
  )
}
export function QuickSettings() {
  const { user, busy, act } = useLife()
  const keys = user.options?.quickPrefs || quickPrefs.slice(0, 4)
  const label = (key: QuickPref) => (key === 'density' ? 'שורות צפופות' : preferenceName(key))
  const [edit, setEdit] = useState(false)
  function swap(index: number, key: QuickPref) {
    const next = [...keys],
      prior = next.indexOf(key)
    if (prior >= 0) next[prior] = keys[index]
    next[index] = key
    act({ op: 'choice', key: 'quickPrefs', val: next })
  }
  return (
    <details className="kc-fast customize">
      <summary>
        הגדרות מהירות
        <ChevronLeft size={17} />
      </summary>
      <HomeSample />
      {keys.map((name, index) =>
        edit ? (
          <label className="choice-line" key={index}>
            בחירה {index + 1}
            <select value={name} disabled={busy} onChange={(e) => swap(index, e.target.value as QuickPref)}>
              {quickPrefs.map((k) => (
                <option key={k} value={k}>
                  {label(k)}
                </option>
              ))}
            </select>
          </label>
        ) : name === 'density' ? (
          <label key={name} className="tick">
            {label(name)}
            <input
              type="checkbox"
              disabled={busy}
              checked={user.prefs?.density === 'compact'}
              onChange={(e) =>
                act({ op: 'pref', key: 'density', val: e.target.checked ? 'compact' : 'normal' })
              }
            />
          </label>
        ) : (
          <PrefSwitch name={name} key={name} />
        ),
      )}
      <button className="text-btn" onClick={() => setEdit(!edit)}>
        {edit ? 'סיום' : 'בחירת ארבע הגדרות'}
      </button>
    </details>
  )
}
export function InterfaceOptions() {
  const { user, open } = useLife()
  const p = user.prefs
  const glow = glowOn(p)
  return (
    <Dialog title="הממשק שלי" close={() => open(null)}>
      <div className="customize category-view kc-options">
        <HomeSample />
        {!glow && !p?.classicView && !p?.previousLook && (
          <>
            <PrefSwitch name="horizon" />
            {p?.horizon && (
              <>
                <button className="setting-line" onClick={() => open({ kind: 'themes', walls: true })}>
                  נוף, תאורה וצבעים
                </button>
                <PrefSwitch name="smartNext" />
                <PrefSwitch name="externalClock" />
                <PrefSwitch name="readingPrompt" />
              </>
            )}
          </>
        )}
        {!glow && (
          <>
            {!p?.classicView && <PrefSwitch name="previousLook" />}
            <PrefSwitch name="classicView" />
            <small>
              {p?.classicView
                ? 'הממשק הקלאסי פעיל. כיבוי יחזיר את מסך היום.'
                : 'שינוי העיצוב שומר על הפעילויות ועל היומן.'}
            </small>
          </>
        )}
        <Picker name="start" />
        {!p?.classicView && (
          <>
            <details open className="adv">
              <summary>היום והטבלה</summary>
              <PrefSwitch name="hideWeekStrip" />
              {!p?.previousLook && !p?.hideWeekStrip && <PrefSwitch name="ringStrip" />}
              <PrefSwitch name="hideDayProgress" />
              <PrefSwitch name="hideDailyTotal" />
              <PrefSwitch name="showActivityIcons" />
              <PrefSwitch name="hideRowDetails" />
              <PrefSwitch name="squareMarks" />
              <PrefSwitch name="detailedWeek" />
              <PrefSwitch name="monthTimes" />
              <PrefSwitch name="preciseTotal" />
              <PrefSwitch name="flatJournal" />
              <PrefSwitch name="bookNotes" />
            </details>
            <details className="adv">
              <summary>פעולות וטפסים</summary>
              <PrefSwitch name="staticProgress" />
              <PrefSwitch name="tapGoal" />
              <PrefSwitch name="timeDetails" />
              <PrefSwitch name="fullAdd" />
              <PrefSwitch name="manualIcons" />
              <PrefSwitch name="fullEntry" />
              <PrefSwitch name="manualFocus" />
              <PrefSwitch name="stickySave" />
            </details>
            <details className="adv">
              <summary>כלים ומשחקיות</summary>
              <PrefSwitch name="watchCard" />
              {user.layout?.tool && user.layout.tool !== 'timer' && (
                <small>הכרטיס יוצג כשהסטופר ייבחר ככלי הראשי.</small>
              )}
              <PrefSwitch name="dayChart" />
              <PrefSwitch name="showLandscape" />
              <ToolPicker />
              <button className="setting-line" onClick={() => open({ kind: 'motivation' })}>
                מוטיבציה ומשחקיות
                <ChevronLeft size={17} />
              </button>
            </details>
            <details className="adv">
              <summary>כותרת וניווט</summary>
              <PrefSwitch name="showGreeting" />
              <PrefSwitch name="hideDate" />
              <PrefSwitch name="topNavigation" />
              <PrefSwitch name="plusRight" />
              <PrefSwitch name="fixedSpacing" />
              <PrefSwitch name="swipe" />
              <PrefSwitch name="keepScroll" />
            </details>
            <details className="adv">
              <summary>תפריט ההגדרות</summary>
              <PrefSwitch name="hideQuickPrefs" />
              <PrefSwitch name="hideSample" />
              <PrefSwitch name="fullSearch" />
              {!glow && <PrefSwitch name="wideSettings" />}
            </details>
          </>
        )}
        <button className="setting-line" onClick={() => open({ kind: 'studio' })}>
          התאמת המסך
          <ChevronLeft size={17} />
        </button>
      </div>
    </Dialog>
  )
}
export function PreferencesDialog({ kind }: { kind: Page }) {
  const { user, open, act, busy, today, go } = useLife()
  const prefs = user.prefs
  const fav = prefs?.favorites || []
  const presets = [
    ['minimal', 'מינימליסטי', LayoutGrid],
    ['daily', 'יומי', CalendarCheck],
    ['measure', 'מדידות', Timer],
    ['full', 'מלא', PanelsTopLeft],
  ] as const
  return (
    <Dialog
      title={kind === 'mobile' && !prefs?.legacyMenu ? 'נייד ומחוות' : titles[kind]}
      close={() => open(null)}
    >
      <div className="customize preference-form">
        {kind === 'advanced' && <Advanced />}
        {kind === 'advanced' && (
          <>
            <details className="adv">
              <summary>מדידות וסטופרים</summary>
              <PrefSwitch name="runs" />
              <PrefSwitch name="runNotes" />
              <small>הפירוט נשמר ממועד ההפעלה. אפשר להוסיף הערה גם מתוך הפירוט.</small>
              <PrefSwitch name="autoSwitch" />
              <PrefSwitch name="parallel" />
              <small>
                במצב מקביל, הפעלת סטופר נוסף משאירה את הקודם פעיל. הזמן הכולל הוא סכום המדידות, כולל חפיפות.
                לחיצה על שם הסטופר מחליפה ביניהם.
              </small>
              <Reset category="watches" />
            </details>
            <details className="adv">
              <summary>דוחות ויעדים</summary>
              <PrefSwitch name="coaching" />
              <PrefSwitch name="suggestRoutine" />
              <PrefSwitch name="insights" />
              <small>בסטטיסטיקה יופיע דוח מתקפל עם סינון לפי פעילות ותאריכים. אפשר לבחור מה לכלול בו.</small>
              <PrefSwitch name="averages" />
              <PrefSwitch name="comparison" />
              <PrefSwitch name="popularHours" />
              <PrefSwitch name="records" />
              <PrefSwitch name="heatmap" />
              <PrefSwitch name="forecast" />
              <Reset category="reports" />
            </details>
          </>
        )}
        {kind === 'home' && (
          <>
            <section>
              <details className="adv" open={prefs?.legacyMenu || undefined}>
                <summary>תצורות נוספות</summary>
                <div className="preset-grid">
                  {presets.map(([key, label, Icon]) => (
                    <button
                      key={key}
                      disabled={busy}
                      onClick={async () => {
                        if (await act({ op: 'preset', key }, 'מסך הבית עודכן')) {
                          go('track', key === 'daily' ? 'day' : 'week', today)
                          open(null)
                        }
                      }}
                    >
                      <Icon size={20} />
                      {label}
                    </button>
                  ))}
                </div>
                <small>בחירת תצורה משנה את התצוגה בלבד. הפעילויות והיומן נשמרים.</small>
              </details>
            </section>
            <section>
              <PrefSwitch name="separate" />
              {prefs?.separate && (
                <small>השינויים יחולו על סוג המסך הנוכחי. כיבוי יחזיר את הפריסה המשותפת.</small>
              )}
              <button className="setting-line" onClick={() => open({ kind: 'interface' })}>
                הממשק שלי
                <ChevronLeft size={17} />
              </button>
              <Picker name="start" />
              <Picker name="order" />
              {prefs?.classicView ? (
                <>
                  <PrefSwitch name="hideChart" />
                  <PrefSwitch name="hideHello" />
                </>
              ) : (
                <>
                  <PrefSwitch name="dayChart" />
                  <PrefSwitch name="showGreeting" />
                </>
              )}
              <PrefSwitch name="hideDate" />
              <Scenes />
            </section>
            <section>
              <h3>
                <Star size={16} /> כלים מועדפים · {fav.length} מתוך 4
              </h3>
              <small>המועדפים יופיעו ראשונים בלחיצה על שם הכלי.</small>
              <div className="favorites">
                {toolNames
                  .filter((k) => k !== 'none')
                  .map((id) => (
                    <button
                      key={id}
                      disabled={busy || (!fav.includes(id) && fav.length === 4)}
                      aria-pressed={fav.includes(id)}
                      onClick={() =>
                        act({
                          op: 'pref',
                          key: 'favorites',
                          val: fav.includes(id) ? fav.filter((f) => f !== id) : [...fav, id],
                        })
                      }
                    >
                      {tools[id].label}
                    </button>
                  ))}
              </div>
              <button className="text-btn" onClick={() => open({ kind: 'layout' })}>
                בחירת הכלי הראשי
                <ChevronLeft size={15} />
              </button>
            </section>
          </>
        )}
        {kind === 'appearance' && (
          <>
            <Picker name="typeface" />
            {horizonOn(prefs) && <Picker name="headline" />}
            {prefs?.classicView ? (
              <PrefSwitch name="preview" />
            ) : (
              <>
                <HomeSample />
                <PrefSwitch name="hideSample" />
              </>
            )}
            {prefs?.classicView && prefs?.preview && (
              <div className="demo-view">
                <b>היום שלי</b>
                <span>קריאה</span>
                <bdi>00:15:00</bdi>
                <Check />
              </div>
            )}
            <Picker name="palette" />
            <PrefSwitch name="moreIcons" />
            <section>
              <Picker name="font" />
              <button className="text-btn" onClick={() => open({ kind: 'device' })}>
                מצב כהה ואוטומטי
                <ChevronLeft size={14} />
              </button>
            </section>
          </>
        )}
        {kind === 'feedback' && (
          <>
            {!prefs?.classicView && !prefs?.plainChoices && (
              <button className="ve-open" onClick={() => open({ kind: 'visual', tab: 'touch' })}>
                <Check size={18} />
                ניסוי סימון, צליל ורטט
                <ChevronLeft size={16} />
              </button>
            )}
            <section>
              {!prefs?.classicView && (
                <>
                  <PrefSwitch name="dayCheers" />
                  <PrefSwitch name="fullToasts" />
                </>
              )}
              <PrefSwitch name="quietUI" />
              <Picker name="messages" />
              <Picker name="motion" />
              {prefs?.motion !== 'reduce' && <PrefSwitch name="skipBuild" />}
            </section>
            <section>
              {glowOn(prefs) ? (
                <TouchAndSound />
              ) : (
                <>
                  <PrefSwitch name="vibrate" />
                  <PrefSwitch name="tones" />
                  {prefs?.tones && <Picker name="soundSet" />}
                </>
              )}
              <small>צליל ורטט יופעלו במכשירים תומכים. הגדרת הפחתת תנועה במכשיר קודמת לבחירה כאן.</small>
            </section>
          </>
        )}
        {kind === 'mobile' && (
          <>
            {!prefs?.classicView && (
              <button className="ve-open" onClick={() => open({ kind: 'visual', tab: 'touch' })}>
                <SlidersHorizontal size={18} />
                המחשת מחוות וסימון
                <ChevronLeft size={16} />
              </button>
            )}
            <section>
              <h3>מסך וניווט</h3>
              <PrefSwitch name="phoneHome" />
              {prefs?.classicView ? (
                <small>כותרת קצרה וניווט תחתון עם פלוס במרכז. התצוגה במחשב נשארת כמו שהיא.</small>
              ) : (
                <>
                  <PrefSwitch name="plusRight" />
                  <PrefSwitch name="fixedSpacing" />
                  <PrefSwitch name="manualFocus" />
                </>
              )}
              {!prefs?.phoneHome && (
                <>
                  <PrefSwitch name="oneHand" />
                  <small>במצב יד אחת ההוספה וההגדרות זמינות בתחתית המסך.</small>
                  {prefs?.classicView ? (
                    <>
                      {!prefs?.oneHand && <PrefSwitch name="bottomNav" />}
                      <PrefSwitch name="shrink" />
                    </>
                  ) : (
                    !prefs?.oneHand && <PrefSwitch name="topNavigation" />
                  )}
                </>
              )}
              <PrefSwitch name="retap" />
              <PrefSwitch name="backNav" />
            </section>
            <section>
              <h3>מחוות וחלונות</h3>
              {!prefs?.classicView && <PrefSwitch name="swipe" />}
              <PrefSwitch name="swipeRows" />
              {prefs?.swipeRows && <SwipeOptions />}
              {prefs?.parallel && <PrefSwitch name="switchSwipe" />}
              <PrefSwitch name="sheets" />
              <PrefSwitch name="stickySave" />
              <PrefSwitch name="pullClose" />
              <small>בסגירה בגרירת הכותרת למטה תמיד תופיע אזהרה אם יש שינויים בטופס.</small>
            </section>
            <section>
              <details className="adv">
                <summary>גישה מהירה ושמירה</summary>
                <PrefSwitch name="launch" />
                {prefs?.launch && <small>קיצורי הסמל תלויים במכשיר. בחלק מהדפדפנים נדרשת התקנה מחדש.</small>}
                <PrefSwitch name="guardEdits" />
                <PrefSwitch name="keepScroll" />
                <small>אפשרויות אלו חלות גם במחשב.</small>
              </details>
            </section>
          </>
        )}
        {kind === 'tablePrefs' && (
          <>
            {!prefs?.classicView && !prefs?.plainChoices && (
              <button className="ve-open" onClick={() => open({ kind: 'visual' })}>
                <SlidersHorizontal size={18} />
                תצוגה מקדימה של השורות
                <ChevronLeft size={16} />
              </button>
            )}
            <section>
              <PrefSwitch name="directRows" />
              <small>
                לחיצה ארוכה על שם פותחת עריכה. לחיצה על הזמן או על סמל הכמות פותחת את הפרטים המתאימים.
              </small>
              <PrefSwitch name="bare" />
              <Picker name="density" />
              <PrefSwitch name="spacious" />
              <PrefSwitch name="hideActions" />
              <small>במסך צר שם הפעילות מוצג מעל ימי השבוע, כך שכל משבצת מקבלת יותר מקום.</small>
            </section>
            <section>
              <PrefSwitch name="today" />
              <PrefSwitch name="future" />
              <PrefSwitch name="soften" />
            </section>
            <section>
              <PrefSwitch name="ring" />
              <PrefSwitch name="bars" />
              <PrefSwitch name="sticky" />
              <PrefSwitch name="swipe" />
            </section>
          </>
        )}
        {kind !== 'advanced' && <Reset category={kind} />}
      </div>
    </Dialog>
  )
}
type Link = [string, Modal, string?]
type Group = [string, typeof UserRound, Link[]]
export const searchOptions: [Feature, string, Modal?][] = [
  ['vacation', 'חופשה ומנוחה', { kind: 'rest' }],
  ['weekly', 'יעדים שבועיים גמישים', { kind: 'weekly' }],
  ['reminders', 'תזכורות אישיות', { kind: 'reminders' }],
  ['order', 'סידור פעילויות', { kind: 'order' }],
  ['focus', 'מצב פוקוס'],
  ['quick', 'פעולות מהירות'],
  ['undo', 'ביטול פעולה'],
  ['continue', 'המשך מהפעם האחרונה'],
  ['duplicate', 'שכפול פעילות'],
  ['mood', 'מצב רוח ואנרגיה'],
  ['review', 'סיכום שבועי חכם'],
]
export function SettingsHome({ searchText = '' }: { searchText?: string }) {
  const { user, act, open, busy } = useLife()
  const [search, filter] = useState(searchText)
  const [active, only] = useState(false)
  const [manage, edit] = useState(false)
  const pins = user.options?.pins || []
  const q = search.trim()
  const groups: Group[] = [
    [
      'החשבון שלי',
      UserRound,
      [
        ['פרופיל והעדפות סטופר', { kind: 'profile' }, 'שם תצוגה סימון אוטומטי'],
        user.username
          ? ['שינוי סיסמה', { kind: 'password' }]
          : ['הרשמה לחשבון אישי', { kind: 'auth', mode: 'register' }, 'כניסה'],
      ],
    ],
    [
      'מראה ותצוגה',
      Palette,
      [
        ['התאמת המסך', { kind: 'layout' }, 'כלי סטופר מונה משימות תאריך עברי'],
        ['הממשק שלי', { kind: 'interface' }, 'הממשק החדש והקלאסי עיצוב שורת ימים ברכה סטופר קבוע'],
        [titles.home, { kind: 'home' }, 'פתיחה ברכה סדר גרף יומי שבועי חודשי'],
        [titles.tablePrefs, { kind: 'tablePrefs' }, 'צפיפות כותרות גלילה החלקה ריווח'],
        [themeTitle, { kind: 'themes' }, themeSearch],
        [titles.appearance, { kind: 'appearance' }, 'גודל כתב גופן נגישות'],
        [titles.mobile, { kind: 'mobile' }, 'נייד מקלדת ניווט חלונות אגודל מחוות שמירה ביטול הגנה'],
      ],
    ],
    [
      'הפעילויות שלי',
      ListChecks,
      [
        ['לחיצות וקיצורים', { kind: 'taps' }, 'קיצורי דרך פעולה מרחק הליכה דחיית משימות'],
        ['מוטיבציה ומשחקיות', { kind: 'motivation' }, 'אתגרים עולם רצפים'],
        ['תבניות מעקב', { kind: 'plans' }, 'טמפלייטים טבלאות תוכניות'],
        ['ניהול פעילויות', { kind: 'manage' }, 'תדירות ארכיון עריכה'],
        ['שגרת היום', { kind: 'daily' }, 'לחיצה דילוג חופשה'],
        ['תוספות אישיות', { kind: 'extras' }, 'סידור שבועי מצב רוח'],
      ],
    ],
    [
      'מדידות ותזכורות',
      Clock3,
      [
        ['זמן ומדידה', { kind: 'timeSettings' }, 'סיום היום טיימר פומודורו סטופר שנשכח'],
        ['יעדי זמן', { kind: 'timeGoals' }],
        ['תזכורות', { kind: user.features?.reminders ? 'reminders' : 'extras' }, 'שעות דחייה'],
      ],
    ],
    [
      'העדפות ונתונים',
      SlidersHorizontal,
      [
        [
          titles.advanced,
          { kind: 'advanced' },
          'סטופרים דוחות שיאים הוספה מהירה שגרה שעות תיקיות נעיצה התראות',
        ],
        [titles.feedback, { kind: 'feedback' }, 'הודעות אנימציה צליל רטט'],
        ['המכשיר והנתונים', { kind: 'device' }, 'סנכרון אקסל excel ייצוא אינטרנט מצב כהה התקנה אוטומטי'],
      ],
    ],
  ]
  const links = groups.flatMap((item) => item[2])
  const visible = active
    ? []
    : groups
        .map(([name, Icon, links]) => ({
          name,
          Icon,
          links: links.filter(([label, , more]) => [name, label, more].join(' ').includes(q)),
        }))
        .filter((g) => g.links.length)
  const found =
    q || active
      ? searchOptions.filter(([k, name]) => name.includes(q) && (!active || user.features?.[k]))
      : []
  const flags =
    q || active
      ? (Object.keys(names) as SwitchKey[]).filter(
          (k) => k !== 'sceneMotion' && names[k].includes(q) && (!active || user.prefs?.[k]),
        )
      : []
  const pick =
    q || active
      ? (Object.keys(selectTitles) as (keyof typeof selectTitles)[]).filter(
          (k) =>
            (!active || (user.prefs?.[k] && user.prefs[k] !== optionValues[k][0])) &&
            (k !== 'palette' || active) &&
            (selectTitles[k].includes(q) || values[k].some((v) => v.includes(q))),
        )
      : []
  const activities = q && !active ? user.activities.filter((a) => !a.archived && a.name.includes(q)) : []
  return (
    <Dialog title="הגדרות" close={() => open(null)}>
      <div className="preferences">
        <button className="text-btn" onClick={() => act({ op: 'pref', key: 'legacyMenu', val: false })}>
          מעבר להגדרות החדשות
        </button>
        <label className="pref-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="חיפוש בהגדרות"
            placeholder="חיפוש הגדרה או פעילות"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <div className="pref-bar">
          <button
            aria-pressed={active}
            onClick={() => {
              only(!active)
              edit(false)
            }}
          >
            רק מה שפעיל
          </button>
          <button
            aria-pressed={manage}
            onClick={() => {
              edit(!manage)
              only(false)
            }}
          >
            <Star size={15} /> {manage ? 'סיום נעיצה' : 'נעיצת הגדרות'}
          </button>
        </div>
        {!manage && !active && !q && pins.length > 0 && (
          <div className="quick-values">
            {pins.map((label) => {
              const item = links.find((x) => x[0] === label)
              return (
                item && (
                  <button key={label} aria-label={'נעוץ · ' + label} onClick={() => open(item[1])}>
                    {label}
                  </button>
                )
              )
            })}
          </div>
        )}
        {(q || active) && !manage && (
          <div className="customize search-options">
            {found.map(([key, name, target]) => (
              <div key={key}>
                <label className="tick">
                  {name}
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={!!user.features?.[key]}
                    onChange={(e) => act({ op: 'feature', key, enabled: e.target.checked })}
                  />
                </label>
                {user.features?.[key] && target && (
                  <button className="text-btn" onClick={() => open(target)}>
                    הגדרת {name}
                    <ChevronLeft size={15} />
                  </button>
                )}
              </div>
            ))}
            {flags.map((k) => (
              <PrefSwitch name={k} key={k} />
            ))}
            {pick.map((k) => (
              <Picker key={k} name={k} />
            ))}
            {activities.map((a) => (
              <button key={a.id} className="text-btn" onClick={() => open({ kind: 'activity', id: a.id })}>
                עריכת {a.name}
                <ChevronLeft size={16} />
              </button>
            ))}
            {!(found.length + visible.length + flags.length + pick.length + activities.length) && (
              <p role="status">אין התאמה. אפשר לנסות ״גרף״ או ״חופשה״.</p>
            )}
          </div>
        )}
        {visible.map(({ name, Icon, links }) => (
          <section key={name}>
            <Icon size={19} />
            <div>
              <h3>{name}</h3>
              <div className="pref-links">
                {links.map(([label, target]) => (
                  <button
                    aria-label={label}
                    key={label}
                    disabled={busy}
                    aria-pressed={manage ? pins.includes(label) : undefined}
                    onClick={() =>
                      manage
                        ? act({
                            op: 'choice',
                            key: 'pins',
                            val: pins.includes(label) ? pins.filter((k) => k !== label) : [...pins, label],
                          })
                        : open(target)
                    }
                  >
                    {manage && (pins.includes(label) ? '★ ' : '☆ ')}
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ))}
        {!active && !manage && (!q || 'יציאה מהחשבון'.includes(q)) && (
          <button className="sign-out" onClick={() => act({}, '', 'logout')}>
            <LogOut size={16} />
            {user.username ? 'יציאה מהחשבון' : 'יציאה ממצב הדגמה'}
          </button>
        )}
      </div>
    </Dialog>
  )
}

export function Reset({ category }: { category: keyof typeof prefGroups }) {
  const { act, busy } = useLife()
  const [confirm, ask] = useState(false)
  return (
    <details className="reset-menu">
      <summary>איפוס הקטגוריה</summary>
      <button
        type="button"
        className="reset-group"
        disabled={busy}
        onClick={async () => {
          if (!confirm) return ask(true)
          if (await act({ op: 'resetPrefs', key: category }, 'הקטגוריה אופסה')) ask(false)
        }}
      >
        {confirm ? 'אישור איפוס הקטגוריה בלבד' : 'חזרה להגדרות הרגילות'}
      </button>
    </details>
  )
}
function Scenes() {
  const { user, act, open, busy } = useLife()
  const [remove, arm] = useState('')
  return (
    <details className="adv">
      <summary>פריסות אישיות</summary>
      <small>לשמירה של המראה, הטבלה, הכלי הראשי והעדפות הנייד.</small>
      {user.scenes?.map((s) => (
        <div key={s.name} className="scene-row">
          <button
            disabled={busy}
            onClick={async () => {
              if (await act({ op: 'scene', name: s.name })) open(null)
            }}
          >
            {s.name}
          </button>
          <button
            disabled={busy}
            onClick={() =>
              remove === s.name ? act({ op: 'scene', name: s.name, remove: true }) : arm(s.name)
            }
          >
            {remove === s.name ? 'אישור מחיקה' : 'הסרה'}
          </button>
        </div>
      ))}
      <form
        className="inline-edit"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = e.currentTarget
          if (await act({ op: 'scene', save: true, name: new FormData(f).get('name') })) f.reset()
        }}
      >
        <input name="name" data-instant placeholder="שם לפריסה הנוכחית" maxLength={32} required />
        <button className="text-btn" disabled={busy}>
          שמירת פריסה
        </button>
      </form>
    </details>
  )
}
function SwipeOptions() {
  const { user, act, busy } = useLife()
  return (
    <>
      <small>מחליקים לרוחב השורה. כאשר גם מעבר בין שבועות פעיל, מחליקים על כותרת הימים למעבר שבוע.</small>
      {(['right', 'left'] as const).map((dir) => (
        <label key={dir} className="choice-line">
          {dir === 'right' ? 'החלקה ימינה' : 'החלקה שמאלה'}
          <select
            disabled={busy}
            value={user.options?.[dir] || (dir === 'right' ? 'check' : 'note')}
            onChange={(e) => act({ op: 'choice', key: dir, val: e.target.value })}
          >
            {allSwipe.map((k) => (
              <option key={k} value={k}>
                {addLabels[k]}
              </option>
            ))}
          </select>
        </label>
      ))}
    </>
  )
}
function Sequence({ what }: { what: 'times' | 'amounts' | 'later' }) {
  const { user, act, busy } = useLife()
  const label = what === 'times' ? 'דקות' : what === 'amounts' ? 'כמויות' : 'משך דחייה בדקות'
  const values =
    user.options?.[what] ?? (what === 'times' ? [5, 15, 30] : what === 'amounts' ? [1, 2, 5] : 15)
  return (
    <form
      className="inline-edit"
      onSubmit={(e) => {
        e.preventDefault()
        const val = String(new FormData(e.currentTarget).get('values')).trim()
        act(
          {
            op: 'choice',
            key: what,
            val: what === 'later' ? Number(val) : [...new Set(val.split(/[, ]+/).map(Number))],
          },
          'נשמר',
        )
      }}
    >
      <label>
        {label}
        <input
          data-instant
          key={String(values)}
          name="values"
          required
          dir="ltr"
          defaultValue={String(values)}
        />
      </label>
      <button className="text-btn" disabled={busy}>
        עדכון {label}
      </button>
    </form>
  )
}
// brief leaves out the reminder choices, for a page that already shows them.
export function Advanced({
  part,
  brief,
}: {
  part?: 'quickAdd' | 'personal' | 'notifications'
  brief?: boolean
}) {
  const { user, act, busy, open } = useLife()
  const p = user.prefs || {},
    opts = user.options || {}
  const actions = opts.add || addActions
  return (
    <>
      {(!part || part === 'quickAdd') && (
        <details className="adv">
          <summary>הוספה מהירה וכמויות</summary>
          <PrefSwitch name="fastAdd" />
          {p.fastAdd && (
            <>
              <label className="choice-line">
                לחיצה על הפלוס
                <select
                  disabled={busy}
                  value={opts.primary || 'menu'}
                  onChange={(e) => act({ op: 'choice', key: 'primary', val: e.target.value })}
                >
                  {(['menu', ...addActions] as const).map((k) => (
                    <option key={k} value={k}>
                      {addLabels[k]}
                    </option>
                  ))}
                </select>
              </label>
              <small>לחיצה ארוכה תפתח את התפריט המלא. בחירת הפעולות שיופיעו בו</small>
              <div className="quick-values">
                {addActions.map((k) => (
                  <button
                    key={k}
                    disabled={busy || (actions.length === 1 && actions.includes(k))}
                    aria-pressed={actions.includes(k)}
                    onClick={() =>
                      act({
                        op: 'choice',
                        key: 'add',
                        val: actions.includes(k) ? actions.filter((x) => x !== k) : [...actions, k],
                      })
                    }
                  >
                    {addLabels[k]}
                  </button>
                ))}
              </div>
            </>
          )}
          <PrefSwitch name="typical" />
          <PrefSwitch name="increments" />
          {p.increments && (
            <>
              <small>עד ארבעה מספרים מופרדים בפסיקים.</small>
              <Sequence what="times" />
              <Sequence what="amounts" />
            </>
          )}
          <Reset category="quickAdd" />
        </details>
      )}
      {(!part || part === 'personal') && (
        <details className="adv">
          <summary>סידור ושגרת היום</summary>
          <PrefSwitch name="groups" />
          <PrefSwitch name="pinRows" />
          <PrefSwitch name="dayParts" />
          {(p.groups || p.pinRows || p.dayParts) && (
            <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
              שיוך ועריכה לכל פעילות
              <ChevronLeft size={16} />
            </button>
          )}
          <PrefSwitch name="sortDone" />
          {p.sortDone && <PrefSwitch name="delayDone" />}
          <PrefSwitch name="yesterday" />
          <PrefSwitch name="autofill" />
          <PrefSwitch name="drafts" />
          {p.drafts && (
            <small>
              טיוטות של טקסט נשמרות במכשיר הזה עד לשמירה או ליציאה מהחשבון. מומלץ במכשיר פרטי בלבד.
            </small>
          )}
          <Reset category="personal" />
        </details>
      )}
      {(!part || part === 'notifications') && (
        <details className="adv">
          <summary>התראות חכמות</summary>
          {!user.features?.reminders && (
            <button
              className="text-btn"
              disabled={busy}
              onClick={() => act({ op: 'feature', key: 'reminders', enabled: true })}
            >
              הפעלת תזכורות
            </button>
          )}
          {user.features?.reminders && (
            <button className="text-btn" onClick={() => open({ kind: 'reminders' })}>
              בחירת שעות ופעילויות
              <ChevronLeft size={16} />
            </button>
          )}
          {!brief && <ReminderChoices />}
          <PrefSwitch name="bundle" />
          <PrefSwitch name="quietHours" />
          {p.quietHours && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                act(
                  { op: 'choice', key: 'silence', val: new FormData(e.currentTarget).getAll('time') },
                  'השעות נשמרו',
                )
              }}
            >
              <div className="pair">
                {['משעה', 'עד שעה'].map((label, i) => (
                  <label key={label}>
                    {label}
                    <input
                      type="time"
                      name="time"
                      required
                      data-instant
                      defaultValue={(opts.silence || ['22:00', '07:00'])[i]}
                    />
                  </label>
                ))}
              </div>
              <button className="text-btn" disabled={busy}>
                עדכון שעות שקטות
              </button>
            </form>
          )}
          <PrefSwitch name="snoozeCustom" />
          {p.snoozeCustom && <Sequence what="later" />}
          <Reset category="notifications" />
        </details>
      )}
    </>
  )
}
