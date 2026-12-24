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
    self.registration.showNotification('קצב · תזכורת', {
      body: alert.name,
      data: alert,
      actions: actions.slice(0, 2),
      lang: 'he',
      dir: 'rtl',
      icon: new URL('mark.svg', self.registration.scope).href,
      tag: 'life-' + alert.id + '-' + alert.day,
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const item = event.notification.data
      const send = async (group) => {
        for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
          if (page.url.startsWith(self.registration.scope))
            page.postMessage({ kind: 'life-reminder', group, uid: item.uid })
      }
      const direct = ['check', 'play'].includes(event.action)
      if (direct || ['10', '60', String(item.later)].includes(event.action)) {
        try {
          const { uid, id, day } = event.notification.data
          const { user } = await (await fetch(new URL('api/state', self.registration.scope))).json()
          if (user?.uid !== uid) return
          const res = await fetch(new URL('api/action', self.registration.scope), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid,
              id,
              day,
              op: direct ? 'alertAction' : 'snooze',
              action: event.action,
              time: item.time,
              minutes: direct ? undefined : +event.action,
              revision: user.revision,
            }),
          })
          if (res.ok) return send(false)
        } catch {}
      }
      const pages = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const existing = pages.find((client) => client.url.startsWith(self.registration.scope))
      if (existing) {
        await send(item.group)
        return existing.focus()
      }
      return self.clients.openWindow(self.registration.scope + (item.group ? '?quick=inbox' : ''))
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
    !/^(assets\/[^/]+|boot.js|mark.svg|sun.svg|twilight.svg|icon-\d+.png|life.webmanifest|quick.webmanifest)$/.test(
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
