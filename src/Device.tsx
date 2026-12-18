import { useState } from 'react'
import { Download, FileSpreadsheet, WifiOff, Sun, Moon, Monitor } from 'lucide-react'
import { Dialog, useLife } from './common'
import { clock, range, repetitions, weeklyTarget, weekdays, type Account } from '../model.ts'
import { canEnable, installWorker } from './connection'
import type { Row } from 'write-excel-file/browser'

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let invite: Prompt | null = null
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  invite = e as Prompt
})
window.addEventListener('appinstalled', () => {
  invite = null
})
const themeKey = 'ketzev-theme'
const query = matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  const choice = localStorage.getItem(themeKey)
  const dark = choice === 'dark' || (choice === 'system' && query.matches)
  document.documentElement.classList.toggle('night', dark)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#101625' : '#f6f8fd')
}
query.addEventListener('change', applyTheme)
window.addEventListener('storage', (e) => {
  if (e.key === themeKey) applyTheme()
})
applyTheme()

async function excel(user: Account, today: string, period: string) {
  const { default: write } = await import('write-excel-file/browser')
  const days = period === 'all' ? null : new Set(range(today, period === 'week' ? 'week' : 'month'))
  const include = (d: string) => !days || days.has(d)
  const sheet = (sheet: string, headers: string[], widths: number[], rows: Row[]) => ({
    sheet,
    rightToLeft: true,
    stickyRowsCount: 1,
    columns: widths.map((width) => ({ width })),
    data: [
      headers.map((value) => ({
        value,
        fontWeight: 'bold' as const,
        color: '#FFFFFF',
        backgroundColor: '#354BCE',
      })),
      ...rows,
    ],
  })
  const records = Object.keys(user.log)
    .sort()
    .filter(include)
    .flatMap((day) =>
      user.activities.flatMap((a) => {
        const e = user.log[day][a.id]
        return e
          ? [
              [
                day,
                a.name,
                e.done ? 'כן' : 'לא',
                repetitions(e),
                a.unit || 'פעמים',
                clock(e.ms),
                Math.round(e.ms / 600) / 100,
                e.book,
                e.page,
                e.note,
                e.km ?? null,
              ],
            ]
          : []
      }),
    )
  for (const m of user.notes || [])
    if (include(m.day))
      records.push([m.day, 'הערה כללית', null, null, null, null, null, null, null, m.text, null])
  const measurements = Object.keys(user.log)
    .sort()
    .filter(include)
    .flatMap((day) =>
      user.activities.flatMap((a) =>
        (user.log[day][a.id]?.runs || []).map((r) => [
          day,
          a.name,
          r.start ? new Date(r.start).toLocaleString('he-IL') : '',
          r.end ? new Date(r.end).toLocaleString('he-IL') : '',
          clock(r.ms),
          r.note,
        ]),
      ),
    )
  const activities = user.activities.map((a) => [
    a.name,
    a.archived ? 'ארכיון' : 'פעילה',
    a.since,
    a.monthly ? 'יום ' + a.monthly + ' בחודש' : a.days.map((d) => weekdays[d]).join(', '),
    weeklyTarget(user, a, today) || null,
    a.goal || 1,
    a.unit || 'פעמים',
    a.timeGoal?.minutes ?? null,
    a.timeGoal ? (a.timeGoal.period === 'week' ? 'שבוע' : 'יום') : '',
  ])
  const ratings = Object.entries(user.ratings ?? {})
    .sort()
    .filter(([d]) => include(d))
    .map(([d, v]) => [d, v.mood, v.energy])
  await write([
    sheet(
      'יומן',
      [
        'תאריך',
        'פעילות',
        'הושלם',
        'כמות',
        'יחידה',
        'זמן',
        'דקות',
        'ספר או נושא',
        'עמוד או פרק',
        'הערה',
        'מרחק בק״מ',
      ],
      [16, 26, 12, 12, 16, 15, 12, 32, 22, 65, 16],
      records,
    ),
    sheet(
      'פעילויות',
      ['פעילות', 'מצב', 'מתאריך', 'ימי פעילות', 'ימים בשבוע', 'יעד יומי', 'יחידה', 'יעד בדקות', 'תקופה'],
      [26, 16, 16, 55, 20, 14, 16, 18, 12],
      activities,
    ),
    sheet('דירוגים', ['תאריך', 'מצב רוח', 'אנרגיה'], [16, 14, 14], ratings),
    sheet(
      'משימות',
      ['משימה', 'הושלם'],
      [55, 14],
      (user.tasks ?? []).map((t) => [t.text, t.done ? 'כן' : 'לא']),
    ),
    sheet(
      'מנוחה',
      ['פעילות', 'מתאריך', 'עד תאריך'],
      [30, 17, 17],
      (user.rests ?? []).map((r) => [
        user.activities.find((a) => a.id === r.id)?.name || 'כל הפעילויות',
        r.from,
        r.to,
      ]),
    ),
    ...(measurements.length
      ? [
          sheet(
            'מדידות',
            ['תאריך', 'פעילות', 'התחלה', 'סיום', 'משך', 'הערה'],
            [16, 26, 28, 28, 16, 65],
            measurements,
          ),
        ]
      : []),
  ]).toFile('קצב-' + today + '.xlsx')
}
export function DeviceSettings() {
  const { user, today, connection, open, act, busy } = useLife()
  const [theme, setTheme] = useState(localStorage.getItem(themeKey) || 'light')
  const [period, setPeriod] = useState('all')
  const [loading, setLoading] = useState(false)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [install, setInstall] = useState('')
  async function setup() {
    try {
      if (invite) {
        const p = invite
        await p.prompt()
        invite = null
        setInstall(
          (await p.userChoice).outcome === 'accepted'
            ? 'בקשת ההתקנה אושרה'
            : 'אפשר להתקין בהמשך דרך תפריט הדפדפן.',
        )
        return
      }
      if ('serviceWorker' in navigator) await installWorker()
      setInstall(
        'באייפון פותחים בספארי ובוחרים בשיתוף וב״הוספה למסך הבית״. בדפדפן תומך אחר בוחרים בתפריט ״התקנת אפליקציה״ או ״הוספה למסך הבית״.',
      )
    } catch {
      setInstall('אפשר לנסות שוב בדפדפן תומך עם חיבור לאינטרנט.')
    }
  }
  return (
    <Dialog title="המכשיר והנתונים" close={() => open(null)}>
      <div className="form customize device-settings">
        {connection.conflict && (
          <section role="alert" className="conflict">
            <h3>יש שינויים ממתינים</h3>
            <p>{connection.conflict}</p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => act({ useLocal: true }, 'בקשת הסנכרון נשלחה', 'resolve')}
            >
              החלת השינויים מהמכשיר
            </button>
            <button
              className="text-btn"
              disabled={busy}
              onClick={() => (confirm ? act({}, 'נטענו נתוני השרת', 'resolve') : setConfirm(true))}
            >
              {confirm ? 'אישור ויתור על השינויים המקומיים' : 'שימוש בנתוני השרת'}
            </button>
            <small>אפשר לייצא את היומן המקומי לפני הבחירה.</small>
          </section>
        )}
        <section>
          <h3>מראה האפליקציה</h3>
          <div className="segments">
            {(
              [
                ['light', 'בהיר', Sun],
                ['dark', 'כהה', Moon],
                ['system', 'אוטומטי', Monitor],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                aria-pressed={id === theme}
                onClick={() => {
                  localStorage.setItem(themeKey, id)
                  setTheme(id)
                  applyTheme()
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </section>
        <section>
          <label className="tick">
            <WifiOff size={18} />
            עבודה ללא אינטרנט
            <input
              type="checkbox"
              aria-label="עבודה ללא אינטרנט"
              checked={connection.enabled}
              disabled={!canEnable || busy}
              onChange={(e) =>
                act(
                  {},
                  e.target.checked ? 'המכשיר מוכן לעבודה ללא אינטרנט' : 'העותק המקומי הוסר',
                  e.target.checked ? 'enableLocal' : 'disableLocal',
                )
              }
            />
          </label>
          <small>
            {canEnable
              ? 'במכשיר פרטי בלבד. עותק של היומן וההערות יישמר בדפדפן ויסונכרן כשהאפליקציה פתוחה ויש חיבור. יציאה מהחשבון תסיר אותו.'
              : 'הדפדפן הזה אינו תומך בשמירה ללא אינטרנט.'}
          </small>
          {connection.enabled && (
            <small>
              {connection.pending
                ? 'פעולות לסנכרון · ' + connection.pending
                : connection.offline
                  ? 'ללא חיבור לרשת'
                  : 'היומן מסונכרן'}
            </small>
          )}
        </section>
        <section>
          {matchMedia('(display-mode: standalone)').matches ? (
            <h3>קצב מותקנת במכשיר</h3>
          ) : (
            <button className="text-btn" onClick={setup}>
              <Download size={17} />
              התקנה במסך הבית
            </button>
          )}
          {install && <small>{install}</small>}
        </section>
        <section>
          <h3>ייצוא לאקסל</h3>
          <div className="pair">
            <select
              aria-label="טווח יומן ודירוגים"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="all">כל היומן</option>
              <option value="week">השבוע</option>
              <option value="month">החודש</option>
            </select>
            <button
              className="primary"
              disabled={loading}
              onClick={async () => {
                setLoading(true)
                try {
                  await excel(user, today, period)
                  setNote('הקובץ מוכן להורדה')
                } catch {
                  setNote('לא הצלחנו להכין את הקובץ. אפשר לנסות שוב.')
                } finally {
                  setLoading(false)
                }
              }}
            >
              <FileSpreadsheet size={17} />
              {loading ? 'בהכנה…' : 'הורדת קובץ'}
            </button>
          </div>
          <small>
            היומן והדירוגים בטווח שבחרת, כל הפעילויות, המשימות וימי המנוחה. מדידה שטרם נשמרה לא תיכלל.
          </small>
          {note && <small role="status">{note}</small>}
        </section>
      </div>
    </Dialog>
  )
}
