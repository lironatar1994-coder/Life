import { useEffect, useState, type RefObject } from 'react'
import { nextVisit, type Place, type Visitor } from './sceneTime'

export const flowers = [24, 58, 91, 137, 170, 223, 255, 297, 325, 367, 391]
export const stemLength = (i: number) => 29 + ((i * 23) % 47)
export const stemAngle = (i: number) => (i % 2 ? -12 : 10)

function flowerAt(rate: number) {
  const i = Math.max(0, Math.min(10, 11 - Math.round(rate * 11)))
  const tilt = (stemAngle(i) * Math.PI) / 180
  return (
    'translate(' +
    (flowers[i] + Math.sin(tilt) * stemLength(i)) +
    ' ' +
    (160 - Math.cos(tilt) * stemLength(i)) +
    ')'
  )
}

// Use the same garden coordinates for blooms, a landing and a drifting petal.
function Landing({ rate }: { rate: number }) {
  return (
    <g transform={flowerAt(rate)}>
      <g className="hz-landing">
        <g className="hz-flutter">
          <path fill="var(--near)" d="M0 0Q-13-2-9-12Q-3-12 0-3Q3-12 9-12Q13-2 0 0" />
          <path
            fill="var(--roof)"
            d="M0 0Q-8-2-8-9Q-4-9 0-2Q4-9 8-9Q8-2 0 0M0-1Q-9-3-6 4Q-3 6 0 1Q3 6 6 4Q9-3 0-1"
          />
          <path fill="var(--light)" d="M-6-7l3 4-4-1ZM6-7 3-3l4-1Z" />
        </g>
        <path d="M0-4V3" stroke="var(--near)" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </g>
  )
}

const stars = [
  [232, 121],
  [244, 95],
  [268, 104],
  [281, 81],
  [304, 107],
  [332, 99],
  [357, 113],
]
export function Constellation({ rate, pulse, lights }: { rate: number; pulse: number; lights?: number }) {
  const steps = lights === undefined ? rate * (stars.length - 1) : Math.min(lights, stars.length - 1)
  const index = Math.ceil(steps)
  const point = stars[index]
  return (
    <g className="hz-constellation" fill="var(--light)">
      {stars.map(([x, y], i) => (
        <g key={x}>
          {i > 0 && (
            <path
              className="hz-trail"
              stroke="var(--light)"
              strokeWidth={rate === 1 ? 1.5 : 1}
              opacity=".75"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={Math.min(1, Math.max(0, i - steps))}
              d={'M' + stars[i - 1].join(' ') + 'L' + x + ' ' + y}
            />
          )}
          <circle cx={x} cy={y} r={i <= index ? 2.2 : 1} opacity={i <= index ? 1 : 0.32} />
        </g>
      ))}
      {!!pulse && (
        <g key={pulse} transform={'translate(' + point.join(' ') + ')'}>
          <path className="hz-new-star" d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11" />
        </g>
      )}
      {rate === 1 && (
        <g className={pulse ? 'hz-final-stars' : ''} key={'all' + pulse}>
          {stars.map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r="5" opacity=".2" style={{ animationDelay: i * 0.14 + 's' }} />
          ))}
        </g>
      )}
    </g>
  )
}

export function AfterCheck({ land, rate, glow }: { land: Place; rate: number; glow: string }) {
  const final = rate === 1
  if (land === 'sea')
    return (
      <g fill="var(--light)">
        <g transform={'translate(' + (337 - 201 * rate) + ' 147)'}>
          <path className="hz-foam" d="M8 0Q48 -1 71 4Q37 3 8 0M16 4Q29 4 57 10Q33 8 16 4" />
        </g>
        {final && (
          <g transform="translate(55 79)">
            <path className="hz-beam" d="M0 0L283 44 267 85Z" />
            <circle className="hz-flare" r="52" fill={glow} />
          </g>
        )}
      </g>
    )
  if (land === 'bloom') return <Landing rate={rate} />
  if (land === 'orbit') return null
  if (land === 'peaks')
    return (
      <g className="hz-rays">
        <path
          fill="var(--light)"
          opacity=".43"
          d="M140 26 41 101 66 96ZM146 22 80 102 140 114ZM151 44 145 109 158 113Z"
        />
        <path
          fill="#ffe89d"
          d="M40 77 72 58 102 82 120 78 137 90 118 86 97 92 86 78 75 83 70 68 62 85 58 75Z"
        />
        <circle cx="72" cy="64" r="50" fill={glow} />
      </g>
    )
  return (
    <g className="hz-rays">
      <ellipse fill={glow} cx="145" cy="114" rx="179" ry="76" />
      <path
        stroke="var(--light)"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        className="hz-sunline"
        pathLength="1"
        d="M9 121Q114 122 201 104T399 126"
      />
    </g>
  )
}

