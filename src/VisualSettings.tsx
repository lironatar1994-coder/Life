import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  Play,
  Pause,
  Plus,
  Sunrise,
  Table2,
  ChartNoAxesColumn,
  Notebook,
  Settings2,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  Timer,
  Palette,
  BookOpen,
  Navigation,
  Hand,
} from 'lucide-react'
import { clock, defaultLayout, glowOn, horizonOn, type Tracking } from '../model.ts'
import { Dialog, useLife } from './common'
import { PrefSwitch } from './Preferences'
import { useTheme } from './Appearance'
import { MotionChoice, HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { feedback, prepareFeedback } from './feedback'
import { tools } from './Tools'
import { addLabels } from './Instant'

type Tab = 'layout' | 'touch' | 'wins'
type Mode = 'row' | 'compact' | 'full' | 'auto'
const layouts = ['row', 'compact', 'full'] as const
const sizes = ['compact', 'normal', 'roomy'] as const
const labels = { row: 'בשורה', compact: 'קומפקטי', full: 'מלא', auto: 'אוטומטי' }
const density = { compact: 'צפוף', normal: 'רגיל', roomy: 'מרווח' }

function Choices<T extends string>({
  title,
  items,
  value,
  label,
  art,
  pick,
  children,
}: {
  title: string
  items: readonly T[]
  value: string
  label: (s: T) => string
  art: (s: T, i: number) => ReactNode
  pick: (s: T) => void
  children?: ReactNode
}) {
  const { busy } = useLife()
  const selected = items.find((s) => s === value)
  return (
    <div className="visual-choices">
      <div>
        <b>{title}</b>
        {children ?? <small>{selected ? label(selected) : value}</small>}
      </div>
      <div role="group" aria-label={title}>
        {items.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={value === s}
            aria-label={label(s)}
            disabled={busy}
            onClick={() => pick(s)}
          >
            <span aria-hidden="true">{art(s, i)}</span>
            {label(s)}
          </button>
        ))}
      </div>
    </div>
  )
}

function PhonePreview({ mode }: { mode: Mode | 'other' }) {
  const { user } = useLife()
  const p = user.prefs
  const [checked, mark] = useState([true, true])
  const { reduced } = useTheme()
  const right = p?.plusRight
  const btn = (
    <i className="vp-add">
      <Plus size={21} />
    </i>
  )
  const nav = (
    <div className="vp-nav" aria-hidden="true">
      {right && btn}
      <Sunrise />
      <Table2 />
      <Notebook />
      <ChartNoAxesColumn />
      {!right && btn}
    </div>
  )
  return (
    <div className="vp-stage">
      <div className="vp-phone" data-density={p?.density || 'normal'}>
        {p?.topNavigation && !p?.oneHand && nav}
        {mode !== 'row' && mode !== 'other' && (
          <div className="vp-watch" data-full={mode === 'full'}>
            <Timer size={16} />
            קריאה{' '}
            <bdi>{user.layout?.tool === 'countdown' ? (user.countdown?.minutes || 25) + ':00' : '00:00'}</bdi>
            <Play size={13} fill="currentColor" />
          </div>
        )}
        {['הליכה', 'קריאה'].map((n, i) => (
          <button
            key={n}
            type="button"
            aria-label={'ניסוי סימון · ' + n}
            aria-pressed={checked[i]}
            onClick={() => {
              if (!checked[i]) {
                if (p?.tones) prepareFeedback()
                feedback(p)
              }
              mark((values) => values.map((value, j) => (i === j ? !value : value)))
            }}
          >
            <i className={p?.squareMarks ? 'vp-square' : ''} data-pop={!reduced && !p?.quietMarks}>
              {checked[i] && <Check size={15} strokeWidth={3} />}
            </i>
            <b>{n}</b>
            <small>{i === 0 ? '25' : '35'} דק׳</small>
          </button>
        ))}
        {(!p?.topNavigation || p.oneHand) && nav}
      </div>
    </div>
  )
}

function SwipeDemo({ week = false }: { week?: boolean }) {
  const { user } = useLife()
  const [side, show] = useState<'left' | 'right' | null>(null)
  const start = useRef<number | null>(null)
  const label = (dir: 'left' | 'right') =>
    week
      ? dir === 'right'
        ? 'השבוע הבא'
        : 'השבוע הקודם'
      : addLabels[user.options?.[dir] || (dir === 'right' ? 'check' : 'note')]
  useEffect(() => {
    if (!side) return
    const id = window.setTimeout(() => show(null), 1900)
    return () => window.clearTimeout(id)
  }, [side])
  return (
    <div
      className={'vp-swipe' + (week ? ' week' : '')}
      data-tried={!!side}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse') start.current = e.clientX
      }}
      onPointerCancel={() => {
        start.current = null
      }}
      onPointerUp={(e) => {
        if (start.current === null) return
        const dx = e.clientX - start.current
        start.current = null
        if (Math.abs(dx) > 32) show(dx > 0 ? 'right' : 'left')
      }}
    >
      <button type="button" aria-label={'הדגמה ימינה · ' + label('right')} onClick={() => show('right')}>
        <ArrowRight size={19} />
      </button>
      <span aria-live="polite">
        {side ? (
          label(side)
        ) : week ? (
          <>
            <CalendarDays size={18} /> א׳　ב׳　ג׳　ד׳　ה׳
          </>
        ) : (
          <>
            <Check size={18} /> הליכה
          </>
        )}
      </span>
      <button type="button" aria-label={'הדגמה שמאלה · ' + label('left')} onClick={() => show('left')}>
        <ArrowLeft size={19} />
      </button>
    </div>
  )
}

