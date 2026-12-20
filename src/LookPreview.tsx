import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes } from 'react'
import { looks } from '../model.ts'
import { useTheme } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { colors } from './themeColors'

type Look = (typeof looks)[keyof typeof looks]

// Tap selects. A hold borrows the same space as the six cards without committing
// anything. Pointer capture keeps a release outside the original card harmless.
export function useLookPreview() {
  const id = useId()
  const [preview, show] = useState<Look>()
  const hold = useRef<number | undefined>(undefined)
  const origin = useRef({ x: 0, y: 0 })
  const consumed = useRef(false)
  const owner = useRef<Look | null>(null)
  function end() {
    clearTimeout(hold.current)
    hold.current = undefined
    owner.current = null
    show(undefined)
  }
  useEffect(() => {
    window.addEventListener('blur', end)
    document.addEventListener('visibilitychange', end)
    return () => {
      clearTimeout(hold.current)
      window.removeEventListener('blur', end)
      document.removeEventListener('visibilitychange', end)
    }
  }, [])
  function start(look: Look) {
    end()
    owner.current = look
    consumed.current = false
    hold.current = window.setTimeout(() => {
      consumed.current = true
      show(look)
    }, 420)
  }
  function controls(look: Look, select: () => void): ButtonHTMLAttributes<HTMLButtonElement> {
    return {
      'aria-describedby': id,
      onPointerDown: (event) => {
        if (!event.isPrimary || event.button !== 0) return
        origin.current = { x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId)
        start(look)
      },
      onPointerMove: (event) => {
        if (
          hold.current !== undefined &&
          !consumed.current &&
          Math.hypot(origin.current.x - event.clientX, origin.current.y - event.clientY) > 12
        ) {
          consumed.current = true
          end()
        }
      },
      onPointerUp: end,
      onPointerCancel: () => {
        consumed.current = true
        end()
      },
      onLostPointerCapture: () => {
        if (owner.current === look) end()
      },
      onContextMenu: (event) => event.preventDefault(),
      // Pointerdown on the next card happens before blur on the previous one.
      onBlur: () => {
        if (owner.current === look) end()
      },
      onKeyDown: (event) => {
        if (event.key === ' ' && !event.repeat) start(look)
        if (event.key === 'Enter') consumed.current = false
        if (event.key === 'Escape' && preview) {
          event.stopPropagation()
          event.preventDefault()
          end()
        }
      },
      onKeyUp: (event) => {
        if (event.key === ' ') end()
      },
      onClick: () => {
        if (!consumed.current) select()
        consumed.current = false
      },
    }
  }
  return { id, controls, preview }
}

function Frame({ look, rate }: { look: Look; rate: number }) {
  const hour = 5.5 + 16 * rate
  return (
    <div className="look-frame" data-progress={Math.round(rate * 100)}>
      {look.wallpaper === 'none' ? (
        <span
          className="look-paper"
          style={{ backgroundColor: 'rgba(176, 164, 154, ' + (0.09 + 0.24 * Math.abs(2 * rate - 1)) + ')' }}
        >
          אב
          <InkStroke sample rate={rate} demo />
        </span>
      ) : (
        <HorizonScene sample={look} rate={rate} hour={hour} />
      )}
      <span className="look-time">
        {String(Math.floor(hour)).padStart(2, '0')}:{hour % 1 ? '30' : '00'}
      </span>
      <span className="look-percent">{Math.round(100 * rate)}%</span>
    </div>
  )
}

export function LookPreview({ look }: { look: Look }) {
  const { dark, reduced, sceneMotion } = useTheme()
  const still = reduced || !sceneMotion
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (still || step >= 8) return
    const timer = window.setTimeout(() => setStep(step + 1), 720)
    return () => clearTimeout(timer)
  }, [still, step])
  return (
    <div style={colors(look.palette, dark)} className="look-sample" data-stills={still} aria-hidden="true">
      {still ? (
        [0, 0.5, 1].map((rate) => <Frame key={rate} look={look} rate={rate} />)
      ) : (
        <Frame look={look} rate={step / 8} />
      )}
    </div>
  )
}
