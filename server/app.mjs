import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { brotliCompress, constants, gzip } from 'node:zlib'
import { homedir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fresh, keyOf, templates, isPlan, adoptHorizon, appearanceVersion } from '../model.ts'
import { dueAlerts, reminderService } from './reminders.mjs'
import { check, mutate, value } from './actions.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const dbPath = join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'share'), 'Ketzev', 'life.sqlite')
const mime = {
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}
const derive = promisify(scrypt)
const digest = (text) => createHash('sha256').update(text).digest('hex')
const hash = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
const ttl = 30 * 86400000
const origin = process.env.KETZEV_ORIGIN
const cookieOptions = (origin ? 'Path=/life/; Secure' : 'Path=/') + '; HttpOnly; SameSite=Strict'

// The app is a few large text files. Each one is compressed once per release and kept in memory.
const squeeze = {
  br: (data) => promisify(brotliCompress)(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
  gzip: (data) => promisify(gzip)(data, { level: 9 }),
}
const packed = new Map()
function pack(file, version, content, accepted = '') {
  const encoding = /\bbr\b/.test(accepted) ? 'br' : /\bgzip\b/.test(accepted) ? 'gzip' : ''
  if (!encoding || content.length < 1024 || !/\.(js|css|html|svg|webmanifest)$/.test(file)) return { content }
  const key = encoding + ':' + file
  if (packed.get(key)?.version !== version)
    packed.set(key, { version, body: squeeze[encoding](content).catch(() => null) })
  return { encoding, body: packed.get(key).body, content }
}

function passwordOf(p) {
  check(typeof p === 'string' && p.trim().length >= 8 && p.length <= 128, 'הסיסמה צריכה להכיל 8 עד 128 תווים')
  return p
}
async function bodyOf(req) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 'בקשה לא תקינה', 415)
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    check(length <= 32768, 'הבקשה גדולה מדי', 413)
    chunks.push(chunk)
  }
  let body
  try {
    body = JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    check(false)
  }
  check(body && typeof body === 'object' && !Array.isArray(body))
  return body
}
export function migrateAppearance(db) {
  // One transaction on upgrade. Later restarts leave every new choice untouched.
  db.exec('BEGIN IMMEDIATE')
  try {
    const older = db
      .prepare("SELECT id FROM users WHERE coalesce(json_extract(data,'$.appearanceVersion'),0) < ?")
      .all(appearanceVersion)
    const read = db.prepare('SELECT data FROM users WHERE id=?')
    const save = db.prepare('UPDATE users SET data=?,rev=rev+1 WHERE id=?')
    for (const { id } of older) {
      const data = JSON.parse(read.get(id).data)
      if (adoptHorizon(data)) save.run(JSON.stringify(data), id)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function createApp(file = process.env.KETZEV_DB || dbPath) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, username TEXT UNIQUE, salt TEXT, password BLOB, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, uid TEXT REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_user ON sessions(uid);
    CREATE TABLE IF NOT EXISTS receipts(uid TEXT REFERENCES users(id) ON DELETE CASCADE,
      nonce TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(uid,nonce));
    CREATE INDEX IF NOT EXISTS receipt_time ON receipts(created);`)
  migrateAppearance(db)
  const reminders = reminderService(db)
  const get = (token) =>
    db
      .prepare('SELECT u.* FROM users u JOIN sessions s ON u.id=s.uid WHERE s.token=? AND s.expires>?')
      .get(token, Date.now())
  const byUsername = (name) => db.prepare('SELECT * FROM users WHERE username=?').get(name)
  const attempts = new Map()
  // An undo belongs to the exact account revision and session. Keep it only briefly.
  const recent = new Map()
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    )
    res.setHeader('Cache-Control', 'no-store')
    const send = (payload, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(payload))
    }
    try {
      const path = req.url.split('?')[0]
      check(/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(req.headers.host), 'כתובת לא מאושרת', 403)
      if (path === '/app-shell.json' && req.method === 'GET')
        return send([
          './',
          'boot.js',
          'mark.svg',
          'life.webmanifest',
          'quick.webmanifest',
          'sun.svg',
          'twilight.svg',
          'icon-192.png',
          'icon-512.png',
          'quick-check.png',
          'quick-wins.png',
          'quick-play.png',
          ...readdirSync(join(dist, 'assets'))
            .filter((s) => /^[a-zA-Z0-9._-]+\.(woff2|css|js)$/.test(s))
            .map((s) => 'assets/' + s),
        ])
      if (!path.startsWith('/api/')) {
        const name = path === '/' ? 'index.html' : path.slice(1)
        const type = mime[extname(name)]
        check(req.method === 'GET' && /^(assets\/)?[a-zA-Z0-9._-]+$/.test(name) && type, 'לא נמצא', 404)
        const file = join(dist, name)
        let content, version
        try {
          version = statSync(file).mtimeMs
          content = readFileSync(file)
        } catch {
          check(false, 'יש לבנות את היישום תחילה', 404)
        }
        const { encoding, body } = pack(file, version, content, req.headers['accept-encoding'])
        const small = body && (await body)
        const headers = { 'Content-Type': type, Vary: 'Accept-Encoding' }
        if (small) headers['Content-Encoding'] = encoding
        // Names in assets/ change with their content, so a copy on the phone is always the right one.
        if (name.startsWith('assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable'
        res.writeHead(200, headers)
        return res.end(small || content)
      }
      const allowed = origin || 'http://' + req.headers.host
      check(!req.headers.origin || req.headers.origin === allowed, 'מקור לא מאושר', 403)
      if (origin && req.method === 'POST') check(req.headers.origin === origin, 'מקור לא מאושר', 403)
      check(req.headers['sec-fetch-site'] !== 'cross-site', 'מקור לא מאושר', 403)
      let token = digest(req.headers.cookie?.match(/(?:^|;\s*)ketzev=([a-f0-9]{64})(?:;|$)/)?.[1] || '')
      const reply = () => {
        const u = get(token)
        const now = Date.now()
        if (!u) return send({ now, user: null })
        const data = JSON.parse(u.data)
        const push = u.username && data.features?.reminders ? reminders.status(token) : undefined
        const alerts = data.features?.reminders && !push?.active ? dueAlerts(data, now) : []
        send({
          now,
          user: {
            ...data,
            push,
            alerts,
            inbox: push?.active && data.prefs?.bundle ? dueAlerts(data, now) : undefined,
            username: u.username,
            uid: u.id,
            revision: u.rev,
          },
        })
      }
      if (path === '/api/state' && req.method === 'GET') {
        const current = get(token)
        // Only replace untouched anonymous samples from the old demo.
        if (current?.username === null && current.rev === 0 && !JSON.parse(current.data).layout) {
          const demo = fresh('אורח', keyOf(new Date()), true)
          db.prepare('UPDATE users SET data=?, rev=rev+1 WHERE id=?').run(JSON.stringify(demo), current.id)
        }
        return reply()
      }
      check(req.method === 'POST', 'שיטה לא נתמכת', 405)
      const body = await bodyOf(req)
      const user = get(token)
      function signIn(uid) {
        const raw = randomBytes(32).toString('hex')
        db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(Date.now(), token)
        token = digest(raw)
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(token, uid, Date.now() + ttl)
        db.exec(
          'DELETE FROM users WHERE username IS NULL AND NOT EXISTS(SELECT 1 FROM sessions WHERE sessions.uid=users.id)',
        )
        res.setHeader('Set-Cookie', `ketzev=${raw}; ${cookieOptions}; Max-Age=${ttl / 1000}`)
        reply()
      }
      function limit() {
        const key = (origin && req.headers['x-real-ip']) || req.socket.remoteAddress
        if (attempts.size > 500)
          for (const [ip, rate] of attempts) if (rate.until <= Date.now()) attempts.delete(ip)
        let rate = attempts.get(key)
        if (!rate || rate.until <= Date.now()) {
          rate = { count: 0, until: Date.now() + 60000 }
          attempts.set(key, rate)
        }
        check(++rate.count <= 25, 'בוצעו ניסיונות רבים מדי. אפשר לנסות שוב בעוד דקה', 429)
      }
      if (path === '/api/demo') {
        if (user) return reply()
        limit()
        const uid = randomUUID()
        const data = fresh('אורח', keyOf(new Date()), true)
        db.prepare('INSERT INTO users(id,data) VALUES(?,?)').run(uid, JSON.stringify(data))
        return signIn(uid)
      }
      if (path === '/api/login' || path === '/api/register') {
        limit()
        const name = value(body.name, 40, true).normalize('NFKC').replace(/\s+/g, ' ')
        check(name.length >= 2 && name.length <= 40, 'יש לבחור שם משתמש באורך 2 עד 40 תווים')
        const username = name.toLowerCase()
        const password = passwordOf(body.password)
        const old = byUsername(username)
        const salt = old?.salt || randomBytes(16).toString('hex')
        const key = await hash(password, salt)
        if (path === '/api/login') {
          check(old && timingSafeEqual(old.password, key), 'שם המשתמש או הסיסמה שגויים', 401)
          check(byUsername(username)?.salt === old.salt, 'יש לנסות להיכנס שוב', 409)
          return signIn(old.id)
        }
        check(!byUsername(username), 'שם המשתמש הזה תפוס. אפשר לבחור שם אחר או להיכנס לחשבון', 409)
        const uid = randomUUID()
        const data =
          body.copy && user?.username === null
            ? JSON.parse(user.data)
            : fresh(
                name,
                keyOf(new Date()),
                false,
                typeof body.template === 'string' && Object.hasOwn(templates, body.template)
                  ? body.template
                  : 'general',
              )
        data.name = name
        if (body.chosen && !body.copy && isPlan(body.template)) {
          data.boards = { [body.template]: Object.fromEntries(data.activities.map((a) => [a.icon, a.id])) }
        }
        db.prepare('INSERT INTO users(id,username,salt,password,data) VALUES(?,?,?,?,?)').run(
          uid,
          username,
          salt,
          key,
          JSON.stringify(data),
        )
        return signIn(uid)
      }
      if (path === '/api/logout') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(token)
        res.setHeader('Set-Cookie', 'ketzev=; ' + cookieOptions + '; Max-Age=0')
        return reply()
      }
      check(user, 'יש להיכנס מחדש לחשבון', 401)
      const replay = path === '/api/action' ? body.replay : null
      if (replay) {
        check(
          body.uid === user.id &&
            typeof replay.nonce === 'string' &&
            /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(replay.nonce),
        )
        check(
          Number.isSafeInteger(replay.at) && replay.at >= Date.now() - ttl && replay.at <= Date.now() + 60000,
          'יש לבדוק את שעת המכשיר או שהשינוי בן יותר מ־30 יום',
        )
        if (db.prepare('SELECT 1 FROM receipts WHERE uid=? AND nonce=?').get(user.id, replay.nonce))
          return reply()
      }
      check(
        body.uid === user.id && body.revision === user.rev,
        'הנתונים השתנו בחלון אחר. עדכנו את התצוגה, אפשר לנסות שוב',
        409,
      )
      if (path === '/api/device') {
        check(user.username && JSON.parse(user.data).features?.reminders)
        limit()
        reminders.update(token, body.subscription)
        return reply()
      }
      if (path === '/api/password') {
        check(user.username)
        limit()
        const current = await hash(passwordOf(body.current), user.salt)
        check(timingSafeEqual(current, user.password), 'הסיסמה הנוכחית שגויה')
        const salt = randomBytes(16).toString('hex')
        const next = await hash(passwordOf(body.password), salt)
        check(get(token)?.rev === user.rev, 'יש לנסות שוב', 409)
        db.prepare('UPDATE users SET salt=?,password=?,rev=rev+1 WHERE id=?').run(salt, next, user.id)
        db.prepare('DELETE FROM sessions WHERE uid=? AND token<>?').run(user.id, token)
      } else {
        check(path === '/api/action', 'לא נמצא', 404)
        const data = JSON.parse(user.data)
        const previous = recent.get(token)
        const now = Date.now()
        let updated = data
        if (body.op === 'undo') {
          check(
            data.features?.undo &&
              previous &&
              previous.rev === user.rev &&
              previous.expires > now &&
              body.expected === user.rev,
            'הפעולה כבר אינה זמינה לביטול',
          )
          updated = JSON.parse(previous.data)
        } else {
          if (replay)
            check(
              !data.activities.some((a) => a.id === replay.nonce) &&
                !data.tasks?.some((t) => t.id === replay.nonce) &&
                !data.rests?.some((r) => r.key === replay.nonce),
            )
          mutate(data, body, replay ? Math.min(now, replay.at) : now, replay?.nonce)
        }
        db.exec('BEGIN IMMEDIATE')
        try {
          if (body.op === 'feature' && body.key === 'reminders' && !body.enabled) reminders.disable(user.id)
          if (replay) {
            db.prepare('DELETE FROM receipts WHERE created<?').run(now - ttl - 60000)
            db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(user.id, replay.nonce, now)
          }
          db.prepare('UPDATE users SET data=?,rev=rev+1 WHERE id=?').run(JSON.stringify(updated), user.id)
          db.exec('COMMIT')
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
        recent.delete(token)
        if (
          data.features?.undo &&
          [
            'tick',
            'entry',
            'measurement',
            'jot',
            'alertAction',
            'memo',
            'rating',
            'activity',
            'task',
            'rest',
            'archive',
            'stop',
            'discard',
            'start',
            'pause',
            'resume',
          ].includes(body.op)
        ) {
          if (recent.size >= 100) recent.delete(recent.keys().next().value)
          const snapshot = { rev: user.rev + 1, data: user.data, expires: now + 16000 }
          recent.set(token, snapshot)
          setTimeout(() => {
            if (recent.get(token) === snapshot) recent.delete(token)
          }, 16000).unref()
        }
      }
      reply()
    } catch (error) {
      if (!error.status) console.error(error)
      send({ error: error.status ? error.message : 'לא הצלחנו לשמור. כדאי לנסות שוב' }, error.status || 500)
    }
  })
  let timer
  server.on('listening', () => {
    timer = setInterval(() => reminders.tick().catch(() => console.error('Reminder scheduler failed')), 20000)
    timer.unref()
  })
  server.on('close', () => {
    clearInterval(timer)
    db.close()
  })
  return server
}
