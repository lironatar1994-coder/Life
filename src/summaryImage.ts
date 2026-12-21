// Snapshot the actual SVG, including the selected palette and progress.
// Only the artwork and explicit facts below are exported, never the user's notes.
function stillFrame(svg: SVGSVGElement) {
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
  copy.setAttribute('width', '1200')
  copy.setAttribute('height', '558')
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
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('canvas')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Ketzev-' + key + '.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
