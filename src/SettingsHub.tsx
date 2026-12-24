import { InstallButton } from './Install'
import { useState, useRef } from 'react'
import { FlowSettings } from './FlowSettings'
import { MomentHub } from './MomentSettings'
import {
  Bell,
  Trophy,
  Clock3,
  UserRound,
  Palette,
  ChartNoAxesColumn,
  ListChecks,
  Smartphone,
  PanelsTopLeft,
  BookOpen,
  Timer,
  SlidersHorizontal,
  CalendarDays,
  Table2,
  LayoutGrid,
  Type,
  Plus,
  Target,
  Vibrate,
  Zap,
  ChevronLeft,
  Star,
  Sparkles,
  Search,
  LogOut,
  History,
} from 'lucide-react'
import {
  flowOn,
  glowOn,
  optionValues,
  prefGroups,
  type Account,
  type Preferences,
  type Feature,
} from '../model.ts'
import { Badge, Dialog, useLife, type Modal } from './common'
import {
  names,
  QuickSettings,
  preferenceName,
  prefOn,
  selectTitles,
  values,
  searchOptions,
  Picker,
  PrefSwitch,
  Advanced,
  Reset,
} from './Preferences'
import { themeTitle, themeSearch, paperNames, waterSearch } from './themeColors'
import { tools } from './Tools'
import { FeatureToggle, GroupBody, groupIds, groupNames, SettingsMap, type GroupId } from './SettingsMap'

const areas = {
  look: [Palette, 'מראה ומסך הבית', 'פריסה, טבלה, צבעים וגודל טקסט'],
  mobile: [Smartphone, 'נייד ומחוות', 'ניווט, החלקות ושימוש ביד אחת'],
  activities: [ListChecks, 'הפעילויות שלי', 'עריכה, סדר, תיקיות ותדירות'],
  quick: [Zap, 'פעולות מהירות', 'כפתור הפלוס, לחיצות וקיצורים'],
  clock: [Clock3, 'זמן ומדידות', 'סטופר, טיימר ויעדי זמן'],
  alerts: [Bell, 'התראות', 'תזכורות, דחייה ושעות שקטות'],
  reports: [ChartNoAxesColumn, 'מעקב וסטטיסטיקה', 'התקדמות, דוחות ויעדים'],
  game: [Trophy, 'מוטיבציה ומשחקיות', 'עולם אישי, רצפים, משימות ופרסים'],
  account: [UserRound, 'חשבון ונתונים', 'פרופיל, הגדרות מכשיר וייצוא'],
} as const
export type SectionId = keyof typeof areas
const primaryAreas: SectionId[] = ['activities', 'look', 'clock', 'game', 'quick', 'account']
const compactAreas = {
  ...areas,
  look: [Palette, 'מראה ומסך הבית', 'ממשק, צבעים, גודל טקסט ונתונים'],
  quick: [Smartphone, 'התנהגות ונגישות', 'מחוות, לחיצות וקיצורים'],
  clock: [Clock3, 'זמן ותזכורות', 'סטופר, טיימר, יעדים והתראות'],
  game: [Trophy, 'מוטיבציה', 'משחקיות, רצפים, אתגרים ופרסים'],
} as const
const compactMenu = (p?: Preferences) => !p?.classicView && !p?.wideSettings
const ids = Object.keys(areas) as SectionId[]
// The map has five groups. The nine areas of the wide menu are still used by links and by search.
const mapOn = (p?: Preferences) => glowOn(p) && !p?.wideSettings
const groupOf: Record<SectionId, GroupId> = {
  look: 'look',
  mobile: 'look',
  activities: 'activities',
  quick: 'activities',
  clock: 'clock',
  alerts: 'clock',
  reports: 'feel',
  game: 'feel',
  account: 'account',
}
const areaTarget = (id: SectionId): Modal =>
  id === 'game' ? { kind: 'motivation' } : id === 'mobile' ? { kind: 'mobile' } : { kind: 'category', id }
