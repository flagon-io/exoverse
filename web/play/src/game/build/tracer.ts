/** The picture under a drawing: shows it on the floor one works on, and lets the hand move it or lay a line along something on it. */
import * as T from 'three'
import { within } from '@/rules/base/cells'
import type { Point } from '@/rules/home/plan'
import { cornersOf, moved, type Trace } from '@/rules/home/tracing'
import type { Bench } from './workbench'

export type Line = [Point, Point]
type Work = {
  /** Null while nothing of it is to be seen. */
  trace: () => Trace | null
  /** How high the floor is that it lies on. */
  high: () => number
  /** What the hand does with it, if anything. */
  how: () => 'move' | 'measure' | null
  line: () => Line | null
  /** What it says along the line. */
  long: () => string
  put: (t: Trace) => void
  draw: (l: Line) => void
}
const OVER = 0.05 // feet above the floor
const ENDS = '#e0447c'

export function tracer(v: Bench, work: Work) {
  const canvas = v.renderer.domElement
  const frame = canvas.parentElement!
  const paper = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false })
  const sheet = new T.Mesh(new T.BufferGeometry(), paper)
  sheet.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)).setIndex([0, 2, 1, 0, 3, 2])
  sheet.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3))
  sheet.renderOrder = 2
  const ruler = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color: ENDS, transparent: true, depthTest: false, fog: false }))
  ruler.renderOrder = 50
  for (const o of [sheet, ruler]) { o.frustumCulled = false; o.visible = false }
  v.scene.add(sheet, ruler)
  const plate = document.createElement('div')
  plate.className = 'measures tracing'
  plate.setAttribute('aria-hidden', 'true')
  const tags = ['knob', 'knob', ''].map((kind) => { const s = plate.appendChild(document.createElement('span')); s.dataset.kind = kind; return s })
  frame.append(plate)

  let picture: ImageBitmap | null = null
  /** While something is dragged, what it is like by now. */
  let held: { id: number; first: PointerEvent; from: Point; trace: Trace; line: Line | null; end: 0 | 1; now: Trace | Line | null } | null = null
  const traced = () => { const t = work.trace(); return t && held?.now && !Array.isArray(held.now) ? held.now : t }
  const lined = () => (work.how() === 'measure' && work.trace() ? (held && Array.isArray(held.now) ? held.now : work.line()) : null)

  const spot = new T.Vector3()
  const seen = (p: Point): Point & { gone?: boolean } => {
    spot.set(p[0], work.high() + OVER, p[1]).project(v.camera)
    return Object.assign([((spot.x + 1) / 2) * canvas.clientWidth, ((1 - spot.y) / 2) * canvas.clientHeight] as Point, { gone: Math.abs(spot.z) > 1 })
  }
  function write() {
    v.camera.updateMatrixWorld()
    const line = lined()
    const all = line ? [seen(line[0]), seen(line[1])] : []
    if (line) all.push(Object.assign([(all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2] as Point, { gone: all[0].gone || all[1].gone }))
    tags.forEach((el, i) => {
      const p = all[i] as (Point & { gone?: boolean }) | undefined
      el.hidden = !p || !!p.gone
      if (!p) return
      el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) ${i < 2 ? '' : 'translate(-50%, -140%)'}`
      if (i === 2) el.textContent = work.long()
    })
  }
  function changed() {
    const [t, line, y] = [traced(), lined(), work.high() + OVER]
    sheet.visible = !!t && !!picture
    if (t) {
      const at = sheet.geometry.getAttribute('position') as T.BufferAttribute
      cornersOf(t).forEach(([x, z], i) => at.setXYZ(i, x, y, z))
      at.needsUpdate = true
      paper.opacity = t.strong
    }
    ruler.visible = !!line
    if (line) {
      const at = ruler.geometry.getAttribute('position') as T.BufferAttribute
      line.forEach(([x, z], i) => at.setXYZ(i, x, y, z))
      at.needsUpdate = true
    }
    write()
    v.draw()
  }

  const ray = new T.Raycaster()
  const under = (e: PointerEvent): Point | null => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), v.camera)
    const { origin: o, direction: d } = ray.ray
    const k = (work.high() + OVER - o.y) / d.y
    return k > 0 && k < 2000 ? [o.x + d.x * k, o.z + d.z * k] : null
  }
  /** What the hand would take there: an end of the line, the picture, or nothing. */
  function grip(e: PointerEvent): { end: 0 | 1 } | null {
    const [how, t] = [work.how(), work.trace()]
    if (!how || !t || e.target !== canvas) return null
    if (how === 'move') { const p = under(e); return p && within(cornersOf(t), p) ? { end: 0 } : null }
    const line = work.line()
    if (!line) return null
    const r = canvas.getBoundingClientRect()
    const off = line.map((p) => { const [x, y] = seen(p); return Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) })
    const end = off[0] <= off[1] ? 0 : 1
    return off[end] < (e.pointerType === 'touch' ? 34 : 18) ? { end } : null
  }
  let passing = false
  const down = (e: PointerEvent) => {
    if (passing) return
    if (held) {
      // a second finger: both of them move the view, and the picture lies where it lay
      const { first } = held
      held = null
      changed()
      passing = true
      canvas.dispatchEvent(new PointerEvent('pointerdown', first))
      passing = false
      return
    }
    if (e.button || !e.isPrimary) return
    const g = grip(e)
    const from = g && under(e)
    if (!g || !from) return
    e.stopPropagation()
    canvas.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
    held = { id: e.pointerId, first: e, from, trace: work.trace()!, line: work.line(), end: g.end, now: null }
    canvas.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!held) { if (e.pointerType === 'mouse' && !e.buttons && work.how()) canvas.style.cursor = grip(e) ? 'move' : ''; return }
    if (e.pointerId !== held.id) return
    e.stopPropagation()
    const to = under(e)
    if (!to || (!held.now && Math.hypot(e.clientX - held.first.clientX, e.clientY - held.first.clientY) < 3)) return
    // as far as the hand went, and not to where it is: a finger would cover the very spot
    const by: Point = [to[0] - held.from[0], to[1] - held.from[1]]
    if (work.how() === 'move') held.now = moved(held.trace, by)
    else if (held.line) held.now = held.line.map((p, i): Point => (i === held!.end ? [p[0] + by[0], p[1] + by[1]] : p)) as Line
    changed()
  }
  const up = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return
    e.stopPropagation()
    const { now } = held
    held = null
    if (now && e.type === 'pointerup') { if (Array.isArray(now)) work.draw(now); else work.put(now) }
    changed()
  }
  const listen = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const
  for (const [what, does] of listen) frame.addEventListener(what, does, true)
  v.controls.addEventListener('change', write)

  /** Looks at all of the picture from right above, the way it was drawn. */
  function face() {
    const t = work.trace()
    if (!t) return
    const [wide, deep] = [0, 1].map((k) => { const all = cornersOf(t).map((p) => p[k]); return Math.max(...all) - Math.min(...all) })
    const far = (Math.max(deep, wide / v.camera.aspect) * 1.15) / (2 * Math.tan((v.camera.fov * Math.PI) / 360))
    v.controls.target.set(t.at[0], work.high(), t.at[1])
    v.camera.position.set(t.at[0], work.high() + far, t.at[1] + far * 0.001)
    v.controls.update()
    v.draw()
  }
  const bare = () => { paper.map?.dispose(); paper.map = null; picture?.close(); picture = null }
  return {
    changed,
    face,
    /** Another picture, or none. It is let go of here. */
    show(next: ImageBitmap | null) {
      bare()
      picture = next
      if (next) {
        const map = (paper.map = new T.Texture(next))
        Object.assign(map, { flipY: false, colorSpace: T.SRGBColorSpace, anisotropy: v.renderer.capabilities.getMaxAnisotropy(), needsUpdate: true })
      }
      paper.needsUpdate = true
      changed()
    },
    stop() {
      for (const [what, does] of listen) frame.removeEventListener(what, does, true)
      v.controls.removeEventListener('change', write)
      canvas.style.cursor = ''
      bare()
      for (const o of [sheet, ruler]) { o.removeFromParent(); o.geometry.dispose(); (o.material as T.Material).dispose() }
      plate.remove()
      v.draw()
    },
  }
}
export type Tracer = ReturnType<typeof tracer>
