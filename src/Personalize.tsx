import { useState } from 'react'
import {
  Bell,
  Check,
  ChevronLeft,
  Droplets,
  Palette,
  RotateCcw,
  Smartphone,
  TreePine,
  Vibrate,
  VolumeX,
  X,
} from 'lucide-react'
import { horizonOn, looks, optionValues } from '../model.ts'
import { useLife } from './common'
import { ModePicker, useTheme } from './Appearance'
import { useDropdown } from './Dropdown'
import { play, prepareFeedback, soundNames } from './feedback'
import { LookPreview, useLookPreview } from './LookPreview'
import { HorizonScene, MotionButton, MotionChoice } from './HorizonScene'
import { InkStroke } from './Living'
import { colors, paletteNames, swatch } from './themeColors'
import { displayLabels, displayOptions, titleChoice } from './displayText'

const tabs = ['מראות', 'צבעים', 'טקסט', 'צליל']

export function TextOptions() {
  const { user, act, busy } = useLife()
  const p = user.prefs
  const [custom, change] = useState(p?.headlineText ?? '')
  const active = titleChoice(p)
  const [editing, edit] = useState(active === 'custom')
  return (
    <div className="text-options">
      <div className="font-picker" role="group" aria-label={displayLabels.typeface}>
        {optionValues.typeface.map((face, i) => (
          <button
            key={face}
            data-font={face}
            disabled={busy}
            aria-pressed={(p?.typeface ?? 'signature') === face}
            onClick={() => act({ op: 'pref', key: 'typeface', val: face })}
          >
            <b aria-hidden="true">אב</b>
            {displayOptions.typeface[i]}
          </button>
        ))}
      </div>
      <div className="look-sizes" role="group" aria-label={displayLabels.font}>
        {optionValues.font.map((size, i) => (
          <button
            key={size}
            data-size={p?.plainChoices ? undefined : size}
            disabled={busy}
            aria-pressed={(p?.font ?? 'normal') === size}
            onClick={() => act({ op: 'pref', key: 'font', val: size })}
          >
            {displayOptions.font[i]}
          </button>
        ))}
      </div>
      {horizonOn(p) && (
        <>
          <div className="look-sizes look-heading" role="group" aria-label={displayLabels.headline}>
            {optionValues.headline.map((key, i) => (
              <button
                key={key}
                disabled={busy}
                aria-pressed={editing ? key === 'custom' : active === key}
                onClick={() => {
                  edit(key === 'custom')
                  if (key !== 'custom') void act({ op: 'headline', key })
                }}
              >
                {displayOptions.headline[i]}
              </button>
            ))}
          </div>
          {editing && (
            <form
              className="custom-headline"
              onSubmit={async (e) => {
                e.preventDefault()
                if (custom.trim())
                  await act({ op: 'headline', key: 'custom', text: custom.trim() }, 'הכותרת נשמרה')
              }}
            >
              <input
                aria-label="הכותרת שלי"
                dir="auto"
                placeholder="למשל, בקצב שלי"
                maxLength={32}
                value={custom}
                onChange={(e) => change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') e.stopPropagation()
                }}
              />
              <button
                disabled={
                  busy || !custom.trim() || (active === 'custom' && custom.trim() === p?.headlineText)
                }
              >
                שמירה
              </button>
            </form>
          )}
        </>
      )}
    </div>
  )
}

function Presets() {
  const { preview, controls, id } = useLookPreview()
  const { act, busy } = useLife()
  const { palette, wallpaper, lighting, dark, wallBottom, saving } = useTheme()
  return (
    <>
      <div className="look-scenes" data-preview={!!preview}>
        {Object.entries(looks).map(([key, look]) => {
          const match =
            look.palette === palette &&
            look.wallpaper === wallpaper &&
            (wallpaper === 'none' || (!wallBottom && look.lighting === lighting))
          return (
            <button
              key={key}
              aria-pressed={match}
              disabled={busy || saving}
              aria-label={look.title}
              {...controls(look, () => act({ op: 'look', key }))}
              style={colors(look.palette, dark)}
            >
              <span className="look-thumb">
                {look.wallpaper === 'none' ? (
                  <span className="look-paper" aria-hidden="true">
                    אב
                    <InkStroke sample />
                  </span>
                ) : (
                  <HorizonScene rate={0.5} sample={look} />
                )}
              </span>
              <span>
                {look.title}
                {match && <Check size={14} />}
              </span>
            </button>
          )
        })}
        {preview && <LookPreview look={preview} />}
      </div>
      <span className="look-hint" id={id} aria-live="polite">
        {preview ? 'תצוגה מקדימה · ' + preview.title : 'לחיצה ארוכה לתצוגת יום שלם'}
      </span>
      <MotionChoice />
    </>
  )
}

