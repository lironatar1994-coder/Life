import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Sun, Moon, Monitor } from 'lucide-react'
import { useLife } from './common'
import { visualClasses } from './Preferences'
import { colors, isNew, swatch } from './themeColors'
import { WallpaperArt } from './Wallpaper'
import { horizonOn, colorSchemes, type Preferences } from '../model.ts'

const query = matchMedia('(prefers-color-scheme: dark)')
const themeKey = 'ketzev-theme'
function fallback() {
  const saved = localStorage.getItem(themeKey)
  return colorSchemes.find((s) => s === saved) ?? 'light'
}
type Look = Required<
  Pick<
    Preferences,
    'palette' | 'scheme' | 'wallpaper' | 'intensity' | 'liveWaves' | 'lighting' | 'sceneMotion' | 'wallBottom'
  >
>
type Change = { [K in keyof Look]: { key: K; val: Look[K] } }[keyof Look]
type Write = Change & { screen: string }
type ThemeState = Look & { dark: boolean; saving: boolean; choose: (value: Change) => void }
const ThemeContext = createContext<ThemeState | null>(null)
export const useTheme = () => useContext(ThemeContext)!
export function currentScreen() {
  return matchMedia('(max-width:700px)').matches ? 'phone' : 'desktop'
}

// Keep the old local mode as the fallback until an account explicitly picks a mode.
function showMode(dark: boolean, background: string) {
  document.documentElement.classList.toggle('night', dark)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', background)
}
function initialMode() {
  const scheme = fallback()
  const dark = scheme === 'dark' || (scheme === 'system' && query.matches)
  showMode(dark, dark ? '#101625' : '#f6f8fd')
}
initialMode()

export function Appearance({ children, className }: { children: ReactNode; className: string }) {
  const { user, act, busy } = useLife()
  const [system, setSystem] = useState(query.matches)
  const [legacy, setLegacy] = useState(fallback)
  const [queue, enqueue] = useState<Write[]>([])
  const writing = useRef(false)
  useEffect(() => {
    const media = () => setSystem(query.matches)
    const storage = (e: StorageEvent) => {
      if (e.key === themeKey) setLegacy(fallback())
    }
    query.addEventListener('change', media)
    window.addEventListener('storage', storage)
    return () => {
      query.removeEventListener('change', media)
      window.removeEventListener('storage', storage)
    }
  }, [])

  // Coalesce rapid slider and gallery choices. The last value stays visible while
  // the server acknowledges earlier writes, even after closing the settings sheet.
  const screen = currentScreen()
  const choose = (change: Change) =>
    enqueue((list) => [
      ...list.filter((w) => w.key !== change.key || w.screen !== screen),
      { ...change, screen },
    ])
  useEffect(() => {
    const head = queue[0]
    if (!head || busy || writing.current) return
    function write() {
      writing.current = true
      void act({ op: 'pref', ...head }).finally(() => {
        writing.current = false
        enqueue((list) => list.filter((item) => item !== head))
      })
    }
    if (head.key !== 'intensity') return write()
    // The slider previews every frame but only sends the settled value.
    const timer = window.setTimeout(write, 170)
    return () => window.clearTimeout(timer)
  }, [queue, act, busy])
  const p = user.prefs
  const look: Look = {
    palette: p?.palette ?? 'classic',
    scheme: p?.scheme ?? legacy,
    wallpaper: p?.wallpaper ?? 'none',
    intensity: p?.intensity ?? 55,
    liveWaves: p?.liveWaves ?? false,
    lighting: p?.lighting ?? 'auto',
    sceneMotion: !!p?.sceneMotion,
    wallBottom: !!p?.wallBottom,
  }
  for (const w of queue) if (!p?.separate || w.screen === screen) Object.assign(look, { [w.key]: w.val })
  const { palette, scheme, wallpaper, intensity } = look
  const dark = scheme === 'dark' || (scheme === 'system' && system)
  useLayoutEffect(() => {
    showMode(dark, swatch(palette, dark).paper)
    return initialMode
  }, [dark, palette])
  return (
    <ThemeContext.Provider value={{ ...look, dark, choose, saving: queue.length > 0 }}>
      <div
        className={
          'appearance ' +
          visualClasses({ ...p, palette }) +
          ' ' +
          className +
          (isNew(palette) ? ' custom-theme' : '') +
          (horizonOn(p) ? ' hz' : '') +
          (wallpaper !== 'none' ? ' paper-on' : '')
        }
        style={colors(palette, dark)}
      >
        {wallpaper !== 'none' && (!horizonOn(p) || look.wallBottom || p?.showLandscape) && (
          <div className="page-wall" aria-hidden="true">
            <WallpaperArt key={wallpaper} name={wallpaper} intensity={intensity} live={look.liveWaves} />
          </div>
        )}
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export function ModePicker() {
  const { scheme, choose } = useTheme()
  return (
    <div className="segments tone-mode" role="group" aria-label="מצב תצוגה">
      {colorSchemes.map((id, i) => {
        const Icon = [Sun, Moon, Monitor][i]
        return (
          <button
            key={id}
            type="button"
            aria-pressed={scheme === id}
            onClick={() => {
              if (scheme !== id) choose({ key: 'scheme', val: id })
            }}
          >
            <Icon size={16} />
            {['בהיר', 'כהה', 'אוטומטי'][i]}
          </button>
        )
      })}
    </div>
  )
}
