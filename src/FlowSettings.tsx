import { useState } from 'react'
import {
  ChartNoAxesColumn,
  ChevronLeft,
  Check,
  Settings2,
  Sunrise,
  Notebook,
  Hand,
  Palette,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Table2,
  Timer,
} from 'lucide-react'
import { looks, boardRows, glowOn, timed } from '../model.ts'
import { Dialog, CheckStroke, useLife, shortDuration } from './common'
import { LayoutControls, useClockView } from './VisualSettings'
import { TextOptions } from './Personalize'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { WinScene, compactTime } from './Achievements'
import { useTheme } from './Appearance'
import { PrefSwitch } from './Preferences'
import { achievements, tint } from './achievementData'
import { feedback, prepareFeedback } from './feedback'
import { dayProgress } from './horizon'
import { colors } from './themeColors'
import { didTitle } from './proud'

const tabs = ['נוף', 'שורות', 'מדידה', 'ניווט']
const levels = ['שקט', 'סימון', 'אור בנוף']

function MotionSwitch() {
  const { wallpaper, reduced, choose, sceneMotion } = useTheme()
  return (
    <label className="tick">
      <span>{reduced ? 'הפחתת תנועה פעילה' : wallpaper === 'none' ? 'תנועה בנייר' : 'תנועה בנוף'}</span>
      <input
        type="checkbox"
        checked={sceneMotion && !reduced}
        disabled={reduced}
        onChange={(e) => choose({ key: 'sceneMotion', val: e.target.checked })}
      />
    </label>
  )
}

function LookTiles() {
  const { act, open, busy } = useLife()
  const { wallpaper, palette, dark } = useTheme()
  const [all, toggle] = useState(false)
  const items = Object.entries(looks)
  const active = items.findIndex(([, l]) => l.wallpaper === wallpaper)
  const rows = all ? items : active > 2 ? [...items.slice(0, 2), items[active]] : items.slice(0, 3)
  return (
    <>
      <div className="flow-line">
        <h3>המראה שלי</h3>
        <button onClick={() => toggle(!all)} aria-expanded={all}>
          {all ? 'פחות' : 'כל המראות'}
          <ChevronLeft size={14} />
        </button>
      </div>
      <div className="flow-tiles" role="group" aria-label="המראה שלי">
        {rows.map(([key, l]) => (
          <button
            key={key}
            aria-label={l.title}
            aria-pressed={wallpaper === l.wallpaper && palette === l.palette}
            disabled={busy}
            onClick={() => act({ op: 'look', key })}
          >
            <span style={colors(l.palette, dark)}>
              {l.wallpaper === 'none' ? <b>אב</b> : <HorizonScene rate={0.62} sample={l} lights={4} />}
            </span>
            {l.title}
            {wallpaper === l.wallpaper && palette === l.palette && (
              <i>
                <Check size={14} />
              </i>
            )}
          </button>
        ))}
      </div>
      {all && (
        <button className="ve-more" onClick={() => open({ kind: 'themes', walls: true })}>
          <Palette size={17} />
          צבעים, טפטים ותאורה <ChevronLeft size={16} />
        </button>
      )}
      <MotionSwitch />
    </>
  )
}

