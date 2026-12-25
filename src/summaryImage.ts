// Snapshot the actual SVG, including the selected palette and progress.
// Only the artwork and explicit facts below are exported, never the user's notes.
function stillFrame(svg: SVGSVGElement, width = 1200, height = 558) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const originals = [svg, ...svg.querySelectorAll('*')]
  const targets = [copy, ...copy.querySelectorAll<SVGElement>('*')]
  for (const [i, node] of originals.entries()) {
    const style = getComputedStyle(node)
    const target = targets[i]
    target.removeAttribute('style')
    for (const k of [
      'fill',
      'stroke',
      'stroke-width',
      'stroke-linecap',
      'stroke-linejoin',
      'opacity',
      'stop-color',
      'stop-opacity',
      'stroke-dasharray',
      'stroke-dashoffset',
      'transform',
      'transform-origin',
      'translate',
      'scale',
    ]) {
      const v = style.getPropertyValue(k)
      if (v && !(v === 'none' && ['transform', 'translate', 'scale'].includes(k)))
        target.style.setProperty(k, v.replace(/url\("[^"]*#([^"]+)"\)/g, 'url(#$1)'))
    }
    target.removeAttribute('class')
  }
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))
  return new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml;charset=utf-8' })
}

export async function saveMoments(root: HTMLElement, facts: string[], span: string, key: string) {
  await document.fonts.ready
  const css = getComputedStyle(root)
  const tone = (k: string) => css.getPropertyValue('--tone-' + k).trim()
  const svg = root.querySelector<SVGSVGElement>('.coast')
  const height = (svg ? 186 : 36) + 108 + facts.length * 38 + 38
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = height * 3
  const ctx = canvas.getContext('2d')!
  ctx.scale(3, 3)
  ctx.fillStyle = tone('paper')
  ctx.fillRect(0, 0, 400, height)
  if (svg) {
    const url = URL.createObjectURL(stillFrame(svg))
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      ctx.drawImage(image, 0, 0, 400, 186)
      const fade = ctx.createLinearGradient(0, 147, 0, 186)
      fade.addColorStop(0, 'transparent')
      fade.addColorStop(1, tone('paper'))
      ctx.fillStyle = fade
      ctx.fillRect(0, 147, 400, 39)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const y = svg ? 186 : 36
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  const line = (s: string, top: number, size: number, color: string, weight = 600) => {
    ctx.font = weight + ' ' + size + 'px "Heebo Variable",sans-serif'
    ctx.fillStyle = tone(color)
    ctx.fillText(s, 200, y + top, 360)
  }
  line('הרגעים שלי', 21, 23, 'title', 730)
  line(span, 47, 14, 'sub', 480)
  facts.forEach((s, i) => line(s, 94 + i * 38, i ? 17 : 24, i ? 'title' : 'button'))
  line('קצב', 108 + facts.length * 38, 15, 'sub')
  await download(canvas, 'Ketzev-' + key)
}

async function download(canvas: HTMLCanvasElement, key: string) {
  keepFile(await pictureFile(canvas, key))
}

export async function saveCard(
  root: HTMLElement,
  key: string,
  date: string,
  score: string,
  caption: string,
  figures: ReturnType<typeof import('./achievementData').cardFigures>,
) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = figures.length ? 1080 : 700
  const ctx = canvas.getContext('2d')!
  const style = getComputedStyle(root)
  const tone = (key: string) => style.getPropertyValue('--tone-' + key).trim()
  ctx.fillStyle = tone('paper')
  ctx.fillRect(0, 0, 1080, 1080)
  async function draw(svg: SVGSVGElement, x: number, y: number, w: number, h: number) {
    const url = URL.createObjectURL(stillFrame(svg, w, h))
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      ctx.drawImage(image, x, y, w, h)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const scene = root.querySelector<SVGSVGElement>('.coast')
  const glyphs = root.querySelectorAll<SVGSVGElement>('.post-figures svg')
  ctx.fillStyle = tone('button')
  ctx.fillRect(0, 0, 1080, 700)
  if (scene) {
    ctx.globalAlpha = Number(getComputedStyle(scene.parentElement!).opacity)
    await draw(scene, 0, 0, 1080, 700)
    ctx.globalAlpha = 1
  }
  const fade = ctx.createRadialGradient(977, 143, 40, 977, 143, 750)
  fade.addColorStop(0, '#0b1c3dd9')
  fade.addColorStop(0.56, '#0b1c3d94')
  fade.addColorStop(1, '#0b1c3d00')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 1080, 700)
  const line = (
    text: string,
    x: number,
    y: number,
    weight: number,
    size: number,
    color: string,
    w: number,
  ) => {
    ctx.font = weight + ' ' + size + 'px "DM Sans Variable","Rubik Variable","Heebo Variable",sans-serif'
    ctx.fillStyle = color
    ctx.fillText(text, x, y, w)
  }
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  line(date, 1010, 97, 500, 44, 'white', 930)
  ctx.direction = 'ltr'
  line(score, 1010, 258, 720, 160, '#ffdc96', 845)
  ctx.direction = 'rtl'
  line(caption, 1010, 333, 600, 52, 'white', 850)
  ctx.textAlign = 'center'
  const step = 1080 / Math.max(1, figures.length)
  for (const [i, f] of figures.entries()) {
    const x = 1080 - step * (i + 0.5)
    if (glyphs[i]) await draw(glyphs[i], x - 31, 752, 62, 62)
    line(String(f.value), x, 932, 680, 96, tone('title'), step - 28)
    line(f.label, x, 1003, 490, 46, tone('sub'), step - 20)
    if (i) {
      ctx.fillStyle = tone('sub')
      ctx.globalAlpha = 0.15
      ctx.fillRect(x + step / 2, 765, 3, 240)
      ctx.globalAlpha = 1
    }
  }
  await download(canvas, 'Ketzev-' + key)
}

