self.addEventListener('push', (event) => {
  const alert = event.data.json()
  event.waitUntil(
    self.registration.showNotification('קצב · תזכורת', {
      body: alert.name,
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
      const pages = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const existing = pages.find((client) =>
        client.url.startsWith(self.registration.scope),
      )
      if (existing) return existing.focus()
      return self.clients.openWindow(self.registration.scope)
    })(),
  )
})
