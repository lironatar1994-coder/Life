import { useEffect, useState, useRef } from 'react'
import { Download, X, CheckCircle2 } from 'lucide-react'
import { installWorker } from './connection'
import { savedLook } from './Appearance'
import { colors } from './themeColors'
import './Install.css'
type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const mode = matchMedia('(display-mode: standalone)')
let prompt: Prompt | null = null
let installed = mode.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
let notify = () => {}
let show = () => {}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  prompt = event as Prompt
  notify()
})
window.addEventListener('appinstalled', () => {
  installed = true
  prompt = null
  notify()
})
export function InstallButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      type="button"
      className={'install-action ' + (compact ? 'install-small' : 'text-btn center')}
      aria-label="התקנת קצב"
      title="התקנת קצב"
      onClick={() => show()}
    >
      <Download size={18} />
      <span>{compact ? 'התקנה' : 'התקנת קצב במכשיר'}</span>
    </button>
  )
}
export function Installer() {
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).has('install'))
  const [state, setState] = useState<'normal' | 'accepted' | 'manual'>('normal')
  const [available, enable] = useState(!!prompt)
  const [done, finish] = useState(installed)
  const dialog = useRef<HTMLDialogElement>(null)
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/.test(navigator.userAgent)
  useEffect(() => {
    if ('serviceWorker' in navigator && isSecureContext) void installWorker().catch(() => {})
    notify = () => {
      enable(!!prompt)
      finish(installed)
      document.documentElement.classList.toggle('life-installed', installed)
    }
    notify()
    show = () => {
      setState('normal')
      setOpen(true)
    }
    return () => {
      notify = () => {}
      show = () => {}
    }
  }, [])
  useEffect(() => {
    if (!open) return
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [open])
  async function start() {
    const invite = prompt
    if (!invite) return
    prompt = null
    enable(false)
    try {
      await invite.prompt()
      setState((await invite.userChoice).outcome === 'accepted' ? 'accepted' : 'manual')
    } catch {
      setState('manual')
    }
  }
  function close() {
    setOpen(false)
    const url = new URL(location.href)
    if (url.searchParams.has('install')) {
      url.searchParams.delete('install')
      history.replaceState(history.state, '', url)
    }
  }
  if (!open) return null
  const look = savedLook()
  return (
    <dialog
      ref={dialog}
      className="install-dialog nw-install"
      style={colors(look.palette, look.dark)}
      aria-labelledby="install-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="install-content">
        <button className="icon" aria-label="סגירה" onClick={close}>
          <X />
        </button>
        <img width="65" height="65" alt="" src={import.meta.env.BASE_URL + 'icon-192.png'} />
        <h2 id="install-title">
          {done ? 'קצב מותקנת במכשיר' : state === 'accepted' ? 'בקשת ההתקנה אושרה' : 'קצב במסך הבית'}
        </h2>
        {done || state === 'accepted' ? (
          <>
            <CheckCircle2 size={31} />
            <button className="primary" onClick={close}>
              להמשך בקצב
            </button>
          </>
        ) : (
          <>
            <p>פותחים את טבלת המעקב ישירות מהסמל במכשיר. אפשר להתקין גם לפני ההרשמה.</p>
            {available ? (
              <button className="primary" onClick={start}>
                <Download size={19} />
                התקנת האפליקציה
              </button>
            ) : (
              <>
                {state === 'manual' && <small>אפשר להתקין גם דרך תפריט הדפדפן.</small>}
                <ol>
                  {ios ? (
                    <>
                      <li>פותחים את הדף ב־Safari ולוחצים על שיתוף.</li>
                      <li>בוחרים ״הוספה למסך הבית״ ומפעילים ״פתיחה כיישום אינטרנט״ אם האפשרות מופיעה.</li>
                      <li>לוחצים על ״הוספה״.</li>
                    </>
                  ) : android ? (
                    <>
                      <li>פותחים את הדף ב־Chrome ולוחצים על תפריט שלוש הנקודות.</li>
                      <li>בוחרים ״הוספה למסך הבית״ ואז ״התקנה״.</li>
                    </>
                  ) : (
                    <>
                      <li>פותחים את הקישור ב־Chrome או ב־Edge.</li>
                      <li>לוחצים על סמל ההתקנה בשורת הכתובת או בוחרים התקנה בתפריט הדפדפן.</li>
                      <li>מאשרים את ההתקנה בחלון שנפתח.</li>
                    </>
                  )}
                </ol>
              </>
            )}
            <button className="text-btn center" onClick={close}>
              המשך בדפדפן
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