// The picture of a win: a tall one for a story and a square one for a chat, drawn on the device.
export type ShareShape = 'story' | 'square'
export const shareSizes = { story: [1080, 1920], square: [1080, 1080] } as const
export type ShareWords = {
  title: string
  span: string
  big: string
  label: string
  lines: string[]
  rows: { name: string; fact: string; color: string }[]
  // How many more there are, in words.
  more: (n: number) => string
  hidden: number
  facts: string[]
  star: string
  keep: string
}
export type Backdrop =
  | { kind: 'scene'; art: HTMLCanvasElement; air: string }
  | { kind: 'color'; colors: string[]; lights: string[] }
  | { kind: 'photo'; photo: HTMLCanvasElement }

const plane = (w: number, h: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
// Any color the browser understands, as six digits that also accept an alpha.
export function hexOf(color: string) {
  const ctx = plane(1, 1).getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#000'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')
}
// Dark words read better than white ones from here up.
export function brightSky(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3
}
// The color a CSS value has inside an element.
export function toneIn(root: Element, value: string) {
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;visibility:hidden;color:' + value
  root.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return hexOf(color)
}
export async function sceneArt(scene: HTMLElement): Promise<Extract<Backdrop, { kind: 'scene' }>> {
  const svg = scene.querySelector<SVGSVGElement>('.coast')!
  const art = plane(1440, 1000)
  const url = URL.createObjectURL(stillFrame(svg, art.width, art.height))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const ctx = art.getContext('2d')!
    ctx.drawImage(image, 0, 0, art.width, art.height)
    // The sky of the landscape melts into the sky above it.
    const melt = ctx.createLinearGradient(0, 0, 0, art.height * 0.3)
    melt.addColorStop(0, '#0000')
    melt.addColorStop(1, '#000')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = melt
    ctx.fillRect(0, 0, art.width, art.height)
    // Some lands leave a corner open under the horizon.
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = toneIn(scene, 'var(--gold)')
    ctx.fillRect(0, art.height * 0.78, art.width, art.height)
  } finally {
    URL.revokeObjectURL(url)
  }
  return { kind: 'scene', art, air: toneIn(scene, 'var(--air)') }
}
// A photo stays on the device. It is only turned the right way up and kept at a workable size.
export async function photoArt(file: Blob) {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 2200 / Math.max(image.width, image.height))
  const photo = plane(Math.round(image.width * scale), Math.round(image.height * scale))
  const ctx = photo.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, photo.width, photo.height)
  image.close()
  return photo
}
export type Faces = { heading: string; body: string; digits: string }
export async function shareFonts(root: HTMLElement): Promise<Faces> {
  const css = getComputedStyle(root)
  const family = (key: string, rest: string) => css.getPropertyValue(key).trim() || rest
  const faces = {
    heading: family('--heading', '"Rubik Variable",sans-serif'),
    body: family('--face', family('--heebo', '"Heebo Variable",sans-serif')),
    digits: '"DM Sans Variable",' + family('--heading', 'sans-serif'),
  }
  // Every subset is loaded by the letters it is needed for. A canvas does not wait for a font.
  await Promise.all([
    ...[700, 600].map((w) => document.fonts.load(w + ' 40px ' + faces.heading, 'אבג 123 abc')),
    ...[500, 650].map((w) => document.fonts.load(w + ' 40px ' + faces.body, 'אבג 123 abc')),
    document.fonts.load('700 40px "DM Sans Variable"', '0123456789'),
  ])
  await document.fonts.ready
  return faces
}

