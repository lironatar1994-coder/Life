self.addEventListener('push', (event) => {
  const alert = event.data.json()
  event.waitUntil(
    self.registration.showNotification('קצב · תזכורת', {
      body: alert.name,
      data: alert,
      actions:alert.snooze?[{action:'10',title:'עוד 10 דקות'},{action:'60',title:'עוד שעה'}]:[],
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
      if(['10','60'].includes(event.action)){
        try{
          const {uid,id,day}=event.notification.data
          const {user}=await (await fetch(new URL('api/state',self.registration.scope))).json()
          if(user?.uid!==uid)return
          const res=await fetch(new URL('api/action',self.registration.scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid,id,day,op:'snooze',minutes:+event.action,revision:user.revision})})
          if(res.ok)return
        }catch{}
      }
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
