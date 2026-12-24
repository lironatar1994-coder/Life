import { useEffect, useId, useState, type CSSProperties } from 'react'
import { Pause, Play } from 'lucide-react'
import { horizonOn, flowOn, optionValues, type looks } from '../model.ts'
import { useTheme } from './Appearance'
import { useLife } from './common'
import { displayLabels, displayOptions } from './displayText'
import { Passage, Sailing, usePlayback, useResponse } from './Living'
import { Finale } from './Finale'
import { AfterCheck, Constellation, Guest, flowers, stemAngle, stemLength, useVisit } from './SceneDetails'
import { localSceneHour, skyAt, visits } from './sceneTime'

export function useScene() {
  const { user } = useLife()
  const t = useTheme()
  return (
    horizonOn(user.prefs) &&
    !user.prefs?.showLandscape &&
    !t.wallBottom &&
    t.wallpaper !== 'none' &&
    t.intensity > 0
  )
}

export function MotionButton({ toolbar = false }: { toolbar?: boolean }) {
  const { choose, sceneMotion, reduced } = useTheme()
  if (reduced) return null
  const label = sceneMotion ? 'עצירת התנועה במראות' : 'הפעלת התנועה במראות'
  return (
    <button
      type="button"
      className={toolbar ? 'live-waves' : undefined}
      aria-label={label}
      title={label}
      onClick={() => choose({ key: 'sceneMotion', val: !sceneMotion })}
    >
      {sceneMotion ? <Pause size={16} /> : <Play size={16} />}
      {toolbar && (sceneMotion ? 'עצירה' : 'הפעלה')}
    </button>
  )
}

