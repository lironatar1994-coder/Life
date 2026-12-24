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
import {
  counted,
  dateOf,
  glowOn,
  horizonOn,
  looks,
  planned,
  optionValues,
  range,
  repetitions,
  shortDays,
  wallpapers,
  type Activity,
} from '../model.ts'
import { CheckStroke, Dialog, tinted, useLife } from './common'
import { LookGrid, useLookName } from './Looks'
import { didTitle, spoken } from './proud'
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

type Sampled = {
  name: string
  color: Activity['color']
  detail?: string
  ms?: number
  cups?: { now: number; goal: number; unit: string }
  done: boolean
}
const examples: Sampled[] = [
  { name: 'תכנון היום', color: 'amber', done: true },
  { name: 'הליכה', color: 'lagoon', ms: 1500000, done: true },
  { name: 'שתיית מים', color: 'sky', cups: { now: 5, goal: 8, unit: 'כוסות' }, done: false },
  { name: 'קריאה', color: 'blue', ms: 2100000, done: true },
  { name: 'אימון', color: 'rose', detail: 'ריצה קלה ומתיחות', ms: 2700000, done: true },
  { name: 'תרגול שפה', color: 'purple', done: false },
]
// The preview is the person's own day. An account with nothing in it gets a small example.
function sampleDay({ user, stats, today }: ReturnType<typeof useLife>) {
  const own = user.activities.filter((a) => !a.archived && planned(user, a, today)).slice(0, 6)
  const rows = own.map((a): Sampled => {
    const e = stats.entry(a.id, today)
    return {
      name: a.name,
      color: a.color,
      done: e.done,
      ms: stats.time(a.id, today),
      detail: [e.book, e.page && 'עמ׳ ' + e.page].filter(Boolean).join(' · ') || e.note.split('\n')[0],
      cups: counted(a) ? { now: repetitions(e), goal: a.goal || 1, unit: a.unit || 'פעמים' } : undefined,
    }
  })
  return { rows: rows.length ? rows : examples, own: rows.length > 0 }
}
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
  const life = useLife()
  const { user, stats, today } = life
  const { wallpaper, intensity, liveWaves } = useTheme()
  const scene = useScene()
  const [{ rows: activities, own }] = useState(() => sampleDay(life))
  const [done, mark] = useState(() => activities.map((a) => a.done))
  const [marks, drawCheck] = useCheckMotion(user.prefs?.motion)
  const left = done.filter((v) => !v).length
  const total = activities.length
  const spent = activities.reduce((sum, a) => sum + (a.ms ?? 0), 0)
  const exampleDate = dateOf(today)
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
  const week = range(today, 'week')
  const rates = week.map((k, i) => {
    if (k === today) return 1 - left / total
    if (k > today) return 0
    const { done, count } = stats.progress(k)
    return own ? (count ? done / count : 0) : [4, 5, 4, 5, 6, 4, 5][i] / 6
  })
  return (
    <section
      aria-label={own ? 'תצוגה מקדימה של היום שלי' : 'תצוגה מקדימה של יום לדוגמה'}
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
        {scene && <HorizonScene rate={1 - left / total} lights={total - left} mark={marks.at(-1)} studio />}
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
                  <InkStroke rate={1 - left / total} mark={marks.at(-1)} />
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
            <div key={v} data-now={week[i] === today || undefined}>
              {v}
              <b>{dateOf(week[i]).getDate()}</b>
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
            {left === total
              ? total === 1
                ? 'פעילות אחת'
                : total + ' פעילויות'
              : glowOn(user.prefs)
                ? didTitle(total - left)
                : 'השלמת ' + (total - left) + ' מתוך ' + total}
          </span>
        </div>
        {activities.map(({ name, color, cups, ms = 0, detail }, i) => {
          const finished = done[i]
          return (
            <button
              type="button"
              key={name}
              className={
                'demo-task' +
                (i === Math.min(2, total - 1) || i === (horizonOn(user.prefs) ? 1 : 5)
                  ? ' demo-featured'
                  : '')
              }
              {...tinted({ color })}
              aria-label={'דוגמה · ' + name}
              aria-pressed={finished}
              data-ink={(finished && marks.some((m) => m.key === name)) || undefined}
              onClick={() => {
                drawCheck(name, !finished)
                mark((d) => d.map((v, n) => (i === n ? !v : v)))
              }}
            >
              <i className={finished ? 'marked' : cups ? 'water' : ''}>
                {finished && <CheckStroke size={15} />}
              </i>
              <span>
                {name}
                {cups ? (
                  <small>
                    {finished ? Math.max(cups.goal, cups.now) : Math.min(cups.now, cups.goal - 1)} מתוך{' '}
                    {cups.goal} {cups.unit}
                  </small>
                ) : (
                  detail && <small>{detail}</small>
                )}
              </span>
              {cups && !finished ? (
                <b className="demo-cup">
                  <Plus size={15} />
                </b>
              ) : ms >= 60000 && finished ? (
                <small>{spoken(ms)}</small>
              ) : !finished ? (
                <b className="demo-start">
                  <Play size={13} fill="currentColor" />
                </b>
              ) : null}
            </button>
          )
        })}
        <div className="demo-time">
          <Timer size={16} /> {spent >= 60000 ? spoken(spent) + ' היום' : 'היום שלי'}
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
const parts = [
  ['looks', 'מראות'],
  ['colors', 'צבעים'],
  ['walls', 'טפטים'],
  ['light', 'תאורה'],
  ['text', 'טקסט'],
] as const
export function Themes({
  startOnWalls = false,
  startOnText = false,
}: {
  startOnWalls?: boolean
  startOnText?: boolean
}) {
  const { open, user, act, busy } = useLife()
  const horizon = horizonOn(user.prefs)
  const [tab, turn] = useState<(typeof parts)[number][0]>(
    startOnText ? 'text' : startOnWalls ? 'walls' : horizon ? 'looks' : 'colors',
  )
  const look = useLookName()
  const { palette, wallpaper, intensity, liveWaves, wallBottom, choose, saving } = useTheme()
  const header = horizonOn(user.prefs) && !user.prefs?.showLandscape && !wallBottom
  const waves = !header && wallpaper === 'sea'
  const showMotion = header && (wallpaper === 'none' ? palette === 'mono' : intensity > 0)
  const [full, expand] = useState(false)
  const [more, showMore] = useState(palette !== 'classic' && moreChoices.includes(palette))
  const [prior, remember] = useState<Wallpaper>()
  function select(id: Wallpaper) {
    if (id === wallpaper) return
    remember(wallpaper)
    choose({ key: 'wallpaper', val: id })
  }
  function cycle(step: number) {
    if (tab === 'text') return
    if (tab === 'looks') {
      const keys = Object.keys(looks) as (keyof typeof looks)[]
      const at = keys.findIndex((k) => looks[k].wallpaper === wallpaper && looks[k].palette === palette)
      if (!busy) void act({ op: 'look', key: keys[(at + keys.length + step) % keys.length] })
    } else if (tab === 'walls' || tab === 'light')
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
            {parts
              .filter(
                ([key]) =>
                  (key !== 'looks' || horizon || key === tab) &&
                  (key !== 'light' || (!user.prefs?.classicView && !user.prefs?.previousLook)),
              )
              .map(([key, label]) => (
                <button key={key} aria-pressed={tab === key} onClick={() => turn(key)}>
                  {label}
                </button>
              ))}
          </div>
          {tab === 'looks' ? (
            <div className="tone-options nw-look-options">
              <LookGrid />
            </div>
          ) : tab === 'text' ? (
            <div className="tone-options font-options">
              <TextOptions />
            </div>
          ) : tab === 'light' ? (
            <div className="tone-options hz-land-options">
              <PrefSwitch name="horizon" />
              {!user.prefs?.horizon ? (
                <p>עיצוב אופק מציג את ההתקדמות שלך בנוף של הטפט שבחרת.</p>
              ) : user.prefs?.showLandscape ? (
                <p>כדי לראות את הנוף בראש המסך, אפשר לכבות את נוף המסע בהגדרות.</p>
              ) : wallpaper === 'none' ? (
                <>
                  <button className="text-btn" onClick={() => turn('walls')}>
                    בחירת טפט לנוף היומי
                  </button>
                  {palette === 'mono' && <MotionChoice />}
                </>
              ) : (
                <SceneControls />
              )}
            </div>
          ) : tab === 'colors' ? (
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
            ) : look.whole ? (
              'המראה שלי · ' + look.name
            ) : (
              'שילוב אישי · ' + look.detail
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
