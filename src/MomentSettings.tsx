import { useState } from 'react'
import {
  AlignJustify,
  BookOpen,
  ChartNoAxesColumn,
  ChevronLeft,
  Image,
  LayoutGrid,
  ListChecks,
  PanelsTopLeft,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Sunset,
  Table2,
  Timer,
} from 'lucide-react'
import { momentLinks, momentViews, looks, type MomentLink } from '../model.ts'
import { Dialog, useLife } from './common'
import { WinScene } from './Achievements'
import { useTheme } from './Appearance'
import { useClockView } from './VisualSettings'
import { PrefSwitch } from './Preferences'

const icons = [Sunset, Image, Table2, BookOpen, ChartNoAxesColumn, PanelsTopLeft]
export function MomentOptions() {
  const { user, busy, act, open, goBack } = useLife()
  const p = user.prefs
  const all = momentViews.every((k) => p?.[k])
  const hidden = (
    [
      'plainFlow',
      'plainHub',
      'plainRing',
      'plainStats',
      'plainCalendar',
      'plainBooks',
      'plainChoices',
      'plainNotes',
      'plainDay',
      'hideDayProgress',
      'hideDailyTotal',
      'bare',
      'flatJournal',
      'monthTimes',
    ] as const
  ).filter((k) => p?.[k])
  return (
    <Dialog title="רגעים" close={() => open(null)}>
      <div className="moment-options customize">
        <button
          className="moment-cover flow-scene"
          aria-pressed={all}
          disabled={busy}
          onClick={() => act({ op: 'momentViews', enabled: !all })}
        >
          <WinScene count={4} rate={0.7} />
          <strong>{all ? 'כיבוי כל התצוגות' : 'הפעלת כל התצוגות'}</strong>
          <small>היום, הטבלה, היומן, הנתונים וההגדרות</small>
        </button>
        {momentViews.map((name, i) => {
          const Icon = icons[i]
          return (
            <div className="moment-option" key={name}>
              <Icon size={19} />
              <PrefSwitch name={name} />
            </div>
          )
        })}
        <label className="tick">
          <span>ביטול מיידי אחרי פעולה</span>
          <input
            type="checkbox"
            data-instant
            checked={!!user.features?.undo}
            disabled={busy}
            onChange={(e) => act({ op: 'feature', key: 'undo', enabled: e.target.checked })}
          />
        </label>
        {hidden.length > 0 && (
          <details>
            <summary>תצוגות שהוסתרו בהעדפות שלך</summary>
            {hidden.map((k) => (
              <PrefSwitch name={k} key={k} />
            ))}
          </details>
        )}
        <button className="primary" onClick={() => (goBack ? goBack() : open(null))}>
          סיום
        </button>
      </div>
    </Dialog>
  )
}

export function MomentHub({ visit }: { visit: (part: number) => void }) {
  const { user, open, act, busy, stats, today } = useLife()
  const { wallpaper } = useTheme()
  const { mode, countdown } = useClockView()
  const p = user.prefs
  const [edit, editing] = useState(false)
  const pins = user.options?.momentLinks ?? momentLinks.slice(0, 3)
  const actions = {
    land: [
      Image,
      'נוף',
      'נוף וצבעים',
      Object.values(looks).find((l) => l.wallpaper === wallpaper)?.title || 'מותאם',
      () => visit(0),
      'lagoon',
    ],
    reward: [
      Sparkles,
      'משוב',
      'הישגים ומשוב',
      p?.quietMarks ? 'שקט' : p?.plainArt ? 'סימון' : 'אור בנוף',
      () => open({ kind: 'feedbackPreview' }),
      'purple',
    ],
    time: [
      Timer,
      countdown ? 'טיימר' : 'סטופר',
      'מדידת זמן',
      mode === 'row' ? 'בשורה' : mode === 'other' ? 'כלי אחר' : 'בכרטיס',
      () => visit(2),
      'amber',
    ],
    activities: [
      ListChecks,
      'פעילויות',
      'הפעילויות שלי',
      String(user.activities.filter((a) => !a.archived).length) + ' פעילויות',
      () => open({ kind: 'manage' }),
      'sky',
    ],
    rows: [
      AlignJustify,
      'שורות',
      'תצוגת השורות',
      p?.density === 'compact' ? 'צפוף' : p?.density === 'roomy' ? 'מרווח' : 'רגיל',
      () => visit(1),
      'blue',
    ],
    navigation: [
      LayoutGrid,
      'ניווט',
      'ניווט וכפתור הוספה',
      p?.plusRight ? 'ימין' : 'שמאל',
      () => visit(3),
      'sky',
    ],
  } as const
  function item(k: MomentLink, tile: boolean) {
    const [Icon, short, name, val, run, color] = actions[k]
    const on = pins.includes(k)
    const change = () =>
      act({ op: 'choice', key: 'momentLinks', val: on ? pins.filter((v) => v !== k) : [...pins, k] })
    return (
      <button
        key={k}
        className={tile ? 'moment-tile' : 'moment-item'}
        data-color={color}
        aria-label={edit ? (on ? 'הסרת הקיצור ' : 'נעיצת ') + name : name}
        disabled={edit && (busy || (!on && pins.length === 3))}
        onClick={edit ? change : run}
      >
        <i>
          <Icon size={tile ? 22 : 19} />
        </i>
        <b>{tile ? short : name}</b>
        <small>{val}</small>
        {edit ? on ? <PinOff size={16} /> : <Pin size={16} /> : !tile && <ChevronLeft size={16} />}
      </button>
    )
  }
  const { done, count } = stats.progress(today)
  return (
    <div className="moment-hub">
      {!edit && !p?.hideSample && (
        <button className="moment-cover flow-scene" onClick={() => visit(0)}>
          <WinScene count={done} rate={count ? done / count : 0} />
          <strong>המראה שלי</strong>
          <small>עריכה בתצוגה חיה</small>
          <i>
            <Pencil size={16} />
          </i>
        </button>
      )}
      <div className="flow-line">
        <h3>{edit ? 'עד שלושה קיצורים' : 'הקיצורים שלי'}</h3>
        <button onClick={() => editing(!edit)}>{edit ? 'סיום' : 'עריכה'}</button>
      </div>
      <div className="moment-tiles">
        {pins.map((k) => item(k, true))}
        {!edit && pins.length < 3 && (
          <button className="moment-tile" onClick={() => editing(true)}>
            <Plus size={19} />
            הוספה
          </button>
        )}
      </div>
      {momentLinks.filter((k) => !pins.includes(k)).map((k) => item(k, false))}
      {!edit && (
        <>
          <button className="moment-item" aria-label="רגעים" onClick={() => open({ kind: 'momentOptions' })}>
            <i>
              <Settings2 size={19} />
            </i>
            <b>רגעים</b>
            <small>בחירת תצוגות</small>
            <ChevronLeft size={16} />
          </button>
          <button className="moment-item" onClick={() => visit(-2)}>
            <i>
              <SlidersHorizontal size={19} />
            </i>
            <b>כל ההגדרות</b>
            <ChevronLeft size={16} />
          </button>
        </>
      )}
    </div>
  )
}
