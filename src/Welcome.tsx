import { ChevronLeft, Layers3 } from 'lucide-react'
import { Dialog, useLife } from './common'
import { useTheme } from './Appearance'
import { HorizonScene } from './HorizonScene'
import { InkStroke } from './Living'
import { LookGrid } from './Looks'

// The first window of a new account. It says what the app is about, and lets it be made personal.
export function Welcome() {
  const { open } = useLife()
  const { wallpaper } = useTheme()
  return (
    <Dialog title="הקצב שלי מתחיל כאן" close={() => open(null)}>
      <div className="nw-welcome">
        <div className="nw-welcome-scene" data-paper={wallpaper === 'none' || undefined}>
          {wallpaper === 'none' ? (
            <b aria-hidden="true">
              אב
              <InkStroke sample demo rate={0.6} />
            </b>
          ) : (
            <HorizonScene rate={0.5} lights={3} studio />
          )}
        </div>
        <p>כל מה שמסומן היום יופיע ראשון, בצבע.</p>
        <h3>איך זה ייראה?</h3>
        <LookGrid />
        <button className="setting-line" onClick={() => open({ kind: 'plans' })}>
          <i className="ve-symbol">
            <Layers3 size={17} />
          </i>
          <span>בחירת תבנית מוכנה</span>
          <ChevronLeft size={17} />
        </button>
        <button className="primary" onClick={() => open(null)}>
          יאללה, ליום הראשון
        </button>
      </div>
    </Dialog>
  )
}