function wrapped(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (let word of text.split(/\s+/)) {
    if (line && ctx.measureText(line + ' ' + word).width <= width) {
      line += ' ' + word
      continue
    }
    if (line) lines.push(line)
    // A single endless word continues on the next line instead of leaving the picture.
    while (ctx.measureText(word).width > width) {
      let n = word.length - 1
      while (n > 1 && ctx.measureText(word.slice(0, n)).width > width) n--
      lines.push(word.slice(0, n))
      word = word.slice(n)
    }
    line = word
  }
  return line ? [...lines, line] : lines
}
type Block = { h: number; draw: (y: number) => void }
const starPath = 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z'

function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number, back: Backdrop, end: number) {
  if (back.kind === 'photo') {
    const { photo } = back
    const k = Math.max(w / photo.width, h / photo.height)
    ctx.drawImage(
      photo,
      (w - photo.width * k) / 2,
      (h - photo.height * k) / 2,
      photo.width * k,
      photo.height * k,
    )
    return
  }
  if (back.kind === 'scene') {
    // The land keeps under the words. The more there is to tell, the lower its horizon.
    const [least, most] = h > w ? [500, 840] : [430, 640]
    const size = Math.max(least, Math.min(most, (h - end) / 0.6))
    ctx.fillStyle = back.air
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(back.art, 0, h - size, w, size)
    if (end > h - size * 0.62) {
      const veil = ctx.createLinearGradient(0, h - size, 0, Math.min(h, end + 90))
      veil.addColorStop(0, back.air + '00')
      veil.addColorStop(0.3, back.air + '99')
      veil.addColorStop(0.75, back.air + '99')
      veil.addColorStop(1, back.air + '00')
      ctx.fillStyle = veil
      ctx.fillRect(0, h - size, w, size)
    }
    return
  }
  const field = ctx.createLinearGradient(w, 0, 0, h)
  for (const { at, color } of blended(back.colors)) field.addColorStop(at, color)
  ctx.fillStyle = field
  ctx.fillRect(0, 0, w, h)
  for (const [x, y, reach, color] of [
    [0.1, 0.62, 0.8, '#ffffff1f'],
    [1, 0.05, 0.9, '#0b1a3a4d'],
  ] as const) {
    const glow = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, reach * w)
    glow.addColorStop(0, color)
    glow.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
  }
  const calm = ctx.createLinearGradient(0, 0, 0, h)
  calm.addColorStop(0, '#0b1a3a47')
  calm.addColorStop(0.65, '#0b1a3a1f')
  calm.addColorStop(1, '#0b1a3a00')
  ctx.fillStyle = calm
  ctx.fillRect(0, 0, w, h)
}
// Neighbors on the color wheel stay bright when they meet, opposite colors turn gray. So the
// colors are ordered from blue through pink to gold, and the way between them follows the wheel.
function blended(colors: string[]) {
  const all = colors.map((hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b),
      d = max - min
    const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    const light = (max + min) / 2
    return [(hue * 60 + 195) % 360, d ? d / (1 - Math.abs(2 * light - 1)) : 0, light]
  })
  if (all.length === 1) all.push([(all[0][0] + 34) % 360, all[0][1], all[0][2] * 0.82])
  all.sort((x, y) => x[0] - y[0])
  // The further two colors are from each other, the longer the way between them.
  const steps = all.slice(1).map((c, i) => c[0] - all[i][0] + 24)
  const whole = steps.reduce((n, x) => n + x, 0)
  let passed = 0
  return all.flatMap((from, i) => {
    const to = all[i + 1]
    const part = (to ? [0, 0.2, 0.4, 0.6, 0.8] : [0]).map((t) => {
      const [h, s, l] = from.map((v, n) => v + t * ((to ?? from)[n] - v))
      return {
        at: Math.min(1, (passed + t * (steps[i] ?? 0)) / whole),
        color: `hsl(${((h - 195 + 360) % 360).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%)`,
      }
    })
    passed += steps[i] ?? 0
    return part
  })
}

