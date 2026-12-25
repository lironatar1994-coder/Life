import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, NotebookPen, PenLine, Search, X } from 'lucide-react'
import {
  addDays,
  dateOf,
  hasNote,
  range,
  repetitions,
  sessionLabel,
  shift,
  shortDays,
  clock,
  type Activity,
  type Entry,
} from '../model.ts'
import { Badge, fullDate, tinted, useLife, type Modal } from './common'
import { BookCard, JournalSteps } from './FlowReports'
import { ActivityFilter } from './ActivityPicker'
import { MemoryCard } from './Evening'
import { Here, Keep, Chips, dayLevel } from './DayPanel'
import { useWide } from './TodayGlow'
import { WinRow } from './Glow'
import { pagesRead } from './achievementData'
import { completions, dayWins, spoken, amountOf } from './proud'

const isBook = (a: Activity, e: Entry) =>
  !!(e.page || e.book) && (a.icon === 'read' || pagesRead(e.page) > 0 || !!(e.book && e.page))
const pageOf = 14

// A diary of what was done. Every day with a completion is here, with or without a note.
export function Diary() {
  const { user, stats, today, setDate } = useLife()
  const wide = useWide()
  const [finding, find] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [shown, show] = useState(pageOf)
  const [rows, expand] = useState('')
  const [writing, write] = useState(false)
  const [open, setOpen] = useState<{ key: string; modal: Modal } | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const words = search.trim().toLowerCase()
  const searching = !!(words || filter)
  const has = (...text: (string | undefined)[]) => text.join(' ').toLowerCase().includes(words)
  const toggle = (key: string, modal: Modal) => setOpen(open?.key === key ? null : { key, modal })
  const placed = (key: string) =>
    open?.key === key && <Here key={key} modal={open.modal} close={() => setOpen(null)} />

  const latestBook = useMemo(() => {
    const latest = new Map<string, string>()
    for (const day of Object.keys(user.log).sort())
      for (const [id, e] of Object.entries(user.log[day])) if (e.page || e.book) latest.set(id, day)
    return latest
  }, [user.log])
  const days = [
    ...new Set([
      ...Object.keys(user.log),
      ...(user.notes || []).map((m) => m.day),
      ...Object.keys(user.keeps || {}),
    ]),
  ]
    .filter((d) => d <= today)
    .sort()
    .reverse()
    .map((day) => {
      const wins = dayWins(user, stats, day)
      const notes = user.activities.flatMap((a) => {
        const e = user.log[day]?.[a.id]
        return hasNote(e) &&
          (!filter || filter === a.id) &&
          (!words ||
            has(e.book, e.page, e.note, a.name, day, fullDate(day), ...(e.runs?.map((r) => r.note) || [])))
          ? [{ a, e }]
          : []
      })
      const memos = (user.notes || []).filter(
        (m) =>
          m.day === day && (!filter || filter === 'general') && (!words || has(m.text, day, fullDate(day))),
      )
      const keep = user.keeps?.[day]
      return { day, wins, notes, memos, keep: keep && !filter && (!words || has(keep)) ? keep : '' }
    })
    .filter(({ wins, notes, memos, keep }) =>
      searching ? notes.length || memos.length || keep : wins.count || notes.length || memos.length || keep,
    )
  const visible = searching ? days : days.slice(0, shown)
  const reach = (day: string) => {
    const i = days.findIndex((d) => d.day === day)
    if (i < 0) return
    show(Math.max(shown, i + 1))
    requestAnimationFrame(() =>
      list.current?.querySelector('[data-day="' + day + '"]')?.scrollIntoView({ block: 'start' }),
    )
  }
  const composer = writing ? (
    <Here modal={{ kind: 'instant', action: 'note' }} close={() => write(false)} />
  ) : (
    <button className="diary-new" onClick={() => write(true)}>
      <PenLine size={18} /> הערה חדשה
    </button>
  )
  const searchBox = (
    <div className="filters">
      <label>
        <Search />
        <input
          type="search"
          aria-label="חיפוש ביומן"
          autoFocus={finding}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש ביומן"
        />
      </label>
      <ActivityFilter value={filter} change={setFilter} journal />
    </div>
  )
  if (!days.length && !searching)
    return (
      <section className="panel journal diary" data-timeline>
        {writing ? (
          composer
        ) : (
          <div className="diary-start">
            <NotebookPen size={30} />
            <h2>היומן מתחיל כאן</h2>
            <p>כל סימון, עמוד או מחשבה נשמרים כאן לפי יום</p>
            <button className="primary" onClick={() => write(true)}>
              הערה ראשונה
            </button>
          </div>
        )}
      </section>
    )
  return (
    <section className="panel journal diary" data-timeline data-books>
      {!wide && (
        <button
          className="flow-find"
          aria-label="חיפוש וסינון ביומן"
          aria-expanded={finding}
          onClick={() => {
            if (finding) {
              setSearch('')
              setFilter('')
            }
            find(!finding)
          }}
        >
          {finding ? <X size={20} /> : <Search size={19} />}
        </button>
      )}
      <div className="diary-main" ref={list}>
        {!wide && finding && searchBox}
        {filter && (
          <button
            className="kc-clear-filter"
            aria-label="הסרת סינון לפי פעילות"
            onClick={() => setFilter('')}
          >
            <span>
              {filter === 'general' ? 'הערות כלליות' : user.activities.find((a) => a.id === filter)?.name}
            </span>
            <X size={15} />
          </button>
        )}
        {!searching && composer}
        {!searching && <MemoryCard />}
        {visible.map(({ day, wins, notes, memos, keep }) => {
          const written = new Set(notes.map(({ a }) => a.id))
          const chips = [...wins.done, ...wins.started].filter(({ a }) => !written.has(a.id))
          const all = [...wins.done, ...wins.started]
          return (
            <article className="diary-day" key={day} data-day={day}>
              <header>
                <h2>
                  <b>
                    {day === today
                      ? 'היום'
                      : day === addDays(today, -1)
                        ? 'אתמול'
                        : dateOf(day).toLocaleDateString('he-IL', { weekday: 'long' })}
                  </b>
                  <span>
                    {dateOf(day).toLocaleDateString('he-IL', {
                      day: 'numeric',
                      month: 'long',
                      year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
                    })}
                  </span>
                </h2>
                {!searching && wins.count > 0 && (
                  <button
                    className="day-count"
                    aria-expanded={rows === day}
                    onClick={() => expand(rows === day ? '' : day)}
                  >
                    {user.prefs?.fewNumbers ? 'פירוט' : completions(wins.count)} <ChevronDown size={15} />
                  </button>
                )}
              </header>
              {!searching &&
                (rows === day ? (
                  <div className="day-rows">
                    {all.map((win) => (
                      <div key={win.a.id}>
                        <WinRow
                          win={win}
                          day={day}
                          onClick={() => toggle(day + win.a.id, { kind: 'entry', id: win.a.id, day })}
                        />
                        {placed(day + win.a.id)}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Chips wins={chips} day={day} />
                ))}
              <Keep text={keep} />
              {(searching || rows !== day) &&
                notes.map(({ a, e }) => {
                  const key = day + a.id
                  const edit = () => toggle(key, { kind: 'entry', id: a.id, day })
                  if (isBook(a, e))
                    return (
                      <div key={key}>
                        <BookCard
                          a={a}
                          e={e}
                          day={day}
                          latest={latestBook.get(a.id) === day}
                          edit={edit}
                          more={() => toggle(key, { kind: 'continueReading', id: a.id, day })}
                        />
                        {placed(key)}
                      </div>
                    )
                  const ms = stats.time(a.id, day)
                  const reps = repetitions(e)
                  return (
                    <div key={key}>
                      <button
                        className="journal-entry"
                        {...tinted(a)}
                        aria-expanded={open?.key === key}
                        onClick={edit}
                      >
                        <Badge item={a} />
                        <div>
                          <h3>{a.name}</h3>
                          {(e.book || e.page) && (
                            <strong>{[e.book, e.page && 'עמ׳ ' + e.page].filter(Boolean).join(' · ')}</strong>
                          )}
                          {e.note && <p>{e.note}</p>}
                          {e.runs
                            ?.filter((r) => !!r.note)
                            .map((r) => (
                              <p key={r.key}>
                                {r.note}
                                {!user.prefs?.fewNumbers && (
                                  <>
                                    {' '}
                                    · <bdi>{clock(r.ms)}</bdi>
                                  </>
                                )}
                              </p>
                            ))}
                        </div>
                        <span>
                          {user.prefs?.fewNumbers
                            ? ''
                            : ms >= 60000 && !user.prefs?.hideDailyTotal
                              ? spoken(ms)
                              : a.tracking === 'count' && reps
                                ? amountOf(reps, a.unit)
                                : a.repeatLimit && reps > 1
                                  ? sessionLabel(reps)
                                  : ''}
                        </span>
                      </button>
                      {placed(key)}
                      {user.prefs?.journalSteps && day === today && <JournalSteps a={a} e={e} />}
                    </div>
                  )
                })}
              {memos.map((m) => (
                <div key={m.id}>
                  <button
                    className="journal-entry memo"
                    aria-expanded={open?.key === m.id}
                    onClick={() => toggle(m.id, { kind: 'instant', memo: m.id, action: 'note' })}
                  >
                    <NotebookPen size={20} />
                    <div>
                      <p>{m.text}</p>
                    </div>
                  </button>
                  {placed(m.id)}
                </div>
              ))}
            </article>
          )
        })}
        {!searching && days.length > shown && (
          <button className="soft-button diary-more" onClick={() => show(shown + pageOf)}>
            ימים קודמים <ChevronDown size={16} />
          </button>
        )}
        {searching && !days.length && <p className="day-quiet">לא נמצאו הערות מתאימות</p>}
      </div>
      {wide && (
        <aside className="views-side">
          {searchBox}
          <DiaryMonth has={(d) => days.some((x) => x.day === d)} go={reach} />
          {!days.some((d) => d.day === today) && (
            <button className="soft-button" onClick={() => setDate(today, 'day')}>
              להיום שלי <ChevronLeft size={16} />
            </button>
          )}
        </aside>
      )}
    </section>
  )
}

// A small month beside the diary. A colored day jumps to its page.
function DiaryMonth({ has, go }: { has: (day: string) => boolean; go: (day: string) => void }) {
  const { user, today, stats } = useLife()
  const [month, move] = useState(today)
  const days = range(month, 'month')
  return (
    <div className="diary-month">
      <div className="summary-nav">
        <button className="icon" aria-label="חודש קודם" onClick={() => move(shift(month, 'month', -1))}>
          <ChevronRight />
        </button>
        <strong>{dateOf(month).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })}</strong>
        <button
          className="icon"
          aria-label="חודש הבא"
          disabled={month.slice(0, 7) >= today.slice(0, 7)}
          onClick={() => move(shift(month, 'month', 1))}
        >
          <ChevronLeft />
        </button>
      </div>
      <div>
        {shortDays.map((d) => (
          <small key={d}>{d}</small>
        ))}
        {days.map((k, i) => (
          <button
            key={k}
            disabled={!has(k)}
            data-level={dayLevel(user, stats, k, today) || undefined}
            data-now={k === today || undefined}
            aria-label={fullDate(k)}
            style={{ gridColumnStart: i ? undefined : dateOf(k).getDay() + 1 } as CSSProperties}
            onClick={() => go(k)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
