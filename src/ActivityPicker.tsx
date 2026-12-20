import { Check, ChevronDown, Plus, Search } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { boardRows, counted, timed, type Activity } from '../model.ts'
import { Badge, pictures, useLife } from './common'

const nativePopover = 'popoverTargetElement' in HTMLButtonElement.prototype

// The same trigger can sit in the home card, a bottom dock or the expanded stopwatch.
function placePicker(trigger: HTMLElement, panel: HTMLElement) {
  const rect = trigger.getBoundingClientRect()
  const viewport = window.visualViewport
  const x = viewport?.offsetLeft ?? 0
  const y = viewport?.offsetTop ?? 0
  const width = viewport?.width ?? document.documentElement.clientWidth
  const height = viewport?.height ?? window.innerHeight
  const below = y + height - rect.bottom - 18
  const above = rect.top - y - 18
  const up = below < 300 && above > below
  panel.style.maxWidth = Math.max(0, width - 24) + 'px'
  panel.style.maxHeight = Math.min(386, height - 24, Math.max(158, up ? above : below)) + 'px'
  const aligned = rect.right - panel.offsetWidth
  const left = aligned < x + 12 ? rect.left : aligned
  panel.style.left = Math.max(x + 12, Math.min(left, x + width - panel.offsetWidth - 12)) + 'px'
  const top = up ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6
  panel.style.top = Math.max(y + 12, Math.min(top, y + height - panel.offsetHeight - 12)) + 'px'
  panel.dataset.side = up ? 'above' : 'below'
}

type Props = { item?: Activity; counter?: boolean; slim?: boolean }

export function ActivityPicker({ item, counter = false, slim = false }: Props) {
  const { user, plan, act, play, open, busy } = useLife()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const [shown, show] = useState(false)
  const [query, search] = useState('')
  const Icon = item ? pictures[item.icon] : Plus
  const label = counter ? 'בחירת פעילות למונה' : 'בחירת פעילות לסטופר'
  const add = () => open({ kind: 'activity', tracking: counter ? 'count' : 'timer' })

  function dismiss() {
    panel.current?.hidePopover?.()
    show(false)
    trigger.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (!shown) {
      search('')
      return
    }
    const button = trigger.current!
    const menu = panel.current!
    const list = options.current!
    // Focus a row, never the search field. Opening the picker should not summon the keyboard.
    const current =
      list.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? menu.querySelector('button')
    current?.focus({ preventScroll: true })
    const update = () => {
      placePicker(button, menu)
      const row = document.activeElement
      if (row instanceof HTMLButtonElement && list.contains(row)) {
        list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2
      }
    }
    update()
    const outside = (e: Event) => {
      if (e.target instanceof Node && !menu.contains(e.target) && !button.contains(e.target)) {
        menu.hidePopover?.()
        show(false)
      }
    }
    const scroll = (e: Event) => {
      if (e.target instanceof Node && menu.contains(e.target)) return
      const rect = button.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) outside(e)
      else placePicker(button, menu)
    }
    const viewport = window.visualViewport
    const observer = new ResizeObserver(update)
    observer.observe(menu)
    observer.observe(button)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', scroll, true)
    viewport?.addEventListener('resize', update)
    viewport?.addEventListener('scroll', update)
    document.addEventListener('focusin', outside)
    if (!nativePopover) document.addEventListener('pointerdown', outside)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', scroll, true)
      viewport?.removeEventListener('resize', update)
      viewport?.removeEventListener('scroll', update)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('pointerdown', outside)
    }
  }, [shown])

  const scoped = shown && !counter && plan && !user.timer ? boardRows(user, plan) : []
  const list = scoped.some((a) => !a.archived && timed(a)) ? scoped : user.activities
  const items = shown ? list.filter((a) => !a.archived && (counter ? counted(a) : timed(a))) : []
  const filter = query.trim().toLowerCase()
  const matches = filter ? items.filter((a) => a.name.toLowerCase().includes(filter)) : items
  const choose = (activity: Activity) => {
    dismiss()
    if (item?.id === activity.id) return
    if (!counter && user.timer) return play(activity.id)
    act({ op: counter ? 'counter' : 'select', id: activity.id })
  }
  const directAdd = counter && !item
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={slim ? 'mini-pick' : 'choose'}
        aria-label={counter ? label : label + ', ' + (item?.name || '')}
        aria-expanded={directAdd ? undefined : shown}
        aria-controls={directAdd ? undefined : id}
        popoverTarget={directAdd || !nativePopover ? undefined : id}
        onClick={directAdd ? add : nativePopover ? undefined : () => show(!shown)}
        onKeyDown={(e) => {
          if (!directAdd && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            if (!shown) e.currentTarget.click()
            else panel.current?.querySelector('button')?.focus()
          }
        }}
      >
        <Icon size={counter ? 16 : 17} />
        <span>
          {!counter && user.timer?.rest ? 'הפסקה' : item?.name || (counter ? 'הוספת פעילות' : 'בחירת פעילות')}
        </span>
        {!counter && !!user.others?.length && <bdi>+{user.others.length}</bdi>}
        <ChevronDown size={slim ? 14 : 16} />
      </button>
      <div
        id={id}
        ref={panel}
        popover={nativePopover ? 'auto' : undefined}
        onToggle={(e) => show(e.newState === 'open')}
        className="activity-popup"
        role="group"
        aria-label={label}
        onTouchStart={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            dismiss()
            return
          }
          const input = e.target instanceof HTMLInputElement
          if (input && e.key === 'Enter' && matches.length && !busy && !e.nativeEvent.isComposing) {
            e.preventDefault()
            choose(matches[0])
            return
          }
          const arrow = e.key === 'ArrowDown' || e.key === 'ArrowUp'
          if (!arrow && (input || (e.key !== 'Home' && e.key !== 'End'))) return
          e.preventDefault()
          const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button:enabled'))
          const index = controls.indexOf(e.target as HTMLElement)
          if (e.key === 'Home') controls[0]?.focus()
          else if (e.key === 'End') controls.at(-1)?.focus()
          else controls.at((index + (e.key === 'ArrowDown' ? 1 : -1)) % controls.length)?.focus()
        }}
      >
        {shown && (
          <>
            {items.length > 7 && (
              <label className="activity-search">
                <Search size={17} />
                <input
                  type="search"
                  aria-label="חיפוש פעילות"
                  placeholder="חיפוש פעילות"
                  value={query}
                  onChange={(e) => {
                    if (options.current) options.current.scrollTop = 0
                    search(e.target.value)
                  }}
                />
              </label>
            )}
            <div className="activity-options" ref={options}>
              {matches.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={item?.id === a.id}
                  disabled={busy}
                  onClick={() => choose(a)}
                >
                  <Badge item={a} />
                  <span dir="auto">{a.name}</span>
                  {!counter && user.others?.some((t) => t.id === a.id) && <small>במדידה</small>}
                  {item?.id === a.id && <Check size={18} aria-hidden="true" />}
                </button>
              ))}
              {!matches.length && <p role="status">לא נמצאה פעילות</p>}
            </div>
            <button
              type="button"
              className="activity-add"
              onClick={() => {
                dismiss()
                add()
              }}
            >
              <Plus size={18} />
              {counter ? 'הוספת מונה' : 'הוספת פעילות'}
            </button>
          </>
        )}
      </div>
    </>
  )
}
