import { Component, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { RotateCw, WifiOff } from 'lucide-react'
import { brand } from './common'
import { QuietTheme, savedLook } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { colors } from './themeColors'

// Everything that is seen before the account is: loading, no connection, signed out and a broken view.
// It wears the look this device used last, so the app does not change color while it opens.
function Door({ children, kind, lights = 3 }: { children: ReactNode; kind: string; lights?: number }) {
  const [look] = useState(savedLook)
  return (
    <div className="nw-door" data-kind={kind} style={colors(look.palette, look.dark)}>
      <div className="nw-door-scene" data-paper={look.wallpaper === 'none' || undefined}>
        {look.wallpaper !== 'none' && (
          <QuietTheme>
            <HorizonScene rate={0.5} lights={lights} studio />
          </QuietTheme>
        )}
        {brand}
      </div>
      {children}
    </div>
  )
}

export function Loading({ failed, retry }: { failed: boolean; retry: () => void }) {
  const [slow, wait] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => wait(true), 3000)
    return () => clearTimeout(id)
  }, [])
  if (failed)
    return (
      <Door kind="offline">
        <div className="nw-door-card" role="alert">
          <WifiOff size={30} />
          <h2>אין חיבור כרגע</h2>
          <p>הכול שמור. אפשר לנסות שוב בעוד רגע.</p>
          <button className="primary" onClick={retry}>
            <RotateCw size={18} />
            ניסיון נוסף
          </button>
        </div>
      </Door>
    )
  return (
    <Door kind="loading">
      <div className="nw-door-rows" role="status" aria-label="טעינה">
        {[62, 44, 70, 52, 38].map((w, i) => (
          <i key={i} style={{ '--w': w + '%', '--i': i } as CSSProperties} />
        ))}
        {slow && <p>עוד רגע וזה כאן</p>}
      </div>
    </Door>
  )
}

export function SignedOut({ children }: { children: ReactNode }) {
  return (
    <Door kind="signin" lights={4}>
      <div className="nw-door-sheet">
        <p className="nw-door-line">כל מה שעשיתי מחכה כאן</p>
        {children}
      </div>
    </Door>
  )
}

// One broken view must not leave an empty page. Nothing here touches the saved data.
export class SafeView extends Component<{ children: ReactNode; fallback?: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    if (!this.state.broken) return this.props.children
    if (this.props.fallback !== undefined) return this.props.fallback
    return (
      <Door kind="broken">
        <div className="nw-door-card" role="alert">
          <h2>משהו השתבש בתצוגה</h2>
          <p>הנתונים שמורים. פתיחה מחדש תחזיר את מסך היום.</p>
          <button className="primary" onClick={() => location.replace(location.pathname)}>
            <RotateCw size={18} />
            פתיחה מחדש
          </button>
        </div>
      </Door>
    )
  }
}
