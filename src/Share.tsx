import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, ImagePlus, Palette, Share2, Sunset } from 'lucide-react'
import { counted, repetitions, sum, type Activity, type Life, type Stats } from '../model.ts'
import { useTheme } from './Appearance'
import { WinScene } from './Achievements'
import { achievements, pagesLabel, tint } from './achievementData'
import { Dialog, Unfolded, useLife } from './common'
import { weekdayDate } from './DayPanel'
import {
  activeDay,
  activeDays,
  amountOf,
  completions,
  dayWins,
  didTitle,
  fullDay,
  rangeText,
  spoken,
} from './proud'
import {
  drawShare,
  hexOf,
  keepFile,
  photoArt,
  pictureFile,
  sceneArt,
  shareFonts,
  shareSizes,
  toneIn,
  type Backdrop,
  type Faces,
  type ShareShape,
  type ShareWords,
} from './summaryImage'
import { leading } from './yearData'

type Extra = 'names' | 'facts' | 'keep'
type Ground = Backdrop['kind']
const shapes: ShareShape[] = ['story', 'square']
const shapeNames = { story: 'סטורי', square: 'ריבוע לצ׳אט' }
const extraNames = { names: 'שמות הפעילויות', facts: 'עוד פרטים', keep: 'המשפט ששמרתי' }

// Hours alone are enough once there are many of them.
export const timeSaid = (ms: number) => spoken(ms >= 36e6 ? Math.floor(ms / 36e5) * 36e5 : ms)
const fullDays = (n: number) => (n === 1 ? 'יום מלא' : n === 2 ? 'יומיים מלאים' : n + ' ימים מלאים')

// Everything that can be put on the picture. What is private stays apart until it is asked for.
export function shareStory(user: Life, stats: Stats, days: string[], today: string, long = false) {
  const p = user.prefs
  const past = days.filter((k) => k <= today)
  const active = past.filter((k) => activeDay(user, stats, k))
  const data = achievements(user, stats, past)
  const ms = p?.hideDailyTotal || p?.fewNumbers || data.ms < 60000 ? 0 : data.ms
  const single = days.length === 1
  const rows = single
    ? dayWins(user, stats, days[0]).done.map((w) => ({ a: w.a, fact: w.facts.join(' · ') }))
    : data.rows
        .filter((r) => r.times)
        .sort((x, y) => y.times - x.times || y.ms - x.ms)
        .map((r) => ({
          a: r.a,
          fact: [
            r.times > 1 && !p?.fewNumbers ? r.times + ' פעמים' : '',
            r.pages && !p?.fewNumbers ? pagesLabel(r.pages) : '',
            ms && r.ms >= 60000 ? timeSaid(r.ms) : '',
          ]
            .filter(Boolean)
            .join(' · '),
        }))
  const units = new Map<string, number>()
  let km = 0
  for (const a of user.activities)
    for (const k of past) {
      const e = stats.entry(a.id, k)
      km += e.km || 0
      if (counted(a) && repetitions(e))
        units.set(a.unit || 'פעמים', (units.get(a.unit || 'פעמים') || 0) + repetitions(e))
    }
  const full = past.filter((k) => fullDay(user, stats, k, today)).length
  const facts = p?.fewNumbers
    ? []
    : [
        data.pages ? 'קראתי ' + pagesLabel(data.pages) : '',
        km ? Math.round(km * 10) / 10 + ' ק״מ' : '',
        ...[...units].sort((x, y) => y[1] - x[1]).map(([unit, n]) => amountOf(n, unit)),
      ]
        .filter(Boolean)
        .slice(0, 3)
  const kept = past
    .filter((k) => user.keeps?.[k])
    .sort((x, y) => stats.progress(y).done - stats.progress(x).done || (x < y ? 1 : -1))[0]
  const planned = sum(past.map((k) => stats.progress(k).count))
  // The lights are completions. Over a year every light is a day.
  const lights: Activity[] = long
    ? active.flatMap((k) => leading(user, stats, k) ?? [])
    : past.flatMap((k) => user.activities.filter((a) => stats.entry(a.id, k).done))
  return {
    few: !!p?.fewNumbers,
    count: data.count,
    active,
    ms,
    single,
    long,
    rows,
    facts,
    star: full ? fullDays(full) : '',
    keep: kept ? user.keeps![kept] : '',
    lights,
    rate: planned ? Math.min(1, data.count / planned) : 0,
  }
}

