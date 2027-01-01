/**
 * Keys that belong to the game while someone plays. With Ctrl held a browser has plans of its own for most letters: a bookmark, a
 * saved page, or no page at all. Whoever is flying means none of that.
 */
/** Whether this one is for the browser or the system, or someone is typing. Everything else is kept from both. */
export function theirs(e: KeyboardEvent): boolean {
  const on = e.target instanceof HTMLElement ? e.target : null
  if (/INPUT|TEXTAREA|SELECT/.test(on?.tagName ?? '')) return true
  if (e.metaKey || e.altKey || /^F\d/.test(e.code)) return true
  if (!e.ctrlKey) return false
  // reloading, the developer tools and zooming stay what they are
  if (e.shiftKey && /Key[IJCR]/.test(e.code)) return true
  if (/KeyR|Digit|Minus|Equal|Numpad/.test(e.code)) return true
  e.preventDefault()
  return false
}
type Board = { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void }
const board = () => (navigator as Navigator & { keyboard?: Board }).keyboard
/** All of the screen, where every key is the game's: also Escape, for as long as it isn't held. */
export async function whole(on = !document.fullscreenElement) {
  try {
    if (!on) {
      board()?.unlock?.()
      if (document.fullscreenElement) await document.exitFullscreen()
      return
    }
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    await board()?.lock?.()
  } catch {
    // not every page may, and nothing is lost without it
  }
}
/** Ctrl and W close the page at once, unless it asks first. Only while Ctrl is held, or it would ask all the time. */
export function hold(playing: () => boolean) {
  let ctrl = false
  const key = (e: KeyboardEvent) => void (ctrl = e.ctrlKey)
  const blur = () => void (ctrl = false)
  const leave = (e: BeforeUnloadEvent) => { if (ctrl && playing()) e.preventDefault() }
  addEventListener('keydown', key, true)
  addEventListener('keyup', key, true)
  addEventListener('blur', blur)
  addEventListener('beforeunload', leave)
  return () => {
    removeEventListener('keydown', key, true)
    removeEventListener('keyup', key, true)
    removeEventListener('blur', blur)
    removeEventListener('beforeunload', leave)
  }
}

/** Whether Escape is down right now. */
let escaping = false
if (typeof window !== 'undefined') {
  addEventListener('keydown', (e) => { if (e.isTrusted && e.code === 'Escape') escaping = true }, true)
  addEventListener('keyup', (e) => { if (e.code === 'Escape') escaping = false }, true)
  addEventListener('blur', () => void (escaping = false))
}
/**
 * Takes the mouse. Whoever has just closed a page with Escape still has that key down, and a browser takes the mouse away again from them at once,
 * which looks as if they wanted the menu: so it waits until the key is up. wanted: whether it still is, by then.
 */
export function takeMouse(canvas: HTMLElement, wanted: () => boolean) {
  // as it is, without what the system adds when it moves fast, where a browser can
  const take = () => void Promise.resolve(canvas.requestPointerLock?.({ unadjustedMovement: true })).catch((e: Error) => {
    if (e.name === 'NotSupportedError') void Promise.resolve(canvas.requestPointerLock()).catch(() => {})
  })
  if (!escaping) return take()
  const up = (e: KeyboardEvent) => {
    if (e.code !== 'Escape') return
    removeEventListener('keyup', up)
    if (canvas.isConnected && wanted()) take()
  }
  addEventListener('keyup', up)
}