function QuickColors() {
  const { palette, dark, choose } = useTheme()
  return (
    <>
      <div className="look-paints">
        {optionValues.palette.map((id) => {
          const sw = swatch(id, dark)
          return (
            <button
              key={id}
              aria-pressed={palette === id}
              aria-label={paletteNames[id]}
              title={paletteNames[id]}
              onClick={() => choose({ key: 'palette', val: id })}
            >
              <span style={{ background: dark ? sw.accent : sw.deep, color: dark ? sw.paper : '#fff' }}>
                {id === palette && <Check size={17} />}
              </span>
            </button>
          )
        })}
      </div>
      <ModePicker />
    </>
  )
}

// Hear it, choose it, done. Nothing opens and nothing plays before the first tap.
export function SoundOptions() {
  const { user, act, busy } = useLife()
  const p = user.prefs
  const on = !!p?.tones
  const chosen = p?.soundSet ?? 'drops'
  const hear = (set: typeof chosen) => {
    prepareFeedback()
    ;[1, 2, 3, 4].forEach((n) => window.setTimeout(() => play(set, 'done', n), 50 + n * 170))
  }
  return (
    <div className="sound-options">
      <div className="sound-sets" role="group" aria-label="גוון הצליל">
        <button
          aria-pressed={!on}
          disabled={busy}
          onClick={() => act({ op: 'pref', key: 'tones', val: false })}
        >
          <VolumeX size={20} />
          ללא
        </button>
        {optionValues.soundSet.map((set, i) => {
          const Icon = [Droplets, Bell, TreePine][i]
          return (
            <button
              key={set}
              aria-pressed={on && chosen === set}
              disabled={busy}
              onClick={async () => {
                hear(set)
                if (chosen !== set || !p?.soundSet) await act({ op: 'pref', key: 'soundSet', val: set })
                if (!on) await act({ op: 'pref', key: 'tones', val: true })
              }}
            >
              <Icon size={20} />
              {soundNames[i]}
            </button>
          )
        })}
      </div>
      <small>כל השלמה מנגנת את הצליל הבא בסולם. יום מלא מסתיים באקורד.</small>
      {'vibrate' in navigator && (
        <button
          className="sound-touch"
          role="switch"
          aria-checked={!!p?.vibrate}
          disabled={busy}
          onClick={() => {
            if (!p?.vibrate) navigator.vibrate?.(14)
            void act({ op: 'pref', key: 'vibrate', val: !p?.vibrate })
          }}
        >
          <Vibrate size={18} />
          רטט עדין בסימון
          <i aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function Personalize() {
  const { open, user, act, busy } = useLife()
  const { palette, saving } = useTheme()
  const menu = useDropdown()
  const [section, change] = useState(0)
  const [confirm, ask] = useState(false)
  return (
    <>
      <button
        className="look-trigger"
        aria-label="עריכת המראה"
        title="עריכת המראה"
        {...menu.trigger}
        onClick={(event) => {
          ask(false)
          menu.trigger.onClick(event)
        }}
      >
        <span>
          <Palette size={16} />
          <b>עיצוב</b>
        </span>
      </button>
      {menu.panel(
        'עריכת המראה',
        <>
          <div className="look-top">
            <strong>המראה שלי</strong>
            <small aria-live="polite">{busy || saving ? 'שומר…' : paletteNames[palette]}</small>
            {section === 0 && <MotionButton />}
            <button onClick={menu.close} aria-label="סגירת העיצוב">
              <X size={18} />
            </button>
          </div>
          <div className="look-tabs" role="group" aria-label="אפשרויות עיצוב">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={i === section}
                onClick={() => {
                  change(i)
                  ask(false)
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="look-body">
            {section === 0 ? (
              <Presets />
            ) : section === 1 ? (
              <QuickColors />
            ) : section === 2 ? (
              <TextOptions key={user.prefs?.headlineText} />
            ) : (
              <SoundOptions />
            )}
          </div>
          <div className="look-links">
            {confirm ? (
              <>
                <button
                  disabled={busy || saving}
                  onClick={async () => {
                    if (await act({ op: 'look', key: 'reset' }, 'מראה אופק הוחזר')) {
                      ask(false)
                      change(0)
                    }
                  }}
                >
                  איפוס למראה אופק
                </button>
                <button onClick={() => ask(false)}>ביטול</button>
              </>
            ) : (
              <>
                <button
                  aria-label="תצוגה בנייד"
                  className="look-visual"
                  onClick={() => {
                    menu.close()
                    open({ kind: 'visual' })
                  }}
                >
                  <Smartphone size={16} />
                  <span>תצוגה בנייד</span>
                </button>
                <button
                  onClick={() => {
                    menu.close()
                    open({ kind: 'themes', text: section === 2, walls: section === 0 })
                  }}
                >
                  כל אפשרויות העיצוב <ChevronLeft size={16} />
                </button>
                <button disabled={busy || saving} onClick={() => ask(true)}>
                  <RotateCcw size={14} />
                  איפוס
                </button>
              </>
            )}
          </div>
        </>,
        'look-menu',
      )}
    </>
  )
}
