/**
 * A wheel that picks one thing after the other. A mouse says once for every notch that it was turned. A touchpad, or a wheel that runs smoothly, says it
 * dozens of times for one stroke, and goes on for a while after the finger is gone: what it says is added up, and only so much of it is a step.
 */
type Turn = Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'timeStamp' | 'isTrusted'> & { wheelDeltaY?: number }

/** What one notch of a mouse is, in the old count that no zoom of the page changes. */
const NOTCH = 120
/** Dots that a finger goes for one step. */
const STROKE = 90
/** Milliseconds from one step to the next: a wheel that spins freely is slowed down by it, and a stroke even more. */
const [APART, SLOWLY] = [45, 170]
/** After so long it is a stroke of its own. */
const REST = 250

/** One for each place that listens. Says 1 for a step on, -1 for one back, and 0 for nothing yet. */
export function startNotches() {
  let [sum, last, stepped, smooth] = [0, -1e9, -1e9, false]
  return (e: Turn): -1 | 0 | 1 => {
    // sideways
    if (!e.deltaY) return 0
    const way = e.deltaY > 0 ? 1 : -1
    // a button of a gamepad
    if (!e.isTrusted) return way
    const now = e.timeStamp
    if (now - last > REST) [sum, smooth] = [0, false]
    last = now
    const dots = e.deltaMode ? Math.abs(e.deltaY) * 33 : Math.abs(e.deltaY)
    const old = Math.abs(e.wheelDeltaY ?? 0)
    const whole = e.deltaMode ? dots >= 33 : old ? old % NOTCH === 0 && dots >= 50 : dots >= 100
    if (!whole) smooth = true
    if (now - stepped < (smooth ? SLOWLY : APART)) return 0
    if (smooth) {
      sum = Math.sign(sum) === -way ? way * dots : sum + way * dots
      if (Math.abs(sum) < STROKE) return 0
    }
    sum = 0
    stepped = now
    return way
  }
}
