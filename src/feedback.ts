import { useState } from 'react'
import type { Preferences } from '../model.ts'

export type CheckMark = { key: string }

// UI-only marks can overlap when several activities are checked in quick succession.
export function useCheckMotion(motion?: Preferences['motion']) {
  const [marks, setMarks] = useState<CheckMark[]>([])
  const draw = (key: string, done: boolean) => {
    if (!done || motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMarks((active) => (active.some((m) => m.key === key) ? active.filter((m) => m.key !== key) : active))
      return
    }
    const current = { key }
    setMarks((active) => [...active.filter((m) => m.key !== key), current])
    window.setTimeout(
      () => setMarks((active) => active.filter((m) => m !== current)),
      motion === 'soft' ? 210 : 640,
    )
  }
  return [marks, draw] as const
}

let audio: AudioContext | undefined
export function prepareFeedback() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    /* Optional hardware feedback must not affect saving. */
  }
}

// One language for touch and sound. The strength follows what happened, and each completion
// plays the next note of the scale, so a day builds its own short melody.
export type Beat = 'step' | 'done' | 'goal' | 'day'
export const soundNames = ['טיפות', 'פעמונים', 'עץ']
const buzz: Record<Beat, number | number[]> = {
  step: 8,
  done: 14,
  goal: [12, 60, 18],
  day: [14, 80, 14, 80, 24],
}
const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]
type Voice = { partials: [number, number][]; fade: number; type: OscillatorType; drop?: number }
const voices: Record<NonNullable<Preferences['soundSet']>, Voice> = {
  drops: { partials: [[1, 1], [2, 0.22]], fade: 0.3, type: 'sine', drop: 1.35 }, // prettier-ignore
  bells: { partials: [[1, 0.8], [2.76, 0.26], [5.4, 0.08]], fade: 1.1, type: 'sine' }, // prettier-ignore
  wood: { partials: [[1, 1], [3.93, 0.2]], fade: 0.17, type: 'triangle' }, // prettier-ignore
}
function note(ctx: AudioContext, voice: Voice, pitch: number, at: number, loud: number) {
  for (const [ratio, share] of voice.partials) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      fade = voice.fade / Math.sqrt(ratio)
    osc.type = voice.type
    osc.frequency.setValueAtTime(pitch * ratio * (voice.drop ?? 1), at)
    if (voice.drop) osc.frequency.exponentialRampToValueAtTime(pitch * ratio, at + 0.045)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(loud * share, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + fade)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + fade + 0.02)
  }
}
// nth is the number of completions today, including this one.
export function play(set: Preferences['soundSet'], beat: Beat = 'done', nth = 1) {
  if (audio?.state !== 'running') return
  try {
    const voice = voices[set ?? 'drops'],
      t = audio.currentTime + 0.005,
      pitch = scale[Math.min(scale.length, Math.max(1, nth)) - 1]
    if (beat === 'day') [0, 2, 3, 5].forEach((i, n) => note(audio!, voice, scale[i], t + n * 0.11, 0.06))
    else note(audio, voice, beat === 'step' ? scale[0] / 2 : pitch, t, beat === 'step' ? 0.035 : 0.07)
  } catch {
    /* Sound may be unavailable even if the context is active. */
  }
}
export function feedback(p?: Preferences, beat: Beat = 'done', nth = 1) {
  if (p?.quietMarks) return
  if (p?.vibrate && navigator.vibrate) navigator.vibrate(buzz[beat])
  if (p?.tones) play(p.soundSet, beat, nth)
}
