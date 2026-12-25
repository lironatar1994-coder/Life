import { X } from 'lucide-react'
import { useState } from 'react'
import { Dialog, shortDate, useLife } from './common'

export function Rest() {
  const { user, open, act, today, busy } = useLife()
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  return (
    <Dialog title="חופשה ומנוחה" close={() => open({ kind: 'settings', group: 'activities' })}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await act(
              { op: 'rest', from, to, id: new FormData(e.currentTarget).get('activity') },
              'המנוחה נשמרה',
            )
          )
            open(null)
        }}
      >
        <p>בימי מנוחה לא יישלחו תזכורות והיעדר ביצוע לא ייחשב כהחמצה. ביצועים שכבר נרשמו נשמרים.</p>
        <label>
          פעילות
          <select name="activity">
            <option value="">כל הפעילויות</option>
            {user.activities
              .filter((a) => !a.archived)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
        </label>
        <div className="pair">
          <label>
            מתאריך
            <input
              type="date"
              required
              min="1900-01-01"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                if (to < e.target.value || to === from) setTo(e.target.value)
              }}
            />
          </label>
          <label>
            עד כולל
            <input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <button className="primary" disabled={busy}>
          שמירת מנוחה
        </button>
      </form>
      {!!user.rests?.length && (
        <div className="menu recent-rests">
          {[...user.rests]
            .sort((a, b) => b.to.localeCompare(a.to))
            .map((r) => (
              <button key={r.key} onClick={() => act({ op: 'rest', remove: r.key }, 'המנוחה בוטלה')}>
                <span>
                  {user.activities.find((x) => x.id === r.id)?.name || 'כל הפעילויות'}
                  <small>
                    {shortDate(r.from)} {r.to !== r.from ? 'עד ' + shortDate(r.to) : ''} · {r.to.slice(0, 4)}
                  </small>
                </span>
                <X aria-label="ביטול מנוחה" />
              </button>
            ))}
        </div>
      )}
    </Dialog>
  )
}
