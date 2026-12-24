import { ArrowDownRight, ArrowUpRight, ChevronDown, Minus, Smile, Target, Zap } from 'lucide-react'
import {
  addDays,
  available,
  clock,
  glowOn,
  range,
  shortDays,
  sum,
  weeklyReview,
  weeklyTarget,
  type Account,
} from '../model.ts'
import { useContext } from 'react'
import { Dialog, InPlace, useLife, Badge, tinted } from './common'
import { Keep } from './DayPanel'
import { achievements, daysLabel, inDays } from './achievementData'
import { completions, rangeText, spoken } from './proud'

// One activity whose plan did not fit two weeks in a row. An offer to change the plan, not a score.
function looseFit(user: Account, end: string) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(end, -i))
  return user.activities
    .filter((a) => !a.archived && a.since <= days[13] && !weeklyTarget(user, a, end))
    .map((a) => {
      const half = (list: string[]) => {
        const planned = list.filter((k) => available(user, a, k) || user.log[k]?.[a.id]?.done).length
        return { planned, done: list.filter((k) => user.log[k]?.[a.id]?.done).length }
      }
      const weeks = [half(days.slice(0, 7)), half(days.slice(7))]
      return { a, weeks, planned: sum(weeks.map((w) => w.planned)), done: sum(weeks.map((w) => w.done)) }
    })
    .filter(({ weeks, done }) => done > 0 && weeks.every((w) => w.planned > 1 && w.done < w.planned / 2))
    .sort((x, y) => x.done / x.planned - y.done / y.planned)[0]
}