function wordsFor(
  story: ReturnType<typeof shareStory>,
  title: string,
  span: string,
  on: Record<Extra, boolean>,
): Omit<ShareWords, 'rows'> & { rows: { a: Activity; fact: string }[] } {
  const { count, active, ms, single, long } = story
  const time = ms ? timeSaid(ms) : ''
  const names = on.names ? story.rows.slice(0, single ? 10 : 7) : []
  const [big, label, lines] = story.few
    ? ['מה שהשלמתי', '', []]
    : !count
      ? [time || activeDays(active.length), time ? 'שהקדשתי לעצמי' : '', []]
      : long
        ? [
            active.length === 1 ? 'יום פעיל אחד' : String(active.length),
            active.length === 1 ? '' : 'ימים פעילים',
            [completions(count), time && time + ' שהקדשתי לעצמי'],
          ]
        : count === 1
          ? [didTitle(1), '', [time && time + ' שהקדשתי לעצמי']]
          : [
              String(count),
              single ? 'פעילויות שהשלמתי' : 'השלמות',
              [
                !single && active.length > 1 ? activeDays(active.length) : '',
                time && time + ' שהקדשתי לעצמי',
              ],
            ]
  return {
    title,
    span,
    big,
    label,
    lines: lines.filter(Boolean) as string[],
    rows: names.map((r) => ({ a: r.a, fact: on.facts ? r.fact : '' })),
    more: (n) => 'ועוד ' + (n === 1 ? 'פעילות אחת' : n + ' פעילויות'),
    hidden: on.names && !story.few ? story.rows.length - names.length : 0,
    // Next to a name the same facts are already told.
    facts: on.facts && !on.names ? story.facts : [],
    star: on.facts && !story.few ? story.star : '',
    keep: on.keep ? story.keep : '',
  }
}

const canShareFiles = () => {
  try {
    const sample = new File([new Uint8Array(1)], 'a.png', { type: 'image/png' })
    return !!navigator.canShare?.({ files: [sample] })
  } catch {
    return false
  }
}

type Props = {
  // The days on the picture: one day, a week, or a whole year.
  days: string[]
  // The line above the number, such as "היום שלי".
  title: string
  // A picture of a whole year counts its active days, however young the year is.
  year?: number
  // Another set of activities, when only one table is shown.
  scope?: Life
}

