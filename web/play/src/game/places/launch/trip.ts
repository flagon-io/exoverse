/** The ride as somebody plays it: takes over the screen, the mouse and the keys from the walk on the earth, until the ground is that of the moon. */
import * as T from 'three'
import { takeMouse, theirs } from '@/engine/input/keys'
import { hud, note, setHud, setVoyage, stepBack, wasMeant } from '@/state/game'
import { padded, stick } from '@/engine/input/pad'
import { travelling } from '@/game/portal'
import type { startSound } from '@/engine/sound/sound'
import type { View } from '@/ui/Stack'
import { answer, did } from '@/state/story'
import { wishes } from '@/engine/base/wishes'
import type { Boarding } from './gate'
import type { Seated } from './landing'
import { HATCHED } from './landing'
import { goOn, type Steps } from '@/engine/render/warm'
import { layRide, type Look, type Ride } from './ride'

const { cos, sin, max, min } = Math
/** How long Space is held for being there already. */
const HOLDS = 1.1
type Options = Boarding & { paper: string; sound: ReturnType<typeof startSound>; /** Which way one looked when one climbed in, in the frame of the site. */ yaw: number; stars: () => T.Object3D; onStop: () => void; goHome: () => void; /** The ground is close: somebody else goes on from here. */ over: (seat: Seated) => void; /** The ride, if it was made on the way up. */ ahead?: Ahead | null; /** Makes the moon, for as many milliseconds as there are. Says whether that is done. */ moon: (ms: number, cabin: T.Object3D) => boolean }
/** Milliseconds of each picture for what comes next. */
const [SPARE, HURRY] = [4, 14]
/** No longer than this for the moon, in seconds: then it comes all at once. */
const WAITS = 25

export type Ahead = ReturnType<typeof layAhead>
/** All of the ride, before anybody sits in it. */
export function layAhead(v: View, o: Boarding & Pick<Options, 'paper' | 'sound'> & { stars: () => T.Object3D }) {
  const scene = new T.Scene()
  let ride: Ride | null = null
  let done = false
  const steps = (function* (): Steps {
    const stars = o.stars()
    yield
    const r = yield* layRide({ scene, camera: v.eyes, paper: o.paper, short: o.short, spot: o.spot, sound: o.sound, stars, tells: { step: (on) => did(on), note: (text) => note(text, 'space') } })
    ride = r
    yield
    yield* r.ready(v.renderer)
  })()
  return {
    short: o.short, scene,
    on(ms: number) { if (!done) done = goOn(steps, ms); return done },
    /** The ride itself, now: what is left to get ready can come later. */
    now(): Ride { while (!ride) steps.next(); return ride },
    drop() { steps.return(); done = true; ride?.dispose() },
  }
}