export function MotionChoice() {
  const { choose, sceneMode, reduced } = useTheme()
  if (reduced) return <small className="scene-rest">התנועה כבויה במצב הפחתת תנועה</small>
  return (
    <div className="scene-mode" role="group" aria-label={displayLabels.sceneMode}>
      <span>תנועה</span>
      <div className="look-sizes">
        {(['quiet', 'live', 'dynamic'] as const).map((mode) => (
          <button
            type="button"
            key={mode}
            aria-pressed={mode === sceneMode}
            onClick={() => choose({ key: 'sceneMode', val: mode })}
          >
            {displayOptions.sceneMode[optionValues.sceneMode.indexOf(mode)]}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SceneControls() {
  const { wallpaper, wallBottom, lighting, choose } = useTheme()
  const { user } = useLife()
  if (!horizonOn(user.prefs) || wallpaper === 'none' || user.prefs?.showLandscape) return null
  return (
    <div className="hz-controls">
      <div className="segments" role="group" aria-label="מיקום הטפט">
        <button aria-pressed={!wallBottom} onClick={() => choose({ key: 'wallBottom', val: false })}>
          נוף התקדמות
        </button>
        <button aria-pressed={wallBottom} onClick={() => choose({ key: 'wallBottom', val: true })}>
          רקע תחתון
        </button>
      </div>
      {!wallBottom && (
        <>
          <div className="segments" role="group" aria-label={displayLabels.lighting}>
            {optionValues.lighting.map((val, i) => (
              <button
                key={val}
                aria-pressed={lighting === val}
                onClick={() => choose({ key: 'lighting', val })}
              >
                {displayOptions.lighting[i]}
              </button>
            ))}
          </div>
          <MotionChoice />
        </>
      )}
    </div>
  )
}

// Up to 24 lights on four arcs that widen toward the shore. From there every ten more
// turn one of them into a lantern, so a good month never looks like a good week.
const shoreOrder = [2, 1, 3, 0]
function harborLight(i: number, lights: number) {
  const row = shoreOrder[Math.floor(i / 6)]
  const step = (i * 5 + row * 2) % 6
  const jitter = (n: number) => (Math.sin(n * 12.9898) * 43758.5453) % 1
  const far = 0.66 + row * 0.14
  return {
    x: Math.round((372 - row * 9 - step * (33 + row * 4.5) + jitter(i + 1) * 5) * 10) / 10,
    y: Math.round((131 + row * 13.5 + Math.sin(step * 1.1 + row) * 2.6 + jitter(i + 31) * 2) * 10) / 10,
    size: Math.round(far * 100) / 100,
    big: i % 3 === 0 && i / 3 < Math.min(8, Math.floor((lights - 24) / 10) + (lights > 24 ? 1 : 0)),
  }
}

export function HorizonScene({
  rate,
  lights,
  sample,
  hour,
  mark,
  source = '',
  studio = false,
  wide = false,
  finale = false,
}: {
  rate: number
  // The check that just completed the day. Every landscape has its own ending.
  finale?: boolean
  lights?: number
  sample?: (typeof looks)[keyof typeof looks]
  hour?: number
  mark?: object
  source?: string
  studio?: boolean
  // A week or a month of lights, spread over the water.
  wide?: boolean
}) {
  const { user } = useLife()
  const playback = usePlayback<HTMLDivElement>(!!sample || studio)
  const theme = useTheme()
  const { wallpaper: name, lighting } = sample ?? theme
  const { dark } = theme
  const intensity = sample ? 55 : theme.intensity
  const id = useId()
  const url = (s: string) => 'url(#' + id + s + ')'
  const demo = hour !== undefined
  const auto = demo || lighting === 'auto'
  const [clock, setClock] = useState(localSceneHour)
  const [epoch] = useState(() => Date.now() / 1000)
  const active = playback['data-moving'] && !playback['data-paused'] && !playback['data-focus']
  const pulse = useResponse({ rate, mark, demo, source: name + source }, playback['data-moving'])
  const dynamic = playback['data-mode'] === 'dynamic'
  const visit = useVisit(name, user.uid, active && dynamic && !sample && !studio, playback.ref)
  const guest = demo && dynamic && name !== 'none' ? visits[name][0] : visit
  useEffect(() => {
    if (!auto || demo) return
    const update = () => {
      if (!document.hidden) setClock(localSceneHour())
    }
    update()
    document.addEventListener('visibilitychange', update)
    window.addEventListener('pageshow', update)
    window.addEventListener('focus', update)
    const interval = window.setInterval(update, 30000)
    return () => {
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('pageshow', update)
      window.removeEventListener('focus', update)
      clearInterval(interval)
    }
  }, [auto, demo])
  const rich = !!user.prefs?.momentLight && flowOn(user.prefs)
  const sky = auto ? skyAt(hour ?? clock, dark, name, rich) : null
  const twilight =
    auto && rich
      ? Math.max(0, 1 - Math.min(Math.abs((hour ?? clock) - 18.5), Math.abs((hour ?? clock) - 6.5)) / 2)
      : 0
  const stars = sky?.stars ?? (lighting === 'night' ? 1 : 0)
  const moon = Math.max(0, (stars - 0.22) / 0.78)
  const sailPeriod = dynamic ? 11 : 16
  const light = auto ? 'auto' : lighting
  const wind = dynamic ? 14 : 23
  const sceneStyle = {
    ...sky?.colors,
    '--day-shadow': (sky?.x ?? 0) * -0.32 + 'px',
    '--wind-cycle': wind + 's',
    '--wind-start': -(epoch % wind) + 's',
    '--orbit-start': -(epoch % 24) + 's',
    '--sail-period': sailPeriod + 's',
    '--sail-start': -(epoch % sailPeriod) + 's',
    '--strength': dynamic ? 1.4 : 1,
    '--night': stars,
    opacity: Math.min(1, intensity / 55),
    filter: intensity === 55 ? undefined : 'saturate(' + (0.55 + intensity * 0.0082) + ')',
  } as CSSProperties
  return (
    <div
      className="hz-scene"
      aria-hidden="true"
      data-phase={light}
      data-night={((stars >= 0.6 || twilight > 0.44) && intensity >= 46) || undefined}
      data-dark={dark}
      {...playback}
      data-land={name}
      data-finished={rate === 1}
      data-lights={lights}
      data-wide={wide || undefined}
      data-pulse={pulse || undefined}
      data-guest={guest}
      style={sceneStyle}
    >
      <svg className="coast" viewBox="0 0 400 186" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id + 'sky'} x2="0" y2="1">
            <stop stopColor="var(--air)" />
            <stop offset=".59" stopColor="var(--mist)" />
            <stop offset="1" stopColor="var(--gold)" />
          </linearGradient>
          <linearGradient id={id + 'ocean'} x2=".06" y2="1">
            <stop stopColor="var(--sea)" />
            <stop offset=".37" stopColor="var(--shallows)" />
            <stop offset="1" stopColor="var(--paper)" />
          </linearGradient>
          <radialGradient id={id + 'light-marker'}>
            <stop stopColor="#fff6bb" stopOpacity=".95" />
            <stop offset=".47" stopColor="#ffcf66" stopOpacity=".52" />
            <stop offset="1" stopColor="#ffd779" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id + 'glow'}>
            <stop stopColor="var(--light)" stopOpacity=".98" />
            <stop offset=".38" stopColor="var(--gold)" stopOpacity=".43" />
            <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + 'haze'}>
            <stop stopColor="var(--mist)" stopOpacity="0" />
            <stop offset=".65" stopColor="var(--mist)" stopOpacity=".65" />
            <stop offset="1" stopColor="var(--mist)" stopOpacity=".29" />
          </linearGradient>
          <linearGradient id={id + 'rock'}>
            <stop stopColor="var(--near)" />
            <stop offset="1" stopColor="var(--rock)" />
          </linearGradient>
          <g id={id + 'pine'} fill="var(--near)">
            <path d="M0 0v-18M-5 0l3-7h-2l3-6h-1l2-8 3 9H2l2 5H3L5 0Z" />
          </g>
          <linearGradient id={id + 'ground'} x2="0" y2="1">
            <stop stopColor="var(--mid)" />
            <stop offset="1" stopColor="var(--paper)" />
          </linearGradient>
        </defs>
        <rect width="400" height="155" fill={url('sky')} />
        {rich && stars > 0 && (
          <g fill="#e6f4ff" opacity={stars * 0.84}>
            {Array.from({ length: 49 }, (_, i) => (
              <circle
                key={i}
                cx={(i * 93.2 + i * i * 3.17) % 400}
                cy={(i * 43.7 + i * i * 7.1) % 82}
                r={i % 8 === 0 ? 1 : 0.57}
                opacity={0.28 + (i % 5) * 0.17}
              />
            ))}
          </g>
        )}
        {name !== 'orbit' && (
          <g
            className="hz-rise"
            style={{ transform: 'translateY(' + (name === 'dunes' ? 36 - rate * 64 : 0) + 'px)' }}
          >
            <g
              className="hz-sun"
              opacity={Math.max(0, 1 - 2.4 * stars)}
              style={{
                transform:
                  'translate(' +
                  ((sky?.x ?? 0) - twilight * 61) +
                  'px,' +
                  (name === 'dunes' ? 0 : (sky?.y ?? 0) - twilight * 23) +
                  'px)',
              }}
            >
              <ellipse cx="136" cy="99" rx="104" ry="80" fill={url('glow')} />
              <circle cx="136" cy="99" r="20" fill="var(--sun)" />
            </g>
            <path
              className="hz-cloud"
              fill="var(--light)"
              opacity=".42"
              d="M0 69q6-2 13-2 7-5 16-1 11-1 20 3Zm59-27q14-3 22-2 8-5 20-1 14-1 28 3Zm143 33q16-5 29-4 9-7 22-3 16-2 22 3 12-1 30 4Z"
            />
          </g>
        )}
        {sky && name !== 'orbit' && (
          <ellipse
            opacity={sky.mist}
            cx="116"
            cy="100"
            rx="191"
            ry="18"
            fill="var(--light)"
            className="hz-fog"
          />
        )}
        {moon > 0 && name !== 'orbit' && (
          <g
            className="hz-moon"
            opacity={moon}
            transform={`translate(${125 + (sky?.x ?? 0) * 0.36} ${83 + (sky?.y ?? 0) * 0.22})`}
          >
            <circle r="31" fill={url('glow')} opacity=".26" />
            <path fill="#fff4cf" d="M-2-12A12.3 12.3 0 1 0 12 3 10.7 10.7 0 0 1-2-12Z" />
          </g>
        )}
        {stars > 0 && (
          <g opacity={stars}>
            <path
              className="hz-star"
              fill="var(--light)"
              d="M111 38l1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM177 64l1 2 2 1-2 1-1 2-1-2-2-1 2-1ZM56 47l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"
            />
            <path
              stroke="var(--light)"
              strokeWidth="1.8"
              strokeLinecap="round"
              d="M47 62h.2m36-33h.2m12 32h.2m77-40h.2m28 52h.2m31-28h.2M164 43h.2M20 54h.2M240 92h.2"
            />
          </g>
        )}
        {(name === 'peaks' || name === 'dunes') && (
          <>
            <Passage kind="flock" />
            <Guest visitor={guest} rate={rate} />
          </>
        )}
        {name === 'sea' && (
          <>
            <path
              fill="var(--far)"
              d="M0 91 39 86 72 103 97 98 116 103 145 112 168 104 181 106 212 93 222 95 244 90 273 97 290 100 316 91 328 92 350 83 361 81 386 83 400 78V129H0Z"
            />
            <path
              fill="var(--mist)"
              opacity=".3"
              d="m168 104 13 2 31-13-17 10-10 5-30 3Zm182-21-32 18 49-15 18-3-24-2Z"
            />
            <path fill={url('haze')} opacity={1 - moon * 0.7} d="M0 0H400V127H0Z" />
            <Passage kind="flock" />
            <path
              fill="var(--mid)"
              opacity=".74"
              d="M400 86 382 93 349 95 337 100 322 102 295 112 270 109 256 106 232 102 213 106 184 116 162 121 124 126H400Z"
            />
            <path
              fill="var(--rock)"
              opacity=".64"
              d="M400 102 376 103 354 108 341 108 321 113 293 120 273 122 252 125H400Z"
            />
            <path fill="var(--rock)" opacity=".47" d="M0 91 66 97 110 112 122 115 146 123 0 130Z" />
            <path fill={url('ocean')} d="M0 121H400V186H0Z" />
            {lights !== undefined ? (
              <g className="hz-harbor flow-buoys">
                {Array.from({ length: Math.min(24, lights) }, (_, i) => {
                  const row = Math.floor(i / 6)
                  const place = wide
                    ? harborLight(i, lights)
                    : {
                        x: 362 - (i % 6) * 19 - row * 5,
                        y: (rich ? 141 : 133) + row * 12 + Math.sin(i) * (rich ? 4 : 2),
                        size: 1,
                        big: false,
                      }
                  return (
                    <g
                      key={i}
                      transform={
                        'translate(' +
                        place.x +
                        ' ' +
                        place.y +
                        ')' +
                        (place.size === 1 ? '' : ' scale(' + place.size + ')')
                      }
                    >
                      <circle r={place.big ? 15 : rich ? 11 : 9} fill={url('light-marker')} />
                      <circle r={place.big ? 3.4 : 2.25} fill="#fff9da" stroke="#fbb656" strokeWidth=".45" />
                      <path d="M-2 5h4m-3 3h2" stroke="#ffdc80" strokeLinecap="round" />
                    </g>
                  )
                })}
              </g>
            ) : (
              <g className="hz-harbor">
                {[344, 322, 299, 277, 252, 225, 199, 173].map((x, i) => (
                  <g
                    key={x}
                    transform={`translate(${x} ${119 - (i % 3)})`}
                    opacity={Math.min(1, Math.max(0, rate * 8 - i))}
                  >
                    <circle r="6" fill={url('glow')} />
                    <circle r="1.45" fill="#fff3b4" />
                    <path d="M-1 4h3m-2 3h2" stroke="var(--light)" strokeLinecap="round" />
                  </g>
                ))}
              </g>
            )}
            <path
              fill="var(--light)"
              className="hz-glitter"
              opacity=".63"
              d="M63 122h128l-68 2Zm48 4h54l-34 2Zm-13 4h75l-42 1.8Zm15 5h44l-14 1.6Zm-15 4h59l-30 2Zm28 6h46l-32 2Zm-15 6h36l-14 1.6Z"
            />
            <path d="M400 122H308l16-3 10-3 30-2 21-7 15-1Z" fill="var(--near)" opacity=".76" />
            <path d="m400 122-58 5 10 2 48 2" fill="var(--near)" opacity=".12" />
            <g strokeLinecap="round" fill="none" strokeWidth="1.1">
              <path
                stroke="var(--rock)"
                opacity=".3"
                d="M202 127h52m12 1h34m-112 6h40m76-1h72m-106 5h90M39 156h96m92 4h103m-127-19h-34"
              />
              <path
                className="sparkle"
                stroke="var(--light)"
                d="M149 125h21m16 4h22m-61 4h30m87 1h30m58-5h19m-11 11h17m-32 7h46m-254-5h25m-44 7h33m-59 13h64m55-7h46m-4 14h136"
              />
            </g>
            {stars > 0 && (
              <g transform="translate(55 79)" opacity={stars}>
                <path className="hz-sweep" fill="var(--light)" d="M0 -2L155 8Q166 22 153 31L0 2Z" />
              </g>
            )}
            <g transform="translate(55 104)">
              <path fill="var(--roof)" d="M-10-30 0-38 10-30Z" />
              <path stroke="var(--near)" strokeWidth="1.3" d="M0-37v-5m-8 13H8" />
              <path fill="var(--light)" d="M-6-29H6v8H-6Z" />
              <path fill="var(--near)" d="M-7-30h2v10h-2Zm12 0h2v10H5Zm-6 0h1v10h-1Zm-9 8h20v3h-20Z" />
              <path fill="var(--tower)" d="M-6-19H6L10 4h-20Z" />
              <path fill="#50607e" opacity=".35" d="M-6-19h6L-2 4H-10Z" />
              <path fill="var(--roof)" d="M-7-12H7l1 6H-8Z" />
              <path fill="var(--near)" d="M1-17h2v4H1Zm0 13h3v6H1Z" />
              <path d="M-17 1V-7h10V1" fill="var(--tower)" />
              <path d="m-20-6 8-6 8 6z" fill="var(--roof)" />
              <circle className="beacon" cy="-25" r="39" fill={url('glow')} />
              <g opacity={stars}>
                <circle className="hz-lantern" cy="-25" r="20" fill={url('glow')} />
              </g>
            </g>
            <path
              fill={url('rock')}
              d="M0 82 15 90 29 99 58 102 71 106 78 116 93 121 112 130 115 134 0 140Z"
            />
            <path fill="var(--mid)" opacity=".6" d="m43 103 25 4 10 10 13 4 8 6-28-8-7-9Z" />
            <path fill="var(--near)" d="m0 93 27 19 19 4 10 9 16 2 8 7 14 1 9 3-103 5Z" />
            <path
              className="hz-shadow"
              fill="var(--rock)"
              opacity=".17"
              d="m0 143 107-6-21 7-32 1 16 4-70 6Z"
            />
            <path fill="var(--near)" d="m99 135 6-4h9l8 4Zm-13 5 3-3 6 3ZM362 128l8-3 7 3Z" />
            <g>
              <use href={'#' + id + 'pine'} transform="translate(6 92) scale(1.4)" />
              <use href={'#' + id + 'pine'} transform="translate(14 96) scale(1.18)" />
              <use href={'#' + id + 'pine'} transform="translate(22 99) scale(.86)" />
              <use href={'#' + id + 'pine'} transform="translate(27 102) scale(1.1)" />
              <use href={'#' + id + 'pine'} transform="translate(35 103) scale(.72)" />
              <use href={'#' + id + 'pine'} transform="translate(395 112) scale(.82)" />
              <use href={'#' + id + 'pine'} transform="translate(389 111) scale(.64)" />
              <use href={'#' + id + 'pine'} transform="translate(383 114) scale(.54)" />
              <use href={'#' + id + 'pine'} transform="translate(377 114) scale(.36)" />
            </g>
            <Guest visitor={guest} rate={rate} />
            {rate === 1 && (
              <g fill="var(--near)" opacity=".78">
                <path d="M86 141h34v2H86ZM106 138h2v10h-2Zm10 0h2v10h-2Z" />
                <path fill="var(--light)" d="M85 140h35v1H85Z" />
              </g>
            )}
            <g className="voyage" style={{ transform: `translate(${337 - rate * 201}px,141px)` }}>
              <Sailing>
                <g className="hz-catch" key={pulse}>
                  <g className="boat">
                    <path d="M-18 1h39l-6 5h-26Z" fill="var(--near)" />
                    <path d="M0-34V2" stroke="var(--near)" strokeWidth="1.2" />
                    <path fill="#fff9e8" d="M-2-30-16-2h14Z" />
                    <path className="hz-canvas" fill="var(--sail)" d="M2-33Q17-15 18-2H2Z" />
                    <path fill="#fff2da" opacity=".45" d="M2-33Q6-16 18-2H2Z" />
                    <path className="hz-flag" fill="#e47d4a" d="M0-34h-8l8 3Z" />
                  </g>
                </g>
                <path
                  className="hz-reflection"
                  d="M-13 8h29m-19 3h26M-8 14H7"
                  stroke="var(--rock)"
                  opacity=".4"
                  strokeLinecap="round"
                />
                <path
                  className="hz-wake"
                  d="M13 6h19m-11 3h19"
                  stroke="var(--light)"
                  opacity="0"
                  strokeLinecap="round"
                />
              </Sailing>
            </g>
          </>
        )}
        {name === 'peaks' && (
          <>
            <path fill="var(--far)" d="M0 93 35 69 85 103 170 76 229 121 323 87 400 107V165H0Z" />
            <path
              fill="var(--mid)"
              d="M0 101 72 58 102 82 120 78 200 133 284 94 310 108 345 99 400 123V162H0Z"
            />
            <path fill="var(--rock)" d="M72 58 56 98 81 101 60 125 173 119 120 78 102 82Z" />
            <path
              className="hz-summit"
              fill="var(--light)"
              d="M40 77 72 58 102 82 120 78 137 90 118 86 97 92 86 78 75 83 70 68 62 85 58 75Z"
            />
            <path
              className="hz-mist"
              fill="var(--light)"
              opacity=".28"
              d="M-12 108 Q36 99 87 112T243 114Q165 132 64 118Z"
            />
            <path fill="var(--near)" d="M0 110Q108 155 200 126T400 108V174H0Z" />
            {Array.from({ length: 32 }, (_, i) => (
              <use
                key={i}
                href={'#' + id + 'pine'}
                transform={`translate(${i * 13} ${i < 15 ? 112 + i * 2 : 133 - (i - 15) * 1.5}) scale(${0.3 + ((i * 7) % 13) * 0.06})`}
              />
            ))}
            <path fill={url('ground')} d="M0 137Q135 104 245 140T400 125V186H0Z" />
            <path
              d="M342 164C307 139 202 159 209 144S93 129 118 114 64 107 71 76"
              fill="none"
              stroke="var(--light)"
              strokeOpacity=".39"
              strokeWidth="2"
              strokeDasharray="2 4"
            />

            <path
              fill="none"
              d="M342 164C307 139 202 159 209 144S93 129 118 114 64 107 71 76"
              className="hz-trail"
              stroke="var(--light)"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - rate}
              strokeWidth="2.7"
            />
            <circle className="beacon" cx="72" cy="62" r="33" fill={url('glow')} />
            <g className="hz-harbor">
              {[
                [305, 154],
                [246, 152],
                [209, 144],
                [162, 134],
                [118, 114],
                [84, 103],
                [71, 76],
              ].map(([x, y], i) => (
                <g
                  key={x}
                  transform={`translate(${x} ${y})`}
                  opacity={Math.max(0, Math.min(1, (lights ?? rate * 7) - i))}
                >
                  <circle fill={url('glow')} r="11" />
                  <circle fill="#ffdc88" r="2.6" stroke="var(--near)" strokeWidth=".75" />
                </g>
              ))}
            </g>
            <path stroke="var(--near)" d="M72 59V42" />
            <g transform="translate(72 42)">
              <path className="hz-flag" fill="var(--roof)" d="M0 0l16 5-16 4Z" />
            </g>
          </>
        )}
        {name === 'dunes' && (
          <>
            <path fill="var(--far)" d="M0 92Q48 67 129 112T320 109Q353 88 400 91V164H0Z" />
            <path fill="var(--mid)" d="M0 120Q99 126 201 104T400 126V156H0Z" />
            <path fill="var(--gold)" d="M400 122Q348 83 226 110Q309 103 400 151Z" />
            <path fill="var(--rock)" d="M0 101Q86 96 200 144T400 113V169H0Z" />
            <path fill={url('ground')} d="M0 133Q88 117 211 140T400 120V186H0Z" />
            <path
              fill="none"
              stroke="var(--light)"
              className="hz-sand"
              opacity=".52"
              d="M3 136q69-14 143-2m42 12q114 24 184-6M32 123q108-2 178-18"
            />
            <ellipse className="hz-shadow" cx="65" cy="128" rx="28" ry="2" fill="var(--rock)" opacity=".36" />
            <g transform="translate(135 140)">
              <g className="hz-oasis" style={{ transform: 'scale(' + rate + ')' }}>
                <path d="M-66 2Q-40-10-26-7T44-9Q91-7 71 1Q27 14-66 2" fill="#3689a5" />
                <path
                  d="M-51 2H-18M-15-3H12M13 3H50M-8 5H2"
                  stroke="#eefeff"
                  strokeLinecap="round"
                  className="sparkle"
                />
                <path
                  d="M22-7q-5-17 3-30l-1 30M24-37q-16-12-21 4 13-5 21-4-14 2-15 13 7-8 15-13-4-16-14-13 9 5 14 13 6-16 16-11-12 5-16 11 17-9 21 4-12-6-21-4 12 2 14 13-8-9-14-13"
                  fill="var(--near)"
                />
              </g>
            </g>
            <g transform="translate(66 127) rotate(-7)" fill="var(--near)">
              <path
                className="hz-palm"
                d="M0 0Q3-18 0-36Q7-17 4 0ZM0-36q-15-11-23 0 8-5 23 0-15-1-19 13 7-9 19-13-3-12-15-15 13-1 15 15 2-17 18-15-10 2-18 15 14-10 23 2-11-5-23-2 15 2 14 15-5-9-14-15"
              />
            </g>
          </>
        )}
        {name === 'bloom' && (
          <>
            <path fill="var(--far)" d="M0 99Q49 81 164 113T400 91V159H0Z" />
            <path fill="var(--mid)" d="M0 138Q112 89 204 120T400 110V168H0Z" />
            <path fill={url('ground')} d="M0 132Q171 171 254 132T400 143V186H0Z" />
            {flowers.map((x, i) => {
              const h = stemLength(i)
              const angle = stemAngle(i)
              const open = Math.max(0, Math.min(1, (lights ?? rate * 11) - (10 - i)))
              return (
                <g key={x} transform={`translate(${x} 160) rotate(${angle})`}>
                  <g
                    className="hz-stem"
                    style={{ animationDelay: -x * 0.018 + 's', animationDuration: 5 + (i % 3) * 0.8 + 's' }}
                  >
                    <path d={`M0 0Q-4 -28 0 -${h}`} stroke="var(--rock)" strokeWidth="1.7" fill="none" />
                    <path
                      fill="var(--rock)"
                      opacity=".75"
                      d="M-1-12q-15-1-17-17 15 2 17 17M-1-17q6-21 19-21-3 15-19 21"
                    />
                    <g transform={`translate(0 -${h})`}>
                      <g className="hz-petals" style={{ transform: `scale(${0.18 + open * 0.82})` }}>
                        {[0, 60, 120, 180, 240, 300].map((a) => (
                          <ellipse
                            key={a}
                            transform={`rotate(${a})`}
                            cy="-8"
                            rx="5.6"
                            ry="9"
                            fill={i % 2 ? 'var(--sail)' : 'var(--light)'}
                          />
                        ))}
                      </g>
                      <circle r="3.4" fill="var(--gold)" />
                    </g>
                  </g>
                </g>
              )
            })}
            <Passage kind="butterfly" />
            <Guest visitor={guest} rate={rate} />
          </>
        )}
        {name === 'orbit' && (
          <>
            {Array.from({ length: 43 }, (_, i) => (
              <circle
                className={i % 3 ? '' : 'hz-star'}
                style={i % 3 ? undefined : { animationDelay: -i * 0.27 + 's' }}
                key={i}
                cx={(i * 97) % 399}
                cy={((i * i * 7) % 119) + 6}
                r={0.55 + (i % 3) * 0.44}
                fill="var(--light)"
              />
            ))}
            <Passage kind="meteor" />
            <Guest visitor={guest} rate={rate} />
            <Constellation rate={rate} pulse={pulse} lights={lights} />
            <g transform="translate(135 106) rotate(-12)">
              <circle r="71" fill={url('glow')} />
              <circle r="31" fill={url('rock')} />
              <path fill="var(--mid)" d="M-19-24A31 31 0 0 1 18 25Q35-14-19-24Z" />
              <ellipse rx="59" ry="11" stroke="var(--gold)" strokeWidth="4" fill="none" />
              <ellipse rx="97" ry="45" stroke="var(--light)" strokeOpacity=".65" fill="none" />
              <ellipse
                className="hz-trail"
                rx="97"
                ry="45"
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - rate}
                stroke="var(--light)"
                strokeWidth="2"
                fill="none"
              />
              <g transform="scale(1 .186)">
                <g className="hz-satellite">
                  <g transform="translate(59 0) scale(1 5.36)">
                    <circle r="9" fill={url('glow')} />
                    <circle r="3.5" fill="var(--light)" />
                  </g>
                </g>
              </g>
              <g transform="scale(1 .464)">
                <g className="hz-orbit" style={{ transform: `rotate(${rate * 360}deg)` }}>
                  <g transform="translate(97 0)">
                    <g className="hz-orbit" style={{ transform: `rotate(${-rate * 360}deg)` }}>
                      <g transform="scale(1 2.155)">
                        <circle r="26" fill={url('glow')} />
                        <circle r="9" fill="var(--sail)" />
                        <circle cx="-2" cy="-2" r="6" fill="var(--gold)" />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
            <path fill={url('ground')} d="M0 167Q204 139 400 116V186H0Z" />
          </>
        )}
        {finale && <Finale land={name} glow={url('glow')} />}
        {!!pulse && !finale && name !== 'none' && (
          <g className="hz-response" key={pulse}>
            <AfterCheck land={name} rate={rate} glow={url('glow')} />
          </g>
        )}
      </svg>
    </div>
  )
}
