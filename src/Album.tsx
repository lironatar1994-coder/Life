import { useId, useMemo, type CSSProperties } from 'react'
import { CalendarDays, LayoutGrid } from 'lucide-react'
import { dateOf, glowOn, shortDays, type Activity, type Preferences } from '../model.ts'
import { useTheme } from './Appearance'
import { fullDate, tinted, useLife } from './common'
import { activeDays, completions, fullDay } from './proud'
import { localSceneHour, skyAt, type Place } from './sceneTime'

export const albumReady = (p?: Preferences) =>
  glowOn(p) && !p?.classicView && !p?.monthTimes && !p?.plainCalendar && !p?.plainStats && !p?.hideDayProgress

export function AlbumSwitch() {
  const { user, act } = useLife()
  const album = !!user.prefs?.monthAlbum
  return (
    <div className="album-switch" role="group" aria-label="תצוגת החודש">
      {([false, true] as const).map((val) => (
        <button
          key={String(val)}
          aria-pressed={val === album}
          onClick={() => val !== album && act({ op: 'pref', key: 'monthAlbum', val })}
        >
          <span>
            {val ? (
              <LayoutGrid size={16} aria-hidden="true" />
            ) : (
              <CalendarDays size={16} aria-hidden="true" />
            )}
            {val ? 'אלבום' : 'לוח'}
          </span>
        </button>
      ))}
    </div>
  )
}

// Two moods for every landscape, picked by its light. Deep enough for the day's own lights to lead.
type Tones = [top: string, low: string, far: string, mid: string, near: string, orb: string]
const tones: Record<Place, { day: Tones; night: Tones }> = {
  sea: {
    day: ['#8fccf2', '#ffeccb', '#86abc4', '#3f8fb6', '#1b526f', '#fff7d0'],
    night: ['#152e59', '#6f8fb8', '#3c5c82', '#28527a', '#0f2b45', '#ffe9bf'],
  },
  peaks: {
    day: ['#b9c4f6', '#ffdcc6', '#a59fca', '#7a72aa', '#474478', '#fff3cf'],
    night: ['#33285c', '#cf8e97', '#6c598c', '#4b3e70', '#272043', '#ffe3b4'],
  },
  dunes: {
    day: ['#ffdca6', '#ffc58f', '#eeb06e', '#d6864f', '#99523a', '#fff4cb'],
    night: ['#3f2c4d', '#e5935f', '#a65f4c', '#7b423f', '#472831', '#ffe2ac'],
  },
  bloom: {
    day: ['#bfe3fa', '#ffe6dc', '#a4c8af', '#6fa186', '#3a705f', '#fff6cf'],
    night: ['#2d325b', '#bd798f', '#52707a', '#33565b', '#1c383e', '#ffe3bd'],
  },
  orbit: {
    day: ['#1b2a5c', '#6272b8', '#7d8bd0', '#33447f', '#1d2a57', '#f6c79d'],
    night: ['#0c1433', '#3d4d8c', '#6b79bd', '#25326a', '#141d42', '#f1bd90'],
  },
}

// The land in a few strokes. It is drawn once and every day points at it.
function Land({ place, tone, id }: { place: Place; tone: Tones; id: string }) {
  const [top, low, far, mid, near, orb] = tone
  return (
    <svg className="album-land" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient id={id + 'ground'} x2="0" y2="1">
          <stop stopColor={mid} />
          <stop offset="1" stopColor={near} />
        </linearGradient>
        <symbol id={id} viewBox="0 0 48 40" preserveAspectRatio="none">
          <path fill={`url(#${id}sky)`} d="M0 0H48V26H0Z" />
          {place === 'sea' && (
            <>
              <circle cx="15" cy="9" r="3.4" fill={orb} />
              <path fill={far} d="M0 17 8 15 16 18 27 16 38 13 48 15V22H0Z" />
              <path fill={`url(#${id}ground)`} d="M0 20H48V40H0Z" />
              <path fill={near} d="M0 16 6 18 13 21 0 24Z" />
              <path fill="#fff4e4" d="M4 10h3l1 8H3Z" />
              <path fill="#d9694a" d="M3 10 5.5 7 8 10Z" />
              <path fill={orb} opacity=".5" d="M11 23h9M14 25.5h8" stroke={orb} strokeWidth=".8" />
            </>
          )}
          {place === 'peaks' && (
            <>
              <circle cx="36" cy="8" r="3.2" fill={orb} />
              <path fill={far} d="M0 20 9 9 17 17 26 8 38 18 48 12V28H0Z" />
              <path
                fill="#fff"
                opacity=".85"
                d="M9 9 6.3 12.3 8.5 11.8 10 13 12 12ZM26 8 23 11.6 25.6 11 27.5 12.6 30 11.4Z"
              />
              <path fill={`url(#${id}ground)`} d="M0 24Q12 18 25 23T48 20V40H0Z" />
              <path fill={near} d="M3 25l2-6 2 6ZM41 23l2.2-7 2.2 7ZM37 24l1.6-5 1.6 5Z" />
            </>
          )}
          {place === 'dunes' && (
            <>
              <circle cx="15" cy="12" r="4.6" fill={orb} />
              <path fill={far} d="M0 19Q12 12 26 18T48 14V28H0Z" />
              <path fill={`url(#${id}ground)`} d="M0 24Q18 24 28 19T48 22V40H0Z" />
              <path
                fill="none"
                stroke={near}
                strokeWidth="1.2"
                strokeLinecap="round"
                d="M41 23q.8-4 0-8m0 0q-3-2-4.5 1m4.5-1q-1-3-3.5-2.5m3.5 2.5q1.5-3 4-2m-4 2q3-1 4.5 1.5"
              />
            </>
          )}
          {place === 'bloom' && (
            <>
              <circle cx="34" cy="8" r="3.3" fill={orb} />
              <path fill={far} d="M0 17Q12 12 24 17T48 14V28H0Z" />
              <path fill={`url(#${id}ground)`} d="M0 21Q16 26 30 21T48 22V40H0Z" />
              <g fill="#e88fa4">
                <circle cx="7" cy="17" r="2.3" />
                <circle cx="12" cy="20" r="1.7" />
                <circle cx="42" cy="18" r="2" />
              </g>
              <path stroke={near} strokeWidth=".9" d="M7 19v6M12 21v4M42 20v5" />
            </>
          )}
          {place === 'orbit' && (
            <>
              <path
                stroke="#fff"
                strokeWidth="1"
                strokeLinecap="round"
                d="M5 5h.01M12 12h.01M20 4h.01M29 9h.01M44 5h.01M39 16h.01M24 15h.01"
              />
              <circle cx="35" cy="11" r="5" fill={orb} />
              <ellipse
                cx="35"
                cy="11"
                rx="9"
                ry="2.2"
                fill="none"
                stroke="#ffe8cc"
                strokeWidth="1"
                transform="rotate(-14 35 11)"
              />
              <path fill={`url(#${id}ground)`} d="M0 25Q24 17 48 23V40H0Z" />
            </>
          )}
        </symbol>
      </defs>
    </svg>
  )
}

