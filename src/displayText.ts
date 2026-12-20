import { optionValues, type Account, type Preferences } from '../model.ts'
import { greeting } from './horizon.ts'

export const sections = { today: 'היום', week: 'טבלה', journal: 'יומן', stats: 'נתונים' }
export const displayLabels = {
  typeface: 'סגנון הכתב',
  font: 'גודל טקסט',
  headline: 'כותרת היום',
  lighting: 'תאורה בנוף',
  sceneMotion: 'תנועה עדינה בנוף',
  sceneMode: 'תנועה במראות',
}

// The quick picker, full settings and search all follow the model's option order.
const labels = {
  sceneMode: { quiet: 'שקט', live: 'חי', dynamic: 'דינמי' },
  typeface: { signature: 'אופק', heebo: 'היבו', rubik: 'רוביק', frank: 'פרנק ריהל' },
  font: { normal: 'רגיל', large: 'גדול', larger: 'גדול מאוד' },
  headline: { personal: 'ברכה אישית', today: sections.today, weekday: 'יום בשבוע', custom: 'כותרת שלי' },
  lighting: { auto: 'לפי השעה', morning: 'בוקר', day: 'יום', sunset: 'שקיעה', night: 'לילה' },
}
export const displayOptions = {
  sceneMode: optionValues.sceneMode.map((id) => labels.sceneMode[id]),
  typeface: optionValues.typeface.map((id) => labels.typeface[id]),
  font: optionValues.font.map((id) => labels.font[id]),
  headline: optionValues.headline.map((id) => labels.headline[id]),
  lighting: optionValues.lighting.map((id) => labels.lighting[id]),
}

export function titleChoice(p?: Preferences) {
  if (p?.hideHello || p?.showGreeting === false) return 'today'
  return p?.headline === 'today' ? 'personal' : (p?.headline ?? 'personal')
}

export function todayTitle(
  { prefs, username, name }: Pick<Account, 'prefs' | 'username' | 'name'>,
  date: Date,
  finished: boolean,
) {
  const choice = titleChoice(prefs)
  if (choice === 'custom' && prefs?.headlineText) return prefs.headlineText
  if (choice === 'weekday') return date.toLocaleDateString('he-IL', { weekday: 'long' })
  if (choice === 'today') return sections.today
  if (finished && !prefs?.hideDayProgress) return 'סיימת להיום'
  return greeting(username ? name : '')
}
