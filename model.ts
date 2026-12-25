export const icons = [
  'dawn',
  'sun',
  'moon',
  'study',
  'weight',
  'read',
  'pen',
  'walk',
  'coffee',
  'heart',
  'music',
  'target',
  'work',
  'water',
  'star',
  'rest',
  'bike',
  'apple',
  'camera',
  'phone',
  'house',
  'headphones',
  'dog',
  'car',
] as const
export const colors = [
  'amber',
  'orange',
  'purple',
  'blue',
  'rose',
  'sky',
  'plum',
  'slate',
  'wine',
  'lagoon',
  'inkblue',
  'copper',
  'lavender',
  'coral',
  'indigo',
  'sand',
] as const
// A new activity gets the color that is used least, so the list stays easy to tell apart.
export function freshColor(activities: Pick<Activity, 'color' | 'archived'>[]): Activity['color'] {
  const active = activities.filter((a) => !a.archived)
  const score = (c: Activity['color']) =>
    2 * active.filter((a) => a.color === c).length + Number(active.at(-1)?.color === c)
  return colors.slice(0, 7).reduce((best, c) => (score(c) < score(best) ? c : best))
}
export type Period = 'day' | 'week' | 'month'
export type Tool =
  | 'timer'
  | 'count'
  | 'tasks'
  | 'progress'
  | 'pending'
  | 'resume'
  | 'none'
  | 'countdown'
  | 'targets'
  | 'insight'
  | 'recap'
  | 'suggest'
  | 'mission'
  | 'shortcuts'
export const toolNames: Tool[] = [
  'timer',
  'count',
  'tasks',
  'progress',
  'pending',
  'resume',
  'none',
  'countdown',
  'targets',
  'insight',
  'recap',
  'suggest',
  'mission',
  'shortcuts',
]
export const newPalettes = [
  'clementine',
  'marine',
  'berry',
  'mono',
  'indigo',
  'clay',
  'ink',
  'lavender',
  'honey',
  'rosewood',
  'cosmos',
] as const
export const wallpapers = ['none', 'dunes', 'sea', 'peaks', 'bloom', 'orbit'] as const
export const colorSchemes = ['light', 'dark', 'system'] as const
export const optionValues = {
  typeface: ['signature', 'heebo', 'rubik', 'frank'],
  headline: ['personal', 'today', 'weekday', 'custom'],
  sceneMode: ['live', 'quiet', 'dynamic'],
  lighting: ['auto', 'morning', 'day', 'sunset', 'night'],
  start: ['week', 'day', 'month', 'last'],
  order: ['default', 'board', 'chart', 'mirror', 'toolChart', 'chartTool', 'boardChart'],
  watchSize: ['full', 'compact', 'auto'],
  density: ['normal', 'compact', 'roomy'],
  palette: ['classic', 'blue', 'violet', 'peach', 'sky', 'graphite', ...newPalettes],
  font: ['normal', 'large', 'larger'],
  motion: ['system', 'soft', 'reduce'],
  messages: ['all', 'useful', 'quiet'],
  soundSet: ['drops', 'bells', 'wood'],
} as const
export const momentViews = [
  'momentLight',
  'dayCards',
  'compactBoard',
  'journalSteps',
  'inlineCharts',
  'momentHub',
] as const
export const momentLinks = ['land', 'reward', 'time', 'activities', 'rows', 'navigation'] as const
export type MomentLink = (typeof momentLinks)[number]
export const switches = [
  ...momentViews,
  'hideEvening',
  'hideMemories',
  'fewNumbers',
  'monthAlbum',
  'smartReminders',
  'eveningNote',
  'plainGlow',
  'plainTiles',
  'plainFlow',
  'plainColors',
  'plainHub',
  'plainRing',
  'plainBooks',
  'plainCalendar',
  'quietMarks',
  'eveningRecap',
  'plainDay',
  'plainArt',
  'plainStats',
  'hideMoments',
  'plainNotes',
  'plainChoices',
  'rowCountdown',
  'horizon',
  'wallBottom',
  'sceneMotion',
  'externalClock',
  'smartNext',
  'readingPrompt',
  'coaching',
  'suggestRoutine',
  'staticProgress',
  'preciseTotal',
  'flatJournal',
  'monthTimes',
  'fullSearch',
  'hideQuickPrefs',
  'hideSample',
  'tapGoal',
  'timeDetails',
  'bookNotes',
  'fixedSpacing',
  'plusRight',
  'manualFocus',
  'fullAdd',
  'fullEntry',
  'manualIcons',
  'dayCheers',
  'fullToasts',
  'classicView',
  'previousLook',
  'ringStrip',
  'hideWeekStrip',
  'hideDayProgress',
  'hideRowDetails',
  'showActivityIcons',
  'hideDailyTotal',
  'watchCard',
  'dayChart',
  'showLandscape',
  'detailedWeek',
  'topNavigation',
  'showGreeting',
  'squareMarks',
  'wideSettings',
  'hideChart',
  'hideHello',
  'hideDate',
  'today',
  'future',
  'soften',
  'sticky',
  'swipe',
  'spacious',
  'hideActions',
  'taskEditing',
  'vibrate',
  'tones',
  'floatTimer',
  'timerEdit',
  'extendTimer',
  'highlightRun',
  'finishChoice',
  'oneHand',
  'bottomNav',
  'sheets',
  'pullClose',
  'stickySave',
  'guardEdits',
  'keepScroll',
  'legacyMenu',
  'phoneHome',
  'dockWatch',
  'directRows',
  'switchSwipe',
  'skipBuild',
  'quietUI',
  'rememberQueries',
  'hideTool',
  'hideBoard',
  'separate',
  'backNav',
  'retap',
  'shrink',
  'launch',
  'fastAdd',
  'autofill',
  'typical',
  'dayParts',
  'yesterday',
  'drafts',
  'ring',
  'bars',
  'moreIcons',
  'groups',
  'pinRows',
  'sortDone',
  'delayDone',
  'bare',
  'swipeRows',
  'preview',
  'notifyActions',
  'bundle',
  'quietHours',
  'snoozeCustom',
  'increments',
  'runs',
  'runNotes',
  'parallel',
  'autoSwitch',
  'insights',
  'averages',
  'comparison',
  'popularHours',
  'records',
  'heatmap',
  'forecast',
] as const
export type Preferences = Partial<
  Record<(typeof switches)[number], boolean> & {
    [K in keyof typeof optionValues]: (typeof optionValues)[K][number]
  } & {
    favorites: Tool[]
    wallpaper: (typeof wallpapers)[number]
    intensity: number
    liveWaves: boolean
    headlineText: string
    scheme: (typeof colorSchemes)[number]
  }
