import { useState } from 'react'
import { Check, ChevronDown, CircleAlert, Copy, Play, Plus } from 'lucide-react'
import { sessionLabel, templates, type Activity, type PlanKey } from '../model.ts'
import { tinted } from './common'
import { Disc } from './Glow'
import { WorldArt } from './PlanWorld'

// An error belongs next to the button that caused it, above the keyboard.
export function FormError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <p className="error nw-error" role="alert">
      <CircleAlert size={19} />
      <span>{children}</span>
    </p>
  )
}

// The row exactly as it will look on the Today screen. It changes with every choice in the form.
export function ActivityPreview({
  item,
  name,
  goal,
  unit,
  repeat,
}: {
  item: Pick<Activity, 'icon' | 'color' | 'tracking'>
  name: string
  goal: number
  unit: string
  repeat?: number | null
}) {
  const counts = item.tracking === 'count' || goal > 1
  const steps = counts ? Math.max(1, Math.min(goal, 99)) : (repeat ?? 1)
  const [n, set] = useState(steps)
  const now = Math.min(n, steps),
    done = counts ? now >= steps : now > 0
  const detail =
    item.tracking === 'count'
      ? steps === 1
        ? unit
        : now + ' מתוך ' + steps + ' ' + (unit || 'פעמים')
      : counts
        ? now + ' מתוך ' + steps + ' פעמים'
        : done && item.tracking === 'timer'
          ? '25 דק׳'
          : done && now > 1
            ? sessionLabel(now)
            : ''
  return (
    <button
      type="button"
      className="nw-preview"
      data-done={done || undefined}
      data-instant
      {...tinted(item)}
      aria-label="ניסוי סימון, כך זה ייראה היום"
      onClick={() => set(now >= steps ? 0 : now + 1)}
    >
      <Disc
        key={String(done)}
        size={32}
        win={{
          a: item as Activity,
          e: { done, ms: 0, note: '', book: '', page: '' },
          ms: 0,
          done,
          part: now / steps,
          facts: [],
        }}
      />
      <span>
        <b>{name.trim() || 'הפעילות שלי'}</b>
        <small>{detail || (done ? 'כך זה ייראה אחרי סימון' : 'כך זה ייראה היום')}</small>
      </span>
      {item.tracking === 'timer' ? (
        <i>
          <Play size={13} fill="currentColor" />
        </i>
      ) : counts && !done ? (
        <i>
          <Plus size={16} />
        </i>
      ) : null}
    </button>
  )
}

const lead: PlanKey[] = ['general', 'prayer', 'fitness']
export function TemplateCards({
  value,
  pick,
  guest,
}: {
  value: string
  pick: (key: string) => void
  guest: boolean
}) {
  const [all, show] = useState(false)
  const keys = Object.keys(templates).filter((k): k is PlanKey => k !== 'empty')
  const visible = all ? [...lead, ...keys.filter((k) => !lead.includes(k))] : lead
  return (
    <fieldset className="nw-templates">
      <legend>איך להתחיל?</legend>
      <div>
        {visible.map((key) => (
          <button
            key={key}
            type="button"
            className="nw-template"
            aria-pressed={value === key}
            onClick={() => pick(key)}
          >
            <span>
              <WorldArt name={key} />
              {value === key && (
                <i>
                  <Check size={14} strokeWidth={3} />
                </i>
              )}
            </span>
            {templates[key]}
          </button>
        ))}
      </div>
      <div className="nw-template-lines">
        <button type="button" aria-pressed={value === 'empty'} onClick={() => pick('empty')}>
          <Plus size={17} />
          {templates.empty}
        </button>
        {guest && (
          <button type="button" aria-pressed={value === 'copy'} onClick={() => pick('copy')}>
            <Copy size={16} />
            עם נתוני ההדגמה
          </button>
        )}
        <button type="button" data-more aria-expanded={all} onClick={() => show(!all)}>
          {all ? 'פחות תבניות' : 'עוד תבניות'}
          <ChevronDown size={17} />
        </button>
      </div>
    </fieldset>
  )
}
