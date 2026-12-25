import { Check, X } from 'lucide-react'
import { repetitions, type Account } from '../model.ts'
import { useLife } from './common'
import { recentBook, nextPage } from './horizon'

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
