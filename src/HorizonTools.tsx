import { useMemo, useState } from 'react'
import { Check, X, ChevronLeft } from 'lucide-react'
import { repetitions, weeklyReview, type Account } from '../model.ts'
import { useLife, readableTime } from './common'
import { goalIdea, routineIdea, recentBook, nextPage } from './horizon'

export type SavedReading = { uid: Account['uid']; id: string; day: string; revision: number }

export function ReadingNote({ saved, close }: { saved: SavedReading; close: () => void }) {
  const { user, act, busy, stats } = useLife()
  const { day, id } = saved
  const a = user.activities.find((a) => a.id === id)
  const entry = stats.entry(id, day)
  const last = recentBook(user, id, day)
  if (!a || !entry.ms) return null
  const start = last?.page && nextPage(last.page)
  return (
    <form
      aria-label="המשך קריאה"
      className="hz-note"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
      onSubmit={async (e) => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        if (
          await act(
            {
              op: 'entry',
              id,
              day,
              done: entry.done,
              reps: repetitions(entry),
              book: form.get('book'),
              page: form.get('page'),
              note: form.get('note'),
            },
            'הפרטים נשמרו ביומן',
          )
        )
          close()
      }}
    >
      <div>
        <Check size={17} />
        <strong>הזמן נשמר · {a.name}</strong>
        <button type="button" aria-label="סגירת עדכון הקריאה" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div>
        <input
          name="book"
          aria-label="ספר או נושא"
          placeholder="ספר או נושא"
          maxLength={160}
          defaultValue={entry.book || (entry.page ? '' : last?.book) || ''}
        />
        <input
          name="page"
          dir="ltr"
          aria-label="עמוד אחרון"
          placeholder={start ? 'מעמ׳ ' + start : 'עמוד אחרון'}
          maxLength={100}
          defaultValue={entry.page}
        />
      </div>
      <div>
        <textarea
          name="note"
          rows={2}
          aria-label="הערה"
          placeholder="מה למדתי?"
          maxLength={4000}
          defaultValue={entry.note}
        />
        <button className="hz-save" disabled={busy}>
          שמירה
        </button>
      </div>
    </form>
  )
}

export function WeeklyCoach() {
  const { user, stats, today, act, busy, open } = useLife()
  const [applied, setApplied] = useState<{ id: string; minutes: number; revision: number }>()
  const [hidden, hide] = useState(false)
  const idea = useMemo(() => (user.prefs?.coaching ? goalIdea(user, today) : undefined), [user, today])
  const routine = useMemo(
    () => (user.prefs?.suggestRoutine ? routineIdea(user, today) : undefined),
    [user, today],
  )
  const undo =
    applied &&
    user.revision === applied.revision &&
    user.activities.find((a) => a.id === applied.id)?.timeGoal?.minutes === applied.minutes
  const week = weeklyReview(user, today, stats)
  const wins = week.wins[0]
  const message = wins
    ? 'השבוע · ' + wins.a.name + ' · ' + (wins.done === 1 ? 'יום פעילות אחד' : wins.done + ' ימי פעילות')
    : week.ms
      ? 'השבוע השקעת ' + readableTime(week.ms) + ' בפעילויות שלך.'
      : ''
  if (hidden || (!idea && !undo && !routine && !(message && user.prefs?.coaching))) return null
  return (
    <div role="region" className="hz-coach" aria-label="השבוע שלי">
      <button className="hz-dismiss" aria-label="הסתרת ההצעה" onClick={() => hide(true)}>
        <X size={16} />
      </button>
      {undo && applied ? (
        <>
          <b>היעד נשמר · {applied.minutes} דק׳ ביום</b>
          <button
            disabled={busy}
            onClick={async () => {
              if (
                await act(
                  { op: 'timeGoals', goals: [{ id: applied.id, minutes: 0, period: 'day' }] },
                  'היעד הוסר',
                )
              )
                setApplied(undefined)
            }}
          >
            ביטול
          </button>
        </>
      ) : idea ? (
        <>
          <b>הקצב שלך · {idea.a.name}</b>
          <p>
            בשלושת הימים האחרונים שבהם מדדת זמן, הממוצע היה {idea.average} דקות. אפשר להתחיל ביעד של{' '}
            {idea.minutes} דקות ביום.
          </p>
          <button
            disabled={busy}
            onClick={async () => {
              if (
                await act(
                  { op: 'timeGoals', goals: [{ id: idea.a.id, period: 'day', minutes: idea.minutes }] },
                  'היעד נשמר',
                )
              )
                setApplied({ id: idea.a.id, minutes: idea.minutes, revision: user.revision + 1 })
            }}
          >
            קביעת יעד של {idea.minutes} דק׳ ביום <ChevronLeft size={16} />
          </button>
        </>
      ) : user.prefs?.coaching && message ? (
        <>
          <b>השבוע שלך</b>
          <p>{message}</p>
          <button onClick={() => open({ kind: 'timeGoals' })}>
            התאמת יעדי הזמן <ChevronLeft size={16} />
          </button>
        </>
      ) : null}
      {routine && (
        <button onClick={() => open({ kind: 'book', suggested: routine })}>
          הצצה לשגרה אישית · {routine.rows.length} פעילויות מהחודש האחרון <ChevronLeft size={16} />
        </button>
      )}
    </div>
  )
}
