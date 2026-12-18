import { useId } from 'react'
import type { PlanKey, Activity } from '../model.ts'
import { pictures } from './common'

type World = {
  icon: Activity['icon']
  sky: string[]
  terrain: 'mountain' | 'city' | 'village' | 'forest' | 'dome'
  moon?: boolean
}
export const worlds: Record<PlanKey, World> = {
  general: {
    icon: 'sun',
    sky: ['#3658b7', '#f9a0a1', '#ffda82', '#965d95', '#513a78', '#26204c'],
    terrain: 'mountain',
  },
  fitness: {
    icon: 'weight',
    sky: ['#126ea0', '#54bfe6', '#ffe29d', '#4c90bb', '#2c548a', '#162957'],
    terrain: 'mountain',
  },
  learning: {
    icon: 'study',
    sky: ['#3b347e', '#9981dd', '#ffb499', '#8262a5', '#473976', '#201e4c'],
    terrain: 'city',
    moon: true,
  },
  prayer: {
    icon: 'dawn',
    sky: ['#673183', '#df7398', '#ffc875', '#ae606c', '#723759', '#311735'],
    terrain: 'dome',
  },
  morning: {
    icon: 'coffee',
    sky: ['#ea7844', '#ffad57', '#fff0ab', '#df8758', '#a3484c', '#492443'],
    terrain: 'village',
  },
  focus: {
    icon: 'target',
    sky: ['#1b265d', '#4969c3', '#ff9772', '#635495', '#303369', '#101736'],
    terrain: 'city',
  },
  night: {
    icon: 'moon',
    sky: ['#141844', '#4642a1', '#bf8fde', '#6350a2', '#352f74', '#151538'],
    terrain: 'forest',
    moon: true,
  },
  home: {
    icon: 'house',
    sky: ['#157995', '#75c4cf', '#ffe593', '#528ba5', '#37577b', '#172a47'],
    terrain: 'village',
  },
  reading: {
    icon: 'read',
    sky: ['#6c3664', '#ce6768', '#ffc27a', '#c1756d', '#843f59', '#3b1a37'],
    terrain: 'forest',
  },
  creative: {
    icon: 'pen',
    sky: ['#56309b', '#c362cd', '#ffc950', '#a4519f', '#683281', '#240f54'],
    terrain: 'mountain',
    moon: true,
  },
}
function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M-1 0v-4h-6v-2h2v-3h2v-1h-2v-2h2v-3h1v-3h1v-4h2v4h1v3h1v3h2v2h-2v1h2v3h2v2H1v4Z"
    />
  )
}
// Compact landscapes are drawn from the same palette in the gallery and the live builder.
export function WorldArt({ name, sunrise = 0 }: { name: PlanKey; sunrise?: number }) {
  const id = useId()
  const { terrain, sky, moon } = worlds[name]
  const [zenith, mid, light, far, near, ink] = sky
  return (
    <svg
      className="world-art"
      aria-hidden="true"
      viewBox="0 0 200 94"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={zenith} />
          <stop offset=".47" stopColor={mid} />
          <stop offset=".72" stopColor={light} />
          <stop offset="1" stopColor={near} />
        </linearGradient>
        <radialGradient id={id + 'h'}>
          <stop stopColor="#fff5ae" stopOpacity=".8" />
          <stop offset="1" stopColor="#ffce7e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 0h200v94H0z" />
      <g fill="#fffad6">
        {Array.from({ length: 30 }, (_, i) => (
          <rect
            key={i}
            x={(17 + i * 73) % 200}
            y={(13 + i * i * 7) % 38}
            width={i % 6 === 0 ? 2 : 1}
            height="1"
            opacity={0.4 + (i % 4) * 0.16}
          />
        ))}
        <path d="M27 13h1v2h2v1h-2v2h-1v-2h-2v-1h2zm116 8h1v2h2v1h-2v2h-1v-2h-2v-1h2z" />
      </g>
      <g className="celestial" transform={`translate(0 ${sunrise})`}>
        <circle cx="62" cy="38" r="39" fill={`url(#${id}h)`} />
        <g fill="#fff5b9">
          {moon ? (
            <path d="M62 18a14 14 0 1 0 14 20A16 16 0 0 1 62 18Z" />
          ) : (
            <circle cx="62" cy="40" r="14" />
          )}
        </g>
      </g>
      <g opacity=".45" fill="#fff5d4">
        <path d="M0 26h14v-3h13v3h8v2h12v2H0zm94 3h8v-3h14v-2h11v3h6v3h10v1H94zm48-16h12v-3h13v3h8v2h25v2h-58Z" />
        <path d="M31 40h23v1H31zM9 36h39v1H9zm57 10h37v2H66zm64-8h52v1h-52z" />
      </g>
      <path fill={far} d="M0 41l12-7 25 19 13-4 18 9 27-22 18 10 18-12 19 19 22-24 28 19v20H0Z" />
      {terrain === 'mountain' && (
        <path
          fill="#ffeaca"
          opacity=".8"
          d="M76 51l19-15 15 9-8-1-3 2-5-5-4 5-2-2zm82-6 14-16 13 9-10-2-3 3-3-4zM4 39l8-5 14 11-11-5-3 2-2-5z"
        />
      )}
      <g fill={near}>
        <path d="M0 45l18-5 20 19 28 4 24-8 13-3 10 2 17-5 17 2 29-13 24 9v22H0Z" />
        {terrain === 'city' &&
          Array.from({ length: 22 }, (_, i) => {
            const h = 6 + ((i * 41) % 27),
              x = 9 * i
            return (
              <g key={x}>
                <rect x={x} y={65 - h} width="10" height={h} />
                <rect x={x + 4} y={58 - h} width="1" height="8" />
                {Array.from({ length: Math.floor(h / 4) }, (_, k) => (
                  <path
                    key={k}
                    transform={`translate(${x + 2} ${67 - h + 4 * k})`}
                    fill={light}
                    opacity={k % 3 === 0 ? 0.4 : 0.95}
                    d="M0 0h2v1H0zm4 0h2v1H4z"
                  />
                ))}
              </g>
            )
          })}
        {terrain === 'dome' && (
          <>
            <path d="M0 63V49h19v-5h4v-8h2v8h4v8h6V39h5V25h1v14h4v18h26V46h11a13 13 0 0 1 26 0h10V34h5v17h17v-8h6v10h13V41h7v13h34v12Z" />
            <path fill={light} d="M82 46a13 13 0 0 1 26 0ZM81 47h28v2H81zm13-17h2v5h-2Z" />
            {[22, 36, 72, 77, 83, 89, 95, 101, 107, 113, 122, 130, 139, 155, 174].map((x) => (
              <rect key={x} x={x} y="54" width="2" height="4" fill={light} />
            ))}
          </>
        )}
        {terrain === 'village' &&
          [6, 34, 81, 101, 132, 155, 186].map((x, i) => (
            <g key={x} transform={`translate(${x} ${61 - (i % 2) * 7})`}>
              <path d="M-8 1v-12h-2l10-9 10 9H8V1zM4-15v-5h2v7Z" />
              <path fill={light} d="M-5-9h3v4h-3zm7 0h3v4H2z" />
            </g>
          ))}
        {terrain === 'forest' &&
          Array.from({ length: 34 }, (_, i) => (
            <Pine key={i} x={i * 6} y={63} s={0.55 + ((i * 17) % 9) / 10} />
          ))}
      </g>
      <path fill={mid} d="M0 63h200v31H0Z" />
      <path
        fill={light}
        d="M36 63h56v1H36zm12 2h27v1H48zm6 3h28v1H54zm-8 2h22v1H46zm5 3h28v1H51zm4 4h14v1H55zm6 3h13v1H61z"
      />
      <path
        fill={near}
        d="M0 65h25v2h12v2h-8v2h12v2H0zm200-2h-80v2h-17v2h34v2h-15v1h-16v2h94zm-89 5h8v1h-8zM42 76h8v1h-8zm37-6h8v1h-8z"
      />
      <g fill={ink}>
        <path d="M0 57h11v4h6v5h10v6h9v4h14v4h24v2h8v3h18v-6h9v-4h21v-4h12v-4h24v-3h34v30H0Z" />
        {[3, 13, 23, 31, 112, 126, 141, 152, 169, 180, 196].map((x, i) => (
          <Pine
            key={x}
            x={x}
            y={x < 32 ? 72 : x > 150 ? 68 : 80}
            s={x > 175 || x < 10 ? 1.9 : 0.52 + ((i * 7) % 9) / 11}
          />
        ))}
      </g>
      <g fill={light} opacity=".8">
        <path d="M20 80h2v2h-2zm21 6h2v2h-2zm87-5h2v2h-2zm24-7h2v2h-2zm27-2h2v2h-2z" />
      </g>
    </svg>
  )
}
export function Medal({ name, book }: { name: PlanKey; book?: import('../model.ts').Recipe }) {
  const Icon = pictures[book?.icon || worlds[name].icon]
  return (
    <span
      className="plan-medal"
      style={
        book
          ? {
              color: 'var(--' + book.color + ')',
              background: 'var(--paper)',
              borderColor: 'var(--' + book.color + ')',
            }
          : undefined
      }
      aria-hidden="true"
    >
      <Icon size={22} strokeWidth={2.4} />
    </span>
  )
}
