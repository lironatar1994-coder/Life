import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Search } from 'lucide-react'

const nativePopover = 'popoverTargetElement' in HTMLButtonElement.prototype

// The trigger can sit in the header, a scrolled table, a bottom dock or an open dialog.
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
  panel.style.maxHeight = Math.min(386, height - 24, Math.max(190, up ? above : below)) + 'px'
  const aligned = rect.right - panel.offsetWidth
  const left = aligned < x + 12 ? rect.left : aligned
  panel.style.left = Math.max(x + 12, Math.min(left, x + width - panel.offsetWidth - 12)) + 'px'
  const top = up ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6
  panel.style.top = Math.max(y + 12, Math.min(top, y + height - panel.offsetHeight - 12)) + 'px'
  panel.dataset.side = up ? 'above' : 'below'
}

export function useDropdown() {
  const id = useId()
  const [button, show] = useState<HTMLButtonElement | null>(null)
  function close() {
    show(null)
    button?.focus({ preventScroll: true })
  }
  const link = {
    'aria-expanded': !!button,
    'aria-controls': button ? id : undefined,
    popoverTarget: button && nativePopover ? id : undefined,
  }
  const trigger = {
    ...link,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault()
      show(button ? null : e.currentTarget)
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show(e.currentTarget)
      }
    },
  }
  function panel(label: string, content: ReactNode, className = '') {
    if (!button) return null
    // Keep palette inheritance and dialog focus rules without inheriting toolbar/table styles.
    return createPortal(
      <Popup id={id} label={label} button={button} hide={show} className={className}>
        {content}
      </Popup>,
      button.closest('dialog, .appearance') ?? document.body,
    )
  }
  return { trigger, link, show, close, panel, shown: !!button }
}

type PopupProps = {
  id: string
  label: string
  button: HTMLButtonElement
  hide: (value: null) => void
  className: string
  children: ReactNode
}
function Popup({ id, label, button, hide, className, children }: PopupProps) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const menu = panel.current!
    menu.showPopover?.()
    const update = () => {
      placePicker(button, menu)
      const row = document.activeElement
      const list = row?.parentElement
      if (row instanceof HTMLButtonElement && list?.classList.contains('picker-list') && menu.contains(row)) {
        if (
          row.offsetTop < list.scrollTop ||
          row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight
        )
          list.scrollTop =
            row.previousElementSibling instanceof HTMLElement &&
            list.clientHeight >= row.offsetHeight + row.previousElementSibling.offsetHeight
              ? row.previousElementSibling.offsetTop
              : row.offsetTop
      }
    }
    // Opening a long list should reveal the current choice without summoning the phone keyboard.
    const current =
      menu.querySelector<HTMLButtonElement>('button[aria-pressed="true"]:enabled') ??
      menu.querySelector<HTMLButtonElement>('button:enabled')
    current?.focus({ preventScroll: true })
    update()
    const outside = (e: Event) => {
      if (e.target instanceof Node && !menu.contains(e.target) && !button.contains(e.target)) hide(null)
    }
    const scroll = (e: Event) => {
      if (e.target instanceof Node && menu.contains(e.target)) return
      const rect = button.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) hide(null)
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
  }, [button, hide])
  return (
    <div
      id={id}
      ref={panel}
      popover={nativePopover ? 'auto' : undefined}
      onToggle={(e) => {
        if (e.target === e.currentTarget && e.newState === 'closed') hide(null)
      }}
      className={'smart-popup ' + className}
      role="group"
      aria-label={label}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          hide(null)
          button.focus({ preventScroll: true })
          return
        }
        const input = e.target instanceof HTMLInputElement ? e.target : null
        if (input && input.type !== 'search') return
        const arrow = e.key === 'ArrowDown' || e.key === 'ArrowUp'
        if (!arrow && (input || (e.key !== 'Home' && e.key !== 'End'))) return
        e.preventDefault()
        const controls = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>('input:enabled,button:enabled'),
        )
        const index = controls.indexOf(e.target as HTMLElement)
        if (e.key === 'Home') controls[0]?.focus()
        else if (e.key === 'End') controls.at(-1)?.focus()
        else controls.at((index + (e.key === 'ArrowDown' ? 1 : -1)) % controls.length)?.focus()
      }}
    >
      {children}
    </div>
  )
}

type Choice = {
  id: string
  name: string
  icon?: ReactNode
  selected?: boolean
  description?: string
  meta?: string | false
  pick: () => void
}

export function Choices({
  items,
  searchLabel,
  disabled,
  empty = 'לא נמצאו תוצאות',
}: {
  items: Choice[]
  searchLabel?: string
  disabled?: boolean
  empty?: string
}) {
  const list = useRef<HTMLDivElement>(null)
  const [query, search] = useState('')
  const searchable = !!searchLabel && items.length > 7
  const filter = searchable && query.trim().toLowerCase()
  const matches = filter
    ? items.filter((a) => (a.name + ' ' + (a.description || '')).toLowerCase().includes(filter))
    : items
  return (
    <>
      {searchable && (
        <label className="picker-search">
          <Search size={17} />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={query}
            onChange={(e) => {
              if (list.current) list.current.scrollTop = 0
              search(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                if (filter && !disabled) matches[0]?.pick()
              }
            }}
          />
        </label>
      )}
      <div className="picker-list" ref={list}>
        {matches.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.selected}
            aria-label={item.name}
            title={item.description}
            aria-description={[item.description, item.meta].filter(Boolean).join(' · ') || undefined}
            disabled={disabled}
            onClick={item.pick}
          >
            {item.icon}
            <span dir="auto">
              {item.name}
              {item.description && <small>{item.description}</small>}
            </span>
            {item.meta && <small>{item.meta === 'מועדף' ? '★' : item.meta}</small>}
            {item.selected && <Check size={18} aria-hidden="true" />}
          </button>
        ))}
        {!matches.length && <p role="status">{empty}</p>}
      </div>
    </>
  )
}
