/**
 * Holding the world like a map: what one grabs stays under the finger, the wheel goes to where it points, and whatever was pushed runs
 * out by itself. Turning (the right or the middle button, or the left one with ctrl or shift) is left to the controls of the title. Two
 * fingers do as on any map: twisting them turns it, spreading them comes closer, and both of them up or down tilt it.
 */
import { MOUSE, type PerspectiveCamera, Raycaster, TOUCH, Vector2, Vector3 } from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const SHALLOW = 0.14 // a look flatter than this meets the ground too far off to hold on to it
const LETS_GO = 4.2 // how fast a push runs out, by the second

export function startGrip(el: HTMLElement, camera: PerspectiveCamera, c: OrbitControls, /** Somebody took hold of it. */ taken: () => void, /** Somebody wants to be closer, which is less than nothing, or further off: as a power of e, whether there is room for it or not. */ zoomed: (by: number) => void = () => {}) {
  const ray = new Raycaster()
  const [at, was, away, over] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  /** The finger that holds it, and where on the ground. */
  let held: { id: number; x: number; y: number; on: Vector3; moved: boolean } | null = null
  const push = new Vector3()
  /** How much there still is to zoom, as a power of e, and over which spot of the picture. */
  let zoom = { left: 0, x: 0, y: 0, middle: true }
  let [turn, tilt] = [0, 0]
  /** Off: whatever one looks at is a ball, and only turns. */
  let on = true
  const fingers = new Map<number, [x: number, y: number]>()
  /** What two fingers are doing, which only shows once they have moved a little. from: where they were then. */
  let pair: { from: [number, number][]; as: 'map' | 'tilt' | null } | null = null
  const middle = ([a, b]: [number, number][]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const

  /** The ground under a spot of the picture, as if it were level with what one looks at. */
  function ground(x: number, y: number, out: Vector3) {
    const r = el.getBoundingClientRect()
    camera.updateMatrixWorld()
    ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera)
    const d = ray.ray.direction
    const down = Math.min(d.y, -SHALLOW)
    return out.copy(ray.ray.origin).addScaledVector(d, (c.target.y - ray.ray.origin.y) / down).setY(c.target.y)
  }
  const shift = (x: number, z: number) => { c.target.x += x; c.target.z += z; camera.position.x += x; camera.position.z += z }
  const drop = () => { held = null; delete el.dataset.held }

  const down = (e: PointerEvent) => {
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    pair = on && fingers.size === 2 ? { from: [...fingers.values()], as: null } : null
    taken()
    push.setScalar(0)
    // with ctrl the controls turn whatever is said to move
    const turns = e.ctrlKey || e.metaKey || e.shiftKey
    c.mouseButtons.LEFT = on ? (turns ? MOUSE.PAN : null) : MOUSE.ROTATE
    if (!on || turns || e.button || fingers.size > 1) return drop()
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, on: ground(e.clientX, e.clientY, new Vector3()), moved: false }
  }
  /** One of two fingers has moved. */
  function both(id: number, x: number, y: number) {
    const was = [...fingers.values()]
    fingers.set(id, [x, y])
    const now = [...fingers.values()]
    if (!pair!.as) {
      const by = now.map(([u, w], i) => [u - pair!.from[i][0], w - pair!.from[i][1]])
      if (Math.max(...by.map(([u, w]) => Math.hypot(u, w))) < 9) return
      // one of them always reports first: whoever goes up or down waits for the other
      const steep = by.map(([u, w]) => Math.abs(w) > Math.abs(u) * 1.6)
      const level = Math.abs(pair!.from[0][1] - pair!.from[1][1]) < Math.abs(pair!.from[0][0] - pair!.from[1][0])
      if (level && steep.some(Boolean) && Math.min(...by.map(([u, w]) => Math.hypot(u, w))) < 3) return
      pair!.as = level && steep.every(Boolean) && by[0][1] * by[1][1] > 0 ? 'tilt' : 'map'
      const [u, w] = middle(now)
      if (pair!.as === 'map') held = { id: -1, x: u, y: w, on: ground(u, w, new Vector3()), moved: true }
      return
    }
    const [[u, w], [p, q]] = [middle(now), middle(was)]
    if (pair!.as === 'tilt') return void (tilt -= (w - q) * 0.006)
    const [a, b] = [was, now].map(([f, g]) => ({ long: Math.max(20, Math.hypot(g[0] - f[0], g[1] - f[1])), way: Math.atan2(g[1] - f[1], g[0] - f[0]) }))
    turn += Math.atan2(Math.sin(b.way - a.way), Math.cos(b.way - a.way))
    zoom = { left: Math.max(-2.2, Math.min(2.2, zoom.left - Math.log(b.long / a.long))), x: u, y: w, middle: false }
    zoomed(-Math.log(b.long / a.long))
    if (held) [held.x, held.y] = [held.x + u - p, held.y + w - q]
  }
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.max(20, Math.hypot(b[0] - a[0], b[1] - a[1])) }
  const move = (e: PointerEvent) => {
    if (!on && fingers.size === 2 && fingers.has(e.pointerId)) {
      const was = apart()
      fingers.set(e.pointerId, [e.clientX, e.clientY])
      return zoomed(Math.log(was / apart()))
    }
    if (pair && fingers.has(e.pointerId)) return both(e.pointerId, e.clientX, e.clientY)
    if (held?.id !== e.pointerId) return
    if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4) return
    held.moved = true
    el.dataset.held = ''
    ;[held.x, held.y] = [e.clientX, e.clientY]
  }
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    if (held?.id === e.pointerId) drop()
    if (!pair) return
    // the one that stays goes on by itself
    ;[pair, held] = [null, null]
    push.setScalar(0)
    const [last] = fingers
    if (on && last) held = { id: last[0], x: last[1][0], y: last[1][1], on: ground(...last[1], new Vector3()), moved: false }
  }
  const wheel = (e: WheelEvent) => {
    const lines = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1
    // two fingers on a touchpad come as ctrl and small steps
    const asked = Math.max(-240, Math.min(240, e.deltaY * lines)) * (e.ctrlKey ? 0.01 : 0.0026)
    zoomed(asked)
    if (!on) return
    e.preventDefault()
    e.stopImmediatePropagation()
    taken()
    push.setScalar(0)
    const by = asked * (camera.position.distanceTo(c.target) > 20_000 ? 1.7 : 1) // it is a long way up
    zoom = { left: Math.max(-2.2, Math.min(2.2, zoom.left + by)), x: e.clientX, y: e.clientY, middle: false }
  }
  const twice = (e: MouseEvent) => { if (on && !e.button) { taken(); zoom = { left: -0.8, x: e.clientX, y: e.clientY, middle: false } } }
  el.addEventListener('pointerdown', down, true)
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
  el.addEventListener('wheel', wheel, { capture: true, passive: false })
  el.addEventListener('dblclick', twice)

  return {
    set(free: boolean) {
      on = free
      c.mouseButtons = { LEFT: free ? null : MOUSE.ROTATE, MIDDLE: MOUSE.ROTATE, RIGHT: MOUSE.ROTATE }
      c.touches = { ONE: free ? null : TOUCH.ROTATE, TWO: free ? null : TOUCH.DOLLY_ROTATE }
      el.dataset.grip = free ? 'map' : 'ball'
      drop()
      pair = null
      push.setScalar(0)
      zoom.left = turn = tilt = 0
    },
    /** The scene has a new middle: whatever is held goes with it. */
    moved(x: number, z: number) { held?.on.add(over.set(-x, 0, -z)) },
    /** By a button: into the middle of the picture. */
    zoom(by: number) { taken(); zoomed(by); zoom = { left: Math.max(-2.2, Math.min(2.2, zoom.left + by)), x: 0, y: 0, middle: true } },
    turn(by: number) { taken(); turn += by },
    tilt(by: number) { taken(); tilt += by },
    /** Whether it is on its way down to something. */
    closing: () => zoom.left < -0.05,
    /** Where it comes to rest if nobody touches it any more, and how far from there the camera is then. */
    bound(out: Vector3) {
      const far = camera.position.distanceTo(c.target)
      const k = Math.max(c.minDistance, Math.min(c.maxDistance, far * Math.exp(zoom.left))) / far
      if (zoom.middle || Math.abs(zoom.left) < 0.001) out.copy(c.target)
      else ground(zoom.x, zoom.y, out).sub(c.target).multiplyScalar(1 - k).add(c.target)
      return far * k
    },
    /** Runs into the end of the map. */
    halt() { push.setScalar(0) },
    still() { push.setScalar(0); zoom.left = turn = tilt = 0 },
    tick(seconds: number, quiet: boolean) {
      const ease = quiet ? 1 : 1 - Math.exp(-11 * seconds)
      if (held?.moved) {
        ground(held.x, held.y, at)
        const [x, z] = [held.on.x - at.x, held.on.z - at.z]
        shift(x, z)
        push.lerp(was.set(x, 0, z).divideScalar(Math.max(seconds, 0.004)), 0.35)
      } else if (push.lengthSq() > 1) {
        if (quiet) push.setScalar(0)
        shift(push.x * seconds, push.z * seconds)
        push.multiplyScalar(Math.exp(-LETS_GO * seconds))
      }
      if (Math.abs(zoom.left) > 0.001) {
        const now = zoom.left * ease
        zoom.left -= now
        const far = camera.position.distanceTo(c.target)
        const k = Math.max(c.minDistance, Math.min(c.maxDistance, far * Math.exp(now))) / far
        if (zoom.middle) at.copy(c.target)
        else ground(zoom.x, zoom.y, at)
        // around that spot, and what one looks at stays on the ground
        away.copy(at).sub(c.target).multiplyScalar(1 - k)
        camera.position.sub(c.target).multiplyScalar(k)
        c.target.add(away)
        camera.position.add(c.target)
      }
      if (Math.abs(turn) > 0.0005 || Math.abs(tilt) > 0.0005) {
        const [a, b] = [turn * ease, tilt * ease]
        turn -= a
        tilt -= b
        away.copy(camera.position).sub(c.target)
        const r = away.length()
        const polar = Math.max(0.02, Math.min(c.maxPolarAngle, Math.acos(Math.max(-1, Math.min(1, away.y / r))) + b))
        const round = Math.atan2(away.x, away.z) + a
        camera.position.set(Math.sin(polar) * Math.sin(round), Math.cos(polar), Math.sin(polar) * Math.cos(round)).multiplyScalar(r).add(c.target)
      }
    },
    stop() {
      el.removeEventListener('pointerdown', down, true)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel, true)
      el.removeEventListener('dblclick', twice)
      delete el.dataset.grip
      delete el.dataset.held
    },
  }
}
