import { PeriodBar, useLife } from './common'
import { Diary } from './Diary'
import { WinReport } from './WinReport'
import { YearEntry } from './Year'

export function Reports() {
  const { setDate } = useLife()
  return (
    <section className="panel reports" data-glow>
      <YearEntry season />
      <PeriodBar />
      <WinReport selectWeek={(day) => setDate(day, 'week')} />
    </section>
  )
}
export function Journal() {
  return <Diary />
}
