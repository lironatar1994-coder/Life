import type { Wallpaper } from './themeColors'
import { useEffect, useId, useRef, type CSSProperties } from 'react'
import './sea.css'

// Three identical cycles cover the viewport, including the wrap at either end
// of the animation. A crest and its highlight move as a single layer.
function Swell({
  x,
  y,
  w,
  h,
  seconds,
  fill,
  glint,
}: {
  x: number
  y: number
  w: number
  h: number
  seconds: number
  fill: string
  glint?: string
}) {
  const cycle = `c${w * 0.2} 0 ${w * 0.3} ${h} ${w * 0.5} ${h}s${w * 0.3} ${-h} ${w * 0.5} ${-h}`
  const edge = `M${x - w} ${y}` + cycle.repeat(3)
  return (
    <g
      className="sea-swell"
      style={
        {
          '--travel': -w + 'px',
          '--period': Math.abs(seconds) + 's',
          animationDirection: seconds < 0 ? 'reverse' : 'normal',
        } as CSSProperties
      }
    >
      <path d={edge + `V230H${x - w}Z`} fill={fill} />
      {glint && (
        <path
          d={edge}
          transform="translate(0 4)"
          fill="none"
          stroke="var(--tone-paper)"
          strokeWidth="1.55"
          strokeLinecap="round"
          opacity=".74"
          pathLength={300}
          strokeDasharray={glint}
          strokeDashoffset={9}
        />
      )}
    </g>
  )
}

function Sunlight() {
  return (
    <g fill="none" stroke="var(--wall-sun)" strokeLinecap="round" strokeWidth={2}>
      <path className="sea-glint" d="M85 90h48m-40 15h18" />
      <path className="sea-glint" d="M98 95h46m-24 10h7" />
      <path className="sea-glint" d="M77 100h46m6 0h9" />
    </g>
  )
}