// One light for each thing that was done, gathered like seeds in a flower.
function gathered(ctx: CanvasRenderingContext2D, lights: string[], x: number, y: number, reach: number) {
  const n = lights.length
  // A few stand in a ring, more gather around the middle, and none covers another.
  const ring = n > 1 && n <= 6
  const slice = Math.sin(Math.PI / n)
  const r = Math.min(84, reach * (ring ? slice / (1 + slice) : n > 1 ? 1.6 / (1.72 * Math.sqrt(n) + 1.7) : 1))
  lights.forEach((color, i) => {
    const far =
      n === 1 ? 0 : ring ? Math.min(reach - r, (r * 1.1) / slice) : (reach - r) * Math.sqrt((i + 0.4) / n)
    const turn = ring ? (i / n) * 2 * Math.PI - Math.PI / 2 : i * 2.39996 - 1.2
    const [cx, cy] = [x + far * Math.cos(turn), y + far * Math.sin(turn)]
    ctx.fillStyle = '#ffffffeb'
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.86, 0, 7)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.74, 0, 7)
    ctx.fill()
    if (r > 18) tick(ctx, cx, cy, r * 0.78, '#fff')
  })
}
function tick(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save()
  ctx.translate(x - size / 2, y - size / 2)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color
  ctx.lineWidth = 3.2
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke(new Path2D('M4.5 12.4 9.4 17.3 19.5 7'))
  ctx.restore()
}

