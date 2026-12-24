import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, MoonStar, Plus, Star, X } from 'lucide-react'
import { addDays, available, dayAt } from '../model.ts'
import { pictures, tinted, useBack, useLife } from './common'
import { useTheme } from './Appearance'
import { Disc } from './Glow'
import { KeepSentence } from './TodayGlow'
import { agoText, pickMemory } from './memory'
import { completions, dayWins, spoken } from './proud'

const doneKey = (uid: string) => 'life-evening-' + uid
// From six in the evening until the day turns over, also after midnight for whoever ends later.
export function isEvening(today: string, now = new Date()) {
  return now.getHours() >= 18 || dayAt(now.getTime()) !== today
}

// Look back, keep one moment, choose one small thing. It opens where it stands and ends the day.
export function EveningCard() {
  const { user, stats, today, anchor, busy } = useLife()
  const { reduced } = useTheme()
  const [closed, close] = useState(() => localStorage.getItem(doneKey(user.uid)) === today)
  const [opened, open] = useState(false)
  const [parting, part] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  useBack(() => open(false), opened)
  useEffect(() => {
    if (opened) panel.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' })
  }, [opened, reduced])
  useEffect(() => {
    if (!parting) return
    const id = window.setTimeout(() => close(true), reduced ? 900 : 1900)
    return () => clearTimeout(id)
  }, [parting, reduced])
  if (closed || user.prefs?.hideEvening || anchor !== today || !isEvening(today)) return null
  if (!user.activities.some((a) => !a.archived)) return null
  const end = () => localStorage.setItem(doneKey(user.uid), today)
  const { done, started, count, ms } = dayWins(user, stats, today)
  const few = user.prefs?.fewNumbers
  const time = ms >= 60000 && !user.prefs?.hideDailyTotal && !few ? spoken(ms) : ''
  const longest = !few && time && done.length > 1 ? [...done].sort((a, b) => b.ms - a.ms)[0] : null
  if (parting)
    return (
      <div className="evening evening-bye" role="status">
        <MoonStar size={24} fill="currentColor" />
        <b>לילה טוב{user.username ? ', ' + user.name.split(' ')[0] : ''}</b>
      </div>
    )
  return (
    <section className="evening" data-open={opened || undefined} aria-label="הערב שלי">
      <div className="evening-head">
        <button aria-expanded={opened} onClick={() => open(!opened)}>
          <i>
            <MoonStar size={21} fill="currentColor" />
          </i>
          <span>
            <b>הערב שלי</b>
            <small>
              {!count
                ? 'רגע אחד, ודבר קטן למחר'
                : few
                  ? done.map((w) => w.a.name).join(', ')
                  : [completions(count), time].filter(Boolean).join(' · ')}
            </small>
          </span>
          <ChevronDown size={19} />
        </button>
        {!opened && (
          <button
            className="evening-skip"
            aria-label="לא הערב"
            title="לא הערב"
            onClick={() => {
              end()
              close(true)
            }}
          >
            <X size={17} />
          </button>
        )}
      </div>
      {opened && (
        <div className="evening-body" ref={panel}>
          {done.length + started.length > 0 ? (
            <>
              <h3>היום עשיתי</h3>
              <ul className="evening-wins">
                {[...done, ...started].map((win, i) => (
                  <li key={win.a.id} {...tinted(win.a)}>
                    <span style={{ animationDelay: Math.min(i, 9) * 60 + 'ms' }}>
                      <Disc win={win} size={28} icon />
                      <b>{win.a.name}</b>
                      {win.facts[0] && <small>{win.facts[0]}</small>}
                    </span>
                  </li>
                ))}
              </ul>
              {longest && longest.ms >= 60000 && (
                <p className="story-fact" {...tinted(longest.a)}>
                  הכי הרבה זמן הקדשתי ל{longest.a.name}: {spoken(longest.ms)}
                </p>
              )}
            </>
          ) : (
            <p className="evening-quiet">גם יום שקט הוא יום. אפשר להוסיף משהו שכן קרה, או פשוט לנוח.</p>
          )}
          <KeepSentence day={today} />
          <Tomorrow />
          <button
            className="primary evening-end"
            disabled={busy}
            onClick={() => {
              end()
              open(false)
              part(true)
            }}
          >
            <MoonStar size={18} />
            לילה טוב
          </button>
        </div>
      )}
    </section>
  )
}

