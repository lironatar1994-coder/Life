// Runs before the first paint, so an account in dark mode never opens with a white flash.
try {
  const look = JSON.parse(localStorage.getItem('life-look'))
  const dark =
    look.scheme === 'dark' || (look.scheme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  const root = document.documentElement
  root.classList.toggle('night', dark)
  root.style.background = look.paper[dark ? 1 : 0]
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]').content = look.paper[dark ? 1 : 0]
} catch {
  /* A first visit has nothing saved and opens in the light look. */
}