function Sheet({ days, title, year, scope }: Props) {
  const life = useLife()
  const { stats, today } = life
  const user = scope ?? life.user
  const { wallpaper, intensity, lighting, dark } = useTheme()
  const landscape = wallpaper !== 'none' && intensity > 0
  const [shape, setShape] = useState<ShareShape>('story')
  const [ground, setGround] = useState<Ground>(landscape ? 'scene' : 'color')
  const [photo, setPhoto] = useState<HTMLCanvasElement>()
  const [on, turn] = useState<Record<Extra, boolean>>({ names: false, facts: false, keep: false })
  const [drawn, tellDrawn] = useState(0)
  const [file, prepare] = useState<File>()
  const [note, tell] = useState('')
  const [sharing] = useState(canShareFiles)
  const stage = useRef<HTMLDivElement>(null)
  const views = useRef<Partial<Record<ShareShape, HTMLCanvasElement | null>>>({})
  const [pictures] = useState(() => ({
    story: document.createElement('canvas'),
    square: document.createElement('canvas'),
  }))
  const scene = useRef<{ key: string; art: Promise<Extract<Backdrop, { kind: 'scene' }>> }>(undefined)
  const fonts = useRef<Promise<Faces>>(undefined)
  // A running clock changes the numbers every second. The picture follows only what was saved.
  const covered = days.join()
  const story = useMemo(
    () => shareStory(user, stats, days, today, !!year),
    [life.user.revision, covered, today, year],
  )
  const when = year
    ? String(year)
    : days.length === 1
      ? weekdayDate(days[0])
      : rangeText(days[0], days[days.length - 1], today)
  const words = useMemo(() => wordsFor(story, title, when, on), [story, title, when, on])
  const name = 'Ketzev-' + (year ? year : story.single ? days[0] : 'week-' + days[0])
  const extras = (['names', 'facts', 'keep'] as const).filter(
    (key) =>
    key === 'names' ? story.rows.length : key === 'facts' ? story.star || story.facts.length || story.rows.some((r) => r.fact) : story.keep, // prettier-ignore
  )
  useEffect(() => {
    let live = true
    prepare(undefined)
    async function draw() {
      const root = stage.current!
      const faces = await (fonts.current ??= shareFonts(root))
      const tones = new Map<string, string>()
      const clamp = CSS.supports('color', 'oklch(from red l c h)')
      const tone = (a: Activity) => {
        if (!tones.has(a.color))
          tones.set(
            a.color,
            toneIn(root, clamp ? `oklch(from ${tint(a)} clamp(0.48, l, 0.62) c h)` : tint(a)),
          )
        return tones.get(a.color)!
      }
      const lights = story.lights.map(tone)
      let back: Backdrop
      const place = root.querySelector<HTMLElement>('.hz-scene')
      if (ground === 'photo' && photo) back = { kind: 'photo', photo }
      else if (ground === 'scene' && place) {
        const key = [wallpaper, lighting, dark].join()
        if (scene.current?.key !== key) scene.current = { key, art: sceneArt(place) }
        back = await scene.current.art
      } else {
        // The colors that were there most, from the strongest.
        const often = [...new Set(lights)].sort(
          (x, y) => lights.filter((c) => c === y).length - lights.filter((c) => c === x).length,
        )
        const own = hexOf(getComputedStyle(root).getPropertyValue('--tone-on-white').trim() || '#045996')
        back = { kind: 'color', colors: often.length ? often.slice(0, 5) : [own], lights }
      }
      if (!live) return
      const ready = {
        ...words,
        rows: words.rows.map(({ a, fact }) => ({ name: a.name, fact, color: tone(a) })),
      }
      for (const s of shapes) {
        drawShare(pictures[s], s, ready, back, faces)
        const view = views.current[s],
          ctx = view?.getContext('2d')
        if (!view || !ctx) continue
        view.width = 360
        view.height = (360 * shareSizes[s][1]) / shareSizes[s][0]
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(pictures[s], 0, 0, view.width, view.height)
      }
      tellDrawn((n) => n + 1)
    }
    draw().catch(() => live && tell('הכנת התמונה נכשלה. אפשר לנסות שוב.'))
    return () => {
      live = false
    }
  }, [words, story, ground, photo, wallpaper, lighting, dark, pictures])
  // The file waits before the tap, so the phone's share sheet opens straight from it.
  useEffect(() => {
    if (!drawn) return
    let live = true
    prepare(undefined)
    pictureFile(pictures[shape], name).then(
      (next) => live && prepare(next),
      () => live && tell('הכנת התמונה נכשלה. אפשר לנסות שוב.'),
    )
    return () => {
      live = false
    }
  }, [drawn, shape, name, pictures])
  function share() {
    if (!file) return
    tell('')
    navigator.share({ files: [file] }).catch((e) => {
      // Closing the phone's sheet is a choice, not a mistake.
      if (e?.name !== 'AbortError') tell('השיתוף לא נפתח. אפשר לשמור את התמונה.')
    })
  }
  const save = () => {
    if (!file) return
    keepFile(file)
    tell('התמונה נשמרה')
  }
  async function pickPhoto(chosen?: File) {
    if (!chosen) return
    tell('')
    try {
      setPhoto(await photoArt(chosen))
      setGround('photo')
    } catch {
      tell('התמונה הזאת לא נפתחה. אפשר לבחור תמונה אחרת.')
    }
  }
  return (
    <div className="share-sheet">
      <div className="share-stage" aria-hidden="true" ref={stage}>
        {landscape && (
          <WinScene
            count={story.long ? story.active.length : story.count}
            rate={story.rate}
            wide={!story.single}
          />
        )}
      </div>
      <div className="share-shapes" role="group" aria-label="צורת התמונה">
        {shapes.map((s) => (
          <button key={s} type="button" aria-pressed={s === shape} onClick={() => setShape(s)}>
            <canvas
              ref={(el) => {
                views.current[s] = el
              }}
              data-shape={s}
            />
            <span>{shapeNames[s]}</span>
          </button>
        ))}
      </div>
      <div className="share-grounds" role="group" aria-label="רקע">
        {landscape && (
          <button type="button" aria-pressed={ground === 'scene'} onClick={() => setGround('scene')}>
            <Sunset size={19} /> הנוף שלי
          </button>
        )}
        <button type="button" aria-pressed={ground === 'color'} onClick={() => setGround('color')}>
          <Palette size={19} /> צבע
        </button>
        <label data-on={ground === 'photo' || undefined}>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              void pickPhoto(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <ImagePlus size={19} /> תמונה שלי
        </label>
      </div>
      {extras.length > 0 && (
        <div className="share-extras">
          {extras.map((key) => (
            <button
              key={key}
              type="button"
              role="switch"
              aria-checked={on[key]}
              onClick={() => turn({ ...on, [key]: !on[key] })}
            >
              <span>{extraNames[key]}</span>
              <i aria-hidden="true" />
            </button>
          ))}
          <small>שמות והערות מופיעים רק אם בוחרים בהם</small>
        </div>
      )}
      <div className="share-actions">
        {sharing && (
          <button type="button" className="share-main" disabled={!file} onClick={share}>
            <Share2 size={19} /> שיתוף
          </button>
        )}
        <button
          type="button"
          className={sharing ? 'soft-button' : 'share-main'}
          disabled={!file}
          onClick={save}
        >
          <Download size={18} /> שמירה
        </button>
      </div>
      <p className="share-note" role="status">
        {note}
      </p>
    </div>
  )
}

// The sheet itself, for a place that has its own button.
export function SharePanel({ close, ...props }: Props & { close: () => void }) {
  const { user } = useLife()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const calm = user.prefs?.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' })
  }, [])
  return (
    <div className="here share-here" ref={ref}>
      <Unfolded close={close}>
        <Dialog title="שיתוף" close={close}>
          <Sheet {...props} />
        </Dialog>
      </Unfolded>
    </div>
  )
}

export function ShareButton({ open, toggle }: { open: boolean; toggle: () => void }) {
  return (
    <button type="button" className="soft-button share-open" aria-expanded={open} onClick={toggle}>
      <Share2 size={17} /> שיתוף
    </button>
  )
}

// A button that opens the picture right under itself.
export function ShareWin(props: Props) {
  const { user, stats, today } = useLife()
  const [open, show] = useState(false)
  if (!props.days.some((k) => k <= today && activeDay(props.scope ?? user, stats, k))) return null
  return (
    <div className="share-win">
      <ShareButton open={open} toggle={() => show(!open)} />
      {open && <SharePanel {...props} close={() => show(false)} />}
    </div>
  )
}
