import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useTheme } from './Appearance'
import { useLife } from './common'

// Only a local check (or an explicit demo step) can start a reaction. Changes
// in the denominator, navigation and a completed day restored at launch cannot.
export type ResponseProps = { rate?: number; mark?: object; demo?: boolean; source?: string }
export function useResponse({ rate = 0, mark, demo, source }: ResponseProps, moving: boolean) {
  const previous = useRef({ rate, mark, source })
  const [pulse, fire] = useState(0)
  useEffect(() => {
    const before = previous.current
    previous.current = { rate, mark, source }
    if (rate < before.rate || !moving || source !== before.source) fire(0)
    else if (rate > before.rate && (demo ? rate === 0.5 || rate === 1 : mark && mark !== before.mark))
      fire((n) => n + 1)
  }, [rate, mark, demo, moving, source])
  useEffect(() => {
    if (!pulse) return
    const timer = window.setTimeout(() => fire(0), 4500)
    return () => clearTimeout(timer)
  }, [pulse])
  return moving ? pulse : 0
}

// Only active artwork animates. Scrolling freezes the current frame until
// the page settles. A running clock quiets the scene without changing prefs.
export function usePlayback<T extends Element>(sample = false) {
  const { reduced, sceneMotion, sceneMode } = useTheme()
  const { user } = useLife()
  const ref = useRef<T>(null)
  const moving = sceneMotion && !reduced
  const focus = !sample && (user.timer?.start != null || user.others?.some((t) => t.start != null))
  const [visible, setVisible] = useState(!document.hidden)
  useEffect(() => {
    const root = ref.current
    if (!moving || !root) return
    let onScreen = true
    let settle: number | undefined
    const update = () => setVisible(onScreen && !document.hidden)
    const scroll = () => {
      root.setAttribute('data-scrolling', '')
      clearTimeout(settle)
      settle = window.setTimeout(() => root.removeAttribute('data-scrolling'), 170)
    }
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      update()
    })
    observer.observe(root)
    document.addEventListener('visibilitychange', update)
    if (!sample) window.addEventListener('scroll', scroll, { passive: true })
    update()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('scroll', scroll)
      clearTimeout(settle)
      root.removeAttribute('data-scrolling')
    }
  }, [moving, sample])
  return {
    ref,
    'data-moving': moving,
    'data-still': !moving,
    'data-mode': reduced ? 'quiet' : sceneMode,
    'data-paused': !visible || undefined,
    'data-focus': focus || undefined,
  }
}

export function InkStroke({ sample = false, ...props }: { sample?: boolean } & ResponseProps) {
  const { wallpaper, palette } = useTheme()
  const { user } = useLife()
  if (!sample && (wallpaper !== 'none' || palette !== 'mono' || user.prefs?.showLandscape)) return null
  return <Ink sample={sample} {...props} />
}