export function FlowSettings({ browse, initial = 0 }: { browse?: () => void; initial?: number }) {
  const { user, open, stats, today, plan } = useLife()
  const [tab, select] = useState(initial)
  const p = user.prefs
  const { mode, countdown } = useClockView()
  const activities = plan ? boardRows(user, plan) : user.activities
  const data = achievements({ ...user, activities }, stats, [today])
  const { rate } = dayProgress({ ...user, activities }, stats, today)
  const samples = data.rows.filter((r) => !r.a.archived && timed(r.a)).slice(0, 2)
  const nav = (
    <button className="vp-nav" onClick={() => select(3)} aria-label="עריכת הניווט וכפתור ההוספה">
      <Sunrise />
      <Table2 />
      <Notebook />
      <ChartNoAxesColumn />
      <i className="vp-add" style={{ order: p?.plusRight ? -1 : 1 }}>
        <Plus size={20} />
      </i>
    </button>
  )
  const check = () => open({ kind: 'feedbackPreview' })
  const name = p?.quietMarks ? levels[0] : p?.plainArt ? levels[1] : levels[2]
  const title =
    glowOn(p) && data.count
      ? didTitle(data.count)
      : data.count === 1
        ? 'השלמת פעילות אחת'
        : data.count
          ? 'השלמת ' + data.count + ' פעילויות'
          : glowOn(p)
            ? 'היום שלי'
            : 'היום שלך'
  const top = p?.topNavigation && !p.oneHand
  return (
    <div className="flow-editor customize" data-section={tab}>
      {!p?.hideSample && (
        <>
          <div className="flow-phone" data-density={p?.density || 'normal'}>
            {top && nav}
            <button
              className="flow-scene"
              aria-label="עריכת הטפט, הצבעים והתאורה"
              onClick={() => open({ kind: 'themes', walls: true })}
            >
              <WinScene count={data.count} rate={rate} />
              <i>
                <Pencil size={15} />
              </i>
              <strong>{p?.plainDay || p?.hideDayProgress || p?.bare ? 'היום' : title}</strong>
              {!p?.hideDailyTotal && data.ms > 0 && (
                <small>
                  <bdi>{compactTime(data.ms, p?.preciseTotal)}</bdi> שעות
                </small>
              )}
            </button>
            {(mode === 'compact' || mode === 'full' || mode === 'auto') && (
              <button
                className="vp-watch"
                data-full={mode === 'full'}
                aria-label="עריכת השעון"
                onClick={() => select(2)}
              >
                <Timer size={16} />
                {countdown ? 'טיימר' : 'סטופר'}
                <bdi>{countdown ? (user.countdown?.minutes || 25) + ':00' : '00:00'}</bdi>
                <Play size={14} />
              </button>
            )}
            {(samples.length
              ? samples
              : [
                  { a: { id: 'walk', name: 'הליכה', color: 'lagoon' as const }, ms: 0, times: 0 },
                  { a: { id: 'read', name: 'קריאה', color: 'blue' as const }, ms: 0, times: 0 },
                ]
            ).map(({ a, ms, times }) => (
              <div className="flow-sample" key={a.id}>
                <button aria-label={'משוב בסימון · ' + a.name} onClick={check}>
                  <i
                    data-checked={!!times}
                    style={{ background: times && !p?.plainColors ? tint(a) : undefined }}
                  >
                    {!!times && <CheckStroke size={16} />}
                  </i>
                </button>
                <button aria-label={'עריכת השורות · ' + a.name} onClick={() => select(1)}>
                  {a.name}
                </button>
                <button aria-label={'עריכת מדידת הזמן · ' + a.name} onClick={() => select(2)}>
                  {ms > 0 && <bdi>{shortDuration(ms)}</bdi>}
                  <Play size={12} fill="currentColor" />
                </button>
              </div>
            ))}
            {!top && nav}
          </div>
          <small className="flow-hint">
            <Hand size={14} />
            לחיצה על אזור בתצוגה מאפשרת לערוך אותו
          </small>
        </>
      )}
      <div className="segments" role="group" aria-label="עריכת אזור במסך">
        {tabs.map((v, i) => (
          <button key={v} aria-pressed={i === tab} onClick={() => select(i)}>
            {v}
          </button>
        ))}
      </div>
      <div className="flow-controls">
        {tab === 0 ? (
          <LookTiles />
        ) : tab === 1 ? (
          <>
            <LayoutControls part="rows" />
            <TextOptions />
            <PrefSwitch name="hideRowDetails" />
            <PrefSwitch name="plainColors" />
          </>
        ) : tab === 2 ? (
          <LayoutControls part="clock" />
        ) : (
          <>
            <LayoutControls part="nav" />
            <PrefSwitch name="oneHand" />
            <PrefSwitch name="keepScroll" />
            <button className="ve-more" onClick={() => open({ kind: 'visual', tab: 'touch' })}>
              <Hand size={17} />
              ניסוי מחוות
              <ChevronLeft size={16} />
            </button>
          </>
        )}
      </div>
      <button className="flow-next" aria-label="הישגים ומשוב" onClick={check}>
        <Sparkles size={18} />
        הישגים ומשוב <small>{name}</small>
        <ChevronLeft size={15} />
      </button>
      {browse && (
        <button className="flow-next" onClick={browse}>
          <Settings2 size={18} />
          כל ההגדרות <ChevronLeft size={15} />
        </button>
      )}
    </div>
  )
}