// The day's lights in soft rows, the first ones nearest. Every completion has its own.
export function lightSpots(n: number) {
  const rows = n <= 5 ? 1 : n <= 10 ? 2 : 3
  const per = Math.ceil(n / rows)
  const r = n <= 3 ? 3.7 : n <= 5 ? 3.2 : n <= 10 ? 2.8 : 2.2
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / per),
      here = Math.min(per, n - row * per),
      step = Math.min(9.4, 40 / per)
    return {
      x: 24 + (i - row * per - (here - 1) / 2) * step + (rows > 1 ? (row % 2 ? 1.2 : -1.2) : 0),
      y: (rows === 1 ? 30.5 : rows === 2 ? 33.6 - row * 7.4 : 34.8 - row * 5.6) + Math.sin(i * 1.7) * 1.1,
      r,
    }
  })
}

// The month as an album: every active day is a small picture lit by what was done on it.
export function Album({
  days,
  chosen,
  pick,
}: {
  days: string[]
  chosen: string
  pick: (day: string) => void
}) {
  const { user, stats, today, setDate } = useLife()
  const { wallpaper, intensity, lighting, dark } = useTheme()
  const id = 'land' + useId()
  const place = wallpaper !== 'none' && intensity > 0 ? wallpaper : undefined
  const late = lighting === 'auto' ? skyAt(localSceneHour(), dark).stars > 0.45 : lighting === 'night' || lighting === 'sunset' // prettier-ignore
  const cells = useMemo(
    () =>
      days.map((day) => {
        const past = day <= today
        const done = past ? user.activities.filter((a) => stats.entry(a.id, day).done) : []
        // A day of measured time alone was an active day as well.
        const started =
          past && !done.length ? user.activities.filter((a) => stats.time(a.id, day) >= 60000) : []
        return { day, done, started, full: done.length > 0 && fullDay(user, stats, day, today) }
      }),
    [user.revision, days.join(), today],
  )
  const active = cells.filter((c) => c.done.length || c.started.length).length
  const total = cells.reduce((n, c) => n + c.done.length, 0)
  const month = dateOf(days[0]).toLocaleDateString('he-IL', { month: 'long' })
  return (
    <div className="album-view">
      {active > 0 && (
        <p className="album-line">
          <b>{user.prefs?.fewNumbers ? 'הימים הפעילים של ' + month : activeDays(active) + ' ב' + month}</b>
          {total > 0 && !user.prefs?.fewNumbers && <> · {completions(total)}</>}
        </p>
      )}
      {place && <Land place={place} id={id} tone={tones[place][dark || late ? 'night' : 'day']} />}
      <div className="album">
        {shortDays.map((name) => (
          <b key={name} aria-hidden="true">
            {name}
          </b>
        ))}
        {cells.map(({ day, done, started, full }, i) => {
          const lit: Activity[] = done.length ? done : started
          return (
            <button
              key={day}
              aria-label={
                fullDate(day) +
                (done.length ? ' · ' + completions(done.length) : '') +
                (full ? ' · יום מלא' : '')
              }
              aria-pressed={day === chosen}
              data-active={lit.length > 0 || undefined}
              data-full={full || undefined}
              data-now={day === today || undefined}
              data-later={day > today || undefined}
              style={i ? undefined : { gridColumnStart: dateOf(day).getDay() + 1 }}
              onClick={() => (day <= today ? pick(day) : setDate(day, 'day'))}
            >
              {lit.length > 0 && (
                <svg viewBox="0 0 48 40" aria-hidden="true" data-plain={!place || undefined}>
                  {place && <use href={'#' + id} width="48" height="40" />}
                  {lightSpots(Math.min(15, lit.length)).map((s, n) => {
                    const { style, ...tint } = tinted(lit[n])
                    return (
                      <circle
                        key={lit[n].id}
                        cx={s.x}
                        cy={place ? s.y : s.y - 10}
                        r={place ? s.r : s.r * 1.2}
                        data-started={!done.length || undefined}
                        {...tint}
                        style={style as CSSProperties}
                      />
                    )
                  })}
                </svg>
              )}
              <strong>{i + 1}</strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