export function drawShare(
  canvas: HTMLCanvasElement,
  shape: ShareShape,
  words: ShareWords,
  back: Backdrop,
  faces: Faces,
) {
  const [w, h] = shareSizes[shape]
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const tall = shape === 'story'
  const margin = tall ? 92 : 76
  const right = w - margin,
    width = w - 2 * margin
  const lightSky = back.kind === 'scene' && brightSky(back.air)
  const ink = lightSky ? '#12294a' : '#ffffff'
  const gold = lightSky ? '#8a5300' : '#ffd27a'
  // Stories keep their own buttons over the top and the bottom.
  const top = tall ? 236 : 76
  const furthest = tall ? 1640 : back.kind === 'scene' ? 940 : 1000

  const font = (size: number, weight: number, family: string) => {
    ctx.font = weight + ' ' + size + 'px ' + family
  }
  const text = (
    words: string,
    size: number,
    weight: number,
    family: string,
    { alpha = 1, lead = 1.24, max = 2, indent = 0, beside = 0, color = ink, even = false } = {},
  ): Block => {
    const room = width - indent - beside
    let px = size
    font(px, weight, family)
    let lines = wrapped(ctx, words, room)
    while (lines.length > max && px > size * 0.62) {
      px *= 0.95
      font(px, weight, family)
      lines = wrapped(ctx, words, room)
    }
    // No single word is left alone on the last line.
    for (let less = room * 0.95; even && lines.length > 1 && less > room * 0.6; less *= 0.95) {
      const next = wrapped(ctx, words, less)
      if (next.length > lines.length) break
      lines = next
    }
    return {
      h: lines.length * px * lead,
      draw(y) {
        font(px, weight, family)
        ctx.fillStyle = color
        ctx.globalAlpha = alpha
        lines.forEach((line, i) => {
          // Large digits carry air on their side. They start where the letters start.
          const air = px > 150 ? ctx.measureText(line).actualBoundingBoxRight : 0
          ctx.fillText(line, right - indent - air, y + px * (lead * (i + 0.5) + 0.35))
        })
        ctx.globalAlpha = 1
      },
    }
  }
  const gap = (n: number): Block => ({ h: n, draw() {} })
  const starred = (words: string, k: number): Block => {
    const size = 48 * k
    const line = text(words, size, 650, faces.body, { indent: size * 1.35, color: gold })
    return {
      h: line.h,
      draw(y) {
        line.draw(y)
        ctx.save()
        ctx.translate(right - size * 1.05, y + size * 0.1)
        ctx.scale((size * 1.05) / 24, (size * 1.05) / 24)
        ctx.fillStyle = gold
        ctx.fill(new Path2D(starPath))
        ctx.restore()
      },
    }
  }
  const row = ({ name, fact, color }: ShareWords['rows'][number], k: number): Block => {
    const disc = 62 * k,
      indent = disc + 24 * k
    const main = text(name, 47 * k, 650, faces.body, { indent, lead: 1.18 })
    const side = fact ? text(fact, 37 * k, 500, faces.body, { indent, alpha: 0.86, lead: 1.2 }) : gap(0)
    const inner = main.h + side.h
    const height = Math.max(disc, inner)
    return {
      h: height + 20 * k,
      draw(y) {
        ctx.fillStyle = '#ffffffe0'
        ctx.beginPath()
        ctx.arc(right - disc / 2, y + height / 2, disc / 2 + 3 * k, 0, 7)
        ctx.fill()
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(right - disc / 2, y + height / 2, disc / 2, 0, 7)
        ctx.fill()
        tick(ctx, right - disc / 2, y + height / 2, disc * 0.62, '#fff')
        main.draw(y + (height - inner) / 2)
        side.draw(y + (height - inner) / 2 + main.h)
      },
    }
  }
  const quote = (words: string, k: number): Block => {
    const long = words.length > 120
    const line = text(words, (long ? 42 : 50) * k, 500, faces.body, {
      indent: 36 * k,
      max: 5,
      lead: 1.36,
      even: true,
    })
    return {
      h: line.h,
      draw(y) {
        ctx.fillStyle = gold
        ctx.beginPath()
        ctx.roundRect(right - 9 * k, y + 6 * k, 9 * k, line.h - 12 * k, 5 * k)
        ctx.fill()
        line.draw(y)
      },
    }
  }
  // A square has room for fewer names, and says how many more there were.
  const most = tall ? 9 : words.keep ? 3 : 5
  const shown = words.rows.slice(0, words.rows.length === most + 1 ? most + 1 : most)
  const rest = words.hidden + words.rows.length - shown.length
  const number = /^[\d.,]+$/.test(words.big)
  // The number and its word on one line, when names need the height.
  const inline = (k: number): Block => {
    const size = 190 * k
    font(size, 700, faces.digits)
    const indent = ctx.measureText(words.big).width + 22 * k
    const word = text(words.label, 66 * k, 700, faces.heading, { indent, max: 1 })
    const main = text(words.big, size, 700, faces.digits, { lead: 0.86, max: 1 })
    return {
      h: main.h,
      draw(y) {
        main.draw(y)
        word.draw(y + main.h - word.h * 0.98)
      },
    }
  }
  const build = (k: number, compact: boolean) => [
    text(words.title, 60 * k, 700, faces.heading, { beside: 200 }),
    text(words.span, 43 * k, 500, faces.body, { alpha: 0.88 }),
    gap((tall ? 58 : compact ? 14 : 26) * k),
    ...(number && compact
      ? [inline(k)]
      : [
          number
            ? text(words.big, (tall ? 350 : 262) * k, 700, faces.digits, { lead: 0.86, max: 1 })
            : text(words.big, (tall ? 134 : 104) * k, 700, faces.heading, { lead: 1.1, max: 3, even: true }),
          ...(words.label
            ? [text(words.label, (tall ? 78 : 68) * k, 700, faces.heading, { lead: 1.2 })]
            : []),
        ]),
    ...(words.lines.length ? [gap(8 * k)] : []),
    ...(compact && words.lines.length ? [words.lines.join(' · ')] : words.lines).map((line) =>
      text(line, (compact ? 42 : 48) * k, 500, faces.body, { alpha: 0.94, max: 1 }),
    ),
    ...(words.star ? [gap((compact ? 10 : 22) * k), starred(words.star, k)] : []),
    ...(words.facts.length ? [gap(12 * k)] : []),
    ...words.facts.map((line) => text(line, 48 * k, 600, faces.body)),
    ...(words.rows.length ? [gap((compact ? 24 : 40) * k)] : []),
    ...shown.map((r) => row(r, k)),
    ...(rest ? [text(words.more(rest), 40 * k, 500, faces.body, { alpha: 0.86 })] : []),
    ...(words.keep ? [gap((compact ? 18 : 34) * k), quote(words.keep, k)] : []),
  ]
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  const tallness = (blocks: Block[]) => blocks.reduce((n, b) => n + b.h, 0)
  // Room is found by growing over the picture first, and only then by smaller letters.
  let k = 1
  let blocks = build(k, false)
  const compact = !tall && tallness(blocks) > furthest - top
  if (compact) blocks = build(k, true)
  while (tallness(blocks) > furthest - top && k > 0.4) {
    k -= 0.04
    blocks = build(k, compact)
  }
  const used = tallness(blocks)
  let y = back.kind === 'photo' ? furthest - used : top
  backdrop(ctx, w, h, back, y + used)
  if (back.kind === 'photo') {
    const shade = ctx.createLinearGradient(0, Math.max(0, y - 320), 0, h)
    shade.addColorStop(0, '#08102200')
    shade.addColorStop(Math.min(0.6, 320 / (h - Math.max(0, y - 320))), '#08102273')
    shade.addColorStop(1, '#081022b8')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    ctx.shadowColor = '#060e1e80'
    ctx.shadowBlur = 26
  } else if (back.kind === 'color' && back.lights.length) {
    // Whatever height is left under the words belongs to the lights.
    const free = h - (tall ? 210 : 70) - (y + used)
    if (tall && free > 260)
      gathered(ctx, back.lights, w / 2, y + used + free / 2 + 40, Math.min(330, free / 2))
    else if (!tall) gathered(ctx, back.lights, 262, h - 270, 200)
  }
  // The app's mark keeps to the line of the title, where the ground is calm.
  const signed = y
  for (const block of blocks) {
    block.draw(y)
    y += block.h
  }
  const mark = 46
  ctx.save()
  ctx.translate(margin, signed + 14)
  ctx.scale(mark / 24, mark / 24)
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D('m3 12 2-6m3 13 5-15m2 13 4-12'))
  ctx.restore()
  ctx.textAlign = 'left'
  font(36, 650, faces.heading)
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.9
  ctx.fillText('קצב', margin + mark + 12, signed + 50)
  ctx.globalAlpha = 1
}
export async function pictureFile(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('canvas')
  return new File([blob], name + '.png', { type: 'image/png' })
}
export function keepFile(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
