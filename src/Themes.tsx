import { useRef, useState, type PointerEvent } from 'react'
import {
  Check,
  ChevronDown,
  ChevronsUpDown,
  Dices,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Plus,
  Timer,
  Undo2,
} from 'lucide-react'
import { TextOptions } from './Personalize'
import { sections, titleChoice, todayTitle } from './displayText'
import { horizonOn, optionValues, shortDays, wallpapers } from '../model.ts'
import { CheckStroke, Dialog, useLife } from './common'
import { HorizonScene, SceneControls, useScene, MotionChoice, MotionButton } from './HorizonScene'
import { InkStroke } from './Living'
import { PrefSwitch } from './Preferences'
import { homeTabs, SunMark } from './CleanHome'
import { WeekLine, markerHeight } from './WeekLine'
import { ModePicker, useTheme } from './Appearance'
import { useCheckMotion } from './feedback'
import { WallpaperArt } from './Wallpaper'
import {
  colors,
  paletteNames,
  paperNames,
  swatch,
  themeTitle,
  type Palette,
  type Wallpaper,
} from './themeColors'

const activities = [
  { name: 'תכנון היום' },
  { name: 'הליכה', minutes: 25 },
  { name: 'שתיית מים' },
  { name: 'קריאה', detail: 'הרגלים אטומיים · עמ׳ ⁦42–55⁩', minutes: 35 },
  { name: 'אימון', detail: 'ריצה קלה ומתיחות', minutes: 45 },
  { name: 'תרגול שפה' },
]
const mainChoices: Palette[] = [
  'marine',
  'lavender',
  'honey',
  'rosewood',
  'cosmos',
  'mono',
  'clementine',
  'berry',
  'clay',
]
const moreChoices = optionValues.palette.filter((p) => !mainChoices.some((id) => id === p))