export function startTrip(v: View, o: Options) {
  const canvas = v.renderer.domElement
  const eyes = v.eyes
  const { sound } = o
  const ahead = o.ahead ?? layAhead(v, o)
  const { scene } = ahead
  const lens = { near: eyes.near, far: eyes.far, fov: eyes.fov }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const ride = ahead.now()
  v.pen.anew()
  eyes.fov = wishes().view
  eyes.updateProjectionMatrix()
  // one comes in by the hatch, and lets oneself down into the seat
  ride.seatAt.set(cos(HATCHED) * 4.9, 5, sin(HATCHED) * 4.9)
  const look: Look = { yaw: Math.atan2(sin(o.yaw), cos(o.yaw)), pitch: 0 }
  const held = new Set<string>()
  let [presses, holding, frame, last, usual, gone, waited] = [0, 0, 0, performance.now(), 0, false, 0]
  /** From here on there is time to spare. */
  const FAR = new Set(['float', 'sit', 'cruise', 'brake'])
  const locked = () => document.pointerLockElement === canvas || padded()
  const grab = () => takeMouse(canvas, () => !hud().over)
  const turn = (dx: number, dy: number, rate: number) => {
    const { mouse, upside } = wishes()
    look.yaw -= dx * rate * mouse
    look.pitch = max(-1.5, min(1.5, look.pitch - dy * rate * mouse * (upside ? -1 : 1)))
  }
  const keydown = (e: KeyboardEvent) => {
    if (theirs(e)) return
    sound.wake()
    if (e.code === 'Escape') {
      if (e.repeat || stepBack()) return
      if (hud().over) return void (setHud({ over: null }), grab())
      return o.onStop()
    }
    if (hud().over) return
    if (e.code === 'KeyL' && !e.repeat) return setHud({ over: 'story' })
    if (!e.repeat && !e.ctrlKey && !answer(e.code) && e.code === 'KeyE') presses++
    held.add(e.code)
    if (/Arrow|Space/.test(e.code)) e.preventDefault()
  }
  const keyup = (e: KeyboardEvent) => void held.delete(e.code)
  const drop = () => held.clear()
  let drag: PointerEvent | null = null
  let far = 0
  const down = (e: PointerEvent) => {
    sound.wake()
    if (locked()) return void (e.button === 0 && presses++)
    canvas.setPointerCapture(e.pointerId)
    ;[drag, far] = [e, 0]
  }
  const move = (e: PointerEvent) => {
    if (locked()) {
      // a browser sends one large step now and then, which nobody made
      const step = Math.hypot(e.movementX, e.movementY)
      const wild = step > 150 && step > usual * 12
      usual += (min(step, 400) - usual) * 0.2
      return wild ? undefined : turn(e.movementX, e.movementY, 0.0022)
    }
    if (drag?.pointerId !== e.pointerId) return
    far += Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY)
    turn(e.clientX - drag.clientX, e.clientY - drag.clientY, -0.004)
    drag = e
  }
  const up = (e: PointerEvent) => {
    // a finger that only touches presses the button
    if (drag && far < 5 && e.type === 'pointerup') e.pointerType === 'mouse' ? grab() : presses++
    drag = null
  }
  const caught = () => {
    setHud({ caught: locked() })
    if (locked()) return void wasMeant()
    held.clear()
    // whoever has gone to another window has not asked for the menu: it flies on
    if (!wasMeant() && !hud().over && document.hasFocus()) setHud({ over: 'menu' })
  }
  /** Nobody draws a page that nobody sees, and it is quiet for as long. It goes on where it was. */
  const hush = () => { if (document.hidden) held.clear(), sound.rocket(null) }
  addEventListener('keydown', keydown, true)
  addEventListener('keyup', keyup, true)
  addEventListener('blur', drop)
  document.addEventListener('pointerlockchange', caught)
  document.addEventListener('visibilitychange', hush)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  for (const t of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(t, up)
  setVoyage({ strip: () => null, site: () => null, go: () => {}, at: () => ({ from: [0, 0, 0], on: 'earth', course: null, wheel: false }), setCourse: () => {}, goHome: o.goHome, call: () => {}, arrival: () => v.pen.arrival('Folding space'), resume: () => (sound.wake(), setHud({ over: null }), matchMedia('(hover: hover)').matches && grab()) })
  setHud({ armed: false, driving: null, job: null, lot: null, air: null, space: { title: 'The seat next to the crate', say: '', hint: '' } })

  const has = (...codes: string[]) => +codes.some((c) => held.has(c))
  function step(now: number) {
    frame = requestAnimationFrame(step)
    const seconds = min(0.08, (now - last) / 1000)
    last = now
    const halt = hud().over !== null || travelling()
    const g = stick('foot', canvas, seconds, null)
    if (g.look[0] || g.look[1]) turn(...g.look, 1)
    const { sound: loud, volume, music, station } = wishes()
    sound.set(station, loud ? volume : 0, music)
    holding = o.short && !halt && has('Space') ? holding + seconds : 0
    if (holding > HOLDS) { holding = -1e9; ride.skip() }
    // the moon is made on the way there, a little in each picture
    const { phase } = ride.flight
    const last_ = phase === 'turn'
    if (last_ && !halt) waited += seconds
    const all = ahead.on(SPARE)
    const moon = all && (o.short || last_ || FAR.has(phase)) && o.moon(last_ ? HURRY : SPARE, ride.cabin.root)
    const free = !halt
    ride.tick(seconds, { presses, look, calm: calm.matches, halt, wait: !moon && waited < WAITS, move: free ? [has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + g.right, has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + g.forward, has('Space') - has('ShiftLeft', 'ShiftRight')] : [0, 0, 0] })
    presses = 0
    if (ride.over()) return finish(ride.hand(look))
    const { dark, reach } = ride.draws()
    v.pen.draw(scene, eyes, dark, reach, 0)
  }
  function rest() {
    if (gone) return
    gone = true
    cancelAnimationFrame(frame)
    removeEventListener('keydown', keydown, true)
    removeEventListener('keyup', keyup, true)
    removeEventListener('blur', drop)
    document.removeEventListener('pointerlockchange', caught)
    document.removeEventListener('visibilitychange', hush)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    for (const t of ['pointerup', 'pointercancel'] as const) canvas.removeEventListener(t, up)
    ride.dispose()
    Object.assign(eyes, lens)
    eyes.updateProjectionMatrix()
    setVoyage(null)
    setHud({ space: null })
  }
  function finish(seat: Seated) { rest(); o.over(seat) }
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { ride_: ride })
  frame = requestAnimationFrame(step)
  return { rest, /** Nobody is anywhere for as long as it takes: whoever closes the page is back at the foot of it. */ whereabouts: () => null, dispose: rest, look }
}
