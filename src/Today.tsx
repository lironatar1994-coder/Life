import { ArrowLeft, Check, ChevronLeft, Target } from 'lucide-react'
import {
  addDays,
  available,
  clock,
  range,
  remaining,
  resting,
  timed,
  weeklyTarget,
  weekScore,
  sum,
  type Life,
  type Stats,
  type Activity,
} from '../model.ts'
import { Badge, useLife } from './common'
import { ToolTitle } from './Tools'
import { GoalProgress, timeScore } from './Time'

export function recommendation(data: Life, today: string, stats: Stats) {
  const list = remaining(data, today)
  const days = range(today, 'week').filter((k) => k >= today)
  const flex = list
    .filter((a) => weeklyTarget(data, a, today))
    .map((a) => {
      const s = weekScore(data, a, today)
      const left = s.target - s.done
      const possible = days.filter((k) => !resting(data, a.id, k)).length
      return { a, left, possible }
    })
    .sort((a, b) => a.possible - a.left - (b.possible - b.left))[0]
  if (flex) {
    const { a, left, possible } = flex
    return {
      a,
      title: a.name,
      text:
        'נותרו ' +
        (left === 1 ? 'יום פעילות אחד' : left + ' ימי פעילות') +
        ' ליעד השבועי. ' +
        (possible === 1 ? 'היום הוא היום האחרון השבוע.' : 'ימים זמינים כולל היום · ' + possible),
    }
  }
  for (const a of data.activities) {
    if (!a.archived && a.timeGoal && timed(a) && available(data, a, today)) {
      const { remaining } = timeScore(a, today, stats)
      if (remaining)
        return {
          a,
          title: a.name,
          text:
            'עוד ' +
            remaining +
            ' דקות להשלמת היעד ' +
            (a.timeGoal.period === 'day' ? 'היומי' : 'השבועי') +
            '.',
        }
    }
  }
  const a = list[0]
  if (a)
    return {
      a,
      title: a.name,
      text:
        'הפעילות הבאה לפי הסדר שלך. ' +
        (list.length > 1 ? 'עוד ' + (list.length - 1) + ' אחריה.' : 'האחרונה להיום.'),
    }
  const task = data.tasks?.find(
    (t) => !t.done && (!data.prefs?.taskEditing || !t.postponed || t.postponed <= today),
  )
  return task
    ? { title: 'משימה פתוחה', text: task.text }
    : { title: 'הכול בוצע להיום', text: 'אפשר לסיים את היום או לעבור לסיכום.' }
}
export function insight(data: Life, today: string, stats: Stats) {
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, -i))
  const rated = days.filter((d) => data.ratings?.[d])
  const active = data.activities.filter((a) => !a.archived)
  const avg = (ks: string[]) => sum(ks.map((k) => data.ratings![k].energy)) / ks.length
  if (data.features?.mood && rated.length >= 6) {
    const pairs = active
      .map((a) => {
        const yes = rated.filter((k) => data.log[k]?.[a.id]?.done)
        const no = rated.filter((k) => !data.log[k]?.[a.id]?.done && available(data, a, k))
        if (yes.length < 3 || no.length < 3) return null
        return { a, yes, no, diff: avg(yes) - avg(no) }
      })
      .filter((x) => !!x)
      .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
    const pair = pairs[0]
    if (pair && Math.abs(pair.diff) >= 0.2) {
      const { a, yes, no } = pair
      return {
        title: a.name + ' ואנרגיה',
        text:
          'דירוג האנרגיה הממוצע היה ' +
          avg(yes).toFixed(1) +
          ' ב־' +
          yes.length +
          ' ימים עם ביצוע, לעומת ' +
          avg(no).toFixed(1) +
          ' ב־' +
          no.length +
          ' ימים בלעדיו.',
      }
    }
  }
  const high = active
    .map((a) => ({
      a,
      n: days.filter((k) => data.log[k]?.[a.id]?.done).length,
      ms: sum(days.map((k) => stats.time(a.id, k))),
    }))
    .sort((x, y) => y.n - x.n || y.ms - x.ms)[0]
  if (high?.n)
    return {
      title: high.a.name,
      text:
        'הפעילות המובילה לפי מספר ימי ביצוע · ' +
        high.n +
        ' ימים' +
        (high.ms ? ' ובסך הכול ' + clock(high.ms) : '') +
        '.',
    }
  return { title: 'מתחילים לעקוב', text: 'אחרי סימון פעילויות יופיעו כאן תובנות מהיומן שלך.' }
}
export function TodayTool({ tool }: { tool: 'recap' | 'insight' | 'targets' | 'suggest' }) {
  const { user, today, open, stats, go, play, act } = useLife()
  const progress = stats.progress(today)
  const targets = tool === 'targets',
    recap = tool === 'recap'
  const tip: { title: string; text: string; a?: Activity } =
    tool === 'insight' ? insight(user, today, stats) : recommendation(user, today, stats)
  const actions = remaining(user, today)
  const rows = user.activities.filter((a) =>
    targets ? !a.archived && timed(a) && a.timeGoal : !!user.log[today]?.[a.id] || actions.includes(a),
  )
  return (
    <section className="panel tasks-tool day-tool">
      <div className="watch-top">
        <ToolTitle tool={tool} />
        {targets ? (
          <button className="text-btn" onClick={() => open({ kind: 'timeGoals' })}>
            <Target size={15} />
            עריכה
          </button>
        ) : recap ? (
          <span dir="ltr">{clock(stats.total(today))}</span>
        ) : null}
      </div>
      {targets || recap ? (
        <div className="day-list">
          {recap && (
            <small>
              הושלמו {progress.done} מתוך {progress.count} · להמשך היום {actions.length}
              {actions.some((a) => weeklyTarget(user, a, today)) ? ' כולל יעדים גמישים' : ''}
            </small>
          )}
          {rows.map((a) => (
            <div key={a.id}>
              <button onClick={() => open({ kind: 'entry', id: a.id, day: today })}>
                <Badge item={a} />
                <span>
                  {a.name}
                  {targets ? (
                    <GoalProgress a={a} day={today} />
                  ) : (
                    <small>
                      {stats.time(a.id, today) ? clock(stats.time(a.id, today)) + ' · ' : ''}
                      {stats.entry(a.id, today).done ? 'בוצע' : actions.includes(a) ? 'נותר להיום' : 'תועד'}
                    </small>
                  )}
                </span>
                {recap && stats.entry(a.id, today).done ? <Check size={17} /> : <ChevronLeft size={16} />}
              </button>
            </div>
          ))}
          {!rows.length &&
            (targets ? (
              <button className="text-btn" onClick={() => open({ kind: 'timeGoals' })}>
                בחירת יעד זמן ראשון
              </button>
            ) : (
              <p>עדיין אין פעילויות להיום</p>
            ))}
        </div>
      ) : (
        <div className="daily-tip">
          <small>{tool === 'insight' ? '28 הימים האחרונים' : 'היום'}</small>
          <h3>{tip.title}</h3>
          <p>{tip.text}</p>
          {tool === 'suggest' && 'a' in tip && tip.a ? (
            <button
              className="text-btn"
              onClick={() => {
                if ('a' in tip && tip.a)
                  timed(tip.a) ? play(tip.a.id) : open({ kind: 'entry', day: today, id: tip.a.id })
              }}
            >
              {timed(tip.a) ? 'התחלת מדידה' : 'לפעילות'}
              <ArrowLeft size={15} />
            </button>
          ) : tool === 'suggest' &&
            user.tasks?.some(
              (t) => !t.done && (!user.prefs?.taskEditing || !t.postponed || t.postponed <= today),
            ) ? (
            <button className="text-btn" onClick={() => act({ op: 'layout', ...user.layout, tool: 'tasks' })}>
              למשימות
              <ArrowLeft size={16} />
            </button>
          ) : (
            <button className="text-btn" onClick={() => go('stats', tool === 'insight' ? 'month' : 'day')}>
              לסטטיסטיקה
              <ArrowLeft size={15} />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
