import { mutate } from '../server/actions.mjs'
import { adoptHorizon, appearanceVersion, type Account } from '../model.ts'
import type { Command } from './common'

export type Connection = { enabled: boolean; pending: number; offline: boolean; conflict?: string }
export type ResponseData = { user: Account | null; now: number; connection?: Connection }
type Operation = { body: Command; nonce: string; at: number }
type Stored = {
  preparedLook?: number
  base: Account
  queue: Operation[]
  offset: number
  lastContact: number
  conflict?: string
}
const url = import.meta.env.BASE_URL
const key = 'ketzev-local-' + url
const shell = 'ketzev-shell-' + url
const archive = (id: string) => key + '-unsent-' + id
const failure = (message: string, status = 400) => Object.assign(new Error(message), { status })
const supported = () =>
  window.isSecureContext && 'serviceWorker' in navigator && 'caches' in window && 'locks' in navigator
export const canEnable = supported()
const read = (): Stored | null => JSON.parse(localStorage.getItem(key) || 'null')
function save(state: Stored) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    throw failure('אין מספיק מקום במכשיר. יש לפנות מקום ולנסות שוב')
  }
}
function clear(state: Stored) {
  if (state.queue.length) localStorage.setItem(archive(state.base.uid), JSON.stringify(state))
  localStorage.removeItem(key)
  if (canEnable) void caches.delete(shell)
}
export async function installWorker() {
  const base = new URL(url, location.href)
  await navigator.serviceWorker.register(new URL('life-worker.js', base), { scope: base.href })
  const reg = await navigator.serviceWorker.ready
  if (reg.scope !== base.href) throw new Error('Wrong scope')
}
export async function cacheShell() {
  await installWorker()
  const files: string[] = await (await fetch(url + 'app-shell.json')).json()
  const cache = await caches.open(shell)
  const urls = files.map((name) => new URL(name, new URL(url, location.href)).href)
  const previous = new Set((await cache.keys()).map((item) => item.url))
  if (urls.some((name) => !previous.has(name))) {
    await cache.addAll(urls)
    for (const item of await cache.keys()) if (!urls.includes(item.url)) await cache.delete(item)
  }
}
async function send(endpoint: string, body?: Command): Promise<ResponseData> {
  const res = await fetch(
    url + 'api/' + endpoint,
    body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {},
  )
  if (res.status >= 500) throw new TypeError('Network unavailable')
  const payload = await res.json()
  if (!res.ok) throw failure(payload.error, res.status)
  return payload
}
// Discard only obsolete styling commands, never the offline diary or its nonces.
// Keep the true server revision until the first successful upload.
// A choice about the look that waited on this device may belong to an option that is gone.
const looksOnly =
  'pref design style preset scene momentViews resetPrefs layout shortcuts tap counter choice'.split(' ')
