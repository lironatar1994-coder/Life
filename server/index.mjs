import { createApp } from './app.mjs'

const port = Number(process.env.PORT || 4177)
createApp().listen(port, '127.0.0.1', () => console.log(`Ketzev · http://127.0.0.1:${port}`))