>
// The appearance migration is independent of tasks, schedules, measurements and navigation.
export const appearanceVersion = 1
export const defaultLook = { horizon: true, palette: 'marine', wallpaper: 'sea', scheme: 'light' } as const
export const looks = {
  coast: { title: 'חוף', palette: 'marine', wallpaper: 'sea', lighting: 'auto' },
  violetHills: { title: 'רכס', palette: 'lavender', wallpaper: 'peaks', lighting: 'sunset' },
  sunrise: { title: 'שחר', palette: 'honey', wallpaper: 'dunes', lighting: 'morning' },
  garden: { title: 'גן ורדים', palette: 'rosewood', wallpaper: 'bloom', lighting: 'day' },
  galaxy: { title: 'גלקסיה', palette: 'cosmos', wallpaper: 'orbit', lighting: 'night' },
  paper: { title: 'נייר', palette: 'mono', wallpaper: 'none', lighting: 'auto' },
} as const
export const appearanceFields = [
  'palette',
  'scheme',
  'wallpaper',
  'wallBottom',
  'liveWaves',
  'lighting',
  'intensity',
  'sceneMode',
  'sceneMotion',
  'typeface',
  'font',
  'headline',
  'headlineText',
  'density',
  'classicView',
  'previousLook',
  'horizon',
  'showLandscape',
  'hideHello',
  'showGreeting',
  'hideDate',
  'squareMarks',
  'ringStrip',
  'showActivityIcons',
  'hideDayProgress',
  'hideWeekStrip',
  'soften',
  'fixedSpacing',
] as const
export function resetLook(prefs: Preferences = {}) {
  const next = { ...prefs }
  for (const key of appearanceFields) delete next[key]
  return Object.assign(next, defaultLook)
}

export function adoptHorizon(data: Life) {
  if ((data.appearanceVersion ?? 0) >= appearanceVersion) return false
  data.prefs = resetLook(data.prefs)
  for (const profile of [
    ...Object.values(data.screens ?? {}),
    ...(data.scenes ?? []).map((scene) => scene.view),
  ]) {
    if (profile) profile.prefs = resetLook(profile.prefs)
  }
  // Undo snapshots may contain only design keys. Preserve the saved tools and layout.
  for (const design of [data.originalDesign, ...Object.values(data.priorScreens ?? {})]) {
    if (!design) continue
    const p: Preferences = design.prefs
    for (const key of appearanceFields) delete p[key]
  }
  data.appearanceVersion = appearanceVersion
  return true
}
export const horizonOn = (p?: Preferences) => !!p?.horizon && !p.classicView && !p.previousLook
export const flowOn = (p?: Preferences) => horizonOn(p) && !p?.plainFlow
// The proud layer: completed work leads every screen. plainGlow returns the previous design.
export const glowOn = (p?: Preferences) => flowOn(p) && !p?.plainGlow
// Motion is part of Horizon artwork. Never override a saved pause or enable legacy wallpapers.
export type SceneMode = (typeof optionValues.sceneMode)[number]
export function sceneModeFor(p?: Preferences): SceneMode {
  if (p?.sceneMotion === false) return 'quiet'
  return p?.sceneMode ?? (p?.sceneMotion || horizonOn(p) ? 'live' : 'quiet')
}
export const sceneMotionOn = (p?: Preferences) => sceneModeFor(p) !== 'quiet'

