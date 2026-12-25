import { clock, weekStart } from '../model.ts'
import { useLife, Dialog } from './common'
import { useTheme } from './Appearance'
import { StoryWindow } from './TodayGlow'
import { HorizonScene } from './HorizonScene'

import { WeekStory } from './Moments'

export function compactTime(ms: number, precise?: boolean) {
  return precise || (ms > 0 && ms < 60000)
    ? clock(ms)
    : clock(ms)
        .slice(0, -3)
        .replace(/^0(?=\d)/, '')
}

export function WinScene({
  count,
  rate,
  studio = true,
  wide,
}: {
  count: number
  rate: number
  studio?: boolean
  wide?: boolean
}) {
  const { wallpaper, intensity } = useTheme()

  if (!intensity || wallpaper === 'none') return null

  return <HorizonScene rate={rate} lights={count} studio={studio} wide={wide} />
}

export function DailyWins({ day }: { day: string }) {
  return <StoryWindow day={day} />
}
export function WeekMoments({ day }: { day: string }) {
  const { open, today } = useLife()
  return (
    <Dialog title="הרגעים שלי" close={() => open(null)}>
      <WeekStory day={weekStart(day > today ? today : day)} />
    </Dialog>
  )
}
