// Map the actual date to the illustration's keyframes. The device zone is
// enough for an Israel-wide approximation. No location request or network.
// NOAA fractional year, equation of time and sunset hour angle:
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
export function israelSun(date: Date) {
  const year = date.getUTCFullYear()
  const jan = Date.UTC(year, 0, 1)
  const day = Date.UTC(year, date.getUTCMonth(), date.getUTCDate())
  const a = (2 * Math.PI * (day - jan)) / (Date.UTC(year + 1, 0, 1) - jan)
  const { sin, cos, acos } = Math
  const rad = Math.PI / 180
  const lat = 32.08 * rad
  const east = 34.78
  const correction =
    229.18 *
    (0.000075 + 0.001868 * cos(a) - 0.032077 * sin(a) - 0.014615 * cos(2 * a) - 0.040849 * sin(2 * a))
  const decl =
    0.006918 -
    0.399912 * cos(a) +
    0.070257 * sin(a) -
    0.006758 * cos(2 * a) +
    0.000907 * sin(2 * a) -
    0.002697 * cos(3 * a) +
    0.00148 * sin(3 * a)
  const halfDay = acos((cos(90.833 * rad) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl))) / (15 * rad)
  // Hours UTC, so a DST change never moves the sun.
  const noon = (720 - 4 * east - correction) / 60
  return { sunrise: noon - halfDay, noon, sunset: noon + halfDay }
}

export function sceneHour(date: Date, zone: string) {
  if (!['Asia/Jerusalem', 'Asia/Tel_Aviv', 'Israel'].includes(zone))
    return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600
  const { sunrise, noon, sunset } = israelSun(date)
  const time = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  // The moon crosses midnight continuously. Finish twilight about 50 min
  // after sunset, and use a shorter golden hour than the daytime plateau.
  const keys = [
    [0, 3],
    [sunrise - 0.85, 4.5],
    [sunrise, 6.5],
    [sunrise + 1.75, 10],
    [noon, 13],
    [sunset - 1.35, 16],
    [sunset, 18.5],
    [sunset + 0.85, 20.5],
    [24, 27],
  ]
  const i = keys.findIndex(([at]) => at > time)
  const [start, from] = keys[i - 1]
  const [end, to] = keys[i]
  return (from + ((time - start) * (to - from)) / (end - start)) % 24
}

export function localSceneHour() {
  return sceneHour(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)
}

const hues = ['air', 'mist', 'sea', 'shallows', 'far', 'mid', 'rock', 'near', 'gold', 'sun'] as const
const skies = {
  dawn: [
    '#cee9f9',
    '#fff3dc',
    '#a9d7e6',
    '#d2ecf2',
    '#bbcbdb',
    '#7ca8c0',
    '#437897',
    '#18435c',
    '#ffd199',
    '#fff9dc',
  ],
  day: [
    '#afe2fc',
    '#e7f7ff',
    '#85d1e7',
    '#d2ecf2',
    '#bbcbdb',
    '#65a3c4',
    '#347b9e',
    '#18435c',
    '#ffe9a4',
    '#fff7cf',
  ],
  dusk: [
    '#dddff8',
    '#ffddbe',
    '#e5b8af',
    '#ffe4d5',
    '#cdb8be',
    '#9c96b5',
    '#61668b',
    '#333c60',
    '#ffb067',
    '#fff1c6',
  ],
  night: [
    '#112548',
    '#345886',
    '#315879',
    '#1a334d',
    '#395475',
    '#305273',
    '#1f4261',
    '#0d263c',
    '#e4b786',
    '#fff3d5',
  ],
}
const darkSkies = {
  dawn: ['#23395c', '#c88c73', '#849eb6', '#334764', '#a8939b', '#777b91', ...skies.dawn.slice(6)],
  day: ['#204670', '#729fbc', '#38698e', '#223a57', '#93a8bb', '#6087a5', ...skies.day.slice(6)],
  dusk: [
    '#2c3057',
    '#985b68',
    '#a26d70',
    '#523c53',
    '#655978',
    '#4d4969',
    '#302d50',
    '#1b1f37',
    '#ffae88',
    '#fff1c6',
  ],
  night: ['#101f38', ...skies.night.slice(1)],
}