// Keep older pause controls and clients in sync, including resuming Dynamic.
export function setSceneMotion(
  p: { sceneMode?: SceneMode; sceneMotion?: boolean },
  key: 'sceneMode' | 'sceneMotion',
  val: SceneMode | boolean,
) {
  if (key === 'sceneMode') {
    p.sceneMode = val as SceneMode
    p.sceneMotion = val !== 'quiet'
  } else {
    p.sceneMotion = !!val
    if (val && p.sceneMode === 'quiet') p.sceneMode = 'live'
  }
}
export const presetsUI = {
  minimal: { tool: 'none', start: 'week', hideChart: true, hideHello: true, hideDate: true, summary: false },
  daily: { tool: 'tasks', start: 'day', hideChart: false, hideHello: false, hideDate: false, summary: true },
  measure: {
    tool: 'timer',
    start: 'week',
    hideChart: false,
    hideHello: false,
    hideDate: false,
    summary: true,
  },
  full: { tool: 'timer', start: 'week', hideChart: false, hideHello: false, hideDate: false, summary: true },
} as const
export type Layout = {
  tool: Tool
  summary: boolean
  streak: boolean
  graph: 'time' | 'progress'
  hebrew: boolean
}
export const defaultLayout: Layout = {
  tool: 'timer',
  summary: true,
  streak: false,
  graph: 'time',
  hebrew: true,
}
export type Tracking = 'timer' | 'count' | 'check'
export type Tap = 'toggle' | 'add' | 'start' | 'entry'
export type Activity = {
  folder?: string
  pinned?: boolean
  slot?: string
  doses?: number[]
  hold?: 'quick' | 'amount' | 'entry' | 'start' | 'note' | 'plus' | 'edit' | 'minutes'
  step?: number
  tap?: Tap
  distance?: boolean
  tracking?: Tracking
  unit?: string
  id: string
  name: string
  icon: (typeof icons)[number]
  color: (typeof colors)[number]
  days: number[]
  timeGoal?: { period: 'day' | 'week'; minutes: number }
  reminderDays?: string[]
  snooze?: { at: number; day: string }
  reminder?: string
  reminderSince?: number
  weeklyTargets?: Record<string, number>
  // Checkmarks and timers can record extra sessions after the first completes the day.
  repeatLimit?: 2 | 3
  goal?: number
  monthly: number | null
  once?: string
  // Written in the evening as the one small thing for this day.
  wish?: string
  since: string
  archived?: string
}
export type Measurement = { key: string; ms: number; note: string; start?: number; end?: number }
export type Entry = {
  // When it was completed, for entries marked on the day itself.
  at?: number
  // The moved reminder it answered at once, if there was one.
  cue?: string
  runs?: Measurement[]
  km?: number
  reps?: number
  done: boolean
  note: string
  book: string
  page: string
  ms: number
}
export type Timer = {
  began?: number
  pausedAt?: number
  boundary?: number
  limit?: number
  pomodoro?: boolean
  rest?: boolean
  id: string
  start: number | null
  parts: Record<string, number>
}
export const featureNames = [
  'order',
  'weekly',
  'mood',
  'review',
  'reminders',
  'focus',
  'quick',
  'vacation',
  'undo',
  'duplicate',
  'continue',
  'snooze',
] as const
export type Feature = (typeof featureNames)[number]
export type Rest = { key: string; id: string; from: string; to: string }
export const addActions = ['check', 'play', 'amount', 'note', 'minutes', 'task', 'activity'] as const
export type AddAction = (typeof addActions)[number]
export const allSwipe = ['none', 'check', 'play', 'note', 'amount', 'minutes'] as const
export const quickPrefs = [
  'hideWeekStrip',
  'hideRowDetails',
  'hideDailyTotal',
  'density',
  'hideDayProgress',
  'hideDate',
  'squareMarks',
  'showActivityIcons',
  'watchCard',
  'dayChart',
  'plusRight',
  'swipe',
  'vibrate',
  'keepScroll',
  'stickySave',
  'dayCheers',
] as const
export type QuickPref = (typeof quickPrefs)[number]
export type Settings = {
  momentLinks?: MomentLink[]
  quickPrefs?: QuickPref[]
  add?: AddAction[]
  primary?: AddAction | 'menu'
  right?: (typeof allSwipe)[number]
  left?: (typeof allSwipe)[number]
  times?: number[]
  amounts?: number[]
  pins?: string[]
  silence?: string[]
  later?: number
  // When the kind evening note arrives, if it was asked for.
  evening?: string
  // When reminders started to follow the habit.
  habitSince?: number
}
export const prefGroups = {
  home: [
    ...momentViews,
    'hideEvening',
    'hideMemories',
    'fewNumbers',
    'monthAlbum',
    'plainGlow',
  'plainTiles',
    'plainFlow',
    'plainColors',
    'plainHub',
    'plainRing',
    'plainBooks',
    'plainCalendar',
    'quietMarks',
    'eveningRecap',
    'plainDay',
    'plainArt',
    'plainStats',
    'hideMoments',
    'plainNotes',
    'plainChoices',
    'rowCountdown',
    'horizon',
    'externalClock',
    'smartNext',
    'readingPrompt',
    'staticProgress',
    'preciseTotal',
    'flatJournal',
    'monthTimes',
    'fullSearch',
    'hideQuickPrefs',
    'hideSample',

    'classicView',
    'previousLook',
    'ringStrip',
    'hideWeekStrip',
    'hideDayProgress',
    'hideRowDetails',
    'showActivityIcons',
    'hideDailyTotal',
    'watchCard',
    'dayChart',
    'showLandscape',
    'detailedWeek',
    'topNavigation',
    'showGreeting',
    'squareMarks',
    'wideSettings',
    'hideTool',
    'hideBoard',
    'watchSize',
    'dockWatch',
    'start',
    'order',
    'hideHello',
    'hideDate',
    'hideChart',
    'favorites',
  ],
  appearance: [
    'typeface',
    'headline',
    'headlineText',
    'wallBottom',
    'sceneMotion',
    'sceneMode',
    'lighting',
    'palette',
    'scheme',
    'wallpaper',
    'intensity',
    'liveWaves',
    'font',
    'preview',
    'moreIcons',
  ],
  tablePrefs: [
    'tapGoal',
    'timeDetails',
    'bookNotes',

    'directRows',
    'density',
    'spacious',
    'hideActions',
    'today',
    'future',
    'soften',
    'sticky',
    'swipe',
    'ring',
    'bars',
    'bare',
  ],
  mobile: [
    'fixedSpacing',
    'plusRight',
    'manualFocus',

    'phoneHome',
    'switchSwipe',
    'oneHand',
    'bottomNav',
    'sheets',
    'stickySave',
    'pullClose',
    'guardEdits',
    'keepScroll',
    'backNav',
    'retap',
    'shrink',
    'swipeRows',
    'launch',
  ],
  feedback: [
    'dayCheers',
    'fullToasts',
    'skipBuild',
    'quietUI',
    'messages',
    'motion',
    'vibrate',
    'tones',
    'soundSet',
  ],
  watches: [
    'floatTimer',
    'timerEdit',
    'extendTimer',
    'highlightRun',
    'finishChoice',
    'runs',
    'runNotes',
    'autoSwitch',
    'parallel',
  ],
  quickAdd: ['fullAdd', 'fullEntry', 'manualIcons', 'fastAdd', 'typical', 'increments'],
  personal: ['autofill', 'yesterday', 'dayParts', 'drafts', 'pinRows', 'groups', 'sortDone', 'delayDone'],
  notifications: ['notifyActions', 'bundle', 'quietHours', 'snoozeCustom', 'smartReminders', 'eveningNote'],
  reports: [
    'coaching',
    'suggestRoutine',
    'averages',
    'comparison',
    'popularHours',
    'records',
    'heatmap',
    'forecast',
    'insights',
  ],
} as const
export const designKeys = [
  'dayChart',
  'watchCard',
  'rowCountdown',
  'showGreeting',
  'phoneHome',
  'hideChart',
  'hideBoard',
  'hideTool',
  'hideDate',
  'hideHello',
  'bare',
  'density',
  'watchSize',
  'dockWatch',
  'order',
  'directRows',
  'spacious',
  'ring',
  'hideActions',
  'start',
] as const
export type Design = { layout: Layout; prefs: Pick<Preferences, (typeof designKeys)[number]> }
export const blockOrders = {
  default: ['tool', 'board', 'chart'],
  mirror: ['tool', 'board', 'chart'],
  board: ['board', 'tool', 'chart'],
  chart: ['chart', 'board', 'tool'],
  toolChart: ['tool', 'chart', 'board'],
  chartTool: ['chart', 'tool', 'board'],
  boardChart: ['board', 'chart', 'tool'],
} as const
export function currentDesign(user: Life): Design {
  const prefs = Object.fromEntries(
    designKeys.flatMap((k) => (user.prefs?.[k] === undefined ? [] : [[k, user.prefs[k]]])),
  )
  return { layout: { ...(user.layout ?? defaultLayout) }, prefs }
}
export const homeStyles = ['simple', 'everyday', 'measure', 'pro'] as const
export type HomeStyle = (typeof homeStyles)[number]
// Every style opens on today, where the completed work is. The classic interface keeps its week.
export function styledDesign(style: HomeStyle, classic = false): Design {
  const simple = style === 'simple',
    daily = style === 'everyday',
    measure = style === 'measure'
  return {
    layout: {
      ...defaultLayout,
      tool: simple ? 'none' : measure ? 'countdown' : 'timer',
      streak: style === 'pro',
      summary: !simple,
      hebrew: false,
    },
    prefs: {
      phoneHome: true,
      watchCard: !simple,
      dayChart: !simple && !daily,
      density: 'compact',
      start: classic ? 'week' : 'day',
      watchSize: measure ? 'full' : daily ? 'compact' : 'auto',
      dockWatch: daily,
      hideChart: simple || daily,
      bare: simple,
      hideHello: simple,
      hideDate: simple,
      order: measure ? 'default' : 'board',
      directRows: !simple,
      ring: daily,
    },
  }
}
export type DisplayProfile = { layout: Layout; prefs: Preferences }
export const displayFields: string[] = [
  ...prefGroups.home,
  ...prefGroups.appearance,
  ...prefGroups.tablePrefs,
  ...prefGroups.mobile,
]
export function displayProfile(data: Life): DisplayProfile {
  return {
    layout: { ...(data.layout ?? defaultLayout) },
    prefs: Object.fromEntries(Object.entries(data.prefs || {}).filter(([k]) => displayFields.includes(k))),
  }
}
export function applyProfile<T extends Life>(data: T, profile?: DisplayProfile): T {
  if (!profile) return data
  return {
    ...data,
    layout: profile.layout,
    prefs: {
      ...Object.fromEntries(Object.entries(data.prefs || {}).filter(([k]) => !displayFields.includes(k))),
      ...profile.prefs,
    },
  }
}
export type Life = {
  // One personal sentence a day, written in the day summary.
  keeps?: Record<string, string>
  // One small thing chosen the evening before: the day it is for, and its activity.
  focus?: Record<string, string>
  appearanceVersion?: number
  journey?: import('./src/quests.ts').Journey
  books?: Record<string, Recipe>
  boards?: Partial<Record<BoardKey, Record<string, string>>>
  originalDesign?: Design
  priorScreens?: Partial<Record<'phone' | 'desktop', Design>>
  notes?: { id: string; day: string; text: string }[]
  options?: Settings
  scenes?: { name: string; view: DisplayProfile }[]
  screens?: Partial<Record<'phone' | 'desktop', DisplayProfile>>
  prefs?: Preferences
  boundary?: number
  checkAfter?: number
  countdown?: { minutes: number; breakMinutes: number; pomodoro: boolean }
  rests?: Rest[]
  lastActivity?: string
  ratings?: Record<string, { mood: number; energy: number }>
  features?: Partial<Record<Feature, boolean>>
  layout?: Layout
  counterId?: string
  shortcuts?: { id: string; action: Tap }[]
  tasks?: { id: string; text: string; done: boolean; postponed?: string }[]
  name: string
  activities: Activity[]
  log: Record<string, Record<string, Entry>>
  others?: Timer[]
  timer: Timer | null
  autoDone: boolean
  selected: string
}
// time identifies the reminder: the hour that was chosen for it, or the moment it was put off to.
export type AlertItem = { day: string; time: string; id: string; name: string }
export type Account = Life & {
  inbox?: AlertItem[]
  alerts?: AlertItem[]
  push?: { publicKey: string; active: boolean }
  username: string | null
  revision: number
  uid: string
}
export const blank: Entry = { done: false, note: '', book: '', page: '', ms: 0 }
export const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']
export const shortDays = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']
export const allDays = [0, 1, 2, 3, 4, 5, 6]
export const pad = (n: number) => String(n).padStart(2, '0')
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const dateOf = (k: string) => new Date(k + 'T12:00:00')
export function addDays(key: string, n: number) {
  const d = dateOf(key)
  d.setDate(d.getDate() + n)
  return keyOf(d)
}
export function range(key: string, p: Period) {
  const d = dateOf(key)
  const start = p === 'month' ? key.slice(0, 8) + '01' : p === 'week' ? addDays(key, -d.getDay()) : key
  const length =
    p === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() : p === 'week' ? 7 : 1
  return Array.from({ length }, (_, i) => addDays(start, i))
}
export function shift(key: string, p: Period, direction: number) {
  if (p !== 'month') return addDays(key, (p === 'week' ? 7 : 1) * direction)
  const d = dateOf(key)
  d.setMonth(d.getMonth() + direction, 1)
  return keyOf(d)
}
export function scheduled(a: Activity, k: string) {
  if (a.once) return a.once === k
  const day = dateOf(k)
  if (a.monthly) {
    const last = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate()
    return day.getDate() === Math.min(last, a.monthly)
  }
  return a.days.includes(day.getDay())
}
export function due(a: Activity, k: string) {
  return a.since <= k && (!a.archived || k < a.archived) && scheduled(a, k)
}
export function weekStart(day: string) {
  return addDays(day, -dateOf(day).getDay())
}
export function weeklyTarget(data: Life, a: Activity, day: string) {
  if (a.once || !data.features?.weekly || !a.weeklyTargets || (a.archived && a.archived <= day)) return 0
  const start = weekStart(day)
  const latest = Object.keys(a.weeklyTargets)
    .filter((d) => d <= start)
    .sort()
    .at(-1)
  return latest ? a.weeklyTargets[latest] : 0
}
export function resting(data: Life, id: string, k: string) {
  return (
    !!data.features?.vacation && !!data.rests?.some((r) => (!r.id || r.id === id) && r.from <= k && k <= r.to)
  )
}
export function adjustedTarget(data: Life, a: Activity, day: string) {
  const target = weeklyTarget(data, a, day)
  if (!target || !data.features?.vacation) return target
  // Count the days still possible. A full holiday week neither adds to nor breaks a streak.
  return Math.min(
    target,
    range(day, 'week').filter((d) => !resting(data, a.id, d) || data.log[d]?.[a.id]?.done).length,
  )
}
export function weekScore(data: Life, a: Activity, day: string, through = day) {
  const days = range(day, 'week').filter((k) => k <= through)
  const done = days.filter((k) => data.log[k]?.[a.id]?.done).length
  const target = adjustedTarget(data, a, day)
  const expected = weeklyTarget(data, a, day) ? target : days.filter((k) => planned(data, a, k)).length
  return { done, expected, credit: Math.min(done, expected), target }
}
export function available(data: Life, a: Activity, k: string) {
  return !resting(data, a.id, k) && (weeklyTarget(data, a, k) ? k >= a.since : due(a, k))
}
export function planned(data: Life, a: Activity, k: string) {
  return (!weeklyTarget(data, a, k) && due(a, k) && !resting(data, a.id, k)) || !!data.log[k]?.[a.id]?.done
}
export const hasNote = (e?: Entry) => !!(e?.book || e?.page || e?.note || e?.runs?.some((r) => r.note))
export function saveEntry(data: Life, id: string, key: string, values: Partial<Entry>) {
  const next = { ...(data.log[key]?.[id] || blank), ...values }
  if (!next.km && !next.reps && !next.done && !hasNote(next) && !next.ms) {
    if (data.log[key]) {
      delete data.log[key][id]
      if (!Object.keys(data.log[key]).length) delete data.log[key]
    }
  } else {
    data.log[key] ??= {}
    data.log[key][id] = next
  }
}
export const dayAt = (now: number, boundary = 0) => {
  const date = new Date(now)
  return date.getHours() * 60 + date.getMinutes() < boundary ? addDays(keyOf(date), -1) : keyOf(date)
}
// Each run belongs to the local calendar days it touched, including on DST transitions.
export function partsAt(t: Timer, now: number) {
  const parts = { ...t.parts }
  if (t.start === null) return parts
  let cursor = t.start
  if (t.limit) now = Math.min(now, cursor + Math.max(0, t.limit - sum(Object.values(parts))))
  const boundary = t.boundary || 0
  while (cursor < now) {
    const k = dayAt(cursor, boundary)
    const d = dateOf(addDays(k, 1))
    d.setHours(0, boundary, 0, 0)
    if (d.getTime() <= cursor) d.setDate(d.getDate() + 1)
    const end = Math.min(now, d.getTime())
    parts[k] = (parts[k] || 0) + end - cursor
    cursor = end
  }
  return parts
}
export const sum = (ns: number[]) => ns.reduce((s, n) => s + n, 0)
export function clock(ms: number) {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad).join(':')
}
export function activeTimer(data: Life, id: string) {
  return data.timer?.id === id ? data.timer : data.others?.find((t) => t.id === id)
}
export function statsFor(data: Life, live: Record<string, number>, now = Date.now()) {
  const extra = new Map(data.others?.map((t) => [t.id, partsAt(t, now)]))
  const entry = (id: string, k: string) => data.log[k]?.[id] || blank
  const time = (id: string, k: string) =>
    entry(id, k).ms + (data.timer?.id === id && !data.timer.rest ? live[k] || 0 : extra.get(id)?.[k] || 0)
  const total = (k: string) => sum(data.activities.map((a) => time(a.id, k)))
  const progress = (k: string) => {
    const list = data.activities.filter((a) => planned(data, a, k))
    return { count: list.length, done: list.filter((a) => entry(a.id, k).done).length }
  }
  return { entry, time, total, progress }
}
export type Stats = ReturnType<typeof statsFor>
export function weeklyReview(data: Life, through: string, stats: Stats) {
  const days = range(through, 'week').filter((d) => d <= through)
  const previous = addDays(through, -7)
  const rows = data.activities
    .map((a) => {
      const curr = weekScore(data, a, through)
      const prev = weekScore(data, a, previous)
      const diff =
        curr.expected && prev.expected
          ? Math.round((100 * curr.credit) / curr.expected) - Math.round((100 * prev.credit) / prev.expected)
          : 0
      return { a, ...curr, prev, diff }
    })
    .filter((x) => x.expected > 0 && (!x.a.archived || x.done > 0))
  const previousMs = sum(days.map((d) => stats.total(addDays(d, -7))))
  const hasPrior = previousMs > 0 || days.some((d) => Object.keys(data.log[addDays(d, -7)] ?? {}).length > 0)
  const improved = hasPrior ? rows.filter((x) => x.diff > 0) : []
  return {
    hasPrior,
    previousMs,
    ms: sum(days.map(stats.total)),
    expected: sum(rows.map((x) => x.expected)),
    credit: sum(rows.map((x) => x.credit)),
    // Everything that was fully done, then whatever improved.
    wins: [
      ...rows.filter((x) => x.credit === x.expected).sort((a, b) => b.credit - a.credit || b.diff - a.diff),
      ...improved.filter((x) => x.credit < x.expected).sort((a, b) => b.diff - a.diff),
    ].slice(0, 4),
    gaps: rows
      .filter((x) => x.credit < x.expected && !improved.includes(x))
      .sort((a, b) => a.diff - b.diff || b.expected - b.credit - (a.expected - a.credit))
      .slice(0, 3),
  }
}
export function repetitions(e: Entry) {
  return e.reps ?? Number(e.done)
}
export function sessionLabel(n: number) {
  return n === 1 ? 'פעם אחת' : n === 2 ? 'פעמיים' : n + ' פעמים'
}
export function timed(a: Activity) {
  return (a.tracking ?? 'timer') === 'timer'
}
export function counted(a: Activity) {
  return a.tracking === 'count' || (a.goal || 1) > 1
}
export function actionList(a: Activity): Tap[] {
  const choices: Tap[] = [counted(a) || a.repeatLimit ? 'add' : 'toggle']
  if (timed(a)) choices.push('start')
  choices.push('entry')
  return choices
}
export function tapFor(a: Activity, choice = a.tap): Tap {
  const valid = actionList(a)
  return choice && valid.includes(choice) ? choice : valid[0]
}
export function frozenWeek(data: Life, a: Activity, k: string, done: number, target: number) {
  return (
    done === target - 1 &&
    !!data.journey?.frozen?.some(
      (d) =>
        weekStart(d) === weekStart(k) &&
        d >= a.since &&
        !resting(data, a.id, d) &&
        !data.log[d]?.[a.id]?.done,
    )
  )
}
export function streakAt(data: Life, a: Activity, day: string, today: string) {
  if (day > today) return 0
  let streak = 0
  if (weeklyTarget(data, a, day)) {
    const first = weekStart(a.since)
    for (let k = weekStart(day); k >= first; k = addDays(k, -7)) {
      const { target, done } = weekScore(data, a, k, day)
      if (!weeklyTarget(data, a, k)) break
      if (!target) continue
      if (done >= target) streak++
      else if (k !== weekStart(today) && !frozenWeek(data, a, k, done, target)) break
    }
    return streak
  }
  // Only a missed scheduled day breaks a streak. Today is still in progress.
  for (let k = day; k >= a.since; k = addDays(k, -1)) {
    if (weeklyTarget(data, a, k)) break
    if (!due(a, k) || (resting(data, a.id, k) && !data.log[k]?.[a.id]?.done)) continue
    if (data.log[k]?.[a.id]?.done) streak++
    else if (k !== today && !data.journey?.frozen?.includes(k)) break
  }
  return streak
}
export function remaining(data: Life, day: string) {
  return data.activities.filter(
    (a) =>
      !a.archived &&
      available(data, a, day) &&
      !data.log[day]?.[a.id]?.done &&
      (!weeklyTarget(data, a, day) || weekScore(data, a, day).done < adjustedTarget(data, a, day)),
  )
}
export function lastRecord(data: Life, id: string, through: string, preferNotes = false) {
  const days = Object.keys(data.log)
    .filter((k) => k <= through && data.log[k][id])
    .sort()
    .reverse()
  const k = (preferNotes && days.find((k) => hasNote(data.log[k][id]))) || days[0]
  return k ? { day: k, e: data.log[k][id] } : undefined
}
export const templates = {
  general: 'שגרה יומית',
  fitness: 'ספורט ובריאות',
  learning: 'לימודים ועבודה',
  prayer: 'תפילות ולימוד',
  morning: 'בוקר בקצב שלי',
  focus: 'עבודה עמוקה',
  night: 'ערב רגוע',
  home: 'בית מסודר',
  reading: 'אתגר הקריאה',
  creative: 'זמן ליצירה',
  empty: 'טבלה ריקה',
}
export type PlanKey = Exclude<keyof typeof templates, 'empty'>
export function isPlan(key: unknown): key is PlanKey {
  return typeof key === 'string' && key !== 'empty' && Object.hasOwn(templates, key)
}
export const planKeys = Object.keys(templates).filter(isPlan)
type Seed = [string, Activity['icon'], Activity['color'], Tracking?, number?, string?, number[]?]
const general: Seed[] = [
  ['תכנון היום', 'dawn', 'amber', 'check'],
  ['הליכה', 'walk', 'orange'],
  ['שתיית מים', 'water', 'sky', 'count', 8, 'כוסות'],
  ['קריאה', 'read', 'blue'],
  ['אימון', 'weight', 'rose'],
  ['תרגול שפה', 'study', 'purple'],
]
const presets: Record<keyof typeof templates, Seed[]> = {
  general,
  empty: [],
  fitness: [
    general[1],
    general[2],
    general[4],
    ['מתיחות', 'heart', 'purple'],
    ['שינה', 'rest', 'blue', 'count', 8, 'שעות'],
  ],
  learning: [
    general[0],
    ['עבודה מרוכזת', 'work', 'blue'],
    ['משימות', 'target', 'rose', 'count', 3, 'משימות'],
    general[3],
    ['כתיבה', 'pen', 'purple'],
    general[5],
  ],
  prayer: [
    ['שחרית', 'dawn', 'amber'],
    ['מנחה', 'sun', 'orange'],
    ['ערבית', 'moon', 'purple'],
    ['לימוד תורה', 'study', 'blue'],
    general[4],
    ['קריאת ספר', 'read', 'sky'],
  ],
  morning: [
    ['כוס מים בבוקר', 'water', 'sky', 'check'],
    ['תנועה קלה', 'walk', 'orange'],
    ['נשימות', 'heart', 'rose'],
    ['ארוחת בוקר', 'apple', 'amber', 'check'],
    general[0],
  ],
  focus: [
    ['משימה מרכזית', 'target', 'amber', 'check', 1, undefined, [0, 1, 2, 3, 4]],
    ['זמן בלי הסחות', 'phone', 'plum', 'timer', 1, undefined, [0, 1, 2, 3, 4]],
    ['עבודה מרוכזת', 'work', 'blue', 'timer', 1, undefined, [0, 1, 2, 3, 4]],
    ['הפסקות קצרות', 'coffee', 'orange', 'count', 3, 'הפסקות', [0, 1, 2, 3, 4]],
    ['סיכום יום העבודה', 'pen', 'sky', 'check', 1, undefined, [0, 1, 2, 3, 4]],
  ],
  night: [
    ['הכנה למחר', 'target', 'amber', 'check'],
    ['זמן בלי מסכים', 'phone', 'purple'],
    general[3],
    ['דברים טובים מהיום', 'star', 'orange', 'count', 3, 'דברים'],
    ['שעת שינה קבועה', 'moon', 'blue', 'check'],
  ],
  home: [
    ['סידור הבית', 'house', 'blue'],
    ['כיור נקי', 'water', 'sky', 'check'],
    ['כביסה', 'sun', 'amber', 'check', 1, undefined, [0, 2, 4]],
    ['תכנון קניות', 'apple', 'orange', 'check', 1, undefined, [3]],
    ['ניקיון שבועי', 'star', 'purple', 'timer', 1, undefined, [5]],
  ],
  reading: [
    ['בחירת ספר לשבוע', 'study', 'purple', 'check', 1, undefined, [0]],
    general[3],
    ['עמודים שקראתי', 'pen', 'amber', 'count', 10, 'עמודים'],
    ['רעיון מהספר', 'star', 'rose', 'check'],
  ],
  creative: [
    ['איסוף רעיונות', 'star', 'amber', 'count', 3, 'רעיונות'],
    ['השראה', 'headphones', 'blue'],
    ['תרגול יצירתי', 'pen', 'rose'],
    ['עבודה על פרויקט', 'target', 'purple', 'timer', 1, undefined, [0, 2, 4]],
    ['שיתוף יצירה', 'camera', 'orange', 'check', 1, undefined, [5]],
  ],
}
export function planRows(template: keyof typeof templates, today: string): Activity[] {
  return presets[template].map(([name, icon, color, tracking = 'timer', goal = 1, unit, days = allDays]) => ({
    id: icon,
    icon,
    color,
    name,
    tracking,
    goal,
    unit,
    days: [...days],
    monthly: null,
    since: today,
  }))
}
export type BoardKey = PlanKey | `custom-${string}`
export type RecipeRow = Pick<
  Activity,
  'name' | 'icon' | 'color' | 'tracking' | 'days' | 'goal' | 'unit' | 'monthly'
