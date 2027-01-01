/** Moving furniture with the pointer, on the model seen from outside. */
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { backed, carried } from '@/rules/home/backed'
import { hangBeside, HUNG } from '@/rules/home/cabinets'
import type { House } from '@/rules/home/house'
import { type Item, OWN, type Rules } from '@/rules/home/layout'
import type { Model } from '@/scene/homes/model'
import type { Bench } from './workbench'

const GRID = 0.25 // feet
type Options = { items: () => Item[]; selected: () => string | null; select: (key: string | null) => void; put: (item: Item) => void; /** Those of the house it is in, if not one's own. */ rules?: Rules; /** Whose walls things go against. */ house: House }

export function arrange(v: Bench, model: Model, { items, selected, select, put, rules: { slide, problem, land } = OWN, house }: Options) {
  const back = backed(house)
  const canvas = v.renderer.domElement
  const ray = new Raycaster()
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), v.camera)
  }
  let drag: { item: Item; now: Item; level: Plane; from: Vector3; pointer: number; moved: boolean } | null = null
  let pressed: PointerEvent | null = null
  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return
    pressed = e
    aim(e)
    const hit = model.pickItem(ray)
    const item = hit && items().find((i) => i.key === hit.key)
    if (!item) return
    // only what is already picked moves, so that turning the view never shoves the sofa along
    if (item.key !== selected()) return select(item.key)
    drag = { item, now: item, level: new Plane(new Vector3(0, 1, 0), -hit.at.y), from: hit.at, pointer: e.pointerId, moved: false }
    v.controls.enabled = false
    canvas.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) {
      if (!e.buttons) {
        aim(e)
        canvas.style.cursor = model.pickItem(ray)?.key === selected() && selected() ? 'move' : ''
      }
      return
    }
    if (!drag.moved && pressed && Math.hypot(e.clientX - pressed.clientX, e.clientY - pressed.clientY) < 4) return
    aim(e)
    const to = ray.ray.intersectPlane(drag.level, new Vector3())
    if (!to) return
    drag.moved = true
    const snap = (n: number) => (e.altKey ? n : Math.round(n / GRID) * GRID)
    const to_ = slide(drag.item, snap(drag.item.x + to.x - drag.from.x), snap(drag.item.z + to.z - drag.from.z))
    // cabinets fall into place beside each other, unless Alt is held
    drag.now = e.altKey ? to_ : land(back(hangBeside(to_, items())), items())
    const { now } = drag
    // some things change with what is under them, and others change what stands on them
    if (now.h > 0.15 && !HUNG.includes(now.kind)) { const all = new Map(carried(drag.item, now, items()).map((i) => [i.key, i])); model.furnish(items().map((i) => all.get(i.key) ?? i), true) }
    else model.move(now)
    model.mark(drag.now, !!problem(drag.now, items()))
    v.draw()
  }
  const up = (e: PointerEvent) => {
    const still = pressed && Math.hypot(e.clientX - pressed.clientX, e.clientY - pressed.clientY) < 5
    pressed = null
    if (!drag) {
      // a click on nothing lets go of it
      if (still) {
        aim(e)
        if (!model.pickItem(ray)) select(null)
      }
      return
    }
    v.controls.enabled = true
    if (drag.moved) put(drag.now)
    drag = null
  }
  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  return () => {
    canvas.removeEventListener('pointerdown', down, true)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    canvas.style.cursor = ''
    v.controls.enabled = true
    model.mark(null)
  }
}