// Visits only consume a cooldown when they actually start on the visible home
// scene. A long-press sample never writes to storage.
export function useVisit(
  place: Place | 'none',
  uid: string,
  enabled: boolean,
  root: RefObject<HTMLDivElement | null>,
) {
  const [visit, setVisit] = useState<Visitor>()
  useEffect(() => {
    setVisit(undefined)
    if (!enabled || place === 'none') return
    const key = 'life-visit:' + uid + ':' + place
    let timer: number
    function begin() {
      const el = root.current
      if (!el || place === 'none') return
      if (
        document.hidden ||
        el.hasAttribute('data-scrolling') ||
        el.hasAttribute('data-paused') ||
        document.querySelector('dialog[open], .look-menu')
      ) {
        timer = window.setTimeout(begin, 3500)
        return
      }
      let last = null
      try {
        last = localStorage.getItem(key)
      } catch {
        /* Private browsing. */
      }
      const next = nextVisit(place, last, Date.now(), Math.random())
      if (!next) return
      try {
        localStorage.setItem(key, next.record)
      } catch {
        /* Optional decoration. */
      }
      setVisit(next.guest)
      timer = window.setTimeout(() => setVisit(undefined), 16000)
    }
    timer = window.setTimeout(begin, 5500 + Math.random() * 13000)
    return () => clearTimeout(timer)
  }, [place, uid, enabled, root])
  return enabled ? visit : undefined
}

export function Guest({ visitor, rate }: { visitor?: Visitor; rate: number }) {
  if (!visitor) return null
  return <Visit key={visitor} visitor={visitor} initialRate={rate} />
}

function Visit({ visitor, initialRate }: { visitor: Visitor; initialRate: number }) {
  // The animal or petal stays on its route if a task changes mid-flight.
  const [rate] = useState(initialRate)
  if (visitor === 'balloon')
    return (
      <g className="hz-balloon">
        <path d="M-4 3 -3 10H3L4 3" fill="none" stroke="var(--rock)" strokeWidth=".8" />
        <path fill="var(--roof)" d="M-4 4C-6 1-10-3-10-9A10 10 0 0 1 10-9C10-3 6 1 4 4Z" />
        <path fill="var(--light)" d="M-2 4C-10-25 10-25 2 4Z" opacity=".88" />
        <path d="M-3 9H3L2 13H-2Z" fill="var(--near)" />
      </g>
    )
  if (visitor === 'gull')
    return (
      <g className="hz-perch" fill="var(--near)">
        <path d="M-4 0Q-1-6 2-3L5-2 2-1Q1 2-4 0Z" />
        <path className="hz-fold" d="M0-1Q-4-9-11-7L-1 1Q7-7 9-8Q4-8 0-1Z" />
      </g>
    )
  if (visitor === 'petal')
    return (
      <g transform={flowerAt(rate)}>
        <path className="hz-loose" fill="var(--sail)" d="M-5 0Q-3-7 5-2Q3 6-5 0Z" />
      </g>
    )
  if (visitor === 'shower')
    return (
      <g fill="var(--light)">
        {[0, 0.78, 1.18].map((d, i) => (
          <g key={i} transform={'translate(' + 60 * i + ' ' + 20 * (2 - i) + ')'}>
            <path className="hz-streak" style={{ animationDelay: d + 's' }} d="M0 -2 -58 -23 0 1Z" />
          </g>
        ))}
      </g>
    )
  return (
    <g transform={'translate(' + (rate > 0.5 ? 298 : 175) + ' 144)'}>
      <svg x="-70" y="-65" width="140" height="65" overflow="hidden">
        <g transform="translate(70 65)">
          <g className="hz-dolphin">
            <path
              fill="var(--near)"
              d="M-17 4 Q-15-2-7-5 L-10-10 Q-4-9-2-6 Q12-7 14-1 L19 1 Q18 4 12 2 Q5 7-2 5 L-8 9 -6 4 Q-11 2-16 6 L-20 11 -21 5 -26 2Z"
            />
            <path fill="var(--mist)" opacity=".85" d="M-5 3Q8 3 13 1Q8 6 0 5Z" />
          </g>
        </g>
      </svg>
      {[-36, 36].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' 0)'}>
          <ellipse
            className="hz-splash"
            rx="17"
            ry="2.3"
            fill="none"
            stroke="var(--light)"
            strokeWidth="1.4"
            style={{ animationDelay: (i ? 1.8 : 0.32) + 's' }}
          />
        </g>
      ))}
    </g>
  )
}