// Time, palette, night lights, valley mist and horizontal/vertical sun offset.
const stops = [
  [0, 'night', 1, 0.08, 0, -22],
  [4.5, 'night', 1, 0.15, -29, -4],
  [6.5, 'dawn', 0, 0.46, -16, 14],
  [10, 'day', 0, 0.05, 0, -8],
  [13, 'day', 0, 0, 21, -23],
  [16, 'day', 0, 0, 38, -8],
  [18.5, 'dusk', 0.12, 0.08, 48, 15],
  [20.5, 'night', 1, 0.1, 35, -2],
  [24, 'night', 1, 0.08, 0, -22],
] as const

const luminousSkies = {
  ...skies,
  dawn: [
    '#415995',
    '#ffb8a4',
    '#c4a4ba',
    '#605b87',
    '#edb6ab',
    '#90788e',
    '#515379',
    '#232947',
    '#ffdc98',
    '#fff1c2',
  ],
  dusk: [
    '#182b5c',
    '#dfa09a',
    '#a58196',
    '#625d85',
    '#9a849e',
    '#6c678a',
    '#3a416d',
    '#182747',
    '#ffd494',
    '#ffe9ac',
  ],
  night: [
    '#091b3c',
    '#285384',
    '#29547c',
    '#162f50',
    '#416687',
    '#315475',
    '#173958',
    '#0a203c',
    '#efc396',
    '#fff1cc',
  ],
}
export function skyAt(hour: number, dark: boolean, place?: Place | 'none', rich = false) {
  const n = stops.findIndex(([h]) => h > hour % 24)
  const from = stops[n - 1],
    to = stops[n]
  const t = ((hour % 24) - from[0]) / (to[0] - from[0])
  const blend = t * t * (3 - 2 * t)
  const mix = (i: 2 | 3 | 4 | 5) => from[i] + blend * (to[i] - from[i])
  const palette = dark ? darkSkies : rich ? luminousSkies : skies
  const colors = Object.fromEntries(
    hues.map((key, i) => {
      const a = palette[from[1]][i],
        b = palette[to[1]][i]
      return [
        '--' + key,
        a === b ? a : 'color-mix(in srgb, ' + b + ' ' + (100 * blend).toFixed(3) + '%, ' + a + ')',
      ]
    }),
  )
  // Even in morning light the stars need a deep sky. Keep sand and foliage
  // warm when the shared daylight palette would otherwise tint them blue.
  function tint(key: string, color: string, amount: number) {
    colors[key] = 'color-mix(in srgb, ' + color + ' ' + amount + '%, ' + colors[key] + ')'
  }
  if (place === 'orbit') {
    tint('--air', '#142650', 74)
    tint('--mist', '#243666', 76)
    tint('--rock', '#142344', 78)
    tint('--mid', '#536a99', 56)
  } else if (place === 'dunes') {
    const light = 1 - mix(2) * 0.72
    tint('--mid', '#e7a35f', 60 * light)
    tint('--rock', '#a2513c', 65 * light)
    tint('--far', '#edc698', 61 * light)
  } else if (place === 'bloom') {
    tint('--mid', '#8caa96', 57 - mix(2) * 42)
    tint('--rock', '#356858', 70 - mix(2) * 46)
  }
  return { colors, stars: mix(2), mist: mix(3), x: mix(4), y: mix(5) }
}

export const visits = {
  sea: ['dolphin', 'gull'],
  peaks: ['balloon'],
  dunes: ['balloon'],
  bloom: ['petal'],
  orbit: ['shower'],
} as const
export type Place = keyof typeof visits
export type Visitor = (typeof visits)[Place][number]

// A daily visitor can return on a different day. The same dolphin, for
// example, can only return once the other coastal visitor has had its turn.
export function nextVisit(place: Place, last: string | null, now: number, draw: number) {
  const [until, seen] = (last || '').split(':')
  if (Number(until) > now) return null
  const options = visits[place]
  const index = options.length > 1 && seen ? (seen === options[0] ? 1 : 0) : Math.floor(draw * options.length)
  const guest = options[index]
  const wait = guest === 'petal' ? 8 : guest === 'balloon' ? 48 : 24
  return { guest, record: String(now + wait * 3600000) + ':' + guest }
}
