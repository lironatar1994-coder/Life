import { useEffect, useState } from 'react'
import { ChevronLeft, Lightbulb, Plus } from 'lucide-react'
import { allDays, glowOn, type Activity } from '../model.ts'
import { pictures, tinted, useLife } from './common'
import { PlanLink } from './Plans'

type Starter = [string, Activity['icon'], Activity['color'], Activity['tracking'], number?, string?]
const starters: Starter[] = [
  ['שתיית מים', 'water', 'sky', 'count', 8, 'כוסות'],
  ['הליכה', 'walk', 'orange', 'timer'],
  ['קריאה', 'read', 'blue', 'timer'],
  ['אימון', 'weight', 'rose', 'timer'],
  ['לימוד', 'study', 'purple', 'timer'],
  ['שינה טובה', 'rest', 'amber', 'check'],
]

// A new account begins with one tap in the list itself. The choices stay until the first check.
export function FirstStart({ empty }: { empty: boolean }) {
  const { user, open, act, busy, period, plan } = useLife()
  const [begun, begin] = useState(empty)
  useEffect(() => {
    if (empty) begin(true)
  }, [empty])
  if (!glowOn(user.prefs))
    return empty ? (
      <div className="empty empty-start">
        <p>אחרי מה נעקוב היום?</p>
        <PlanLink />
        <button className="primary" onClick={() => open({ kind: 'activity' })}>
          הוספת פעילות ראשונה
        </button>
        {!!user.activities.length && (
          <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
            החזרה מהארכיון
          </button>
        )}
      </div>
    ) : null
  const untouched = !Object.values(user.log).some((day) => Object.values(day).some((e) => e.done))
  if (!empty && (!untouched || period !== 'day')) return null
  const quiet = !empty && (
    <p className="nw-first-light">
      <Lightbulb size={17} />
      סימון ראשון ידליק כאן אור
    </p>
  )
  if (!empty && !begun) return quiet
  const rest = starters.filter(([name]) => !user.activities.some((a) => !a.archived && a.name === name))
  return (
    <div className="nw-first" data-empty={empty || undefined}>
      {quiet}
      {rest.length > 0 && (
        <>
          <h2>{empty ? 'מה יעשה לי טוב היום?' : 'מה עוד יעשה לי טוב?'}</h2>
          <div className="nw-starters">
            {rest.map(([name, icon, color, tracking, goal = 1, unit]) => {
              const Icon = pictures[icon]
              return (
                <button
                  key={name}
                  disabled={busy}
                  aria-label={'הוספה · ' + name}
                  {...tinted({ color })}
                  onClick={() =>
                    act({
                      op: 'activity',
                      board: plan ?? undefined,
                      name,
                      icon,
                      color,
                      tracking,
                      goal,
                      unit,
                      days: allDays,
                      monthly: null,
                      repeatLimit: null,
                    })
                  }
                >
                  <i>
                    <Icon size={20} />
                  </i>
                  <b>{name}</b>
                  <Plus size={16} />
                </button>
              )
            })}
          </div>
        </>
      )}
      <button className={empty ? 'primary' : 'secondary'} onClick={() => open({ kind: 'activity' })}>
        <Plus size={19} />
        הוספת פעילות משלי
      </button>
      {empty && (
        <button className="text-btn center" onClick={() => open({ kind: 'plans' })}>
          לבחור מתבניות מוכנות
          <ChevronLeft size={16} />
        </button>
      )}
      {empty && !!user.activities.length && (
        <button className="text-btn center" onClick={() => open({ kind: 'manage' })}>
          החזרה מהארכיון
        </button>
      )}
    </div>
  )
}
