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
  line('הרגעים שלי השבוע', 21, 23, 'title', 730)
  line(span, 47, 14, 'sub', 480)
  facts.forEach((s, i) => line(s, 94 + i * 38, i ? 17 : 24, i ? 'title' : 'button'))
  line('קצב', 108 + facts.length * 38, 15, 'sub')
  await download(canvas, 'Ketzev-' + key)
}

async function download(canvas: HTMLCanvasElement, key: string) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('canvas')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = key + '.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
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
