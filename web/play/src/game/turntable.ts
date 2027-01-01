/**
 * The house behind the title: it turns by itself, and whoever takes hold of it turns it by hand. Let go, it runs on for a moment, and
 * then goes on slowly the way it was pushed. The way around it is worked out in rules/home/vantage.ts, so nobody gets behind a tower.
 */
import type { Vector3 } from 'three'
import { pushed, type Round } from '@/rules/home/vantage'

/** Radians a second that it turns by itself: once in two and a half minutes. */
const PACE = 0.042
const FASTEST = 3
export type Turning = { at: Vector3; from: readonly [number, number, number]; far: number; way: Round; gone: number; pace: number; /** The way it goes on by itself. */ to: 1 | -1; held: boolean }

/** Goes on by so many seconds. still: nothing moves by itself. */
export function goOn(t: Turning, seconds: number, still: boolean) {
  if (t.held) return
  if (still) return void (t.pace = 0)
  t.pace += (PACE * t.to - t.pace) * (1 - Math.exp((Math.abs(t.pace) > PACE ? -2.6 : -0.8) * seconds))
  t.gone += t.pace * seconds
}

/** of: what there is to turn right now, if anything. */
export function startTurntable(el: HTMLElement, of: () => Turning | null, draw: () => void) {
  let held: { id: number; x: number; when: number; speed: number } | null = null
  const down = (e: PointerEvent) => {
    const t = of()
    if (!t || e.button || held) return
    held = { id: e.pointerId, x: e.clientX, when: e.timeStamp, speed: 0 }
    Object.assign(t, { held: true, pace: 0 })
    el.setPointerCapture(e.pointerId)
    el.dataset.held = ''
  }
  const move = (e: PointerEvent) => {
    const t = of()
    if (held?.id !== e.pointerId || !t) return
    const by = e.clientX - held.x
    if (!by) return
    // the near side of the house stays under the finger, about
    const angle = (-by / Math.max(320, el.clientHeight)) * Math.PI
    const took = Math.max(0.004, (e.timeStamp - held.when) / 1000)
    held.speed += (angle / took - held.speed) * 0.4
    ;[held.x, held.when] = [e.clientX, e.timeStamp]
    t.gone = pushed(t.way, t.gone, angle)
    t.to = angle > 0 ? 1 : -1
    draw()
  }
  const up = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return
    const t = of()
    // held still before letting go: then it isn't thrown
    if (t) Object.assign(t, { held: false, pace: e.timeStamp - held.when > 90 ? 0 : Math.max(-FASTEST, Math.min(FASTEST, held.speed)) })
    held = null
    delete el.dataset.held
    draw()
  }
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
  return {
    /** Shows a hand over it while there is something to turn. */
    show(on: boolean) { if (on !== (el.dataset.grip === 'turn')) { if (on) el.dataset.grip = 'turn'; else delete el.dataset.grip } },
    stop() {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    },
  }
}