function Sample({
  full,
  expand,
  cycle,
}: {
  full: boolean
  expand: () => void
  cycle: (step: number) => void
}) {
  const { user } = useLife()
  const { wallpaper, intensity, liveWaves } = useTheme()
  const scene = useScene()
  const [done, mark] = useState([true, true, false, true, true, false])
  const [marks, drawCheck] = useCheckMotion(user.prefs?.motion)
  const left = done.filter((v) => !v).length
  const exampleDate = new Date(2026, 11, 19)
  const example = todayTitle(user, exampleDate, left === 0)
  const point = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  function up(e: PointerEvent) {
    const start = point.current
    point.current = null
    if (!start) return
    const delta = e.clientX - start.x
    if (Math.abs(delta) < 45 || Math.abs(delta) < 1.8 * Math.abs(e.clientY - start.y)) return
    swiped.current = true
    cycle(delta > 0 ? 1 : -1)
  }
  const rates = [4 / 6, 5 / 6, 4 / 6, 5 / 6, 1, 4 / 6, 1 - left / 6]
  return (
    <section
      aria-label="תצוגה מקדימה של יום לדוגמה"
      className={'tone-demo' + (!left ? ' demo-finished' : '')}
      onPointerDown={(e) => {
        swiped.current = false
        point.current = e.isPrimary ? { x: e.clientX, y: e.clientY } : null
        if (e.isPrimary && e.pointerType === 'mouse' && e.target instanceof Element)
          e.target.setPointerCapture(e.pointerId)
      }}
      onPointerUp={up}
      onPointerCancel={() => (point.current = null)}
      onClickCapture={(e) => {
        if (swiped.current && e.detail) {
          e.preventDefault()
          e.stopPropagation()
          swiped.current = false
        }
      }}
    >
      <div className="demo-page">
        {scene && <HorizonScene rate={1 - left / 6} mark={marks.at(-1)} studio />}
        {!scene && wallpaper !== 'none' && (
          <div className="demo-wall">
            <WallpaperArt key={wallpaper} name={wallpaper} intensity={intensity} live={liveWaves} centered />
          </div>
        )}
        <div className="demo-heading">
          <div>
            <strong>
              {horizonOn(user.prefs) ? (
                <>
                  {example}
                  <InkStroke rate={1 - left / 6} mark={marks.at(-1)} />
                </>
              ) : (
                <>
                  {sections.today} <SunMark sample />
                </>
              )}
            </strong>
            <span>
              {exampleDate.toLocaleDateString('he-IL', {
                weekday: horizonOn(user.prefs) && titleChoice(user.prefs) === 'weekday' ? undefined : 'long',
                day: 'numeric',
                month: 'long',
              })}{' '}
              <ChevronDown size={13} />
            </span>
          </div>
          <span className="demo-initial">{user.username ? user.name.charAt(0) : 'ל'}</span>
          <button className="demo-expand" aria-label={full ? 'הקטנת התצוגה' : 'תצוגה מלאה'} onClick={expand}>
            {full ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
          </button>
        </div>
        <div className="demo-week" aria-hidden="true">
          {!scene && <WeekLine rates={rates} />}
          {shortDays.map((v, i) => (
            <div key={v}>
              {v}
              <b>{13 + i}</b>
              {scene ? (
                <span className="hz-sample-track">
                  <i style={{ width: rates[i] * 100 + '%' }} />
                </span>
              ) : (
                <span className="kc-stem">
                  <i style={{ height: markerHeight(rates[i]) }} />
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="demo-caption">
          <strong>
            שגרה יומית <ChevronDown size={14} />
          </strong>
          <span aria-live="polite">
            {left === done.length ? (
              '6 פעילויות'
            ) : (
              <>
                השלמת {done.length - left} מתוך {done.length}
              </>
            )}
          </span>
        </div>
        {activities.map(({ name, minutes, detail }, i) => {
          const finished = done[i]
          return (
            <button
              type="button"
              key={name}
              className={
                'demo-task' + (i === 2 || i === (horizonOn(user.prefs) ? 1 : 5) ? ' demo-featured' : '')
              }
              aria-label={'דוגמה · ' + name}
              aria-pressed={finished}
              data-ink={(finished && marks.some((m) => m.key === name)) || undefined}
              onClick={() => {
                drawCheck(name, !finished)
                mark((d) => d.map((v, n) => (i === n ? !v : v)))
              }}
            >
              <i className={finished ? 'marked' : i === 2 ? 'water' : ''}>
                {finished && <CheckStroke size={15} />}
              </i>
              <span>
                {name}
                {i === 2 ? <small>{finished ? 8 : 5} מתוך 8 כוסות</small> : detail && <small>{detail}</small>}
              </span>
              {i === 2 && !finished ? (
                <b className="demo-cup">
                  <Plus size={13} />
                  כוס
                </b>
              ) : minutes && finished ? (
                <small>
                  {minutes} דק׳ <Play size={12} fill="currentColor" />
                </small>
              ) : !finished && (minutes || i === 5) ? (
                <b className="demo-start">
                  <Play size={13} fill="currentColor" />
                </b>
              ) : null}
            </button>
          )
        })}
        <div className="demo-time">
          <Timer size={16} /> שעה ו־45 דק׳ היום
        </div>
      </div>
      <div className="demo-bottom" aria-hidden="true">
        {homeTabs.map(([key, label, Icon]) => (
          <span key={key}>
            <Icon size={18} />
            {label}
          </span>
        ))}
        <b>
          <Plus size={21} />
        </b>
      </div>
    </section>
  )
}

function PaletteCard({ id }: { id: Palette }) {
  const { dark, palette, choose } = useTheme()
  const c = swatch(id, dark),
    selected = id === palette
  return (
    <button
      type="button"
      className="tone-choice"
      aria-pressed={selected}
      onClick={() => {
        if (!selected) choose({ key: 'palette', val: id })
      }}
      aria-label={paletteNames[id]}
      style={colors(id, dark)}
    >
      <span className="tone-strip" aria-hidden="true">
        {[c.title, c.sub, c.wash, c.accent].map((v, i) => (
          <i key={i} style={{ background: v }} />
        ))}
      </span>
      <span>
        {paletteNames[id]}
        {selected && <Check size={16} strokeWidth={2.7} />}
      </span>
    </button>
  )
}
function WallCard({ id, select }: { id: Wallpaper; select: (id: Wallpaper) => void }) {
  const { wallpaper } = useTheme()
  return (
    <button
      className="wall-choice"
      onClick={() => select(id)}
      aria-pressed={wallpaper === id}
      aria-label={paperNames[id]}
    >
      <span className="wall-thumb">{id === 'none' ? <i /> : <WallpaperArt name={id} centered />}</span>
      <span>
        {paperNames[id]}
        {wallpaper === id && <Check size={15} />}
      </span>
    </button>
  )
}
export function Themes({
  startOnWalls = false,
  startOnText = false,
}: {
  startOnWalls?: boolean
  startOnText?: boolean
}) {
  const [textTab, setTextTab] = useState(startOnText)
  const { open, user } = useLife()
  const { palette, wallpaper, intensity, liveWaves, wallBottom, choose, saving } = useTheme()
  const header = horizonOn(user.prefs) && !user.prefs?.showLandscape && !wallBottom
  const waves = !header && wallpaper === 'sea'
  const showMotion = header && (wallpaper === 'none' ? palette === 'mono' : intensity > 0)
  const [walls, showWalls] = useState(startOnWalls)
  const [landscape, setLandscape] = useState(false)
  function tab(wall: boolean, scene = false) {
    setTextTab(false)
    showWalls(wall)
    setLandscape(scene)
  }
  const [full, expand] = useState(false)
  const [more, showMore] = useState(palette !== 'classic' && moreChoices.includes(palette))
  const [prior, remember] = useState<Wallpaper>()
  function select(id: Wallpaper) {
    if (id === wallpaper) return
    remember(wallpaper)
    choose({ key: 'wallpaper', val: id })
  }
  function cycle(step: number) {
    if (textTab) return
    if (walls)
      select(wallpapers[(wallpapers.indexOf(wallpaper) + wallpapers.length + step) % wallpapers.length])
    else {
      const ids: readonly Palette[] = more ? moreChoices : mainChoices
      const index = ids.indexOf(palette)
      choose({ key: 'palette', val: ids[index === -1 ? 0 : (index + ids.length + step) % ids.length] })
    }
  }
  function shuffle() {
    const possible = wallpapers.filter((w) => w !== 'none' && w !== wallpaper)
    select(possible[Math.floor(Math.random() * possible.length)])
  }
  return (
    <Dialog title={themeTitle} close={() => open(null)}>
      <div className={'theme-studio' + (full ? ' show-all' : '')}>
        <div className="tone-stage">
          <Sample full={full} expand={() => expand(!full)} cycle={cycle} />
        </div>
        <div className="tone-settings">
          <ModePicker />
          <div className="tone-tabs" role="group" aria-label="עיצוב">
            <button aria-pressed={!textTab && !walls} onClick={() => tab(false)}>
              ערכות נושא
            </button>
            <button aria-pressed={!textTab && walls && !landscape} onClick={() => tab(true)}>
              טפטים
            </button>
            {!user.prefs?.classicView && !user.prefs?.previousLook && (
              <button aria-pressed={!textTab && landscape} onClick={() => tab(true, true)}>
                אופק
              </button>
            )}
            <button aria-pressed={textTab} onClick={() => setTextTab(true)}>
              טקסט
            </button>
          </div>
          {textTab ? (
            <div className="tone-options font-options">
              <TextOptions />
            </div>
          ) : landscape ? (
            <div className="tone-options hz-land-options">
              <PrefSwitch name="horizon" />
              {!user.prefs?.horizon ? (
                <p>עיצוב אופק מציג את ההתקדמות שלך בנוף של הטפט שבחרת.</p>
              ) : user.prefs?.showLandscape ? (
                <p>כדי לראות את הנוף בראש המסך, אפשר לכבות את נוף המסע בהגדרות.</p>
              ) : wallpaper === 'none' ? (
                <>
                  <button className="text-btn" onClick={() => tab(true)}>
                    בחירת טפט לנוף היומי
                  </button>
                  {palette === 'mono' && <MotionChoice />}
                </>
              ) : (
                <SceneControls />
              )}
            </div>
          ) : !walls ? (
            <div className="tone-options">
              <div className={'tone-grid' + (more ? ' extra-tones' : '')}>
                {(more ? moreChoices : mainChoices).map((id) => (
                  <PaletteCard key={id} id={id} />
                ))}
                <button className="more-tones" onClick={() => showMore(!more)}>
                  <ChevronsUpDown size={16} />
                  {more ? 'ערכות נושא ראשיות' : 'עוד צבעים וערכות קודמות'}
                </button>
              </div>
            </div>
          ) : (
            <div className="tone-options wall-options">
              <div className="wall-grid">
                {wallpapers.map((id) => (
                  <WallCard key={id} id={id} select={select} />
                ))}
              </div>
              <div className="wall-tools">
                <button onClick={shuffle} aria-label="טפט בהפתעה">
                  <Dices size={18} />
                  טפט בהפתעה
                </button>
                {prior !== undefined && (
                  <button onClick={() => select(prior)} aria-label="חזרה לטפט הקודם" title="חזרה לטפט הקודם">
                    <Undo2 size={17} />
                    {!waves && !showMotion && 'הקודם'}
                  </button>
                )}
                {showMotion && <MotionButton toolbar />}
                {waves && (
                  <button
                    type="button"
                    className="live-waves"
                    aria-pressed={liveWaves}
                    onClick={() => choose({ key: 'liveWaves', val: !liveWaves })}
                  >
                    {liveWaves ? (
                      <Pause size={15} fill="currentColor" />
                    ) : (
                      <Play size={15} fill="currentColor" />
                    )}
                    גלים חיים
                  </button>
                )}
              </div>
              {wallpaper === 'none' ? (
                <span className="wall-hint">אפשר להחליק על התצוגה להחלפת טפט</span>
              ) : (
                <label className="wall-power">
                  עוצמה
                  <input
                    data-instant
                    type="range"
                    aria-label="עוצמת הטפט"
                    min={0}
                    max={100}
                    value={intensity}
                    step={1}
                    onChange={(e) => choose({ key: 'intensity', val: Number(e.currentTarget.value) })}
                  />
                  <bdi dir="ltr">{intensity}%</bdi>
                </label>
              )}
            </div>
          )}
          <div className="theme-state" role="status" data-saving={saving}>
            {saving ? (
              'שומר…'
            ) : waves && liveWaves ? (
              <>
                <span className="waves-status">
                  {intensity ? paletteNames[palette] + ' · גלים חיים' : 'הגבירו את העוצמה כדי לראות את הגלים'}
                </span>
                <span className="waves-reduced">התנועה מושהית בגלל הגדרת הפחתת תנועה</span>
              </>
            ) : (
              paletteNames[palette] + ' · ' + paperNames[wallpaper]
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
