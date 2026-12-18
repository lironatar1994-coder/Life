import { createServer } from 'vite'
import { createApp } from './server/app.mjs'

const api = createApp()
const vite = await createServer({
  server: { host: '127.0.0.1', port: 5173, proxy: { '/api': 'http://127.0.0.1:4178' } },
})
api.listen(4178, '127.0.0.1')
await vite.listen()
vite.printUrls()