export function Review({ day }: { day: string }) {
  const { today, stats, user, open } = useLife()
  const inWeek = useContext(InPlace)
  const week = range(day, 'week')
  const dates = week.filter((k) => k <= today)
  const end = dates.at(-1)!
  const review = weeklyReview(user, end, stats)
  const data = achievements(user, stats, dates)
  const showTime = !user.prefs?.hideDailyTotal
  const ratings = user.features?.mood ? dates.flatMap((k) => user.ratings?.[k] ?? []) : []
  const delta = review.ms - review.previousMs
  const before = achievements(
    user,
    stats,
    dates.map((k) => addDays(k, -7)),
  ).count
  const more = data.count - before
  const rate = (n: number, d: number) => (d ? Math.round((n / d) * 100) + '%' : '—')
  const Trend = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus
  const active = dates.filter((k) => user.activities.some((a) => stats.entry(a.id, k).done)).length
  const measured = review.ms > 0 || review.previousMs > 0
  const mood = ratings.length > 0 && (
    <section>
      <h3>ממוצע מתוך 5 · {ratings.length === 1 ? 'יום דירוג אחד' : ratings.length + ' ימי דירוג'}</h3>
      <div>
        <Smile size={18} />
        מצב רוח {(sum(ratings.map((r) => r.mood)) / ratings.length).toFixed(1)} <Zap size={18} />
        אנרגיה {(sum(ratings.map((r) => r.energy)) / ratings.length).toFixed(1)}
      </div>
    </section>
  )
  const metrics = (
    <div className="review-metrics">
      <div>
        <small>{glowOn(user.prefs) ? 'השלמות מהתכנון' : 'עמידה ביעדים'}</small>
        <b dir="ltr">{rate(review.credit, review.expected)}</b>
        <span>
          {review.credit} מתוך {review.expected}
        </span>
      </div>
      {measured ? (
        <div>
          <small>זמן פעילות</small>
          <b dir="ltr">{clock(review.ms)}</b>
          {review.hasPrior ? (
            <span>
              <Trend size={15} />
              <bdi dir="ltr">{clock(Math.abs(delta))}</bdi> {delta > 0 ? 'יותר' : delta < 0 ? 'פחות' : 'הפרש'}
            </span>
          ) : (
            <span>עוד אין בסיס להשוואה</span>
          )}
        </div>
      ) : (
        <div>
          <small>ימים פעילים</small>
          <b>{active}</b>
          <span>מתוך {dates.length}</span>
        </div>
      )}
    </div>
  )
  const against = review.hasPrior && <small>בהשוואה לאותם ימים בשבוע שעבר, לפי מה שתועד עד עכשיו.</small>
  if (glowOn(user.prefs)) {
    const better = [
      more > 0 && before > 0 ? (more === 1 ? 'השלמה אחת יותר' : more + ' השלמות יותר') : '',
      showTime && review.previousMs > 0 && delta >= 300000 ? spoken(delta) + ' יותר' : '',
    ].filter(Boolean)
    const ahead = end === today && end < week[6]
    const onWay = ahead ? review.gaps.filter((row) => row.done > 0).slice(0, 2) : []
    const fit = looseFit(user, end)
    // Opened inside the story of the week, these are already on screen.
    const keeps = inWeek ? [] : dates.filter((k) => user.keeps?.[k])
    return (
      <Dialog title="סיכום שבועי" close={() => open(null)}>
        <div className="week-review">
          <div className="review-hero">
            <strong>{data.count ? completions(data.count) : 'שבוע שקט'}</strong>
            <p>
              {[
                rangeText(dates[0], end, today),
                active > 0 && dates.length > 1 ? inDays(active) : '',
                showTime && review.ms >= 60000 ? spoken(review.ms) : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {better.length > 0 && (
              <p className="better">
                <ArrowUpRight size={17} /> {better.join(' ו־')} מבשבוע שעבר
              </p>
            )}
          </div>
          {review.wins.length > 0 && (
            <section>
              <h3>מה הלך טוב</h3>
              {review.wins.map((row) => (
                <div className="review-row" key={row.a.id} {...tinted(row.a)}>
                  <Badge item={row.a} />
                  <span>
                    <b>{row.a.name}</b>
                    <small>
                      {row.done >= row.expected
                        ? row.done > 2
                          ? 'כל ' + row.done + ' הימים'
                          : daysLabel(row.done)
                        : daysLabel(row.done) + ', יותר מבשבוע שעבר'}
                    </small>
                  </span>
                  <span className="week-dots" aria-hidden="true">
                    {week.map((k, i) => (
                      <i key={k} data-done={(k <= today && stats.entry(row.a.id, k).done) || undefined}>
                        {shortDays[i].replace('׳', '')}
                      </i>
                    ))}
                  </span>
                </div>
              ))}
            </section>
          )}
          {keeps.length > 0 && (
            <section>
              <h3>הרגעים ששמרתי</h3>
              {keeps.map((k) => (
                <Keep key={k} text={user.keeps?.[k]} />
              ))}
            </section>
          )}
          {onWay.length > 0 && (
            <section>
              <h3>עוד בדרך</h3>
              {onWay.map((row) => (
                <div className="review-row" key={row.a.id} {...tinted(row.a)}>
                  <Badge item={row.a} />
                  <span>
                    <b>{row.a.name}</b>
                    <small>{daysLabel(row.done)} עד עכשיו</small>
                  </span>
                </div>
              ))}
            </section>
          )}
          {fit && (
            <section className="review-fit">
              <h3>להתאים לשבוע הבא?</h3>
              <p>
                {fit.a.name} תוכנן ל־{Math.round(fit.planned / 2)} ימים בשבוע, ובשבועיים האחרונים היו{' '}
                {fit.done === 1 ? 'פעם אחת' : fit.done + ' פעמים'}.
              </p>
              <button className="soft-button" onClick={() => open({ kind: 'activity', id: fit.a.id })}>
                התאמת הימים
              </button>
            </section>
          )}
          {mood}
          {(review.expected > 0 || measured) && (
            <details>
              <summary>
                כל המספרים <ChevronDown size={16} />
              </summary>
              {metrics}
              {against}
            </details>
          )}
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog title="סיכום שבועי" close={() => open(null)}>
      <div className="review">
        <p>{rangeText(dates[0], end, today)}</p>
        {metrics}
        {against}
        {!review.expected && !review.ms && <p>עדיין אין פעילויות לסיכום בשבוע הזה.</p>}
        {review.wins.length > 0 && (
          <section>
            <h3>
              <ArrowUpRight />
              התקדמות
            </h3>
            {review.wins.map((row) => (
              <div key={row.a.id}>
                <Badge item={row.a} />
                <span>
                  {row.a.name}
                  <small>
                    {row.diff > 0
                      ? 'עלייה מ־' +
                        rate(row.prev.credit, row.prev.expected) +
                        ' ל־' +
                        rate(row.credit, row.expected)
                      : 'כל היעדים שתוכננו עד עכשיו הושלמו'}
                  </small>
                </span>
              </div>
            ))}
          </section>
        )}
        {review.gaps.length > 0 && (
          <section>
            <h3>
              <Target />
              מה נשאר להשלים?
            </h3>
            {review.gaps.map((row) => (
              <div key={row.a.id}>
                <Badge item={row.a} />
                <span>
                  {row.a.name}
                  <small>
                    {row.done} מתוך {row.expected} {row.target ? 'ימי יעד השבוע' : 'ימים מתוכננים עד כה'}
                    {row.diff < 0 ? ' · ירידה מ־' + rate(row.prev.credit, row.prev.expected) : ''}
                  </small>
                </span>
              </div>
            ))}
          </section>
        )}
        {mood}
      </div>
    </Dialog>
  )
}
