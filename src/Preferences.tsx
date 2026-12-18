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
  optionValues,
  toolNames,
  type Feature,
  type Preferences,
  type switches,
  type Period,
  type Account,
} from '../model.ts'
import { Dialog, useLife, type Modal } from './common'
import { tools } from './Tools'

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
const names: Record<SwitchKey, string> = {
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
  tones: 'צליל קצר בביצוע',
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
const values = {
  start: ['שבועי', 'יומי', 'חודשי', 'כמו בפעם האחרונה'],
  order: ['סדר רגיל', 'טבלה תחילה', 'גרף תחילה', 'כלים בצד השני'],
  density: ['רגילה', 'קומפקטית', 'מרווחת'],
  font: ['רגיל', 'גדול', 'גדול מאוד'],
  motion: ['לפי המכשיר', 'אנימציות עדינות', 'הפחתת תנועה'],
  messages: ['כל ההודעות', 'רק שמירה ושינויים חשובים', 'רק שגיאות וביטול'],
  palette: ['מקורי', 'כחול עמוק', 'סגול', 'אפרסק', 'תכלת', 'גרפיט'],
}
const selectTitles = {
  start: 'תצוגה בפתיחה',
  order: 'סדר הרכיבים',
  density: 'צפיפות הטבלה',
  font: 'גודל טקסט',
  motion: 'תנועה',
  messages: 'הודעות הצלחה',
  palette: 'צבע מוביל',
}
const palettes = ['#4962e9', '#244bb9', '#7c4bc5', '#c25934', '#087da9', '#49566b']
export function initialPeriod(user: Account | null | undefined): Period {
  if (user?.prefs?.start === 'last') {
    const period = localStorage.getItem('life-view-' + user.uid)
    return period === 'day' || period === 'month' ? period : 'week'
  }
  return user?.prefs?.start ?? 'week'
}
export function visualClasses(p?: Preferences) {
  return [
    p?.today && 'strong-day',
    p?.future && 'dim-future',
    p?.soften && 'dim-done',
    p?.sticky && 'pin-days',
    p?.spacious && 'wide-touch',
    (p?.bottomNav || p?.oneHand) && 'nav-bottom',
    p?.oneHand && 'hand-mode',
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
export function PrefSwitch({ name }: { name: SwitchKey }) {
  const { user, act, busy } = useLife()
  return (
    <label className="tick">
      <span>{names[name]}</span>
      <input
        disabled={busy}
        type="checkbox"
        data-instant
        checked={!!user.prefs?.[name]}
        onChange={(e) => act({ op: 'pref', key: name, val: e.target.checked })}
      />
    </label>
  )
}
function Picker({ name }: { name: keyof typeof optionValues }) {
  const { user, busy, act } = useLife()
  const options = optionValues[name]
  const selected = user.prefs?.[name] ?? options[0]
  const choose = async (val: string) => {
    await act({ op: 'pref', key: name, val })
  }
  if (name === 'palette')
    return (
      <section className="palette-grid" role="group" aria-label="צבע מוביל">
        {options.map((id, i) => (
          <button key={id} disabled={busy} aria-pressed={selected === id} onClick={() => choose(id)}>
            <i style={{ background: palettes[i] }}>{selected === id && <Check size={17} />}</i>
            {values.palette[i]}
          </button>
        ))}
      </section>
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
export function PreferencesDialog({ kind }: { kind: Page }) {
  const { user, open, act, busy, setDate, today, go } = useLife()
  const prefs = user.prefs
  const fav = prefs?.favorites || []
  const presets = [
    ['minimal', 'מינימליסטי', LayoutGrid],
    ['daily', 'יומי', CalendarCheck],
    ['measure', 'מדידות', Timer],
    ['full', 'מלא', PanelsTopLeft],
  ] as const
  return (
    <Dialog title={titles[kind]} close={() => open(null)}>
      <div className="customize preference-form">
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
            </details>
            <details className="adv">
              <summary>דוחות ויעדים</summary>
              <PrefSwitch name="insights" />
              <small>בסטטיסטיקה יופיע דוח מתקפל עם סינון לפי פעילות ותאריכים. אפשר לבחור מה לכלול בו.</small>
              <PrefSwitch name="averages" />
              <PrefSwitch name="comparison" />
              <PrefSwitch name="popularHours" />
              <PrefSwitch name="records" />
              <PrefSwitch name="heatmap" />
              <PrefSwitch name="forecast" />
            </details>
          </>
        )}
        {kind === 'home' && (
          <>
            <section>
              <h3>תצורה בלחיצה</h3>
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
            </section>
            <section>
              <Picker name="start" />
              <Picker name="order" />
              <PrefSwitch name="hideChart" />
              <PrefSwitch name="hideHello" />
              <PrefSwitch name="hideDate" />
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
            <Picker name="palette" />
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
            <section>
              <Picker name="messages" />
              <Picker name="motion" />
            </section>
            <section>
              <PrefSwitch name="vibrate" />
              <PrefSwitch name="tones" />
              <small>צליל ורטט יופעלו במכשירים תומכים. הגדרת הפחתת תנועה במכשיר קודמת לבחירה כאן.</small>
            </section>
          </>
        )}
        {kind === 'mobile' && (
          <>
            <section>
              <PrefSwitch name="oneHand" />
              <small>בנייד, מצב יד אחת מעביר את הניווט, ההוספה וההגדרות לתחתית המסך.</small>
              {!prefs?.oneHand && <PrefSwitch name="bottomNav" />}
            </section>
            <section>
              <PrefSwitch name="sheets" />
              <PrefSwitch name="stickySave" />
              <PrefSwitch name="pullClose" />
              <small>בסגירה בגרירת הכותרת למטה תמיד תופיע אזהרה אם יש שינויים בטופס.</small>
            </section>
            <section>
              <PrefSwitch name="guardEdits" />
              <PrefSwitch name="keepScroll" />
              <small>אפשרויות אלו חלות גם במחשב.</small>
            </section>
          </>
        )}
        {kind === 'tablePrefs' && (
          <>
            <section>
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
              <PrefSwitch name="sticky" />
              <PrefSwitch name="swipe" />
            </section>
          </>
        )}
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            if (kind === 'home' && prefs?.start && prefs.start !== 'last') setDate(today, prefs.start)
            open(null)
          }}
        >
          סיום
        </button>
      </div>
    </Dialog>
  )
}
type Link = [string, Modal, string?]
type Group = [string, typeof UserRound, Link[]]
const searchOptions: [Feature, string, Modal?][] = [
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
export function SettingsHome() {
  const { user, act, open, busy } = useLife()
  const [search, filter] = useState('')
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
        [titles.home, { kind: 'home' }, 'פתיחה ברכה סדר גרף יומי שבועי חודשי'],
        [titles.tablePrefs, { kind: 'tablePrefs' }, 'צפיפות כותרות גלילה החלקה ריווח'],
        [titles.appearance, { kind: 'appearance' }, 'גודל כתב גופן נגישות'],
        [titles.mobile, { kind: 'mobile' }, 'נייד מקלדת ניווט חלונות אגודל מחוות שמירה ביטול הגנה'],
      ],
    ],
    [
      'הפעילויות שלי',
      ListChecks,
      [
        ['לחיצות וקיצורים', { kind: 'taps' }, 'קיצורי דרך פעולה מרחק הליכה דחיית משימות'],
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
        [titles.advanced, { kind: 'advanced' }, 'סטופרים דוחות שיאים'],
        [titles.feedback, { kind: 'feedback' }, 'הודעות אנימציה צליל רטט'],
        ['המכשיר והנתונים', { kind: 'device' }, 'סנכרון אקסל excel ייצוא אינטרנט מצב כהה התקנה אוטומטי'],
      ],
    ],
  ]
  const visible = groups
    .map(([name, Icon, links]) => ({
      name,
      Icon,
      links: links.filter(([label, , more]) => [name, label, more].join(' ').includes(q)),
    }))
    .filter((g) => g.links.length)
  const found = q ? searchOptions.filter(([, name]) => name.includes(q)) : []
  const flags = q ? (Object.keys(names) as SwitchKey[]).filter((k) => names[k].includes(q)) : []
  const pick = q
    ? (Object.keys(selectTitles) as (keyof typeof selectTitles)[]).filter(
        (k) => selectTitles[k].includes(q) || values[k].some((v) => v.includes(q)),
      )
    : []
  const activities = q ? user.activities.filter((a) => !a.archived && a.name.includes(q)) : []
  return (
    <Dialog title="הגדרות" close={() => open(null)}>
      <div className="preferences">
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
        {q && (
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
                  <button key={label} onClick={() => open(target)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ))}
        {(!q || 'יציאה מהחשבון'.includes(q)) && (
          <button className="sign-out" onClick={() => act({}, '', 'logout')}>
            <LogOut size={16} />
            {user.username ? 'יציאה מהחשבון' : 'יציאה ממצב הדגמה'}
          </button>
        )}
      </div>
    </Dialog>
  )
}
