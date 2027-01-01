/** Draws the first green door of one's own while it plays (rules/story/owngreen.ts), and hands over a door like any other. The opener has the rest of them. */
import * as T from 'three'
import type { Doorway } from '@/rules/things/doorway'
import { DROPS, dropAt, flown, high, lump, MIDDLE, shines, sizeOf, wide } from '@/rules/story/owngreen'
import { buildDoor } from '@/scene/things/door'
import { still } from '@/scene/earth/land'

/** from: where it leaves the gun. lift: how far the picture lifts what is at a spot. large: how large such a door is drawn. */
export function stage({ scene, at, color, edge, from, lift, large }: { scene: T.Object3D; at: Doorway; color: string; edge: string | null; from: T.Vector3; lift: (x: number, z: number) => number; large: number }) {
  const o = buildDoor(color, edge)
  const frame = new T.Group().add(o.root)
  frame.scale.setScalar(large)
  frame.rotation.y = at.turn
  frame.visible = false
  const [green, pale] = [color, new T.Color(color).lerp(new T.Color('#ffffff'), 0.62)].map((c) => still(new T.MeshBasicMaterial({ color: c })))
  const ball = new T.IcosahedronGeometry(0.34, 2)
  const middle = new T.Mesh(ball, green)
  const drops = Array.from({ length: DROPS }, (_, i) => new T.Mesh(ball, i % 5 ? green : pale))
  // what it throws onto the ground, as flat as every other light here
  const glow = new T.Mesh(new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2), still(new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))
  scene.add(frame, middle, glow, ...drops)
  const [n, m] = [Math.sin(at.turn), Math.cos(at.turn)]
  const to = new T.Vector3(at.x, at.y + MIDDLE, at.z)
  // close by, as in a room, less of it: the drops would fill the picture
  const near = Math.min(1, Math.max(0.4, from.distanceTo(to) / 16))
  const put = (p: T.Object3D, [a, b, c]: readonly number[]) => p.position.set(to.x + a * m + c * n, to.y + b + lift(at.x, at.z), to.z - a * n + c * m)
  return {
    o, frame,
    /** t: how far it is. seconds: since the last picture, none while it waits. */
    show(t: number, seconds: number) {
      const k = flown(t)
      if (k < 1) {
        middle.position.lerpVectors(from, to, k)
        middle.position.y += Math.sin(k * Math.PI) * from.distanceTo(to) * 0.05 + lift(middle.position.x, middle.position.z)
        const w = Math.sin(t * 26) * 0.2
        middle.scale.set(1 + w, 1 - w, 1 + w).multiplyScalar(0.12 + 0.88 * k)
      } else {
        put(middle, [0, 0, 0.2])
        middle.scale.setScalar(Math.max(0.001, lump(t) * 1.6 * near))
      }
      middle.visible = k < 1 || lump(t) > 0.01
      drops.forEach((d, i) => { const size = sizeOf(i, t); d.visible = size > 0; put(d, dropAt(i, t, MIDDLE / near).map((v) => v * near)); d.scale.setScalar(Math.max(0.001, size * near)) })
      o.tick(seconds)
      const [w, h] = [wide(t), high(t)]
      frame.visible = h > 0.01
      // it grows out of its own middle, and not out of the ground
      o.root.scale.set(Math.max(0.001, w), Math.max(0.001, h), Math.min(1, Math.max(0.001, w)))
      frame.position.set(at.x, at.y + lift(at.x, at.z) + (1 - h) * MIDDLE, at.z)
      const light = shines(t)
      glow.visible = light > 0.01
      glow.position.set(at.x + n * 0.5, at.y + 0.05 + lift(at.x, at.z), at.z + m * 0.5)
      glow.rotation.y = at.turn
      glow.scale.set(Math.max(0.001, light * 3.4 * near), 1, Math.max(0.001, light * 1.8 * near))
    },
    shift(x: number, z: number) { for (const p of [from, to]) { p.x -= x; p.z -= z } },
    /** Takes away everything but the door. */
    clear() {
      for (const p of [middle, glow, ...drops]) p.removeFromParent()
      ball.dispose(); glow.geometry.dispose(); glow.material.dispose(); green.dispose(); pale.dispose()
    },
  }
}
export type Staged = ReturnType<typeof stage>
