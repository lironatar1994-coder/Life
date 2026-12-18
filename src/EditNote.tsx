import { useState } from 'react'
import { Dialog, LeaveButton, shortDate, useLife } from './common'
import { draftKey } from './Instant'
import { repetitions } from '../model.ts'
export function EditNote({ id, day }: { id: string; day: string }) {
  const { user, busy, stats, open, act } = useLife()
  const item = user.activities.find((a) => a.id === id)
  const e = stats.entry(id, day)
  const key = draftKey(user, day, 'note-' + id)
  const [text, setText] = useState(() => (user.prefs?.drafts ? localStorage.getItem(key) : null) ?? e.note)
  return (
    <Dialog title={item?.name + ' · ' + shortDate(day)} close={() => open(null)}>
      <form
        className="form"
        data-draft={user.prefs?.drafts ? key : undefined}
        onSubmit={async (event) => {
          event.preventDefault()
          if (
            await act(
              {
                op: 'entry',
                id,
                day,
                done: e.done,
                reps: repetitions(e),
                book: e.book,
                page: e.page,
                note: text,
              },
              'ההערה נשמרה',
            )
          ) {
            localStorage.removeItem(key)
            open(null)
          }
        }}
      >
        <label>
          הערה
          <textarea
            name="note"
            autoFocus
            rows={4}
            maxLength={4000}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              if (user.prefs?.drafts) localStorage.setItem(key, event.target.value)
            }}
          />
        </label>
        <button className="primary" disabled={busy}>
          שמירת הערה
        </button>
        <LeaveButton className="text-btn center" onClick={() => open({ kind: 'entry', id, day })}>
          ספר, עמוד וכל הפרטים
        </LeaveButton>
      </form>
    </Dialog>
  )
}