function Ink({ sample, ...props }: { sample: boolean } & ResponseProps) {
  const playback = usePlayback<SVGSVGElement>(sample)
  const pulse = useResponse(props, playback['data-moving'])
  const finished = props.rate === 1
  return (
    <svg
      {...playback}
      className="hz-ink"
      data-finished={finished}
      data-pulse={pulse || undefined}
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className="ink-progress"
        d="M98 4Q60 -1 3 6Q28 4 58 6"
        pathLength="1"
        stroke="currentColor"
        strokeDasharray="1"
        strokeDashoffset={1 - (props.rate || 0)}
        strokeLinecap="round"
        strokeWidth="1.8"
        fill="none"
      />
      <path
        key={pulse}
        d={finished ? 'M98 8Q68 3 13 9L24 1M13 9 6 5' : 'M98 4Q60 -1 3 6Q28 4 58 6'}
        pathLength="1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

type Visitor = 'flock' | 'butterfly' | 'meteor'
const between = (min: number, max: number) => min + Math.random() * (max - min)

function breeze() {
  return {
    '--port': -between(13, 21) + 'px',
    '--starboard': between(11, 20) + 'px',
    '--lull': between(-10, 2) + 'px',
  } as CSSProperties
}

// Both ends are at the progress marker, so a new breeze never jumps the boat.
export function Sailing({ children }: { children: ReactNode }) {
  const [wind, change] = useState(breeze)
  return (
    <g
      className="hz-sailing"
      style={wind}
      onAnimationIteration={(e) => {
        if (e.target === e.currentTarget) change(breeze())
      }}
    >
      {children}
    </g>
  )
}

// A passage begins and ends out of sight. Choose a fresh route, pace and
// interval at that boundary, never as a side effect of timer or progress updates.
function route(kind: Visitor, first: boolean) {
  const meteor = kind === 'meteor'
  const flock = kind === 'flock'
  const duration = meteor ? between(1.3, 2.1) : flock ? between(11, 18) : between(12, 21)
  const reverse = Math.random() < 0.5
  const delay = first
    ? meteor
      ? between(1, 4)
      : -duration * (reverse ? 0.58 : 0.42)
    : meteor
      ? between(8, 26)
      : between(0.3, 5)
  const y = meteor ? between(14, 56) : flock ? between(73, 82) : between(99, 113)
  return {
    style: {
      animationDuration: duration + 's',
      animationDelay: delay + 's',
      '--lift': (flock ? between(-11, -4) : between(-17, -7)) + 'px',
      '--dip': between(3, 12) + 'px',
    } as CSSProperties,
    transform: 'translate(' + (reverse ? 400 : 0) + ' ' + y + ') scale(' + (reverse ? -1 : 1) + ' 1)',
    birds: first ? 3 : 1 + Math.floor(between(0, 4)),
  }
}

const formation = [
  'scale(1)',
  'translate(-17 -7) scale(.73)',
  'translate(-23 8) scale(.83)',
  'translate(-37 3) scale(.58)',
]

function Bird() {
  return (
    <g fill="var(--bird, var(--near))">
      <g className="hz-wings">
        <path d="M.4 0Q-4-6-10-4Q-5-4-1 1.3L.6 1Z" />
        <path d="M-.7.7Q2-5 9-6Q4-4 1 1.2Z" />
      </g>
      <path d="M-2 1 1-.45l2.5.9-3.3 1Z" />
    </g>
  )
}

export function Passage({ kind }: { kind: Visitor }) {
  const [trip, setTrip] = useState(() => ({ ...route(kind, true), id: 0 }))
  return (
    <g className="hz-route" transform={trip.transform}>
      <g
        className={'hz-pass hz-' + kind}
        key={trip.id}
        style={trip.style}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setTrip({ ...route(kind, false), id: trip.id + 1 })
        }}
      >
        {kind === 'flock' ? (
          formation.slice(0, trip.birds).map((transform) => (
            <g key={transform} transform={transform}>
              <Bird />
            </g>
          ))
        ) : kind === 'butterfly' ? (
          <g className="hz-hover">
            <g className="hz-flutter">
              <path fill="var(--near)" d="M0 0C-14 1-11-15-7-11L0-3 7-11C11-15 14 1 0 0" />
              <path fill="var(--roof)" d="M0-2Q-9-14-8-6T0 1Q8 2 8-6T0-2" />
              <path fill="var(--sail)" d="M0 0C-12-6-7 8-2 4L0 1 2 4C7 8 12-6 0 0" />
              <path fill="var(--light)" d="M-6-6l2 3-3-1Zm12 0L4-3l3-1Z" />
            </g>
            <path stroke="var(--near)" strokeWidth="1.4" strokeLinecap="round" d="M0-4V3" />
          </g>
        ) : (
          <g fill="var(--light)">
            <path d="M0 -1 -58 -23 0 1Z" opacity=".75" />
            <circle r="1.6" />
          </g>
        )}
      </g>
    </g>
  )
}
