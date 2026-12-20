import { useState } from 'react'
import { Copy, Share2, Trophy, Layers3, Save, Plus, Ellipsis, X, Check } from 'lucide-react'
import { Dialog, useLife, pictures, Badge } from './common'
import {
  type BoardKey,
  type Recipe,
  type RecipeRow,
  type Life,
  type Difficulty,
  planKeys,
  tableName,
  tableRows,
  tableWorld,
  boardRows,
  templates,
  icons,
  colors,
  allDays,
} from '../model.ts'
import { safeRecipe } from './quests'
import { WorldArt, worlds, Medal } from './PlanWorld'
import './Gallery.css'

function recipe(u: Life, key: BoardKey, today: string): Recipe {
  const world = tableWorld(u, key)
  return safeRecipe(
    u.books?.[key] || {
      name: tableName(u, key),
      world,
      icon: worlds[world].icon,
      color: 'blue',
      rows: tableRows(u, key, today),
    },
  )
}
export function GalleryBar() {
  const { open } = useLife()
  return (
    <div className="gallery-menu">
      <button onClick={() => open({ kind: 'book' })}>
        <Plus size={16} />
        יצירה ושילוב
      </button>
      <button onClick={() => open({ kind: 'book', source: 'current' })}>
        <Save size={15} />
        שמירת טבלה
      </button>
      <button onClick={() => open({ kind: 'challenges' })}>
        <Trophy size={16} />
        אתגרים
      </button>
    </div>
  )
}
const levels = {
  classic: 'לפי התבנית',
  light: 'קלילה · 3 פעילויות',
  standard: 'מאוזנת · 4–5',
  full: 'מלאה · 6–7',
  own: 'אישית · בחירה חופשית',
}
export function LevelChoice({ value, set }: { value: Difficulty; set: (n: Difficulty) => void }) {
  return (
    <label className="choice-line level-choice">
      רמת קושי
      <select value={value} onChange={(e) => set(e.target.value as Difficulty)}>
        {(Object.keys(levels) as Difficulty[]).map((k) => (
          <option key={k} value={k}>
            {levels[k]}
          </option>
        ))}
      </select>
    </label>
  )
}
export function LibraryActions({ source }: { source: BoardKey }) {
  const { user, open } = useLife()
  const [expanded, set] = useState(false)
  return (
    <>
      <button
        className="library-more"
        aria-label={'אפשרויות · ' + tableName(user, source)}
        aria-expanded={expanded}
        onClick={() => set(!expanded)}
      >
        {expanded ? <X size={16} /> : <Ellipsis size={20} />}
      </button>
      {expanded && (
        <div className="library-actions">
          <button onClick={() => open({ kind: 'book', source })}>
            <Copy size={15} />
            שכפול ושילוב
          </button>
          <button onClick={() => open({ kind: 'shareBook', key: source })}>
            <Share2 size={15} />
            שיתוף קישור
          </button>
        </div>
      )}
    </>
  )
}
function unique(rows: RecipeRow[]) {
  return Array.from(new Map(rows.map((r) => [r.name.trim().toLowerCase(), r])).values())
}
export function Composer({
  source,
  external,
  suggested,
}: {
  source?: BoardKey | 'current'
  external?: Recipe
  suggested?: Recipe
}) {
  const { user, plan, open, today, act, busy, previewPlan } = useLife()
  const base = source === 'current' ? plan : source
  const world = base ? tableWorld(user, base) : 'general'
  const init: Recipe =
    suggested ||
    external ||
    (source === 'current'
      ? {
          name: base ? tableName(user, base) + ' שלי' : 'הטבלה שלי',
          icon: worlds[world].icon,
          world,
          color: 'blue',
          rows: (base ? boardRows(user, base) : user.activities).filter((a) => !a.archived),
        }
      : base
        ? recipe(user, base, today)
        : { name: '', world: 'general', icon: 'star', color: 'blue', rows: [] })
  const [book, setBook] = useState<Recipe>(() => {
    const names = new Set<string>([
      ...Object.values(templates),
      ...Object.values(user.books || {}).map((b) => b.name),
    ])
    const baseName = init.name.slice(0, 36)
    let name = baseName
    for (let n = 1; names.has(name); n++) {
      const suffix = n === 1 ? ' · עותק' : ' · עותק ' + n
      name = baseName.slice(0, 36 - suffix.length).trim() + suffix
    }
    return { ...init, name }
  })
  const [original] = useState(book)
  const [draft, edit] = useState('')
  const [type, kind] = useState('check')
  const [goal, amount] = useState('5')
  const [unit, measure] = useState('פעמים')
  const [error, setError] = useState('')
  const patch = (next: Partial<Recipe>) => {
    setBook((b) => ({ ...b, ...next }))
    setError('')
  }
  const add = (rows: RecipeRow[]) => patch({ rows: unique([...rows, ...book.rows]) })
  const keys = [...planKeys, ...(Object.keys(user.books || {}) as BoardKey[])]
  async function commit(start: boolean) {
    try {
      const data = safeRecipe(book)
      const key: BoardKey = `custom-${crypto.randomUUID()}`
      if (await act({ op: 'book', key, recipe: data }, 'התבנית נשמרה')) {
        if (external) history.replaceState(history.state, '', location.pathname)
        if (start) previewPlan(key)
        else open({ kind: 'plans' })
      }
    } catch {
      setError('יש לבחור שם ועד 40 פעילויות עם שמות שונים.')
    }
  }
  const Icon = pictures[book.icon]
  return (
    <Dialog
      title={
        suggested
          ? 'השגרה המוצעת שלי'
          : external
            ? 'תבנית שקיבלתי'
            : source === 'current'
              ? 'שמירת הטבלה כתבנית'
              : source
                ? 'שכפול תבנית'
                : 'תבנית אישית'
      }
      close={() => open(null)}
      changed={book !== original || !!draft.trim()}
    >
      <div className="compose">
        <div className="custom-cover">
          <WorldArt name={book.world} />
          <span style={{ color: 'var(--' + book.color + ')' }}>
            <Icon size={24} />
          </span>
        </div>
        <label>
          שם התבנית
          <input
            aria-label="שם התבנית"
            maxLength={36}
            placeholder="למשל, שבוע בתנועה"
            value={book.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <details className="adv">
          <summary>עולם, סמל וצבע</summary>
          <label className="choice-line">
            עולם התבנית
            <select value={book.world} onChange={(e) => patch({ world: e.target.value as Recipe['world'] })}>
              {planKeys.map((k) => (
                <option key={k} value={k}>
                  {templates[k]}
                </option>
              ))}
            </select>
          </label>
          <div className="book-swatches">
            {icons.slice(0, 16).map((icon, i) => {
              const Symbol = pictures[icon]
              return (
                <button
                  key={icon}
                  aria-label={'סמל ' + (i + 1)}
                  aria-pressed={book.icon === icon}
                  onClick={() => patch({ icon })}
                >
                  <Symbol size={18} />
                </button>
              )
            })}
          </div>
          <div className="book-swatches">
            {colors.slice(0, 8).map((color, i) => (
              <button
                key={color}
                aria-label={'צבע ' + (i + 1)}
                aria-pressed={book.color === color}
                onClick={() => patch({ color })}
                style={{ background: 'var(--' + color + ')' }}
              >
                {book.color === color && <Check size={16} color="white" />}
              </button>
            ))}
          </div>
        </details>
        <label className="choice-line">
          שילוב פעילויות
          <select
            aria-label="שילוב פעילויות"
            value=""
            onChange={(e) => {
              const k = e.target.value
              if (k)
                add(
                  k === 'mine'
                    ? user.activities.filter((a) => !a.archived)
                    : tableRows(user, k as BoardKey, today),
                )
            }}
          >
            <option value="">בחירת מקור</option>
            <option value="mine">כל הפעילויות שלי</option>
            {keys.map((k) => (
              <option value={k} key={k}>
                {tableName(user, k)}
              </option>
            ))}
          </select>
        </label>
        <div className="book-chips">
          {book.rows.map((r) => (
            <button
              key={r.name}
              aria-label={'הסרה · ' + r.name}
              onClick={() => patch({ rows: book.rows.filter((a) => a !== r) })}
            >
              {r.name}
              <X size={14} />
            </button>
          ))}
        </div>
        <form
          className="new-step"
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.trim()) {
              add([
                {
                  name: draft.trim(),
                  icon: book.icon,
                  color: book.color,
                  tracking: type as RecipeRow['tracking'],
                  days: allDays,
                  goal: type === 'count' ? Number(goal) : 1,
                  unit,
                  monthly: null,
                },
              ])
              edit('')
            }
          }}
        >
          <input
            placeholder="פעילות חדשה"
            aria-label="פעילות חדשה"
            maxLength={48}
            value={draft}
            onChange={(e) => edit(e.target.value)}
          />
          <select aria-label="סוג מעקב" value={type} onChange={(e) => kind(e.target.value)}>
            <option value="check">סימון</option>
            <option value="timer">סטופר</option>
            <option value="count">כמות</option>
          </select>
          <button className="secondary" disabled={!draft.trim()} aria-label="הוספה לתבנית">
            <Plus size={19} />
          </button>
          {type === 'count' && (
            <>
              <input
                type="number"
                min={1}
                max={999999}
                required
                value={goal}
                aria-label="יעד כמות"
                onChange={(e) => amount(e.target.value)}
              />
              <input
                aria-label="יחידה"
                maxLength={16}
                required
                value={unit}
                onChange={(e) => measure(e.target.value)}
              />
            </>
          )}
        </form>
        <p>{book.rows.length} פעילויות · אפשר לבחור ימים בתצוגה המקדימה. שמירת תבנית אינה משנה את המעקב.</p>
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={busy || !book.name.trim() || !book.rows.length || !!draft.trim()}
          onClick={() => commit(true)}
        >
          שמירה ותצוגה מקדימה
        </button>
        <button
          className="text-btn center"
          disabled={busy || !book.name.trim() || !book.rows.length || !!draft.trim()}
          onClick={() => commit(false)}
        >
          שמירה בגלריה בלבד
        </button>
      </div>
    </Dialog>
  )
}
export function ImportBook() {
  const { open } = useLife()
  let data
  try {
    if (location.hash.length <= 75000)
      data = safeRecipe(JSON.parse(decodeURIComponent(location.hash.slice(7))))
  } catch {
    /* An invalid link never changes the account. */
  }
  if (!data)
    return (
      <Dialog title="קישור לתבנית" close={() => open(null)}>
        <p>לא ניתן לקרוא את התבנית. יש לבדוק שהקישור הועתק במלואו.</p>
      </Dialog>
    )
  return <Composer key={location.hash} external={data} />
}
export function ShareBook({ source }: { source: BoardKey }) {
  const { user, today, open } = useLife()
  const [copied, mark] = useState(false)
  const data = recipe(user, source, today)
  const url = location.origin + location.pathname + '#table=' + encodeURIComponent(JSON.stringify(data))
  return (
    <Dialog title="שיתוף תבנית" close={() => open(null)}>
      <div className="compose">
        <div className="custom-cover">
          <WorldArt name={data.world} />
          <Medal name={data.world} book={data} />
        </div>
        <h3>{data.name}</h3>
        <div className="book-chips">
          {data.rows.map((r) => (
            <span key={r.name}>
              <Badge item={r} />
              {r.name}
              {r.goal && r.goal > 1 ? ' · ' + r.goal + ' ' + (r.unit || 'פעמים') : ''}
              {r.monthly
                ? ' · בכל ' + r.monthly + ' בחודש'
                : r.days.length < 7
                  ? ' · ' + r.days.map((i) => 'אבגדהוש'[i] + '׳').join(' ')
                  : ''}
            </span>
          ))}
        </div>
        <p>
          כל מי שיקבל את הקישור יוכל לראות את שם התבנית, הפעילויות, הימים והיעדים. הקישור לא כולל שם משתמש,
          הערות, מדידות או היסטוריה.
        </p>
        <input
          aria-label="קישור לתבנית"
          readOnly
          dir="ltr"
          value={url}
          onClick={(e) => e.currentTarget.select()}
        />
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              mark(true)
            } catch {
              document.querySelector<HTMLInputElement>('[aria-label="קישור לתבנית"]')?.select()
            }
          }}
        >
          <Layers3 size={17} />
          {copied ? 'הקישור הועתק' : 'העתקת קישור'}
        </button>
        {typeof navigator.share === 'function' && (
          <button
            className="secondary"
            onClick={() => navigator.share({ title: data.name, url }).catch(() => {})}
          >
            שיתוף דרך המכשיר
          </button>
        )}
      </div>
    </Dialog>
  )
}
