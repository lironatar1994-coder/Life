import { Check, ChevronLeft } from 'lucide-react'
import { pictures, tinted, useLife } from './common'
import { hourOf, milestone, type Win } from './proud'

// The mark of something done. The same disc on every screen, in the color of its activity.
export function Disc({ win, size = 26, icon = false }: { win: Win; size?: number; icon?: boolean }) {
  const Icon = pictures[win.a.icon]
  const { style, ...tint } = tinted(win.a)
  return (
    <i
      className="disc"
      aria-hidden="true"
      data-part={win.done ? undefined : true}
      {...tint}
      style={{ ...style, '--size': size + 'px', '--part': win.part * 100 + '%' } as React.CSSProperties}
    >
      {icon || !win.done ? (
        <Icon size={size * 0.54} strokeWidth={2.3} />
      ) : (
        <Check size={size * 0.62} strokeWidth={3.2} />
      )}
    </i>
  )
}

// A round number reached today. It is a record of what was done, not a prize for doing more.
export function Stamp({ n }: { n: number }) {
  return (
    <span className="stamp" title={'הפעם ה־' + n}>
      פעם {n}
    </span>
  )
}

export function WinChip({ win, day, onClick }: { win: Win; day: string; onClick?: () => void }) {
  const { open } = useLife()
  return (
    <button
      className="win-chip"
      {...tinted(win.a)}
      onClick={onClick ?? (() => open({ kind: 'entry', id: win.a.id, day }))}
    >
      <Disc win={win} size={20} />
      <b>{win.a.name}</b>
      {win.facts[0] && <small>{win.facts[0]}</small>}
    </button>
  )
}

export function WinRow({
  win,
  day,
  onClick,
  expanded,
}: {
  win: Win
  day: string
  onClick?: () => void
  expanded?: boolean
}) {
  const { open, user } = useLife()
  const round = milestone(user, win.a.id, day)
  const few = user.prefs?.fewNumbers
  const detail = [win.at && win.done && !few ? 'ב־' + hourOf(win.at) : '', ...win.facts]
    .filter(Boolean)
    .join(' · ')
  const text = win.e.book || win.e.note
  return (
    <button
      className="win-row"
      aria-expanded={expanded}
      {...tinted(win.a)}
      onClick={onClick ?? (() => open({ kind: 'entry', id: win.a.id, day }))}
    >
      <Disc win={win} size={34} icon />
      <span>
        <b>
          {win.a.name}
          {round > 0 && !few && <Stamp n={round} />}
        </b>
        {detail && <small>{detail}</small>}
        {text && <em>{text}</em>}
      </span>
      {win.done ? (
        <Check className="win-tick" size={18} strokeWidth={3} aria-label="הושלם" />
      ) : (
        <ChevronLeft size={16} />
      )}
    </button>
  )
}
