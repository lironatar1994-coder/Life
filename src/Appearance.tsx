import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { Sun, Moon, Monitor } from 'lucide-react'
import { Context, useLife } from './common'
import { visualClasses } from './Preferences'
import { colors, isNew, swatch } from './themeColors'
import { WallpaperArt } from './Wallpaper'
import {
  horizonOn,
  sceneMotionOn,
  sceneModeFor,
  setSceneMotion,
  colorSchemes,
  defaultLook,
  optionValues,
  type Preferences,
} from '../model.ts'

const query = matchMedia('(prefers-color-scheme: dark)')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
// Account preferences now own the scheme, including per-device overrides.
try {
  localStorage.removeItem('ketzev-theme')
} catch {
  /* Storage may be disabled. */
}
type Look = Required<
  Pick<
    Preferences,
    | 'palette'
    | 'scheme'
    | 'wallpaper'
    | 'intensity'
    | 'liveWaves'
    | 'lighting'
    | 'sceneMode'
    | 'sceneMotion'
    | 'wallBottom'
  >
>
type Change = { [K in keyof Look]: { key: K; val: Look[K] } }[keyof Look]
type Write = Change & { screen: string }
type ThemeState = Look & { reduced: boolean; dark: boolean; saving: boolean; choose: (value: Change) => void }
const ThemeContext = createContext<ThemeState | null>(null)
export const useTheme = () => useContext(ThemeContext)!
export function currentScreen() {
  return matchMedia('(max-width:700px)').matches ? 'phone' : 'desktop'
}

function showMode(dark: boolean, background: string) {
  document.documentElement.classList.toggle('night', dark)
  document.documentElement.style.background = ''
  document.documentElement.style.colorScheme = ''
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', background)
}
// Only the look is remembered on the device, for the moment before the account loads.
const lookKey = 'life-look'
type SavedLook = Pick<Look, 'palette' | 'scheme' | 'wallpaper' | 'lighting'>
export function savedLook() {
  const first: SavedLook = { ...defaultLook, lighting: 'auto' }
  try {
    const saved: Partial<SavedLook> = JSON.parse(localStorage.getItem(lookKey) || '{}')
    if (optionValues.palette.some((p) => p === saved.palette)) Object.assign(first, saved)
  } catch {
    /* Storage may be disabled. */
  }
  return { ...first, dark: first.scheme === 'dark' || (first.scheme === 'system' && query.matches) }
}
function initialMode() {
  const { palette, dark } = savedLook()
  showMode(dark, swatch(palette, dark).paper)
}
initialMode()

export function Appearance({ children, className }: { children: ReactNode; className: string }) {
  const { user, act, busy } = useLife()
  const [system, setSystem] = useState(query.matches)
  const [reduce, setReduce] = useState(reducedMotion.matches)
  const [queue, enqueue] = useState<Write[]>([])
  const writing = useRef(false)
  useEffect(() => {
    const media = () => setSystem(query.matches)
    const motion = () => setReduce(reducedMotion.matches)
    query.addEventListener('change', media)
    reducedMotion.addEventListener('change', motion)
    return () => {
      query.removeEventListener('change', media)
      reducedMotion.removeEventListener('change', motion)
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
  const reduced = reduce || p?.motion === 'reduce'
  const look: Look = {
    palette: p?.palette ?? 'classic',
    scheme: p?.scheme ?? 'light',
    wallpaper: p?.wallpaper ?? 'none',
    intensity: p?.intensity ?? 55,
    liveWaves: p?.liveWaves ?? false,
    lighting: p?.lighting ?? 'auto',
    sceneMode: p?.sceneMode ?? 'live',
    sceneMotion: sceneMotionOn(p),
    wallBottom: !!p?.wallBottom,
  }
  for (const w of queue) {
    if (p?.separate && w.screen !== screen) continue
    if (w.key === 'sceneMotion' || w.key === 'sceneMode') setSceneMotion(look, w.key, w.val)
    else Object.assign(look, { [w.key]: w.val })
  }
  const sceneMode = sceneModeFor(look)
  const { palette, scheme, wallpaper, intensity } = look
  const dark = scheme === 'dark' || (scheme === 'system' && system)
  useLayoutEffect(() => {
    showMode(dark, swatch(palette, dark).paper)
    return initialMode
  }, [dark, palette])
  const { lighting } = look
  useEffect(() => {
    const paper = [swatch(palette).paper, swatch(palette, true).paper]
    try {
      localStorage.setItem(lookKey, JSON.stringify({ palette, scheme, wallpaper, lighting, paper }))
    } catch {
      /* The next visit simply starts in the light look. */
    }
  }, [palette, scheme, wallpaper, lighting])
  return (
    <ThemeContext.Provider value={{ ...look, sceneMode, reduced, dark, choose, saving: queue.length > 0 }}>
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
        data-face={p?.typeface || 'signature'}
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

// Lets the artwork be shown where there is no account yet.
export function QuietTheme({ children }: { children: ReactNode }) {
  const look = savedLook()
  const life = { user: { uid: 'door', prefs: { horizon: true } } } as unknown as ComponentProps<
    typeof Context.Provider
  >['value']
  return (
    <Context.Provider value={life}>
      <ThemeContext.Provider
        value={{
          ...look,
          intensity: 55,
          liveWaves: false,
          wallBottom: false,
          sceneMode: 'live',
          sceneMotion: true,
          reduced: reducedMotion.matches,
          saving: false,
          choose: () => {},
        }}
      >
        {children}
      </ThemeContext.Provider>
    </Context.Provider>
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
