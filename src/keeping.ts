import { useEffect, useState } from 'react'

// Typed text survives closing a row, switching days or tabs, and a change made elsewhere.
// `base` is what was saved when typing began, `opened` is what the field showed at that moment.
export type Field = { text: string; opened: string; base: string }
export const touched = (f: Field) => f.text !== f.opened

// What to save, given what is stored right now.
export function settle(f: Field, current: string, both = false) {
  if (current === f.base || current === f.text) return f.text
  // The entry changed while this form was open. An untouched field never writes an old value back.
  if (!touched(f)) return current
  if (!both || !current) return f.text
  // Something was added elsewhere: add it here as well. Two different texts are both kept.
  if (f.base && current.startsWith(f.base)) return f.text + current.slice(f.base.length)
  return f.text.includes(current) ? f.text : current.includes(f.text) ? current : current + '\n' + f.text
}

type Options = { start?: string; kept?: Field; restored?: boolean; both?: boolean; follow?: boolean }
// `both` joins two versions of a note. `follow` is for amounts: the newest total always wins.
export function useField(current: string, { start = current, kept, restored, both, follow }: Options = {}) {
  const fresh = { text: current, opened: current, base: current }
  const [field, set] = useState<Field>(() => {
    if (kept && kept.base === current) return kept
    if (kept && !follow) return { ...fresh, text: settle(kept, current, both) }
    return { text: start, opened: restored ? current : start, base: current }
  })
  useEffect(() => {
    set((f) => (f.base === current || (!follow && touched(f) && f.text !== current) ? f : fresh))
  }, [current])
  return { ...field, write: (text: string) => set((f) => ({ ...f, text })) }
}

export type Pending = { note: Field; page: Field; book: Field; km: Field; minutes: Field }
// In this tab only, until it is saved or cleared.
export const pending = new Map<string, Pending>()

// The same promise for a single box of text: a sentence for the day, a note in the journal.
const loose = new Map<string, string>()
export const looseText = (key: string) => loose.get(key)
export const clearLoose = (key: string) => loose.delete(key)
export function useLoose(key: string, saved: string, on = true) {
  const [text, set] = useState(() => (on && loose.get(key)) || saved)
  return {
    text,
    waiting: on && loose.has(key),
    write(next: string) {
      set(next)
      if (next === saved) loose.delete(key)
      else if (on) loose.set(key, next)
    },
    clear: () => loose.delete(key),
  }
}
