import { newPalettes, type Preferences } from '../model.ts'
import type { CSSProperties } from 'react'

export type Palette = NonNullable<Preferences['palette']>
export type Wallpaper = NonNullable<Preferences['wallpaper']>
export const paletteNames: Record<Palette, string> = {
  clementine: 'פחם וקלמנטינה',
  marine: 'ים ושמיים',
  berry: 'שזיף ופטל',
  mono: 'שחור ולבן',
  indigo: 'אינדיגו מאוזן',
  clay: 'חמרה',
  ink: 'כחול דיו',
  classic: 'מקורי',
  blue: 'כחול עמוק',
  violet: 'סגול',
  peach: 'אפרסק',
  sky: 'תכלת',
  graphite: 'גרפיט',
}
export const paperNames: Record<Wallpaper, string> = {
  none: 'ללא טפט',
  dunes: 'זריחה',
  sea: 'גלים',
  peaks: 'פסגות',
  bloom: 'פריחה',
  orbit: 'מסלולים',
}
export const themeTitle = 'מראה וערכות נושא'
export const waterSearch = ['גלים חיים', 'טפט חי', 'טפט מונפש', 'ים בתנועה']
export const themeSearch = [
  ...waterSearch,
  'צבע מוביל',
  'טפט',
  'טפטים',
  'רקע',
  'עוצמה',
  'צבעים',
  'מצב כהה',
  'בהיר',
  'אוטומטי',
  ...Object.values(paletteNames),
  ...Object.values(paperNames),
].join(' ')

// Paper, ink, secondary text, action, emphasis, wash, check, check background, week, curve.
type Swatches = [string, string, string, string, string, string, string, string, string, string]
const themes: Record<(typeof newPalettes)[number], [Swatches, Swatches]> = {
  clementine: [
    [
      '#FCFBF8',
      '#242423',
      '#64625F',
      '#E8531C',
      '#A4360B',
      '#FFE7D9',
      '#55544F',
      '#ECEBE6',
      '#F2F1ED',
      '#737570',
    ],
    [
      '#191918',
      '#F5F3EE',
      '#B8B7B2',
      '#FF8B58',
      '#FFAB80',
      '#472B1D',
      '#CCCBC3',
      '#383936',
      '#272826',
      '#A3A49D',
    ],
  ],
  marine: [
    [
      '#FCFDFF',
      '#132943',
      '#53657B',
      '#0677C4',
      '#045996',
      '#DDEFFF',
      '#435E78',
      '#E4ECF4',
      '#EDF4FA',
      '#5B7895',
    ],
    [
      '#111B2A',
      '#E8F5FF',
      '#B0C2D7',
      '#65BEFF',
      '#93D1FF',
      '#193C59',
      '#B7D4EB',
      '#263B50',
      '#1A2B40',
      '#8EAFCE',
    ],
  ],
  berry: [
    [
      '#FFFAFB',
      '#341F35',
      '#6D5B6B',
      '#C32666',
      '#9C1D51',
      '#FCE2EE',
      '#73566D',
      '#F1E3ED',
      '#F6EDF4',
      '#906A86',
    ],
    [
      '#211A24',
      '#FFF2FA',
      '#D6BDD0',
      '#FF89AE',
      '#FFABCA',
      '#522639',
      '#EAC5DA',
      '#463344',
      '#322532',
      '#B696AF',
    ],
  ],
  mono: [
    [
      '#FFFFFF',
      '#191919',
      '#606060',
      '#242424',
      '#222222',
      '#EDEDED',
      '#505050',
      '#E7E7E7',
      '#F4F4F4',
      '#707070',
    ],
    [
      '#151515',
      '#F2F2F2',
      '#BABABA',
      '#ECECEC',
      '#FFFFFF',
      '#404040',
      '#CBCBCB',
      '#383838',
      '#242424',
      '#A3A3A3',
    ],
  ],
  indigo: [
    [
      '#FFFFFF',
      '#19213D',
      '#606B80',
      '#4756D9',
      '#3747C6',
      '#EEF1FF',
      '#465E96',
      '#E7EDF7',
      '#F5F6FD',
      '#7783BE',
    ],
    [
      '#161B2B',
      '#F1F3FC',
      '#ADB9CD',
      '#A3B2FF',
      '#B5C2FF',
      '#292F4A',
      '#C3D0FF',
      '#354164',
      '#20283E',
      '#8F9DD9',
    ],
  ],
  clay: [
    [
      '#FFFCF8',
      '#372420',
      '#726159',
      '#A3442A',
      '#963C25',
      '#FCEBE2',
      '#755349',
      '#F2E5DD',
      '#FCF3ED',
      '#AF634B',
    ],
    [
      '#211B1B',
      '#FFF3ED',
      '#CFB9B0',
      '#FFA485',
      '#FFB89D',
      '#452B24',
      '#FFCCBC',
      '#55382E',
      '#322321',
      '#D89178',
    ],
  ],
  ink: [
    [
      '#FAFBFD',
      '#142640',
      '#566880',
      '#205ABE',
      '#1D559F',
      '#E7F0FF',
      '#2C5B92',
      '#DFEAF7',
      '#F0F4FA',
      '#5680BD',
    ],
    [
      '#101D2F',
      '#EFF6FF',
      '#A9BDD3',
      '#87BBFF',
      '#ADD1FF',
      '#213957',
      '#ACD3FF',
      '#244265',
      '#172B43',
      '#74A9E6',
    ],
  ],
}
const originals = {
  classic: ['#4756D9', '#9AAFFF'],
  blue: ['#2545A8', '#A1BBFF'],
  violet: ['#7542B8', '#CEA7FF'],
  peach: ['#AA4520', '#FFB492'],
  sky: ['#06739B', '#83D9FF'],
  graphite: ['#425069', '#CED9ED'],
}
export function isNew(id: Palette): id is (typeof newPalettes)[number] {
  return Object.hasOwn(themes, id)
}
export function swatch(id: Palette, dark = false) {
  const index = dark ? 1 : 0
  if (isNew(id)) {
    const [paper, title, sub, accent, deep, wash, done, disk, chart, path] = themes[id][index]
    return { paper, title, sub, accent, deep, wash, done, disk, chart, path }
  }
  const accent = originals[id][index]
  const paper = dark ? '#192237' : '#ffffff'
  const mix = (v: number) => `color-mix(in srgb, ${accent} ${v}%, ${paper})`
  return {
    paper,
    title: dark ? '#edf1fc' : '#19213d',
    sub: dark ? '#b4c0d8' : '#646c84',
    accent,
    deep: accent,
    wash: mix(9),
    done: accent,
    disk: mix(16),
    chart: mix(6),
    path: accent,
  }
}
export function colors(id: Palette, dark: boolean): CSSProperties {
  const c = swatch(id, dark)
  return {
    '--tone-paper': c.paper,
    '--tone-title': c.title,
    '--tone-sub': c.sub,
    '--tone-action': c.accent,
    '--tone-emphasis': c.deep,
    '--tone-wash': c.wash,
    '--tone-done': c.done,
    '--tone-disk': c.disk,
    '--tone-chart': c.chart,
    '--tone-path': c.path,
    '--tone-button': dark ? c.accent : c.deep,
    '--tone-on-white': dark ? swatch(id, false).deep : c.deep,
    '--tone-ink': isNew(id) && newPalettes.indexOf(id) < 4 ? c.title : c.accent,
    '--tone-on': dark ? c.paper : '#fff',
  } as CSSProperties
}
