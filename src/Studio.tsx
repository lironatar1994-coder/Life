import { useState, useRef } from 'react'
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Eye,
  EyeOff,
  Undo2,
  Check,
  Timer,
  CalendarDays,
  LayoutGrid,
  SlidersHorizontal,
  ChartNoAxesColumn,
  ChevronLeft,
  Layers3,
} from 'lucide-react'
import {
  blockOrders,
  clock,
  currentDesign,
  toolNames,
  type Design,
  type HomeStyle,
  type Tool,
} from '../model.ts'
import { Dialog, Context, useLife } from './common'
import { visualClasses } from './Preferences'
import { Grid, Chart, MainTool } from './Tracker'
import { tools } from './Tools'
import { useTheme } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { LookGrid } from './Looks'

const styles = [
  ['simple', 'פשוט', 'טבלה וסימונים בלבד', LayoutGrid],
  ['everyday', 'יומיומי', 'טבלה שבועית, התקדמות וסטופר קומפקטי', CalendarDays],
  ['measure', 'מדידות', 'טיימר גדול, כמויות וזמנים לכל פעילות', Timer],
  ['pro', 'מתקדם', 'מדידות, רצפים וגרף שבועי', ChartNoAxesColumn],
  ['custom', 'אישי', 'בחירת רכיבים ועריכת הסדר בעצמך', SlidersHorizontal],
] as const
// The first window of a new account. It says what the app is about, and lets it be made personal.
export function Welcome() {
  const { open } = useLife()
  const { wallpaper } = useTheme()
  return (
    <Dialog title="הקצב שלי מתחיל כאן" close={() => open(null)}>
      <div className="nw-welcome">
        <div className="nw-welcome-scene" data-paper={wallpaper === 'none' || undefined}>
          {wallpaper === 'none' ? (
            <b aria-hidden="true">
              אב
              <InkStroke sample demo rate={0.6} />
            </b>
          ) : (
            <HorizonScene rate={0.5} lights={3} studio />
          )}
        </div>
        <p>כל מה שמסומן היום יופיע ראשון, בצבע.</p>
        <h3>איך זה ייראה?</h3>
        <LookGrid />
        <button className="setting-line" onClick={() => open({ kind: 'plans' })}>
          <i className="ve-symbol">
            <Layers3 size={17} />
          </i>
          <span>בחירת תבנית מוכנה</span>
          <ChevronLeft size={17} />
        </button>
        <button className="primary" onClick={() => open(null)}>
          יאללה, ליום הראשון
        </button>
      </div>
    </Dialog>
  )
}
export function Styles() {
  const { user, open, act, busy, go, today } = useLife()
  async function apply(key: HomeStyle | 'original' | 'custom') {
    if (key === 'custom') return open({ kind: 'studio' })
    const prior = user.originalDesign?.prefs.start
    if (await act({ op: 'style', key }, 'הפריסה עודכנה')) {
      const start = user.prefs?.classicView ? 'week' : 'day'
      go('track', key === 'original' && prior && prior !== 'last' ? prior : start, today)
      open(null)
    }
  }
  return (
    <Dialog title="סגנון שימוש" close={() => open(null)}>
      <div className="styles-list">
        <p>הפעילויות והיומן נשמרים. אפשר לחזור לפריסה המקורית.</p>
        {styles.map(([key, label, hint, Icon]) => (
          <button
            className="area-row"
            key={key}
            aria-label={label}
            disabled={busy}
            onClick={() => apply(key)}
          >
            <span className="area-symbol">
              <Icon size={20} />
            </span>
            <span>
              <strong>{label}</strong>
              <small>{hint}</small>
            </span>
            <ChevronLeft size={18} />
          </button>
        ))}
        {!!user.originalDesign && (
          <button className="text-btn center" onClick={() => apply('original')} disabled={busy}>
            <Undo2 size={16} />
            שחזור הפריסה המקורית
          </button>
        )}
      </div>
    </Dialog>
  )
}
type Part = 'tool' | 'board' | 'chart'
const hiddenKey = { tool: 'hideTool', board: 'hideBoard', chart: 'hideChart' } as const
const names = { board: 'טבלת המעקב', tool: 'הכלי הראשי', chart: 'גרף שבועי' }
export function Studio() {
  const ctx = useLife()
  const { user, open, act, busy, go, today } = ctx
  const [views, update] = useState<Design[]>(() => {
    const design = currentDesign(user)
    if (!user.prefs?.classicView) {
      const p = design.prefs
      if (p.dayChart === false || (p.hideChart === undefined && !p.dayChart)) p.hideChart = true
      if (design.layout.tool === 'timer' && !p.watchCard) p.hideTool = true
      if (!p.showGreeting && !user.prefs?.horizon) p.hideHello = true
    }
    return [design]
  })
  const { layout, prefs } = views.at(-1)!
  const order = blockOrders[prefs.order || 'default']
  const patch = (next: Design['prefs'], changes: Partial<Design['layout']> = {}) =>
    update([...views.slice(-39), { prefs: { ...prefs, ...next }, layout: { ...layout, ...changes } }])
  function heading(change: Design['prefs']) {
    patch({
      ...(prefs.bare ? { bare: false, hideBoard: false, hideChart: true, hideTool: true } : {}),
      ...change,
    })
  }
  const hide = (part: Part) =>
    part === 'board'
      ? !!prefs.hideBoard && !prefs.bare
      : !!prefs.bare || !!prefs[hiddenKey[part]] || (part === 'tool' && layout.tool === 'none')
  function toggle(part: Part) {
    const off = hide(part)
    const other: Design['prefs'] = prefs.bare
      ? { hideTool: true, hideChart: true, hideBoard: false, bare: false }
      : {}
    patch(
      { ...other, [hiddenKey[part]]: !off },
      part === 'tool' && layout.tool === 'none' ? { tool: 'timer' } : {},
    )
  }
  function move(part: Part, to: number) {
    const arr: Part[] = [...order]
    if (to < 0 || to >= arr.length || arr[to] === part) return
    arr.splice(arr.indexOf(part), 1)
    arr.splice(to, 0, part)
    const key = (Object.keys(blockOrders) as (keyof typeof blockOrders)[]).find(
      (k) => blockOrders[k].join() === arr.join(),
    )
    if (key) patch({ order: key })
  }
  const holder = useRef<HTMLDivElement>(null)
  const [over, mark] = useState(-1)
  function target(y: number) {
    const rows = Array.from(holder.current?.querySelectorAll('.studio-part') || [])
    let nearest = -1,
      delta = Infinity
    rows.forEach((x, i) => {
      const r = x.getBoundingClientRect(),
        d = Math.max(0, r.top - y, y - r.bottom)
      if (d < delta) {
        delta = d
        nearest = i
      }
    })
    return nearest
  }
  const live = {
    ...user,
    timer: null,
    others: [],
    layout,
    prefs: { ...user.prefs, ...prefs, floatTimer: false, dockWatch: false },
  }
  const visible = order.filter((x) => !hide(x)).length
  const save = async () => {
    const applied = user.prefs?.classicView
      ? prefs
      : {
          ...prefs,
          dayChart: !hide('chart'),
          watchCard: !hide('tool') && layout.tool === 'timer',
          showGreeting: !prefs.hideHello,
        }
    if (await act({ op: 'design', view: { prefs: applied, layout } }, 'המסך עודכן')) {
      go('track', ctx.period, ctx.anchor)
      open(null)
    }
  }
  return (
    <Dialog changed={views.length > 1} title="התאמת המסך" close={() => open(null)}>
      <div className="studio">
        <div className="studio-help">
          <small>גרירה לסידור · עין להסתרה</small>
          <button className="text-btn" disabled={views.length < 2} onClick={() => update(views.slice(0, -1))}>
            <Undo2 size={15} />
            ביטול שינוי
          </button>
        </div>
        <div className="studio-parts" ref={holder}>
          {order.map((part, i) => {
            const hidden = hide(part),
              label = names[part],
              Icon = hidden ? EyeOff : Eye
            return (
              <section
                key={part}
                className={'studio-part' + (over === i ? ' dropping' : '') + (hidden ? ' hidden-part' : '')}
              >
                <div className="part-head">
                  <span
                    className="grip"
                    aria-hidden="true"
                    onPointerDown={(e) => {
                      if (e.button !== 0) return
                      e.currentTarget.setPointerCapture(e.pointerId)
                      mark(i)
                    }}
                    onPointerMove={(e) => {
                      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                      const dialog = e.currentTarget.closest('dialog')
                      if (dialog) {
                        const rect = dialog.getBoundingClientRect()
                        if (e.clientY > rect.bottom - 72) dialog.scrollTop += 13
                        if (e.clientY < rect.top + 72) dialog.scrollTop -= 13
                      }
                      mark(target(e.clientY))
                    }}
                    onPointerUp={(e) => {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        move(part, target(e.clientY))
                        mark(-1)
                      }
                    }}
                    onPointerCancel={() => mark(-1)}
                  >
                    <GripVertical size={18} />
                  </span>
                  <strong>{label}</strong>
                  <button
                    disabled={i === 0}
                    aria-label={'העלאה · ' + label}
                    onClick={() => move(part, i - 1)}
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    disabled={i === 2}
                    aria-label={'הורדה · ' + label}
                    onClick={() => move(part, i + 1)}
                  >
                    <ArrowDown size={17} />
                  </button>
                  <button
                    aria-label={(hidden ? 'הצגה · ' : 'הסתרה · ') + label}
                    disabled={!hidden && visible === 1}
                    onClick={() => toggle(part)}
                  >
                    <Icon size={18} />
                  </button>
                </div>
                {!hidden && (
                  <>
                    <div className="part-controls">
                      {part === 'board' && (
                        <select
                          aria-label="צפיפות הטבלה"
                          value={prefs.density || 'normal'}
                          onChange={(e) => patch({ density: e.target.value as Design['prefs']['density'] })}
                        >
                          <option value="normal">צפיפות רגילה</option>
                          <option value="compact">קומפקטית</option>
                          <option value="roomy">מרווחת</option>
                        </select>
                      )}
                      {part === 'tool' && (
                        <>
                          <select
                            aria-label="הכלי הראשי"
                            value={layout.tool}
                            onChange={(e) => patch({}, { tool: e.target.value as Tool })}
                          >
                            {toolNames
                              .filter((k) => k !== 'none')
                              .map((k) => (
                                <option value={k} key={k}>
                                  {tools[k].label}
                                </option>
                              ))}
                          </select>
                          {['timer', 'countdown'].includes(layout.tool) && (
                            <select
                              aria-label="גודל הסטופר"
                              value={prefs.watchSize || 'full'}
                              onChange={(e) =>
                                patch({ watchSize: e.target.value as Design['prefs']['watchSize'] })
                              }
                            >
                              <option value="full">מלא</option>
                              <option value="compact">קומפקטי</option>
                              <option value="auto">אוטומטי</option>
                            </select>
                          )}
                        </>
                      )}
                      {part === 'chart' && (
                        <select
                          aria-label="סוג הגרף"
                          value={layout.graph}
                          onChange={(e) => patch({}, { graph: e.target.value as 'progress' | 'time' })}
                        >
                          <option value="progress">אחוז השלמה</option>
                          <option value="time">זמן פעילות</option>
                        </select>
                      )}
                    </div>
                    <Context.Provider
                      value={{ ...ctx, user: live, period: 'week', anchor: today, elapsed: 0 }}
                    >
                      <div inert className={'part-preview preview-' + part + ' ' + visualClasses(live.prefs)}>
                        {part === 'board' ? (
                          <Grid />
                        ) : part === 'chart' ? (
                          <Chart />
                        ) : (
                          <MainTool tool={layout.tool} />
                        )}
                      </div>
                    </Context.Provider>
                    {part === 'tool' && ['timer', 'countdown'].includes(layout.tool) && (
                      <label className="tick">
                        הצמדה מעל הניווט בנייד
                        <input
                          type="checkbox"
                          checked={!!prefs.dockWatch}
                          onChange={(e) => patch({ dockWatch: e.target.checked })}
                        />
                      </label>
                    )}
                  </>
                )}
              </section>
            )
          })}
        </div>
        <div className="customize">
          <label className="tick">
            פריסה חסכונית בנייד
            <input
              type="checkbox"
              checked={!!prefs.phoneHome}
              onChange={(e) => patch({ phoneHome: e.target.checked })}
            />
          </label>
          <label className="tick">
            הצגת הברכה
            <input
              type="checkbox"
              checked={!prefs.hideHello && !prefs.bare}
              onChange={(e) => heading({ hideHello: !e.target.checked })}
            />
          </label>
          <label className="tick">
            הצגת התאריך
            <input
              type="checkbox"
              checked={!prefs.hideDate && !prefs.bare}
              onChange={(e) => heading({ hideDate: !e.target.checked })}
            />
          </label>
        </div>
        <div className="studio-save">
          <button className="primary" data-save disabled={busy || !visible} onClick={save}>
            <Check size={17} />
            שמירת הפריסה
          </button>
        </div>
      </div>
    </Dialog>
  )
}
export function WatchInfo() {
  const { user, open, elapsed, stats, today, busy, act } = useLife()
  const timer = user.timer
  const item = user.activities.find((a) => a.id === timer?.id)
  return (
    <Dialog title={item?.name || 'פרטי המדידה'} close={() => open(null)}>
      {timer && item ? (
        <div className="form">
          <div className="measure-total">
            {timer.start === null ? 'בהשהיה' : 'זמן המדידה'}
            <strong dir="ltr">{clock(elapsed)}</strong>
          </div>
          {timer.began && (
            <p>
              התחלה ·{' '}
              <bdi>
                {new Date(timer.began).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
              </bdi>
            </p>
          )}
          {!timer.rest && (
            <button
              className="setting-line"
              onClick={() => open({ kind: user.prefs?.runs ? 'runs' : 'entry', id: item.id, day: today })}
            >
              זמן שנשמר היום <bdi>{clock(stats.entry(item.id, today).ms)}</bdi>
              <ChevronLeft size={17} />
            </button>
          )}
          {timer.limit && user.prefs?.extendTimer ? (
            <button
              className="secondary"
              disabled={busy}
              onClick={async () => {
                if (await act({ op: 'extendTimer' })) open(null)
              }}
            >
              הוספת חמש דקות
            </button>
          ) : null}
          {!timer.rest && (
            <button className="primary" onClick={() => open({ kind: 'finishTimer' })}>
              סיום ושמירה
            </button>
          )}
          <button className="text-btn center nw-danger" onClick={() => open({ kind: 'discard' })}>
            {timer.rest ? 'סיום ההפסקה בלי לשמור' : 'סיום בלי לשמור את הזמן'}
          </button>
        </div>
      ) : (
        <p>המדידה הסתיימה</p>
      )}
    </Dialog>
  )
}