type Link = [string, Modal, string?, string?]
type Flag = keyof typeof names
type PickKey = keyof typeof selectTitles
const groups: Record<string, SectionId> = {
  home: 'look',
  appearance: 'look',
  tablePrefs: 'look',
  mobile: 'mobile',
  feedback: 'alerts',
  watches: 'clock',
  personal: 'activities',
  notifications: 'alerts',
  reports: 'reports',
  quickAdd: 'quick',
}
const flagArea = (k: string): SectionId => {
  if (k === 'legacyMenu' || k === 'rememberQueries') return 'account'
  if (k === 'watchSize' || k === 'dockWatch' || k === 'switchSwipe') return 'clock'
  if (k === 'taskEditing' || k === 'directRows') return 'quick'
  const g = Object.entries(prefGroups).find(([, list]) => (list as readonly string[]).includes(k))
  return groups[g?.[0] || ''] || 'look'
}
const featureArea: Partial<Record<Feature, SectionId>> = {
  review: 'reports',
  mood: 'reports',
  weekly: 'reports',
  reminders: 'alerts',
  quick: 'quick',
  undo: 'quick',
}
function label(p: Preferences | undefined, key: PickKey) {
  return values[key][
    (optionValues[key] as readonly string[]).indexOf(
      p?.[key] || (key === 'start' && !p?.classicView ? 'day' : optionValues[key][0]),
    )
  ]
}
function sections(user: Account, today: string): Record<SectionId, Link[]> {
  return {
    look: [
      ...(user.prefs?.horizon && !user.prefs.classicView && !user.prefs.previousLook
        ? [['רגעים', { kind: 'momentOptions' }, 'גלויות יומיות קיצורים גרף וטבעת טבלה קומפקטית'] as Link]
        : []),
      ...(!user.prefs?.classicView
        ? [
            [
              'תצוגה בנייד',
              { kind: 'visual' },
              'המחשה חזותית טיימר מיקום פלוס ריווח שורות מחוות הישגים',
            ] as Link,
          ]
        : []),
      [themeTitle, { kind: 'themes' }, themeSearch, label(user.prefs, 'palette')],
      [
        'הממשק שלי',
        { kind: 'interface' },
        'הממשק החדש והקלאסי ממשק קצב טבעות שבוע אופקי עיצוב מראה',
        user.prefs?.classicView
          ? 'קלאסי'
          : user.prefs?.previousLook
            ? 'קודם'
            : user.prefs?.horizon
              ? 'אופק'
              : 'חדש',
      ],
      [
        'התאמת המסך',
        { kind: 'studio' },
        'עריכה חזותית גרירה רכיבים',
        tools[user.layout?.tool || 'timer'].label,
      ],
      ['סגנון שימוש', { kind: 'styles' }, 'פשוט יומיומי אישי מתקדם מדידות'],
      ['מסך הבית ומועדפים', { kind: 'home' }, 'גרף פריסות שמורות תאריך ברכה', label(user.prefs, 'start')],
      ['תצוגת הטבלה', { kind: 'tablePrefs' }, 'ריווח כותרות', label(user.prefs, 'density')],
      ['צבעים וטקסט', { kind: 'appearance' }, 'גופן כתב', label(user.prefs, 'font')],
      ['כלים וגרפים', { kind: 'layout' }, 'סיכום תאריך עברי רצף כלי ראשי'],
    ],
    mobile: [],
    activities: [
      ['תבניות מעקב', { kind: 'plans' }, 'טמפלייטים טבלאות תוכניות ספורט תפילות לימוד שגרה'],
      [
        'ניהול פעילויות',
        { kind: 'manage' },
        'כמה פעמים ביום כמות עריכה תדירות ארכיון',
        String(user.activities.filter((a) => !a.archived).length),
      ],
      ['הוספת פעילות', { kind: 'activity' }],
      ['שגרת היום', { kind: 'daily' }, 'חופשה פוקוס'],
      ['תוספות אישיות', { kind: 'extras' }, 'גרירה שכפול סדר'],
    ],
    quick: [['לחיצות וקיצורים', { kind: 'taps' }, 'פעולה שנייה לחיצה ארוכה כמות מרחק דחייה']],
    clock: [
      ['מדידה', { kind: 'fullWatch' }, 'פתיחת הסטופר שעון'],
      ['זמן ומדידה', { kind: 'timeSettings' }, 'טיימר פומודורו סיום היום סטופר סוף יום הפסקות'],
      ['יעדי זמן', { kind: 'timeGoals' }],
    ],
    alerts: [
      [
        'בחירת שעות ופעילויות',
        user.features?.reminders ? { kind: 'reminders' } : areaTarget('alerts'),
        'תזכורות',
      ],
      ['משוב ותנועה', { kind: 'feedback' }, 'צלילים רטט אנימציות סימון וי', label(user.prefs, 'motion')],
    ],
    game: [
      [
        'המסע שלי',
        { kind: 'journey' },
        'עולם רצף שיא רמה נקודות ניסיון xp הקפאה משימה יומית שינוי רמות צלילים אפקטים משחקים',
      ],
      ['אתגרי התמדה', { kind: 'challenges' }, 'אתגרים'],
      ['אוסף הפרסים', { kind: 'rewards' }, 'צבעים תג מסגרת'],
      ['סיכום שבועי אישי', { kind: 'weeklyGame' }, 'המלצה לשבוע תמונה'],
      ['יום עמוס', { kind: 'busyDay' }, 'יום קצר'],
    ],
    reports: [
      ['הרגעים שלי השבוע', { kind: 'moments', day: today }, 'סיכום השבוע תמונה שמירה הישגים'],
      ['יעדי זמן', { kind: 'timeGoals' }],
      ['יעדים שבועיים ומצב רוח', { kind: 'extras' }, 'סקירה דירוג'],
    ],
    account: [
      ['הפרופיל שלי', { kind: 'profile' }, 'שם משתמש פרופיל והעדפות סטופר', user.name],
      user.username
        ? ['שינוי סיסמה', { kind: 'password' }]
        : ['הרשמה לחשבון אישי', { kind: 'auth', mode: 'register' }, 'כניסה'],
      ['המכשיר והנתונים', { kind: 'device' }, 'גיבוי אקסל excel הורדה סנכרון אינטרנט מצב כהה התקנה אוטומטי'],
    ],
  }
}
function Line({ item: [name, target, , value], onPress }: { item: Link; onPress?: (m: Modal) => void }) {
  const { open, user } = useLife()
  const Icon = (
    {
      visual: Smartphone,
      momentOptions: PanelsTopLeft,
      themes: Palette,
      interface: PanelsTopLeft,
      studio: SlidersHorizontal,
      tablePrefs: Table2,
      appearance: Type,
      plans: LayoutGrid,
      manage: ListChecks,
      activity: Plus,
      daily: CalendarDays,
      extras: Star,
      fullWatch: Timer,
      timeSettings: Clock3,
      timeGoals: Target,
      profile: UserRound,
      feedback: Vibrate,
      mobile: Smartphone,
      taps: Zap,
      device: Smartphone,
      moments: BookOpen,
      category: target.kind === 'category' && target.id === 'alerts' ? Bell : ChartNoAxesColumn,
    } as Partial<Record<Modal['kind'], typeof Star>>
  )[target.kind]
  return (
    <button className="setting-line" aria-label={name} onClick={() => (onPress || open)(target)}>
      {Icon && !user.prefs?.plainChoices && (
        <i className="ve-symbol">
          <Icon size={17} />
        </i>
      )}
      <span>{name}</span>
      {value && <small>{value}</small>}
      <ChevronLeft size={17} />
    </button>
  )
}
const related: Record<string, string[]> = {
  font: [
    'האותיות קטנות',
    'אותיות',
    'גודל הכתב',
    'גודל טקסט',
    'להגדיל טקסט',
    'להגדיל את הכתב',
    'כתב גדול',
    'הטקסט קטן',
    'גופן',
    'פונט',
  ],
  dayChart: ['לא רוצה גרף', 'להסתיר גרף', 'בלי גרף', 'להוריד את הגרף', 'הסתרת הגרף'],
  hideChart: ['לא רוצה גרף', 'להסתיר גרף', 'בלי גרף', 'להוריד את הגרף', 'הסתרת הגרף'],
  bottomNav: ['להעביר למטה', 'ניווט למטה', 'תפריט תחתון', 'להוריד את התפריט'],
  density: ['יותר מקום', 'צפוף', 'צפיפות', 'להקטין שורות', 'יותר שורות', 'ריווח', 'קומפקטית'],
  watchSize: [
    'הסטופר גדול',
    'הסטופר קטן',
    'סטופר קטן',
    'סטופר גדול',
    'גודל סטופר',
    'להקטין את הסטופר',
    'גודל הטיימר',
  ],
  phoneHome: ['נייד חדש', 'כפתור פלוס באמצע', 'עיצוב חדש', 'פחות עומס'],
  runs: ['פירוט זמן', 'היסטוריית מדידות', 'סטופרים נפרדים'],
  horizon: ['horizon', 'אופק', 'עיצוב', 'נוף'],
  smartNext: ['אופק', 'המלצה', 'להמשיך'],
  readingPrompt: ['אופק', 'ספר', 'עמוד', 'קריאה'],
  coaching: ['מאמן', 'תובנות', 'אופק'],
  previousLook: ['עיצוב ישן', 'מראה קודם', 'ממשק קודם'],
  ringStrip: ['תאריכים', 'קו התקדמות', 'שורת הימים'],
  fastAdd: ['הפלוס', 'הוספה מהירה', 'כפתור פלוס'],
  quietHours: ['להשתיק', 'שקט בלילה', 'בלי התראות בלילה'],
  guardEdits: ['לא לאבד שינויים', 'יציאה בלי שמירה'],
  drafts: ['טיוטה', 'שמירה אוטומטית'],
}
const tidy = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/[?.,!"׳״-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
function stored(key: string): string[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(items) ? items.filter((v) => typeof v === 'string').slice(0, 4) : []
  } catch {
    return []
  }
}
export function SettingsHub({ initial = '', section }: { initial?: string; section?: number }) {
  const { user, open, busy, act, today } = useLife()
  const [search, filter] = useState(initial),
    [active, only] = useState(false),
    [manage, edit] = useState(false)
  const key = 'life-queries-' + user.uid
  const [recent, setRecent] = useState(() => stored(key))
  const [focused, focus] = useState(false)
  const q = tidy(search)
  const [expanded, expand] = useState(false)
  const pins = user.options?.pins || []
  const compact = compactMenu(user.prefs)
  const map = mapOn(user.prefs) && !user.prefs?.momentHub
  const [extra, showExtra] = useState(false)
  const visual = !map && compact && flowOn(user.prefs) && !user.prefs?.plainHub && !user.prefs?.plainChoices
  const simpleHub = visual && user.prefs?.momentHub
  const [part, panel] = useState(initial ? -2 : (section ?? -1))
  function visit(next: number) {
    panel(next)
    filter('')
    edit(false)
    only(false)
    const dialog = searchBox.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
  }
  const searchBox = useRef<HTMLInputElement>(null)
  function browse(focus: boolean) {
    if (simpleHub) {
      panel(-2)
      if (focus) requestAnimationFrame(() => searchBox.current?.focus())
      return
    }
    const input = searchBox.current
    if (!input) return
    if (focus) input.focus({ preventScroll: true })
    input.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  const displayAreas = compact ? compactAreas : areas
  const pages = sections(user, today)
  const wallQuery =
    !!q &&
    ['טפטים', 'רקע', 'עוצמה', ...waterSearch, ...Object.values(paperNames)].some((term) => term.includes(q))
  const links = ids
    .flatMap((id) => pages[id].map((item) => ({ id, item })))
    .filter(({ item }, i, arr) => arr.findIndex((x) => x.item[0] === item[0]) === i)
  const shortcuts: Link[] = [
    ...ids.map((id) => [displayAreas[id][1], areaTarget(id)] as Link),
    ...ids
      .filter((id) => compactAreas[id][1] !== areas[id][1])
      .map((id) => [compact ? areas[id][1] : compactAreas[id][1], areaTarget(id)] as Link),
    ...links.map((x) => x.item),
    ['תזכורות', areaTarget('alerts')],
    ['אפשרויות מתקדמות', { kind: 'advanced' }],
    ['נייד ונגישות', { kind: 'mobile' }],
  ]
  function remember() {
    if (!user.prefs?.rememberQueries || !q) return
    const list = [search.trim().slice(0, 64), ...recent.filter((x) => tidy(x) !== q)].slice(0, 4)
    setRecent(list)
    try {
      localStorage.setItem(key, JSON.stringify(list))
    } catch {
      /* Search remains usable if storage is unavailable. */
    }
  }
  function pin(name: string) {
    act({
      op: 'choice',
      key: 'pins',
      val: pins.includes(name) ? pins.filter((k) => k !== name) : [...pins, name],
    })
  }
  const match = (text: string, k?: string) =>
    tidy(text).includes(q) ||
    (!!k && related[k]?.some((term) => term === q || (q.length >= 3 && term.includes(q))))
  const flags = (Object.keys(names) as Flag[]).filter(
    (k) =>
      k !== 'sceneMotion' &&
      k !== 'rowCountdown' &&
      (match(names[k], k) || match(preferenceName(k))) &&
      (!active || prefOn(user.prefs, k)) &&
      (!compact || !['hideChart', 'hideHello', 'preview'].includes(k)),
  )
  const controls = (Object.keys(selectTitles) as PickKey[]).filter(
    (k) =>
      (k !== 'palette' || active) &&
      match(selectTitles[k] + ' ' + values[k].join(' '), k) &&
      (!active || (user.prefs?.[k] && user.prefs[k] !== optionValues[k][0])),
  )
  const features = searchOptions.filter(([k, name]) => match(name) && (!active || user.features?.[k]))
  const results = active
    ? []
    : links.filter(({ item: [title, , , value], item }) => match([title, item[2], value].join(' ')))
  const areasFound = active
    ? []
    : ids.filter(
        (id) =>
          match(areas[id][1]) || match(compactAreas[id][1]) || (id === 'mobile' && match('נייד ונגישות')),
      )
  const acts = active ? [] : user.activities.filter((a) => !a.archived && match(a.name))
  const path = (id: SectionId, key = '') => {
    // Sound, touch and messages live with the achievements, although older menus kept them with alerts.
    const group = (prefGroups.feedback as readonly string[]).includes(key) ? 'feel' : groupOf[id]
    return (
      <button
        className="search-path"
        onClick={() =>
          open(map ? { kind: 'settings', section: 10 + groupIds.indexOf(group) } : areaTarget(id))
        }
      >
        הגדרות <ChevronLeft size={12} />
        {map ? groupNames[group] : displayAreas[id][1]}
      </button>
    )
  }
  function areaRow(id: SectionId) {
    const [Icon, title, description] = displayAreas[id]
    return (
      <button
        className="area-row"
        key={id}
        aria-label={title}
        aria-pressed={manage ? pins.includes(title) : undefined}
        disabled={busy}
        onClick={() => (manage ? pin(title) : open(areaTarget(id)))}
      >
        <span className="area-symbol" data-area={id}>
          <Icon size={20} />
        </span>
        <span>
          <strong>{title}</strong>
          <small>{description}</small>
        </span>
        {manage ? (
          <Star size={18} fill={pins.includes(title) ? 'currentColor' : 'none'} />
        ) : (
          <ChevronLeft size={18} />
        )}
      </button>
    )
  }
  function rank(title: string, k?: string) {
    const name = tidy(title)
    if (name === q) return 0
    if (q === 'סטופר' && title === 'מדידה') return 0.5
    if (name.startsWith(q)) return 1
    if (k && related[k]?.includes(q)) return 2
    return name.includes(q) ? 3 : 4
  }
  function searchResults() {
    const list = [
      ...controls.map((k) => ({
        rank: rank(selectTitles[k], k),
        node: (
          <div key={'ctl' + k}>
            {!active && path(flagArea(k), k)}
            <Picker name={k} />
          </div>
        ),
      })),
      ...flags.map((k) => ({
        rank: rank(preferenceName(k), k),
        node: (
          <div key={'flag' + k}>
            {!active && path(flagArea(k), k)}
            <PrefSwitch name={k} />
          </div>
        ),
      })),
      ...features.map(([k, name, target]) => ({
        rank: rank(name),
        node: (
          <div key={'item' + k}>
            {!active && path(featureArea[k] || 'activities')}
            <FeatureToggle name={name} k={k} />
            {user.features?.[k] && target && <Line item={['הגדרת ' + name, target]} />}
          </div>
        ),
      })),
      ...acts.map((a) => ({
        rank: rank(a.name),
        node: <Line key={a.id} item={['עריכת ' + a.name, { kind: 'activity', id: a.id }]} />,
      })),
      ...results.map(({ id, item }) => ({
        rank: rank(item[0]),
        node: (
          <div key={item[0]}>
            {path(id, item[1].kind === 'feedback' ? 'tones' : '')}
            <Line
              item={
                item[1].kind === 'themes' && wallQuery
                  ? [
                      'טפטים',
                      { kind: 'themes', walls: true },
                      '',
                      paperNames[user.prefs?.wallpaper ?? 'none'],
                    ]
                  : item
              }
            />
          </div>
        ),
      })),
      ...areasFound.map((id) => ({ rank: rank(displayAreas[id][1]), node: areaRow(id) })),
    ]
    const brief = !user.prefs?.classicView && !active && !user.prefs?.fullSearch
    if (brief) list.sort((a, b) => a.rank - b.rank)
    return (
      <>
        {list.slice(0, brief && !expanded ? 3 : undefined).map((r) => r.node)}
        {brief && list.length > 3 && (
          <button className="text-btn kc-show-all" aria-expanded={expanded} onClick={() => expand(!expanded)}>
            {expanded ? 'הצגת שלוש תוצאות' : 'הצגת הכול · ' + list.length}
          </button>
        )}
        {!list.length && (
          <p role="status">
            {active ? 'אין הגדרות פעילות שתואמות לסינון.' : 'אין התאמה. אפשר לנסות ״גודל טקסט״ או ״סטופר״.'}
          </p>
        )}
      </>
    )
  }
  return (
    <Dialog
      title={
        simpleHub && part !== -1 ? (
          <button className="moment-return" onClick={() => visit(-1)}>
            <ChevronLeft size={18} />
            הגדרות
          </button>
        ) : (
          'הגדרות'
        )
      }
      actions={
        visual && (
          <>
            {!simpleHub && (
              <button className="moment-entry" onClick={() => open({ kind: 'momentOptions' })}>
                <Sparkles size={16} />
                רגעים
              </button>
            )}
            <button className="icon" aria-label="פתיחת חיפוש בהגדרות" onClick={() => browse(true)}>
              <Search size={18} />
            </button>
          </>
        )
      }
      close={() => open(null)}
    >
      {simpleHub && <div data-hub-page={part}>{part === -1 && <MomentHub visit={visit} />}</div>}
      {visual && (!simpleHub || part >= 0) && (
        <div className="flow-studio" hidden={!!q || active || manage}>
          <FlowSettings initial={Math.max(0, part)} browse={() => browse(false)} />
        </div>
      )}
      <div
        hidden={!!simpleHub && part !== -2}
        className={(compact ? 'settings-hub kc-hub' : 'settings-hub') + (map ? ' nw-hub' : '')}
      >
        <label className="pref-search">
          <Search size={18} />
          <input
            ref={searchBox}
            type="search"
            maxLength={64}
            placeholder="חיפוש הגדרה או פעילות"
            aria-label="חיפוש בהגדרות"
            value={search}
            onFocus={() => focus(true)}
            onChange={(e) => {
              filter(e.target.value)
              expand(false)
              edit(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                remember()
                e.currentTarget.blur()
              }
            }}
          />
          {map && (
            <button
              type="button"
              className="icon"
              aria-label="סינון ונעיצה"
              aria-expanded={extra}
              onClick={() => {
                showExtra(!extra)
                only(false)
                edit(false)
              }}
            >
              <SlidersHorizontal size={18} />
            </button>
          )}
        </label>
        {!q && !manage && focused && user.prefs?.rememberQueries && recent.length > 0 && (
          <div className="quick-values recent">
            {recent.map((v) => (
              <button key={v} onClick={() => filter(v)}>
                <History size={14} />
                {v}
              </button>
            ))}
            <button
              onClick={() => {
                localStorage.removeItem(key)
                setRecent([])
              }}
            >
              ניקוי
            </button>
          </div>
        )}
        {!map && !q && !active && !manage && !user.prefs?.classicView && (
          <button className="ve-open" onClick={() => open({ kind: 'visual' })}>
            <Smartphone size={20} />
            תצוגה בנייד
            <span aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <ChevronLeft size={17} />
          </button>
        )}
        {!q && (!map || extra || active || manage) && (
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
              <Star size={15} />
              {manage ? 'סיום נעיצה' : 'נעיצת הגדרות'}
            </button>
          </div>
        )}
        {!map && compact && !active && !manage && !q && !user.prefs?.hideQuickPrefs && <QuickSettings />}
        {!active && !q && !manage && pins.length > 0 && (
          <div className="quick-values pins">
            {pins.map((k) => {
              const item = shortcuts.find(([name]) => name === k)
              return (
                item && (
                  <button key={k} aria-label={'נעוץ · ' + k} onClick={() => open(item[1])}>
                    {k}
                  </button>
                )
              )
            })}
          </div>
        )}
        {map && !q && !active && !manage ? (
          <>
            <SettingsMap section={section} />
            {!user.prefs?.hideQuickPrefs && <QuickSettings />}
          </>
        ) : !q && !active ? (
          <div className="area-list">
            {(compact && !manage ? primaryAreas : ids).map(areaRow)}
            {manage && (
              <div className="quick-values">
                {shortcuts.slice(ids.length).map(([name]) => (
                  <button
                    key={name}
                    disabled={busy}
                    aria-pressed={pins.includes(name)}
                    onClick={() => pin(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="query-results customize" onClickCapture={remember} onChangeCapture={remember}>
            {searchResults()}
          </div>
        )}
      </div>
    </Dialog>
  )
}
export function SettingsCategory({ id }: { id: SectionId }) {
  const { user, open, act, today, connection } = useLife()
  const p = user.prefs || {}
  const visual = flowOn(p) && !p.plainChoices
  const compact = compactMenu(p)
  const map = mapOn(p)
  if (map)
    return (
      <Dialog title={groupNames[groupOf[id]]} close={() => open(null)}>
        <div className="customize category-view nw-map" data-hub-page={-1}>
          <GroupBody id={groupOf[id]} />
        </div>
      </Dialog>
    )
  return (
    <Dialog title={(compact ? compactAreas : areas)[id][1]} close={() => open(null)}>
      <div className="customize category-view">
        {visual && id === 'activities' && (
          <div className="flow-activities">
            {user.activities
              .filter((a) => !a.archived)
              .slice(0, 3)
              .map((a) => (
                <button
                  key={a.id}
                  aria-label={'עריכת ' + a.name}
                  onClick={() => open({ kind: 'activity', id: a.id })}
                >
                  <Badge item={a} />
                  <b>{a.name}</b>
                  <ChevronLeft size={15} />
                </button>
              ))}
          </div>
        )}
        {visual && id === 'account' && (
          <div className="flow-account">
            <button onClick={() => open({ kind: 'profile' })}>
              <UserRound size={20} />
              <b>{user.name}</b>
            </button>
            <button onClick={() => open({ kind: 'device' })}>
              <Smartphone size={19} />
              {connection.offline
                ? 'ללא רשת'
                : connection.conflict || connection.pending
                  ? 'ממתין לסנכרון'
                  : 'גיבוי וסנכרון'}
            </button>
          </div>
        )}
        {compact && id === 'quick' && (
          <>
            <Line item={['נייד ומחוות', { kind: 'mobile' }]} />
            <Line item={['משוב ותנועה', { kind: 'feedback' }]} />
            <Line item={['צבעים וטקסט', { kind: 'appearance' }]} />
          </>
        )}
        {compact && id === 'clock' && <Line item={['תזכורות והתראות', areaTarget('alerts')]} />}
        {compact && id === 'account' && !user.username && (
          <Line item={['כניסה לחשבון', { kind: 'auth', mode: 'login' }]} />
        )}
        {id === 'alerts' && <FeatureToggle k="reminders" name="תזכורות אישיות" />}
        {sections(user, today)
          [id].filter(
            (item) =>
              (!compact || id !== 'look' || !['styles', 'layout', 'home'].includes(item[1].kind)) &&
              (item[0] !== 'בחירת שעות ופעילויות' || user.features?.reminders),
          )
          .map((item) => (
            <Line key={item[0]} item={item} />
          ))}
        {id === 'look' && (
          <>
            {compact && <Line item={['מעקב וסטטיסטיקה', areaTarget('reports')]} />}
            {p.classicView ? (
              <>
                <PrefSwitch name="phoneHome" />
                <PrefSwitch name="hideChart" />
              </>
            ) : (
              <>
                {!p.previousLook && <PrefSwitch name="horizon" />}
                {p.horizon && !p.previousLook && (
                  <details className="adv">
                    <summary>התאמה אישית של אופק</summary>
                    <PrefSwitch name="plainFlow" />
                    <PrefSwitch name="plainHub" />
                    <Line item={['הישגים ומשוב', { kind: 'feedbackPreview' }]} />
                    <Line item={['נוף ותאורה', { kind: 'themes', walls: true }]} />
                    <PrefSwitch name="smartNext" />
                    <PrefSwitch name="externalClock" />
                    <PrefSwitch name="readingPrompt" />
                  </details>
                )}
                <PrefSwitch name="previousLook" />
                <Picker name="start" />
                <details className="adv">
                  <summary>אפשרויות נוספות</summary>
                  {compact &&
                    sections(user, today)
                      .look.filter((item) => ['styles', 'layout', 'home'].includes(item[1].kind))
                      .map((item) => <Line key={item[0]} item={item} />)}
                  <PrefSwitch name="phoneHome" />
                </details>
              </>
            )}
          </>
        )}
        {id === 'activities' && <Advanced part="personal" />}
        {id === 'quick' && (
          <>
            {!p.classicView && (
              <details className="adv">
                <summary>פעולות במסך היום</summary>
                <PrefSwitch name="tapGoal" />
                <PrefSwitch name="timeDetails" />
                <PrefSwitch name="staticProgress" />
                <PrefSwitch name="fullEntry" />
                <PrefSwitch name="fullAdd" />
                <PrefSwitch name="manualIcons" />
              </details>
            )}
            <PrefSwitch name="directRows" />
            <small>לחיצה על כמות פותחת בחירה מהירה. לחיצה ארוכה על שם הפעילות פותחת עריכה.</small>
            <FeatureToggle k="quick" name="תפריט בלחיצה ארוכה על תא" />
            <FeatureToggle k="undo" name="ביטול פעולה" />
            <Advanced part="quickAdd" />
          </>
        )}
        {id === 'clock' && (
          <>
            {!p.classicView && !p.plainChoices && (
              <button className="ve-open" onClick={() => open({ kind: 'visual' })}>
                <Timer size={18} />
                תצוגת השעון בשורות ובכרטיס
                <ChevronLeft size={16} />
              </button>
            )}
            {!p.classicView && <PrefSwitch name="watchCard" />}
            <Picker name="watchSize" />
            {p.watchSize === 'auto' && <small>הסטופר נפתח בזמן מדידה ומצטמצם בסיום.</small>}
            <PrefSwitch name="dockWatch" />
            {!p.dockWatch && p.watchSize !== 'compact' && <PrefSwitch name="floatTimer" />}
            <PrefSwitch name="runs" />
            {p.runs && <PrefSwitch name="runNotes" />}
            <details className="adv">
              <summary>מעבר בין מדידות</summary>
              <PrefSwitch name="parallel" />
              {!p.parallel && <PrefSwitch name="autoSwitch" />}
              {p.parallel && (
                <>
                  <PrefSwitch name="switchSwipe" />
                  <small>זמנים חופפים מצטברים בנפרד לכל פעילות.</small>
                </>
              )}
            </details>
            <Reset category="watches" />
          </>
        )}
        {id === 'alerts' && user.features?.reminders && <Advanced part="notifications" />}
        {id === 'reports' && (
          <>
            <PrefSwitch name="coaching" />
            <PrefSwitch name="suggestRoutine" />
            <PrefSwitch name="insights" />
            {p.insights && (
              <section>
                {(['averages', 'comparison', 'popularHours', 'records', 'heatmap', 'forecast'] as const).map(
                  (name) => (
                    <PrefSwitch key={name} name={name} />
                  ),
                )}
              </section>
            )}
            <FeatureToggle k="review" name="סיכום שבועי חכם" />
            <FeatureToggle k="mood" name="מצב רוח ואנרגיה" />
            <Reset category="reports" />
          </>
        )}
        {id === 'account' && (
          <>
            <InstallButton />
            {!p.classicView && <PrefSwitch name="wideSettings" />}
            <PrefSwitch name="rememberQueries" />
            <small>עד ארבעה חיפושים אחרונים נשמרים בדפדפן הזה.</small>
            <PrefSwitch name="legacyMenu" />
            <button className="sign-out" onClick={() => act({}, '', 'logout')}>
              <LogOut size={17} />
              {user.username ? 'יציאה מהחשבון' : 'יציאה ממצב הדגמה'}
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}
