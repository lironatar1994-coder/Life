import { flowers, stemAngle, stemLength } from './SceneDetails'

// The day is complete, and the landscape itself answers. Every look has its own ending, drawn in
// the coordinates of its scene. It plays once, on the check that completed the day.
const trail = 'M342 164C307 139 202 159 209 144S93 129 118 114 64 107 71 76'
const lanterns = [
  [44, 118, 1, 0], [96, 132, 0.8, 0.35], [151, 112, 1.1, 0.12], [207, 128, 0.85, 0.5],
  [262, 108, 1, 0.24], [318, 122, 0.9, 0.42], [366, 106, 1.1, 0.06],
] // prettier-ignore
const harbour = [150, 172, 194, 216, 238, 260, 282, 304, 326, 348, 370]

export function Finale({ land, glow }: { land: string; glow: string }) {
  if (land === 'sea')
    return (
      <g className="fin">
        <g transform="translate(55 79)">
          <g className="fin-beam">
            <path d="M0-1.5 352-46V46L0 1.5Z" fill="#fff0b8" opacity=".34" />
            <path d="M0-1 352-17V17L0 1Z" fill="#fffbe4" opacity=".5" />
          </g>
          <circle className="fin-lamp" r="27" fill={glow} />
        </g>
        {harbour.map((x, i) => (
          <g key={x} className="fin-light" style={{ animationDelay: 0.35 + i * 0.09 + 's' }}>
            <circle cx={x} cy={139 + ((i * 17) % 34)} r="9" fill={glow} />
            <circle cx={x} cy={139 + ((i * 17) % 34)} r="1.8" fill="#fff6d2" />
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            className="fin-ring"
            style={{ animationDelay: 0.9 + i * 0.34 + 's' }}
            cx="139"
            cy="146"
            rx="34"
            ry="6"
            fill="none"
            stroke="#fff3c9"
            strokeWidth="1.2"
          />
        ))}
      </g>
    )
  if (land === 'peaks')
    return (
      <g className="fin">
        <g transform="translate(72 52)">
          <circle className="fin-lamp" r="62" fill={glow} />
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} transform={`rotate(${-150 + i * 24})`}>
              <path
                className="fin-ray"
                style={{ animationDelay: 1 + (i % 4) * 0.07 + 's' }}
                d="M22-1.4 78 0 22 1.4Z"
                fill="#fff0bd"
              />
            </g>
          ))}
        </g>
        <path
          className="fin-path"
          d={trail}
          pathLength="1"
          fill="none"
          stroke="#ffe7a1"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle className="fin-climber" r="4.4" fill="#fffbe6" style={{ offsetPath: `path("${trail}")` }} />
      </g>
    )
  if (land === 'dunes')
    return (
      <g className="fin">
        <ellipse className="fin-lamp" cx="136" cy="108" rx="150" ry="62" fill={glow} />
        {lanterns.map(([x, y, size, wait]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
            <g className="fin-lantern" style={{ animationDelay: wait + 's' }}>
              <circle r="19" fill={glow} />
              <path d="M-6-9Q0-14 6-9L4.6 6H-4.6Z" fill="#ffb45f" />
              <path d="M-3.4-8Q0-11 3.4-8L2.6 5H-2.6Z" fill="#ffe3a3" />
              <path d="M-4.6 6H4.6V8H-4.6Z" fill="#b3603d" />
            </g>
          </g>
        ))}
      </g>
    )
  if (land === 'bloom')
    return (
      <g className="fin">
        {flowers.map((x, i) => {
          const tilt = (stemAngle(i) * Math.PI) / 180
          const left = x + Math.sin(tilt) * stemLength(i),
            top = 160 - Math.cos(tilt) * stemLength(i)
          const wait = (flowers.length - 1 - i) * 0.09
          return (
            <g key={x} transform={`translate(${left} ${top})`}>
              <circle className="fin-light" r="21" fill={glow} style={{ animationDelay: wait + 's' }} />
              {[-1, 1].map((side) => (
                <path
                  key={side}
                  className="fin-petal"
                  style={
                    {
                      animationDelay: 0.3 + wait + (side + 1) * 0.12 + 's',
                      '--drift': side * (18 + ((i * 7) % 16)) + 'px',
                    } as React.CSSProperties
                  }
                  d="M0 0Q-6-7 0-13Q6-7 0 0Z"
                  fill={i % 2 ? 'var(--sail)' : '#ffd9e2'}
                />
              ))}
            </g>
          )
        })}
      </g>
    )
  if (land === 'orbit')
    return (
      <g className="fin">
        <g transform="translate(135 106) rotate(-12)">
          {[0, 1].map((i) => (
            <ellipse
              key={i}
              className="fin-ring"
              style={{ animationDelay: 0.2 + i * 0.5 + 's' }}
              rx="97"
              ry="45"
              fill="none"
              stroke="#ffe6b2"
              strokeWidth="2.4"
            />
          ))}
        </g>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${392 - i * 74} ${8 + i * 17})`}>
            <g className="fin-star" style={{ animationDelay: 0.25 + i * 0.42 + 's' }}>
              <path d="M0 0 62-21 1 2.6Z" fill="#fff6d8" opacity=".8" />
              <circle r="2.4" fill="#fffdf3" />
            </g>
          </g>
        ))}
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            className="fin-light"
            style={{ animationDelay: 0.5 + (i % 5) * 0.16 + 's' }}
            transform={`translate(${226 + ((i * 53) % 165)} ${18 + ((i * 37) % 112)})`}
            d="M0-5Q.6-.6 5 0Q.6.6 0 5Q-.6.6-5 0Q-.6-.6 0-5Z"
            fill="#ffeec2"
          />
        ))}
      </g>
    )
  return null
}

// The paper look has no landscape, so the pen celebrates: one ring around the words.
export function InkRing() {
  return (
    <svg className="fin-ink" viewBox="0 0 240 70" preserveAspectRatio="none" aria-hidden="true">
      <path
        pathLength="1"
        d="M206 12C160 2 58 1 22 17S-4 54 66 62 214 63 230 40 196 8 128 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
