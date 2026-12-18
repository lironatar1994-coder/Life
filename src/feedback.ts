import type { Preferences } from '../model.ts'
let audio: AudioContext | undefined
export function prepareFeedback() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    /* Optional hardware feedback must not affect saving. */
  }
}
export function feedback(p?: Preferences) {
  if (p?.vibrate && navigator.vibrate) navigator.vibrate(14)
  if (!p?.tones || audio?.state !== 'running') return
  try {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime
    osc.frequency.setValueAtTime(660, t)
    osc.frequency.setValueAtTime(880, t + 0.046)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.045, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.165)
  } catch {
    /* Sound may be unavailable even if the context is active. */
  }
}