>
export type Recipe = {
  name: string
  icon: Activity['icon']
  color: Activity['color']
  world: PlanKey
  rows: RecipeRow[]
}
export type Difficulty = 'classic' | 'light' | 'standard' | 'full' | 'own'
export function isBoard(data: Life, key: unknown): key is BoardKey {
  return (
    isPlan(key) ||
    (typeof key === 'string' && key.startsWith('custom-') && !!data.books && Object.hasOwn(data.books, key))
  )
}
export function tableName(data: Life, key: BoardKey) {
  return isPlan(key) ? templates[key] : data.books?.[key]?.name || 'טבלה אישית'
}
export function tableWorld(data: Life, key: BoardKey) {
  return isPlan(key) ? key : data.books?.[key]?.world || 'general'
}
export function tableRows(
  data: Life,
  key: BoardKey,
  today: string,
  difficulty: Difficulty = 'classic',
): Activity[] {
  if (!isPlan(key))
    return (data.books?.[key]?.rows || []).map((row, i) => ({ ...row, id: 'r' + i, since: today }))
  const rows = planRows(key, today)
  if (difficulty === 'light') return rows.slice(0, 3)
  if (difficulty === 'standard') return rows.slice(0, 5)
  if (difficulty === 'full') {
    const extras = [
      ...planRows('general', today),
      ...planRows('night', today),
      ...planRows('creative', today),
    ]
    for (const row of extras) {
      if (rows.length >= 7) break
      if (!rows.some((r) => r.name === row.name || r.icon === row.icon)) rows.push(row)
    }
  }
  return rows
}
export function matchRow(data: Life, key: BoardKey, row: Activity) {
  const linked = data.boards?.[key]?.[row.id]
  const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
  return (
    (linked && data.activities.find((a) => !a.archived && a.id === linked)) ||
    data.activities.find((a) => !a.archived && normalize(a.name) === normalize(row.name))
  )
}
export function boardRows(data: Life, key: BoardKey) {
  const byId = new Map(data.activities.map((a) => [a.id, a]))
  const ids = new Set(Object.values(data.boards?.[key] || {}))
  return Array.from(ids, (id) => byId.get(id)).filter((a): a is Activity => !!a)
}
export function fresh(
  name: string,
  today: string,
  demo = false,
  template: keyof typeof templates = 'general',
): Life {
  const since = demo ? addDays(today, -27) : today
  const activities = planRows(demo ? 'general' : template, since)
  const data: Life = {
    name,
    appearanceVersion,
    prefs: { ...defaultLook },
    activities,
    log: {},
    timer: null,
    autoDone: true,
    selected:
      activities.find((a) => a.icon === (template === 'prayer' ? 'study' : 'read'))?.id ||
      activities.find(timed)?.id ||
      '',
    layout: {
      ...defaultLayout,
      hebrew: template === 'prayer',
      tool: template === 'empty' ? 'progress' : 'timer',
      graph: template === 'empty' ? 'progress' : 'time',
    },
  }
  if (!demo) return data
  // The demo uses distinct tones for walking and training. Stored activity colors are untouched.
  activities[1].color = 'lagoon'
  data.tasks = [
    { id: 'list', text: 'להכין רשימת קניות', done: false },
    { id: 'call', text: 'לתאם פגישה', done: false },
    { id: 'library', text: 'להחזיר ספר לספרייה', done: true },
  ]
  const durations = [0, 25, 0, 35, 45, 20]
  const completed = [
    [0, 1, 3, 4],
    [0, 1, 2, 3, 5],
    [0, 2, 3, 4],
    [0, 1, 2, 4, 5],
    [0, 1, 2, 3, 4, 5],
    [0, 1, 2, 3],
    [0, 1, 3, 5],
  ]
  for (let i = 0; i < 28; i++) {
    const day = addDays(today, -i)
    for (const j of completed[i % 7]) {
      const minutes = i
        ? Math.round(
            durations[j] *
              [1, 0.68, 1.15, 0.9, 1.28, 0.67, 1.04][i % 7] *
              (0.8 + ((i * 7 + j * 3) % 13) / 30),
          )
        : durations[j]
      saveEntry(data, activities[j].id, day, { done: true, ms: minutes * 60000 })
    }
    const reps = completed[i % 7].includes(2) ? 8 : i === 0 ? 5 : 3 + (i % 4)
    saveEntry(data, 'water', day, { reps, done: reps >= 8 })
  }
  saveEntry(data, 'read', today, {
    book: 'הרגלים אטומיים',
    page: '42–55',
    note: 'להניח את הספר ליד כוס הקפה כדי לזכור לקרוא בבוקר.',
  })
  saveEntry(data, 'study', addDays(today, -1), { note: 'תרגול שיחה באנגלית וחזרה על מילים חדשות.' })
  saveEntry(data, 'weight', today, { note: 'ריצה קלה ומתיחות.' })
  return data
}