function Tomorrow() {
  const { user, today, act, busy } = useLife()
  const next = addDays(today, 1)
  const chosen = user.focus?.[next]
  const [writing, write] = useState(false)
  const [text, type] = useState('')
  // Tomorrow's own activities, the ones done most often lately first.
  const list = useMemo(() => {
    const often = (id: string) =>
      Array.from({ length: 14 }, (_, i) => user.log[addDays(today, -i)]?.[id]?.done).filter(Boolean).length
    return user.activities
      .filter((a) => !a.archived && available(user, a, next))
      .sort((a, b) => Number(b.id === chosen) - Number(a.id === chosen) || often(b.id) - often(a.id))
      .slice(0, 5)
  }, [user.activities, user.log, next, chosen])
  return (
    <div className="tomorrow">
      <h3>דבר אחד קטן למחר</h3>
      <div role="group" aria-label="דבר אחד קטן למחר">
        {list.map((a) => {
          const Icon = pictures[a.icon]
          const on = a.id === chosen
          return (
            <button
              key={a.id}
              aria-pressed={on}
              disabled={busy}
              {...tinted(a)}
              onClick={() => act({ op: 'focus', day: next, id: on ? '' : a.id })}
            >
              {on ? <Check size={16} strokeWidth={3} /> : <Icon size={16} />}
              {a.name}
            </button>
          )
        })}
        {!writing && (
          <button className="tomorrow-new" onClick={() => write(true)}>
            <Plus size={16} />
            משהו אחר
          </button>
        )}
      </div>
      {writing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (text.trim() && (await act({ op: 'focus', day: next, id: '', text }))) {
              type('')
              write(false)
            }
          }}
        >
          <input
            autoFocus
            maxLength={48}
            value={text}
            aria-label="דבר אחד קטן למחר"
            placeholder="למשל, להתקשר לסבתא"
            onChange={(e) => type(e.target.value)}
          />
          <button disabled={busy || !text.trim()}>הוספה</button>
        </form>
      )}
      {chosen && <small>מחר זה יחכה עם כוכב ברשימה.</small>}
    </div>
  )
}
export function FocusStar() {
  return (
    <span className="focus-star">
      <Star size={12} fill="currentColor" />
      הדבר הקטן שלי
    </span>
  )
}

const memoryKey = (uid: string) => 'life-memories-hidden-' + uid
export function MemoryCard({ quietOnly = false }: { quietOnly?: boolean }) {
  const { user, stats, today, anchor, setDate, go } = useLife()
  const [hidden, hide] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(memoryKey(user.uid)) || '[]')
    } catch {
      return []
    }
  })
  const memory = useMemo(() => pickMemory(user, stats, today, hidden), [user.log, user.keeps, today, hidden])
  if (!memory || user.prefs?.hideMemories) return null
  if (quietOnly && (anchor !== today || stats.progress(today).done > 0 || isEvening(today))) return null
  const item = user.activities.find((a) => a.id === memory.id)
  return (
    <div className="memory" {...(item ? tinted(item) : {})}>
      <button
        onClick={() => {
          if (quietOnly) setDate(memory.day, 'day')
          else go('track', 'day', memory.day)
        }}
      >
        <small>{agoText(memory.day, today) + (item ? ' · ' + item.name : '')}</small>
        <q>{memory.text}</q>
      </button>
      <button
        className="icon"
        aria-label="לא להציג שוב"
        title="לא להציג שוב"
        onClick={() => {
          const next = [...hidden, memory.key].slice(-200)
          localStorage.setItem(memoryKey(user.uid), JSON.stringify(next))
          hide(next)
        }}
      >
        <X size={16} />
      </button>
    </div>
  )
}