// The same artwork is used for the picker, live sample and full screen.
function Landscape({ name, moving }: { name: Wallpaper; moving: boolean }) {
  const id = useId()
  const sun = 'var(--wall-sun)',
    mist = 'var(--wall-mist)',
    far = 'var(--wall-far)',
    mid = 'var(--wall-mid)',
    near = 'var(--wall-near)'
  switch (name) {
    case 'dunes':
      return (
        <>
          <circle cx="301" cy="77" r="61" fill={sun} opacity=".13" />
          <circle cx="301" cy="77" r="44" fill={sun} opacity=".24" />
          <circle className="paper-rise" cx="301" cy="77" r="32" fill={sun} />
          <g fill="none" stroke={near} strokeLinecap="round" strokeWidth="2">
            <path d="M63 54q9 -3 14 6q3 -10 14 -11M100 39q6 -2 10 4q4 -6 10 -6M134 58q6 -2 9 4q3 -7 10 -7" />
          </g>
          <path fill={mist} d="M0 92Q80 21 217 93T400 57V225H0Z" />
          <path fill={far} d="M0 143C113 177 283 42 400 90V225H0Z" />
          <path fill={mid} d="M0 103C140 43 181 206 400 119V225H0Z" />
          <path fill={near} d="M0 188Q53 169 202 165T400 129V225H0Z" />
          <path fill={far} d="M0 160C84 105 244 226 400 189V225H0Z" />
          <path fill={near} opacity=".65" d="M0 184Q151 175 232 225H0Z" />
          <path
            d="M-10 122C142 64 171 227 428 124"
            stroke="var(--tone-paper)"
            strokeWidth="1.5"
            opacity=".52"
            fill="none"
          />
        </>
      )
    case 'sea':
      return (
        <>
          <path d="M0 81H400V224H0Z" fill={mist} />
          <circle cx="112" cy="58" r="22" fill={sun} />
          <g className="sea-tide">
            <g className="paper-sail">
              <g className="sea-drift">
                <g className="sea-boat">
                  <path d="M320 53l-22 34h22ZM325 40v47h27Z" fill={mid} />
                  <path d="M294 91h64l-10 9h-43z" fill={near} />
                </g>
              </g>
            </g>
            <path
              d={
                moving
                  ? 'M0 92C60 100 134 94 188 93S282 99 328 97S373 94 400 96V225H0Z'
                  : 'M0 91Q65 107 180 94T400 99V225H0Z'
              }
              fill={far}
            />
          </g>
          {moving ? (
            <>
              <Sunlight />
              <Swell x={76} y={105} w={450} h={28} seconds={62} fill={mid} glint="24 76" />
              <Swell x={331} y={117} w={405} h={38} seconds={-49} fill={near} glint="19 81" />
              <Swell x={45} y={140} w={426} h={39} seconds={39} fill={far} glint="14 2 2 82" />
              <Swell x={84} y={166} w={465} h={33} seconds={-36} fill={mid} />
              <Swell x={381} y={181} w={425} h={30} seconds={30} fill={near} glint="12 1 6 81" />
            </>
          ) : (
            <>
              <path
                d="M83 91h47m-32 5h46m-65 7h44m-15 5h14m19 2h9"
                fill="none"
                stroke={sun}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path d="M0 115Q55 77 180 123T400 88V225H0Z" fill={mid} />
              <path d="M0 149C175 218 246 72 400 138V225H0Z" fill={near} />
              <path d="M0 142C154 117 293 240 400 153V225H0Z" fill={far} />
              <path d="M0 177C137 118 238 259 400 168V225H0Z" fill={mid} />
              <path d="M0 204Q88 159 210 202T400 171V225H0Z" fill={near} />
              <g stroke="var(--tone-paper)" opacity=".68" fill="none" strokeLinecap="round">
                <path d="M0 122Q48 93 138 121M251 132Q333 112 400 145M70 154q43 5 91 20m7 2 14 4M175 196q48 25 109 21" />
              </g>
            </>
          )}
        </>
      )
    case 'peaks':
      return (
        <>
          <defs>
            <path id={id} d="M0 0l-8 19h4l-9 16h6l-12 20h38L7 35h6L4 19h4Z" />
          </defs>
          <path className="paper-rise" fill={sun} d="M118 28a26 26 0 1 0 26 38 23 23 0 0 1-26-38" />
          <path
            fill={mid}
            d="m216 40 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM50 68l1.6 5 5 1.6-5 1.5-1.6 5-1.6-5-5-1.5 5-1.6Z"
          />
          <path d="M0 99L64 119 159 60 290 152 400 87V225H0Z" fill={mist} />
          <path d="M0 143L93 82 187 145 290 36 400 129V225H0Z" fill={far} />
          <path d="M290 36L230 100 281 77 303 95 309 73 340 78Z" fill="var(--tone-paper)" opacity=".75" />
          <path d="M0 111L129 142 236 99 320 151 400 88V225H0Z" fill={mid} />
          <path d="M0 134Q203 207 400 131V225H0Z" fill={far} />
          <g fill={near}>
            {[0, 30, 48, 65, 86, 102, 118, 146, 264, 289, 310, 330, 354, 380, 399].map((x, i) => (
              <use
                key={x}
                href={'#' + id}
                transform={`translate(${x} ${183 - Math.abs(x - 200) * 0.24 - (i % 3) * 16}) scale(${0.58 + Math.abs(x - 200) / 310 + (i % 2) * 0.32})`}
              />
            ))}
          </g>
          <path d="M0 169Q115 192 198 196T400 159V225H0Z" fill={near} />
        </>
      )
    case 'bloom':
      return (
        <>
          <defs>
            <g id={id}>
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse key={i} cx="0" cy="-15" rx="8" ry="15" transform={'rotate(' + (i * 360) / 7 + ')'} />
              ))}
              <circle r="8" fill={sun} />
            </g>
          </defs>
          <path d="M0 147Q80 109 180 176T400 119V225H0Z" fill={mist} />
          <path
            fill="none"
            stroke={near}
            strokeWidth="3.5"
            d="M37 225Q41 149 92 94M54 225Q71 183 34 152M144 225Q151 175 181 156M353 225Q315 129 335 55M341 225Q338 197 386 138M311 225Q294 165 258 135"
          />
          <path
            fill={mid}
            d="M56 160Q5 144 18 82Q65 90 56 160M58 184Q88 130 136 142Q119 186 58 184M329 156Q357 93 391 96Q390 140 329 156M327 125Q263 115 273 69Q319 74 327 125M150 221Q174 180 223 188Q211 225 150 221"
          />
          <use href={'#' + id} transform="translate(92 94) scale(1.36)" fill={mid} />
          <use href={'#' + id} transform="translate(34 152) scale(.83)" fill={far} />
          <use href={'#' + id} transform="translate(181 156) scale(.7)" fill={near} />
          <use href={'#' + id} transform="translate(258 135) scale(1.13)" fill={far} />
          <use href={'#' + id} transform="translate(335 55)" fill={near} />
          <use href={'#' + id} transform="translate(386 138) scale(1.22)" fill={mid} />
          <path fill={near} d="M0 222Q107 178 198 210T400 177V225H0Z" />
        </>
      )
    case 'orbit':
      return (
        <>
          <circle cx="97" cy="171" r="109" fill={far} opacity=".54" />
          <circle cx="325" cy="197" r="129" fill={mist} />
          <g fill="none" stroke={near} strokeWidth="1.4" opacity=".9">
            {Array.from({ length: 11 }, (_, i) => (
              <ellipse
                key={i}
                cx="187"
                cy="160"
                rx={119 + i * 16}
                ry={44 + i * 7}
                transform={`rotate(${-14 + i * 2} 190 146)`}
              />
            ))}
          </g>
          <circle cx="97" cy="160" r="27" fill={sun} />
          <circle cx="279" cy="114" r="12" fill={near} />
          <circle cx="351" cy="65" r="17" fill={mid} />
          <circle cx="62" cy="34" r="6" fill={far} />
        </>
      )
    default:
      return null
  }
}
export function WallpaperArt({
  name,
  intensity = 100,
  centered = false,
  live = false,
}: {
  name: Wallpaper
  intensity?: number
  centered?: boolean
  live?: boolean
}) {
  const moving = name === 'sea' && live
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!moving) return
    const art = ref.current!
    const visibility = () => art.toggleAttribute('data-paused', document.hidden)
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [moving])
  return (
    <span
      ref={ref}
      data-moving={(moving && intensity > 0) || undefined}
      className={'wall-art wall-' + name}
      style={{ opacity: intensity / 100 }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 224"
        preserveAspectRatio={centered ? 'xMidYMid slice' : 'xMidYMax slice'}
        focusable="false"
      >
        <Landscape name={name} moving={moving} />
      </svg>
    </span>
  )
}