export function FeedbackPreview() {
  const { user, act, open, busy, goBack } = useLife()
  const { reduced, wallpaper } = useTheme()
  const [checked, set] = useState(true)
  const [step, advance] = useState(0)
  const p = user.prefs
  const active = p?.quietMarks ? 0 : p?.plainArt ? 1 : 2
  const count = checked ? 4 : 3
  function tryMark(i: number) {
    if (i !== 0) {
      if (p?.tones) prepareFeedback()
      feedback({ ...p, quietMarks: false })
    }
    advance((v) => v + 1)
  }
  return (
    <Dialog title="הישגים ומשוב" close={() => open(null)}>
      <div className="flow-trial customize" data-animated={!!active && !reduced}>
        <button
          className="flow-scene"
          aria-label="ניסוי סימון בנוף"
          onClick={() => {
            set(!checked)
            if (!checked) tryMark(active)
          }}
        >
          {wallpaper !== 'none' ? (
            <WinScene key={step} count={count} rate={count / 6} />
          ) : (
            <InkStroke sample demo rate={active === 2 ? count / 6 : 0} />
          )}
          <strong>
            {glowOn(p) ? 'השלמתי' : 'השלמת'} <b key={step}>{count}</b> פעילויות
          </strong>
        </button>
        <button
          className="flow-next"
          aria-pressed={checked}
          onClick={() => {
            set(!checked)
            if (!checked) tryMark(active)
          }}
        >
          <i key={step} data-checked={checked}>
            {checked && <CheckStroke size={16} />}
          </i>
          ניסוי סימון <small>בלי לשנות את היומן</small>
        </button>
        <div className="flow-tiles" role="group" aria-label="סוג המשוב">
          {levels.map((v, i) => (
            <button
              key={v}
              disabled={busy}
              aria-pressed={i === active}
              onClick={() => {
                set(true)
                tryMark(i)
                if (i !== active) act({ op: 'pref', key: 'plainArt', val: i !== 2, quietMarks: i === 0 })
              }}
            >
              <span>
                {i === 2 ? (
                  wallpaper === 'none' ? (
                    <InkStroke sample rate={0.75} />
                  ) : (
                    <HorizonScene rate={0.75} studio lights={4} />
                  )
                ) : (
                  <i data-checked data-level={i}>
                    <CheckStroke size={16} />
                  </i>
                )}
              </span>
              {v}
            </button>
          ))}
        </div>
        <MotionSwitch />
        <PrefSwitch name="hideRowDetails" />
        <details>
          <summary>אפשרויות נוספות</summary>
          <label className="tick">
            <span>ביטול מיידי אחרי פעולה</span>
            <input
              type="checkbox"
              disabled={busy}
              checked={!!user.features?.undo}
              onChange={(e) => act({ op: 'feature', key: 'undo', enabled: e.target.checked })}
            />
          </label>
          <label className="tick">
            <span>פעולות בלחיצה ארוכה</span>
            <input
              type="checkbox"
              disabled={busy}
              checked={!!user.features?.quick}
              onChange={(e) => act({ op: 'feature', key: 'quick', enabled: e.target.checked })}
            />
          </label>
          <PrefSwitch name="vibrate" />
          <PrefSwitch name="tones" />
          <PrefSwitch name="eveningRecap" />
          <PrefSwitch name="plainColors" />
          <PrefSwitch name="plainCalendar" />
          <PrefSwitch name="plainRing" />
          <PrefSwitch name="plainBooks" />
          <button className="ve-more" onClick={() => open({ kind: 'visual', tab: 'wins' })}>
            כל הגדרות ההישגים <ChevronLeft size={16} />
          </button>
        </details>
        <button className="primary" onClick={() => (goBack ? goBack() : open(null))}>
          סיום
        </button>
      </div>
    </Dialog>
  )
}
