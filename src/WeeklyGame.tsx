import { useRef, useEffect, useState } from 'react'
import { Download, Share2, ChevronRight, ChevronLeft } from 'lucide-react'
import { useLife, shortDate } from './common'
import { score, rewards, weekProgress, enabled } from './quests'
import { range, weeklyReview, addDays, weekStart, sum, clock } from '../model.ts'

function summaryArt(
  canvas: HTMLCanvasElement,
  span: string,
  count: number,
  duration: string,
  xp: number,
  bars: number[],
  level: number,
) {
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  const sky = c.createLinearGradient(0, 0, 0, 355)
  sky.addColorStop(0, '#131c51')
  sky.addColorStop(0.64, '#394686')
  sky.addColorStop(1, '#ed8b90')
  c.fillStyle = sky
  c.fillRect(0, 0, 380, 355)
  for (let i = 0; i < 69; i++) {
    c.fillStyle = i % 4 ? '#f3f4ff80' : '#ffe1af'
    c.fillRect((i * 53) % 380, (i * 19) % 344, i % 3 === 0 ? 2 : 1, 2)
  }
  c.beginPath()
  c.arc(81, 290, 32, 0, Math.PI * 2)
  c.fillStyle = '#ffd881'
  c.fill()
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(0, 355)
    for (let j = 0; j < 40; j++) {
      const y =
        Math.round(
          (290 + 16 * i + 14 * Math.sin(j * 0.29 + i * 1.7) + 12 * Math.cos(j * 0.53 - i * 0.7)) / 3,
        ) * 3
      c.lineTo(j * 10, y)
      c.lineTo(j * 10 + 10, y)
    }
    c.lineTo(390, 355)
    c.fillStyle = ['#89608f', '#46407e', '#141f50'][i]
    c.fill()
  }
  function text(x: number, y: number, value: string, size: number, color = '#ffffff', weight = 600) {
    c.textAlign = 'center'
    c.direction = 'rtl'
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px "Heebo Variable",sans-serif'
    c.fillText(value, x, y)
  }
  text(190, 36, 'קצב   /   השבוע שלי', 19)
  text(190, 60, span, 14, '#dfdeff', 450)
  text(275, 108, String(count), 31, '#ffe594')
  text(275, 128, 'ביצועים שהושלמו', 13)
  text(110, 106, duration, 25)
  text(110, 128, 'זמן פעילות', 13)
  const peak = Math.max(...bars, 1)
  bars.forEach((n, i) => {
    const h = Math.max(4, (67 * n) / peak),
      x = 321 - i * 44
    c.fillStyle = n ? '#ffd578' : '#ffffff36'
    c.beginPath()
    c.roundRect(x - 11, 228 - h, 22, h, 4)
    c.fill()
    text(x, 249, 'אבגדהוש'[i] + '׳', 14)
    if (n) text(x, 220 - h, String(n), 13)
  })
  text(190, 336, 'רמה ' + level + '    ·    ' + xp + ' נקודות השבוע', 16, '#ffecb0')
}
export function WeeklyGame() {
  const { user, stats, today, open } = useLife()
  const [offset, change] = useState(() =>
    today === weekStart(today) && Object.keys(user.log).some((k) => k < today && k >= addDays(today, -7))
      ? -1
      : 0,
  )
  const [note, tell] = useState('')
  const start = addDays(weekStart(today), offset * 7)
  const days = range(start, 'week')
  const end = days[6] > today ? today : days[6]
  const review = weeklyReview(user, end, stats)
  const s = score(user, today)
  const bars = days.map((k) => Object.values(user.log[k] || {}).filter((e) => e.done).length)
  const count = sum(bars)
  const xp = sum(days.map((k) => s.days[k] || 0))
  const total = sum(
    Object.entries(s.days)
      .filter(([k]) => k <= end)
      .map(([, v]) => v),
  )
  const level = 1 + Math.floor(total / 100)
  const unlocked = rewards
    .filter((r) => r[3] <= level && r[3] > 1 + Math.floor((total - xp) / 100))
    .map((r) => r[1])
  const bestBefore = Math.max(
    0,
    ...Object.keys(user.log)
      .filter((k) => k < start)
      .map((k) => Object.values(user.log[k]).filter((e) => e.done).length),
  )
  const best = Math.max(...bars)
  const span = shortDate(start) + ' – ' + shortDate(end)
  const canvas = useRef<HTMLCanvasElement>(null)
  const duration = clock(review.ms)
  const series = bars.join()
  const hit = review.wins.find((r) => r.diff > 0)
  const next = review.gaps[0]
  const [file, ready] = useState<File | null>(null)
  useEffect(() => {
    let active = true
    ready(null)
    const el = canvas.current!
    document.fonts.ready.then(() => {
      if (!active) return
      summaryArt(el, span, count, duration, xp, bars, level)
      el.toBlob((blob) => {
        if (blob && active) ready(new File([blob], 'Ketzev-' + start + '.png', { type: 'image/png' }))
      })
    })
    return () => {
      active = false
    }
  }, [series, xp, start, level, duration, count, span])
  const share = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  return (
    <>
      <div className="summary-nav">
        <button className="icon" aria-label="שבוע קודם" onClick={() => change(offset - 1)}>
          <ChevronRight />
        </button>
        <strong>{offset === 0 ? 'השבוע' : span}</strong>
        <button
          className="icon"
          disabled={offset === 0}
          aria-label="שבוע הבא"
          onClick={() => change(offset + 1)}
        >
          <ChevronLeft />
        </button>
      </div>
      <canvas
        key={start}
        className="summary-canvas"
        width={760}
        height={710}
        ref={canvas}
        aria-label={span + ' · ' + count + ' ביצועים, ' + duration + ' זמן פעילות, ' + xp + ' נקודות'}
      />
      <div className="summary-facts">
        <p>
          {weekProgress(user, start).perfect
            ? 'שבוע מושלם! כל היעדים הושגו.'
            : hit
              ? hit.a.name + ' · שיפור של ' + hit.diff + ' נקודות אחוז מול השבוע הקודם.'
              : review.ms > review.previousMs && review.hasPrior
                ? 'השקעת עוד ' + clock(review.ms - review.previousMs) + ' לעומת אותם ימים בשבוע הקודם.'
                : 'הושלמו ' + review.credit + ' מתוך ' + review.expected + ' יעדים בתקופה זו.'}
        </p>
        <p>
          {best > bestBefore
            ? 'שיא יומי חדש · ' + best + ' ביצועים ביום אחד.'
            : best
              ? 'היום המוביל · ' + shortDate(days[bars.indexOf(best)]) + ' עם ' + best + ' ביצועים.'
              : 'עדיין אין ביצועים השבוע.'}
        </p>
        {enabled(user, 'prizes') && (
          <p>
            {unlocked.length
              ? 'נפתחו השבוע · ' + unlocked.join(' · ')
              : 'הפרס הבא · ' + (rewards.find((r) => r[3] > level)?.[1] || 'כל הפרסים פתוחים')}
          </p>
        )}
        <p>{next ? 'האתגר הבא · עוד יום של ' + next.a.name : 'האתגר הבא · לשמור על הקצב גם בשבוע הבא'}</p>
      </div>
      <div className="summary-buttons">
        <button
          disabled={!file}
          className="primary"
          onClick={() => {
            if (!file) return
            const url = URL.createObjectURL(file)
            const a = document.createElement('a')
            a.href = url
            a.download = file.name
            a.click()
            setTimeout(() => URL.revokeObjectURL(url), 30000)
          }}
        >
          <Download size={18} />
          שמירת תמונה
        </button>
        {share && (
          <button
            className="secondary"
            onClick={() =>
              navigator.share({ files: [file!] }).catch((e) => {
                if (e.name !== 'AbortError') tell('אפשר לשמור את התמונה ולשתף מהמכשיר.')
              })
            }
          >
            <Share2 size={17} />
            שיתוף
          </button>
        )}
      </div>
      <small>{note || 'התמונה כוללת רק את הנתונים שמופיעים על גבי האיור.'}</small>
      {!user.prefs?.hideMoments && (
        <button className="text-btn center" onClick={() => open({ kind: 'moments', day: end })}>
          הרגעים שלי השבוע <ChevronLeft size={17} />
        </button>
      )}
      <button className="text-btn center" onClick={() => open({ kind: 'review', day: end })}>
        דוח הפעילויות המלא
      </button>
    </>
  )
}
