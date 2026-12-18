import { useState } from 'react'
import {
  Smile,
  SmilePlus,
  Zap,
  Frown,
  Meh,
  Laugh,
  Annoyed,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Dialog, LeaveButton, shortDate, useLife } from './common'
import { addDays, dateOf, range, shortDays } from '../model.ts'

const faces = [Frown, Annoyed, Meh, Smile, Laugh]
const feelings = ['קשה', 'לא משהו', 'בסדר', 'טוב', 'מצוין']
const strengths = ['נמוכה מאוד', 'נמוכה', 'בינונית', 'גבוהה', 'גבוהה מאוד']

export function MoodButton() {
  const { user, today, open } = useLife()
  const point = user.ratings?.[today]
  const Icon = point ? faces[point.mood - 1] : SmilePlus
  return (
    <button
      className="mood-button"
      aria-label="מצב רוח ואנרגיה"
      title="מצב רוח ואנרגיה"
      onClick={() => open({ kind: 'mood', day: today })}
    >
      <Icon size={23} />
    </button>
  )
}

export function Mood({ day }: { day: string }) {
  const { user, open, act, today, busy } = useLife()
  const existing = user.ratings?.[day]
  const [mood, setMood] = useState(existing?.mood ?? 0)
  const [energy, setEnergy] = useState(existing?.energy ?? 0)
  const days = range(day, 'week')
  const choose = (day: string) => open({ kind: 'mood', day })
  const save = async (remove = false) => {
    if (await act({ op: 'rating', day, mood, energy, remove }, remove ? 'הדירוג הוסר' : 'הדירוג נשמר'))
      open(null)
  }
  return (
    <Dialog title="מצב רוח ואנרגיה" close={() => open(null)}>
      <div className="ratings">
        <div className="rating-nav">
          <LeaveButton className="icon" aria-label="שבוע אחורה" onClick={() => choose(addDays(day, -7))}>
            <ChevronRight />
          </LeaveButton>
          <b>
            {day === today ? 'היום · ' : ''}
            {shortDate(day)} {day.slice(0, 4)}
          </b>
          <LeaveButton
            className="icon"
            aria-label="שבוע קדימה"
            disabled={days[6] >= today}
            onClick={() => choose(addDays(day, 7) > today ? today : addDays(day, 7))}
          >
            <ChevronLeft />
          </LeaveButton>
        </div>
        <div className="rating-days">
          {days.map((k) => {
            const item = user.ratings?.[k]
            const Face = item ? faces[item.mood - 1] : null
            return (
              <LeaveButton
                key={k}
                aria-label={
                  shortDate(k) + (item ? ' · מצב רוח ' + item.mood + ' · אנרגיה ' + item.energy : '')
                }
                aria-pressed={k === day}
                disabled={k > today}
                onClick={() => choose(k)}
              >
                {shortDays[dateOf(k).getDay()]} {dateOf(k).getDate()}
                {Face ? <Face size={18} /> : <span>–</span>}
                <i>
                  <i style={{ width: (item ? item.energy * 20 : 0) + '%' }} />
                </i>
              </LeaveButton>
            )
          })}
        </div>
        <section>
          <h3>
            איך היה היום?<small>{feelings[mood - 1]}</small>
          </h3>
          <div>
            {faces.map((Icon, i) => (
              <button
                key={i}
                aria-pressed={mood === i + 1}
                onClick={() => setMood(i + 1)}
                aria-label={'מצב רוח ' + (i + 1) + ' · ' + feelings[i]}
              >
                <Icon size={26} />
                {i + 1}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>
            רמת אנרגיה<small>{strengths[energy - 1]}</small>
          </h3>
          <div>
            {strengths.map((s, i) => (
              <button
                key={s}
                aria-label={'אנרגיה ' + (i + 1) + ' · ' + s}
                aria-pressed={energy === i + 1}
                onClick={() => setEnergy(i + 1)}
              >
                <Zap size={23} fill={energy >= i + 1 ? 'currentColor' : 'none'} />
                {i + 1}
              </button>
            ))}
          </div>
        </section>
        <button className="primary" disabled={busy || !energy || !mood} onClick={() => save()}>
          שמירת דירוג
        </button>
        {existing && (
          <button className="text-btn" disabled={busy} onClick={() => save(true)}>
            <Trash2 size={16} />
            הסרת הדירוג ליום הזה
          </button>
        )}
      </div>
    </Dialog>
  )
}