export function useClockView() {
  const { user, act } = useLife()
  const p = user.prefs
  const layout = user.layout || defaultLayout
  const countdown = layout.tool === 'countdown'
  const hidden = p?.hideTool || p?.bare
  const hasCard = !hidden && (countdown ? !p?.rowCountdown : layout.tool === 'timer' && p?.watchCard)
  const mode: Mode | 'other' = hasCard
    ? p?.watchSize || 'full'
    : !hidden && !['none', 'timer', 'countdown'].includes(layout.tool)
      ? 'other'
      : 'row'
  const pref = (key: string, val: unknown) => act({ op: 'pref', key, val })
  function watch(clockView: Mode) {
    const tool = clockView === 'row' || countdown ? layout.tool : 'timer'
    act({ op: 'layout', ...layout, tool, clockView })
  }

  return { mode, countdown, layout, watch, pref }
}
export function LayoutControls({ part, more = true }: { part?: 'rows' | 'nav' | 'clock'; more?: boolean }) {
  const { user, busy, act, open } = useLife()
  const p = user.prefs
  const { mode, countdown, layout, watch, pref } = useClockView()
  return (
    <>
      {(!part || part === 'rows') && (
        <>
          {' '}
          <Choices
            title="ריווח השורות"
            items={sizes}
            value={p?.density || 'normal'}
            label={(s) => density[s]}
            pick={(s) => pref('density', s)}
            art={(_, i) => (
              <span className="vp-lines">
                {Array.from({ length: 5 - i }, (_, j) => (
                  <i key={j} />
                ))}
              </span>
            )}
          />
        </>
      )}
      {(!part || part === 'nav') && (
        <>
          {' '}
          <Choices
            title="מיקום כפתור ההוספה"
            items={['left', 'right'] as const}
            value={p?.plusRight ? 'right' : 'left'}
            label={(s) => (s === 'left' ? 'שמאל' : 'ימין')}
            pick={(s) => pref('plusRight', s === 'right')}
            art={(s) => (
              <span className="vp-side" data-side={s}>
                <Plus size={21} />
                <i />
                <i />
                <i />
                <i />
              </span>
            )}
          />
        </>
      )}
      {(!part || part === 'clock') && (
        <>
          {' '}
          <Choices
            title="מדידת זמן"
            items={layouts}
            value={mode === 'other' ? tools[layout.tool].label : mode === 'auto' ? labels.auto : mode}
            label={(s) => labels[s]}
            pick={watch}
            art={(s) => (
              <span className={'vp-size ' + s}>
                <Play fill="currentColor" size={12} />
                <bdi>{countdown ? (user.countdown?.minutes || 25) + ':00' : '00:00'}</bdi>
              </span>
            )}
          >
            {mode !== 'other' ? (
              <select
                className="ve-clock"
                aria-label="סוג מדידת זמן"
                disabled={busy}
                value={countdown ? 'countdown' : 'timer'}
                onChange={(e) => act({ op: 'layout', ...layout, tool: e.target.value, clockView: mode })}
              >
                <option value="timer">סטופר</option>
                <option value="countdown">טיימר</option>
              </select>
            ) : null}
          </Choices>
          {mode === 'auto' && <small>גודל אוטומטי · מתרחב בזמן מדידה</small>}
          {mode === 'other' && <small>בחירת שעון קומפקטי או מלא תחליף את הכלי הראשי.</small>}
          {p?.bare && <small>בפריסה מינימליסטית השעון מוסתר.</small>}
          {more && (
            <button className="ve-more" onClick={() => open({ kind: 'category', id: 'clock' })}>
              <Timer size={18} />
              כל הגדרות הזמן
              <ChevronLeft size={16} />
            </button>
          )}
        </>
      )}
    </>
  )
}
export function VisualSettings({ initial = 'layout' }: { initial?: Tab }) {
  const { user, open, today } = useLife()
  const [tab, setTab] = useState<Tab>(initial)
  const { reduced, wallpaper } = useTheme()
  const p = user.prefs
  const { mode } = useClockView()
  const [trial, test] = useState(1)
  return (
    <Dialog title="תצוגה בנייד" close={() => open(null)}>
      <div className="visual-editor" data-tab={tab} data-reduced={reduced}>
        <div className="segments ve-tabs" role="group" aria-label="אפשרויות תצוגה">
          {(['layout', 'touch', 'wins'] as const).map((key, i) => (
            <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
              {['תצוגה', 'מחוות', 'הישגים'][i]}
            </button>
          ))}
        </div>
        {tab === 'layout' ? (
          <>
            {!p?.hideSample && <PhonePreview mode={mode} />}
            <LayoutControls />
          </>
        ) : tab === 'touch' ? (
          <>
            <div className="vp-help">
              <Hand size={19} />
              אפשר לנסות כאן בלי לשנות את היומן
            </div>
            <PhonePreview mode="row" />
            <div className="ve-list customize">
              <PrefSwitch name="squareMarks" />
              <PrefSwitch name="vibrate" />
              <PrefSwitch name="tones" />
              <SwipeDemo />
              <PrefSwitch name="swipeRows" />
              <SwipeDemo week />
              <PrefSwitch name="swipe" />
            </div>
            <button className="ve-more" onClick={() => open({ kind: 'mobile' })}>
              <Navigation size={18} />
              נייד ומחוות
              <ChevronLeft size={16} />
            </button>
            <button className="ve-more" onClick={() => open({ kind: 'feedback' })}>
              <Settings2 size={18} />
              משוב ותנועה
              <ChevronLeft size={16} />
            </button>
          </>
        ) : (
          <>
            <button className="ve-more" onClick={() => open({ kind: 'feedbackPreview' })}>
              <Check size={18} />
              הישגים ומשוב
              <ChevronLeft size={16} />
            </button>
            <button className="vp-land" aria-label="ניסוי התקדמות בנוף" onClick={() => test((trial + 1) % 5)}>
              {wallpaper !== 'none' ? (
                <HorizonScene rate={p?.plainArt ? 0 : trial / 4} studio mark={{ trial }} />
              ) : (
                <InkStroke sample demo rate={p?.plainArt ? 0 : trial / 4} />
              )}
              <strong>
                <Check size={16} /> {trial} מתוך 4
              </strong>
              <span>
                <Plus size={19} />
              </span>
            </button>
            {wallpaper !== 'none' && <MotionChoice />}
            <div className="ve-list customize">
              {!horizonOn(p) && <PrefSwitch name="horizon" />}
              {!glowOn(p) && (
                <>
                  <PrefSwitch name="plainFlow" />
                  <PrefSwitch name="plainHub" />
                </>
              )}
              <PrefSwitch name="plainColors" />
              <PrefSwitch name="plainRing" />
              <PrefSwitch name="plainBooks" />
              <PrefSwitch name="plainCalendar" />
              <PrefSwitch name="eveningRecap" />
              <PrefSwitch name="plainDay" />
              <PrefSwitch name="hideDayProgress" />
              <PrefSwitch name="hideDailyTotal" />
              <PrefSwitch name="plainArt" />
              <PrefSwitch name="plainStats" />
              <PrefSwitch name="hideMoments" />
              <PrefSwitch name="plainNotes" />
              <PrefSwitch name="plainChoices" />
            </div>
            <button className="ve-more" onClick={() => open({ kind: 'themes', walls: true })}>
              <Palette size={18} />
              נוף, תאורה וצבעים
              <ChevronLeft size={16} />
            </button>
            <button className="ve-more" onClick={() => open({ kind: 'moments', day: today })}>
              <BookOpen size={18} />
              הרגעים שלי השבוע
              <ChevronLeft size={16} />
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}

export function TrackingTrial({ kind }: { kind: Tracking }) {
  const [n, next] = useState(0)
  const [elapsed, tick] = useState(0)
  const running = kind === 'timer' && n % 2 === 1
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => tick((v) => v + 1000), 1000)
    return () => window.clearInterval(id)
  }, [running])
  const { reduced } = useTheme()
  return (
    <button
      type="button"
      className="tracking-trial"
      aria-label="ניסוי מעקב"
      onClick={() => next((v) => v + 1)}
    >
      {kind === 'check' ? (
        <>
          <i data-on={n % 2 === 1}>{n % 2 === 1 && <Check size={15} />}</i>הליכה
        </>
      ) : kind === 'count' ? (
        <>
          <Plus size={17} />
          שתיית מים <b>{n % 4 === 0 ? 'כוס אחת' : (n % 4) + 1 + ' כוסות'}</b>
        </>
      ) : (
        <>
          <Timer size={16} />
          קריאה <bdi>{clock(elapsed).slice(3)}</bdi>
          {running ? <Pause size={14} /> : <Play size={14} />}
        </>
      )}
      <small>{reduced ? 'דוגמה' : 'לניסיון'}</small>
    </button>
  )
}
