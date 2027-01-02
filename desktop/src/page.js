// Runs in every page of the window before anything of its own.
if (window.top === window) {
  addEventListener('keydown', (e) => {
    if (e.key !== 'F11') return
    e.preventDefault()
    if (!e.repeat) window.ipc.postMessage('fullscreen')
  }, true)
  // a server of the game says that it is one (internal/server/about.go): then the app begins there the next time
  if (/^https?:$/.test(location.protocol)) addEventListener('load', () => {
    fetch('/api/server', { credentials: 'omit' }).then((r) => r.json()).then((s) => s.game === 'exoverse' && window.ipc.postMessage('here'), () => {})
  })
}
