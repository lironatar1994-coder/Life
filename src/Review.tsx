import { ArrowDownRight, ArrowUpRight, Minus, Target, Smile, Zap } from 'lucide-react'
import { clock, weeklyReview, range, sum } from '../model.ts'
import { Dialog, useLife, shortDate, Badge } from './common'

export function Review({ day }: { day: string }) {
  const { today, stats, user, open } = useLife()
  const dates = range(day, 'week').filter((k) => k <= today)
  const end = dates.at(-1)!
  const review = weeklyReview(user, end, stats)
  const ratings = user.features?.mood ? dates.flatMap((k) => user.ratings?.[k] ?? []) : []
  const delta = review.ms - review.previousMs
  const rate = (n: number, d: number) => (d ? Math.round((n / d) * 100) + '%' : '—')
  const Trend = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus
  return (
    <Dialog title="סיכום שבועי" close={() => open(null)}>
      <div className="review">
        <p>
          {shortDate(dates[0])} – {shortDate(end)}
        </p>
        <div className="review-metrics">
          <div>
            <small>עמידה ביעדים</small>
            <b dir="ltr">{rate(review.credit, review.expected)}</b>
            <span>
              {review.credit} מתוך {review.expected}
            </span>
          </div>
          <div>
            <small>זמן פעילות</small>
            <b dir="ltr">{clock(review.ms)}</b>
            {review.hasPrior ? (
              <span>
                <Trend size={15} />
                <bdi dir="ltr">{clock(Math.abs(delta))}</bdi>{' '}
                {delta > 0 ? 'יותר' : delta < 0 ? 'פחות' : 'הפרש'}
              </span>
            ) : (
              <span>עוד אין בסיס להשוואה</span>
            )}
          </div>
        </div>
        {review.hasPrior && <small>בהשוואה לאותם ימים בשבוע שעבר, לפי מה שתועד עד עכשיו.</small>}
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
        {ratings.length > 0 && (
          <section>
            <h3>ממוצע מתוך 5 · {ratings.length} ימי דירוג</h3>
            <div>
              <Smile size={18} />
              מצב רוח {(sum(ratings.map((r) => r.mood)) / ratings.length).toFixed(1)} <Zap size={18} />
              אנרגיה {(sum(ratings.map((r) => r.energy)) / ratings.length).toFixed(1)}
            </div>
          </section>
        )}
      </div>
    </Dialog>
  )
}
