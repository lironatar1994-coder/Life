import { Check } from 'lucide-react'
import { looks } from '../model.ts'
import { useLife } from './common'
import { useTheme } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { colors, paletteNames, paperNames } from './themeColors'

export function useLookName() {
  const { palette, wallpaper } = useTheme()
  const found = Object.values(looks).find((l) => l.palette === palette && l.wallpaper === wallpaper)
  return {
    name: found?.title ?? 'שילוב אישי',
    detail: paletteNames[palette] + ' · ' + paperNames[wallpaper],
    whole: !!found,
  }
}
// The six looks, painted live. A tap changes the whole app at once.
export function LookGrid() {
  const { act, busy } = useLife()
  const { palette, wallpaper, dark, saving } = useTheme()
  return (
    <div className="nw-looks" role="group" aria-label="המראה שלי">
      {Object.entries(looks).map(([key, look]) => {
        const on = palette === look.palette && wallpaper === look.wallpaper
        return (
          <button
            key={key}
            type="button"
            aria-label={look.title}
            aria-pressed={on}
            disabled={busy || saving}
            onClick={() => act({ op: 'look', key })}
            style={colors(look.palette, dark)}
          >
            <span>
              {look.wallpaper === 'none' ? (
                <b aria-hidden="true">
                  אב
                  <InkStroke sample />
                </b>
              ) : (
                <HorizonScene rate={0.62} sample={look} lights={4} />
              )}
            </span>
            {look.title}
            {on && (
              <i>
                <Check size={14} strokeWidth={3} />
              </i>
            )}
          </button>
        )
      })}
    </div>
  )
}