function prepareLook(s: Stored) {
  const kept = s.queue.filter(({ body }) => !looksOnly.includes(String(body.op)) || accepted(s.base, body))
  if (kept.length !== s.queue.length) {
    s.queue = kept
    save(s)
  }
  if ((s.base.appearanceVersion ?? 0) >= appearanceVersion || s.preparedLook === appearanceVersion) return
  s.preparedLook = appearanceVersion
  save(s)
}
function accepted(base: Account, body: Command) {
  try {
    mutate(structuredClone(base), body, Date.now())
    return true
  } catch {
    return false
  }
}
function project(s: Stored) {
  const user = structuredClone(s.base)
  adoptHorizon(user)
  for (const change of s.queue) {
    mutate(user, change.body, change.at, change.nonce)
    user.revision++
  }
  return user
}
function local(s: Stored, offline = true): ResponseData {
  const user = project(s)
  if (offline || s.queue.length) {
    user.alerts = []
    user.inbox = []
  }
  return {
    user,
    now: Date.now() + s.offset,
    connection: { enabled: true, offline, pending: s.queue.length, conflict: s.conflict },
  }
}
function safeRetry(old: Account, current: Account, ops: Operation[]) {
  // This is the one revision contributed by the server's appearance migration.
  if (
    (old.appearanceVersion ?? 0) < appearanceVersion &&
    current.appearanceVersion === appearanceVersion &&
    current.revision === old.revision + 1
  )
    return true
  // Rebase independent edits only. Never overwrite another device's edits to the same day or timer.
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return ops.every(({ body }) => {
    const day = String(body.day),
      id = String(body.id)
    if (body.op === 'rating') return same(old.ratings?.[day], current.ratings?.[day])
    if (body.op === 'keep') return same(old.keeps?.[day], current.keeps?.[day])
    if (body.op === 'focus') return same(old.focus?.[day], current.focus?.[day])
    if (body.op === 'tick' || body.op === 'entry')
      return (
        same(old.log[day]?.[id], current.log[day]?.[id]) &&
        same(
          old.activities.find((a) => a.id === id),
          current.activities.find((a) => a.id === id),
        )
      )
    if (body.op === 'task')
      return (
        !body.id ||
        same(
          old.tasks?.find((t) => t.id === id),
          current.tasks?.find((t) => t.id === id),
        )
      )
    if (['start', 'stop', 'resume', 'pause', 'discard', 'nextRound'].includes(String(body.op)))
      return (
        same(old.timer, current.timer) &&
        same(old.others, current.others) &&
        same(old.log, current.log) &&
        same(old.activities, current.activities) &&
        old.boundary === current.boundary
      )
    return false
  })
}
function replace(s: Stored, r: ResponseData) {
  s.base = r.user!
  s.offset = r.now - Date.now()
  s.lastContact = Date.now()
  delete s.conflict
  save(s)
}
function statusOf(error: unknown) {
  return (error as { status?: number }).status
}
async function upload(s: Stored, force = false): Promise<ResponseData> {
  if (s.conflict && !force) return local(s, false)
  while (s.queue.length) {
    const op = s.queue[0]
    const post = () =>
      send('action', {
        ...op.body,
        uid: s.base.uid,
        revision: s.base.revision,
        replay: { nonce: op.nonce, at: op.at },
      })
    let result: ResponseData
    try {
      try {
        result = await post()
      } catch (err) {
        if (statusOf(err) !== 409) throw err
        const remote = await send('state')
        if (!remote.user || remote.user.uid !== s.base.uid) {
          clear(s)
          return remote
        }
        if (!force && !safeRetry(s.base, remote.user, s.queue)) throw err
        // Replay validated commands against the latest account, never write a client snapshot.
        const newBase = { ...s, base: remote.user }
        project(newBase)
        s.base = remote.user
        result = await post()
      }
      s.queue.shift()
      replace(s, result)
    } catch (error) {
      if (statusOf(error) === 401) {
        clear(s)
        return { user: null, now: Date.now() }
      }
      if (!statusOf(error)) return local(s)
      s.conflict =
        statusOf(error) === 409
          ? 'אותם נתונים השתנו גם במכשיר אחר. השינויים המקומיים ממתינים לבחירה שלך.'
          : (error as Error).message
      save(s)
      return local(s, false)
    }
  }
  return local(s, false)
}
async function run(endpoint: string, body?: Command): Promise<ResponseData> {
  let s = read()
  if (s) prepareLook(s)
  if (endpoint === 'enableLocal') {
    if (!canEnable) throw failure('שמירה במכשיר אינה נתמכת בדפדפן הזה')
    if (s?.queue.length) throw failure('יש לסנכרן קודם את השינויים הממתינים')
    const remote = await send('state')
    if (!remote.user || remote.user.uid !== body?.uid) throw failure('יש להיכנס שוב')
    await cacheShell()
    s = { base: remote.user, offset: remote.now - Date.now(), lastContact: Date.now(), queue: [] }
    save(s)
    return local(s, false)
  }
  if (s && endpoint === 'disableLocal') {
    if (s.queue.length) throw failure('יש לסנכרן את השינויים לפני הכיבוי')
    const remote = await send('state')
    clear(s)
    return remote
  }
  if (s && endpoint === 'resolve') {
    const remote = await send('state')
    if (remote.user?.uid !== s.base.uid) {
      clear(s)
      return remote
    }
    if (!s.conflict || body?.uid !== s.base.uid || body.revision !== s.base.revision + s.queue.length)
      throw failure('יש לרענן את התצוגה לפני הבחירה')
    if (body?.useLocal) return upload(s, true)
    s.queue = []
    replace(s, remote)
    return local(s, false)
  }
  if (!s || endpoint !== 'action') {
    if (s && endpoint !== 'state' && s.queue.length) throw failure('יש לסנכרן את השינויים לפני הפעולה הזאת')
    let response: ResponseData
    try {
      response = await send(endpoint, body)
    } catch (error) {
      if (endpoint !== 'state' || !s || statusOf(error) || Date.now() - s.lastContact > 30 * 86400000)
        throw error
      return local(s)
    }
    if (s && response.user?.uid !== s.base.uid) {
      clear(s)
      s = null
    }
    if (!s && response.user) {
      const id = response.user.uid
      const backup = localStorage.getItem(archive(id))
      if (backup) {
        s = JSON.parse(backup) as Stored
        prepareLook(s)
        save(s)
        localStorage.removeItem(archive(id))
      }
    }
    if (!s) return response
    if (s.queue.length) return upload(s)
    replace(s, response)
    return local(s, false)
  }
  if (!body || body.uid !== s.base.uid || body.revision !== s.base.revision + s.queue.length)
    throw failure('הנתונים התעדכנו בחלון אחר. אפשר לנסות שוב', 409)
  if (s.conflict) throw failure('יש לפתור את ההתנגשות בהגדרות המכשיר')
  if (body.op === 'undo' && s.queue.length) {
    s.queue.pop()
    save(s)
    return local(s)
  }
  const { uid, revision, ...command } = body
  const op = { body: command, nonce: crypto.randomUUID(), at: Date.now() + s.offset }
  if (!s.queue.length) {
    try {
      const response = await send('action', { ...body, replay: { nonce: op.nonce, at: op.at } })
      replace(s, response)
      return local(s, false)
    } catch (error) {
      if (statusOf(error)) throw error
    }
  }
  if (
    body.op === 'undo' ||
    body.op === 'snooze' ||
    body.op === 'alertAction' ||
    body.op === 'reminders' ||
    (body.op === 'feature' && body.key === 'reminders')
  )
    throw failure('לפעולה הזאת נדרש חיבור לרשת')
  s.queue.push(op)
  const result = local(s)
  save(s)
  return result
}
export function request(endpoint: string, body?: Command) {
  const job = () => run(endpoint, body)
  return canEnable ? navigator.locks.request(key, job) : job()
}
