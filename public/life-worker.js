const at = (path) => new URL(path, self.registration.scope).href
const tagOf = (item) => 'life-' + (item.kind === 'evening' ? 'evening' : item.id) + '-' + item.day
const show = (title, body, item, more) =>
  self.registration.showNotification(title, {
    body,
    data: item,
    lang: 'he',
    dir: 'rtl',
    icon: at('icon-192.png'),
    tag: tagOf(item),
    ...more,
  })
self.addEventListener('push', (event) => {
  const alert = event.data.json()
  const actions = []
  if (alert.action)
    actions.push({
      action: alert.action,
      title: alert.action === 'play' ? 'התחלת מדידה' : alert.plus ? 'הוספת יחידה' : 'בוצע',
    })
  if (alert.later) actions.push({ action: String(alert.later), title: 'עוד ' + alert.later + ' דקות' })
  else if (alert.snooze)
    actions.push({ action: '10', title: 'עוד 10 דקות' }, { action: '60', title: 'עוד שעה' })
  event.waitUntil(
    show(alert.title || alert.name, alert.body || 'השעה שבחרתי לזה', alert, { actions: actions.slice(0, 2) }),
  )
})

// Everything said after a mark is read from what the server holds, so it never claims more than was saved.
const stateOf = async () =>
  (await (await fetch(at('api/state'), { signal: AbortSignal.timeout(12000) })).json()).user
const post = (body) =>
  fetch(at('api/action'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  })
// Weekly goals and rest days are weighed only inside the app. When unsure, the count is told instead.
function dayComplete(user, day) {
  const date = new Date(day + 'T12:00:00')
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  return user.activities.every((a) => {
    if (a.archived || a.since > day || user.log[day]?.[a.id]?.done) return true
    if (a.once) return a.once !== day
    if (user.features?.weekly && a.weeklyTargets) return false
    return a.monthly ? date.getDate() !== Math.min(last, a.monthly) : !a.days.includes(date.getDay())
  })
}
function acknowledgement(user, item) {
  const a = user?.uid === item.uid && user.activities.find((x) => x.id === item.id)
  if (!a) return
  const entry = user.log[item.day]?.[item.id]
  if (entry?.done) {
    const n = user.activities.filter((x) => user.log[item.day]?.[x.id]?.done).length
    const body = dayComplete(user, item.day)
      ? 'היום הושלם'
      : item.plain
        ? 'נרשם להיום'
        : n === 1
          ? 'השלמה ראשונה היום'
          : 'כבר ' + n + ' השלמות היום'
    return ['הושלם · ' + a.name, body]
  }
  if (item.plus && entry?.reps && a.lastAlert === item.day + '/' + item.time)
    return [
      'נוסף · ' + a.name,
      item.plain ? 'נרשם להיום' : entry.reps + ' מתוך ' + (a.goal || 1) + ' ' + (a.unit || 'פעמים'),
    ]
}
const tell = async (item, more) => {
  for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    if (page.url.startsWith(self.registration.scope))
      page.postMessage({ kind: 'life-reminder', uid: item.uid, ...more })
}
const notSaved = (item) =>
  show(item.name, 'לא נשמר. אפשר לנסות שוב מתוך האפליקציה', { ...item, note: Date.now() }, { silent: true })
const command = (item, revision) => ({
  uid: item.uid,
  id: item.id,
  day: item.day,
  time: item.time,
  revision,
})

// The mark is answered in the same place, quietly, and the answer leaves on its own.
async function mark(item) {
  let user
  try {
    user = await stateOf()
    if (user?.uid === item.uid && !acknowledgement(user, item)) {
      const res = await post({ ...command(item, user.revision), op: 'alertAction', action: 'check' })
      user = res.ok ? (await res.json()).user : await stateOf()
    }
  } catch {
    // The connection may have dropped after the server had already saved.
    user = await stateOf().catch(() => undefined)
  }
  const words = acknowledgement(user, item)
  if (!words) return notSaved(item)
  const note = Date.now()
  await show(...words, { ...item, note }, { silent: true })
  await tell(item, { group: false })
  await new Promise((resolve) => setTimeout(resolve, 4000))
  for (const n of await self.registration.getNotifications({ tag: tagOf(item) }))
    if (n.data?.note === note) n.close()
}
async function putOff(item, minutes) {
  try {
    const user = await stateOf()
    if (user?.uid === item.uid) {
      const res = await post({ ...command(item, user.revision), op: 'snooze', minutes })
      if (res.ok) return tell(item, { group: false })
    }
  } catch {}
  return notSaved(item)
}
async function openApp(item, address, message) {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const existing = pages.find((client) => client.url.startsWith(self.registration.scope))
  if (!existing) return self.clients.openWindow(self.registration.scope + address)
  await tell(item, message)
  return existing.focus()
}
self.addEventListener('notificationclick', (event) => {
  const item = event.notification.data
  if (event.action === 'check') return event.waitUntil(mark(item))
  event.notification.close()
  if (item.kind === 'evening')
    return event.waitUntil(openApp(item, '?quick=wins&day=' + item.day, { wins: item.day }))
  if (['10', '60', String(item.later)].includes(event.action))
    return event.waitUntil(putOff(item, +event.action))
  event.waitUntil(
    (async () => {
      if (event.action === 'play') {
        try {
          const user = await stateOf()
          if (user?.uid !== item.uid) return
          const res = await post({ ...command(item, user.revision), op: 'alertAction', action: 'play' })
          if (res.ok) return tell(item, { group: false })
        } catch {}
      }
      return openApp(item, item.group ? '?quick=inbox' : '', { group: item.group })
    })(),
  )
})

// Only the public app shell goes into Cache Storage. Never intercept API requests.
const shellName = 'ketzev-shell-' + new URL(self.registration.scope).pathname
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  const relative = req.url.slice(self.registration.scope.length).split('?')[0]
  if (
    relative &&
    !/^(assets\/[^/]+|boot.js|mark.svg|sun.svg|twilight.svg|icon-\d+.png|quick-(check|wins|play).png|life.webmanifest|quick.webmanifest)$/.test(
      relative,
    )
  )
    return
  event.respondWith(
    (async () => {
      const key = relative ? req.url : self.registration.scope
      const cached = () => caches.match(key, { cacheName: shellName })
      if (relative.startsWith('assets/')) {
        const hit = await cached()
        if (hit) return hit
      }
      try {
        const result = await fetch(req)
        if (result.status < 500) return result
        return (await cached()) || result
      } catch {
        return (await cached()) || Response.error()
      }
    })(),
  )
})
