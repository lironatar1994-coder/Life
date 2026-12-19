import { useId } from 'react'

// Keep the HTML markers aligned with the SVG curve at every screen width.
const height = 46,
  inset = 10
const pointY = (value: number) => height - inset - (height - 2 * inset) * value
export const markerHeight = (value: number) => (1 - pointY(value) / height) * 100 + '%'

// Each span joins two adjacent days with goals. Gaps and future dates
// have no value, so they must never be drawn as missed days.
export function WeekLine({ rates }: { rates: (number | null)[] }) {
  const id = useId()
  const segments: string[] = []
  for (let i = 1; i < rates.length; i++) {
    const from = rates[i - 1],
      to = rates[i]
    if (from === null || to === null) continue
    const x = (rates.length - i + 0.5) * 100 // days run from right to left
    const y = pointY(from),
      next = pointY(to)
    segments.push(`M${x} ${y} C${x - 44} ${y} ${x - 56} ${next} ${x - 100} ${next}`)
  }
  return (
    <svg
      className="kc-line"
      viewBox={`0 0 ${rates.length * 100} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2={height} gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity=".22" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
        </linearGradient>
      </defs>
      <path
        fill={'url(#' + id + ')'}
        d={segments.map((segment) => segment + ' V' + height + ' h100 Z').join(' ')}
      />
      <path
        d={segments.join(' ')}
        stroke="currentColor"
        strokeWidth="2.2"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
