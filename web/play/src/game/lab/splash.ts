/**
 * What colors do, to be seen in the range of the lab: five things on a low stage, and what somebody shoots at them out of the portal gun. What comes of which mixture, and
 * how everything moves then, is in rules/things/palette.ts; it is mixed on a page (ui/pages/Palette.tsx).
 */
import * as T from 'three'
import { LASTS, markOf, pose, type ShadeId, SHADES, TOYS } from '@/rules/things/palette'
import { POPS } from '@/rules/things/loose'
import type { startSound } from '@/engine/sound/sound'
import type { Solid } from '@/engine/paint/solid'
import { box } from '@/scene/kit/kit'
import { bar, thing } from '@/scene/space/surface'
import { did } from '@/state/story'
import { onSplash } from '@/state/palette'
import { lamp, noise, paint, tube } from './labkit'

const [INK, CREAM, BRASS, WARM] = ['#1d1a2e', '#fff8ea', '#e0a549', '#c98f5c'].map(paint)
/** Where the stage is, on the plan of the room, and how high. */
export const STAGE = { z: 12.4, y: 2.1 }
const DRAW: Record<(typeof TOYS)[number]['id'], (q: Solid) => void> = {
  duck(q) {
    const c = paint('#ffd23f')
    q.add(new T.SphereGeometry(0.62, 18, 12).scale(1, 0.72, 1.25).translate(0, 0.45, 0), c, 40)
    q.add(new T.ConeGeometry(0.3, 0.6, 10).rotateX(2.2).translate(0, 0.72, 0.78), c, 40)
    q.add(new T.SphereGeometry(0.4, 16, 12).translate(0, 1.1, -0.45), c, 60)
    q.add(new T.SphereGeometry(0.2, 12, 8).scale(1.1, 0.4, 1.2).translate(0, 1.04, -0.88), paint('#ff8a2e'), 60)
    for (const k of [-1, 1]) q.add(new T.SphereGeometry(0.065, 8, 6).translate(k * 0.2, 1.22, -0.76), INK, 180)
  },
  boot(q) {
    const c = paint('#8a4f34')
    q.add(new T.CylinderGeometry(0.48, 0.42, 1.35, 16, 1, true).translate(0, 1.2, 0.2), c, 40)
    q.add(new T.TorusGeometry(0.47, 0.09, 8, 20).rotateX(Math.PI / 2).translate(0, 1.86, 0.2), WARM, 60)
    q.add(new T.SphereGeometry(0.5, 16, 12).scale(0.92, 0.72, 1.45).translate(0, 0.42, -0.25), c, 40)
    q.add(new T.CylinderGeometry(0.5, 0.52, 0.14, 20).scale(1, 1, 1.45).translate(0, 0.07, -0.2), INK, 40)
    for (let i = 0; i < 3; i++) bar(q, [-0.2, 0.85 + i * 0.3, -0.24], [0.2, 0.95 + i * 0.3, -0.24], 0.07, CREAM)
  },
  gnome(q) {
    q.add(new T.ConeGeometry(0.62, 1.2, 18).translate(0, 0.6, 0), paint('#3f8bd0'), 40)
    q.add(new T.SphereGeometry(0.4, 16, 12).translate(0, 1.28, 0), paint('#f2b98f'), 60)
    q.add(new T.ConeGeometry(0.36, 0.8, 14).rotateX(Math.PI + 0.2).translate(0, 0.88, -0.27), CREAM, 40)
    q.add(new T.SphereGeometry(0.12, 10, 8).translate(0, 1.27, -0.42), paint('#e88f6a'), 90)
    for (const k of [-1, 1]) { q.add(new T.SphereGeometry(0.055, 8, 6).translate(k * 0.17, 1.4, -0.35), INK, 180); q.add(new T.SphereGeometry(0.2, 10, 8).scale(1, 0.6, 1.5).translate(k * 0.26, 0.12, -0.4), INK, 60) }
    q.add(new T.ConeGeometry(0.46, 0.95, 16).translate(0, 1.95, 0), paint('#e8443c'), 40)
  },
  pot(q) {
    const c = paint('#3fa79a')
    q.add(new T.SphereGeometry(0.62, 18, 12).scale(1, 0.82, 1).translate(0, 0.55, 0), c, 40)
    q.add(new T.CylinderGeometry(0.34, 0.4, 0.12, 18).translate(0, 1.07, 0), BRASS, 40)
    q.add(new T.SphereGeometry(0.11, 10, 8).translate(0, 1.2, 0), BRASS, 90)
    q.add(tube([[0.5, 0.42, 0], [0.85, 0.55, 0], [0.98, 0.98, 0]], 0.12, 8), c, 60)
    q.add(tube([[-0.5, 0.85, 0], [-0.92, 0.88, 0], [-0.9, 0.4, 0], [-0.52, 0.32, 0]], 0.08, 8), BRASS, 60)
  },
  plant(q) {
    q.add(new T.CylinderGeometry(0.52, 0.38, 0.72, 16).translate(0, 0.36, 0), paint('#d0693f'), 40)
    q.add(new T.CylinderGeometry(0.58, 0.55, 0.16, 16).translate(0, 0.72, 0), paint('#e07b4c'), 40)
    q.add(new T.CapsuleGeometry(0.33, 0.72, 6, 14).translate(0, 1.32, 0), paint('#4f9e63'), 60)
    for (const k of [-1, 1]) q.add(tube([[k * 0.28, 1.15 + k * 0.12, 0], [k * 0.62, 1.18 + k * 0.12, 0], [k * 0.64, 1.62 + k * 0.12, 0]], 0.14, 8), paint('#5cb074'), 60)
    q.add(new T.SphereGeometry(0.14, 10, 8).translate(0.08, 2.02, -0.05), paint('#ff7fb0'), 90)
  },
}
type Kit = { root: T.Group; pile: { put: (f: (q: Solid) => void) => unknown }; sound: ReturnType<typeof startSound>; say: (text: string) => void; /** From the plan of the room to that of the lab. */ at: (x: number, z: number) => { x: number; z: number } }

/** The stage is part of the room, and drawn along with it. */
export function drawStage(q: Solid) {
  box(q, -5.9, 0, STAGE.z - 2.3, 11.8, STAGE.y - 0.15, 4.6, WARM)
  box(q, -6, STAGE.y - 0.15, STAGE.z - 2.4, 12, 0.15, 4.8, CREAM)
}
/** The five of them, and where they are so long after something was spilled: around a spot, with their feet at y. */
export function buildToys(root: T.Object3D) {
  const all = TOYS.map((t) => { const o = thing(DRAW[t.id]); o.rotation.order = 'ZYX'; root.add(o); return o })
  return {
    all,
    show(now: ShadeId | null, seconds: number, y: number, z: number, size = 1) {
      all.forEach((o, i) => {
        const p = pose(now, i, seconds)
        const mid = TOYS[i].high / 2
        o.scale.setScalar(p.size * size)
        o.rotation.set(0, p.turn, p.roll)
        // it turns over around its middle, and not around its feet
        o.position.set((p.x + Math.sin(p.roll) * mid * p.size) * size, y + (p.y + (1 - Math.cos(p.roll)) * mid * p.size) * size, z + p.z * size)
      })
    },
  }
}
export function startSplash({ root, sound, say, at: here }: Kit) {
  const toys = buildToys(root)
  const [goo, wet] = [lamp('#ffffff'), lamp('#ffffff')]
  const blob = new T.SphereGeometry(0.34, 14, 10)
  // a puddle with an edge of its own, and what flies out of it
  const edge = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2; const l = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 9); return new T.Vector2(Math.cos(a) * l * 5, Math.sin(a) * l * 1.85) })
  const puddle = new T.Mesh(new T.ShapeGeometry(new T.Shape(edge)).rotateX(-Math.PI / 2), wet)
  const rim = new T.Mesh(puddle.geometry, lamp('#1d1a2e'))
  const drops = Array.from({ length: 22 }, (_, i) => { const o = new T.Mesh(blob, goo); o.scale.setScalar(0.25 + noise(i) * 0.5); root.add(o); return o })
  root.add(puddle, rim)
  puddle.position.set(0, STAGE.y + 0.05, STAGE.z)
  rim.position.set(0, STAGE.y + 0.03, STAGE.z)
  let [now, at, wide] = [null as ShadeId | null, 0, 0]
  const lands = (id: ShadeId) => {
    sound.splash()
    if (id === 'mud') sound.mumble(true)
    else sound.chime(id.startsWith('true'))
    say(`${SHADES[id].name}. ${SHADES[id].does}`)
    did(markOf(id))
  }
  // whatever comes down on the stage, or right next to it
  const [mid, right] = [here(0, STAGE.z), here(1, STAGE.z)]
  const [ux, uz] = [right.x - mid.x, right.z - mid.z]
  const stop = onSplash((id, x, z) => {
    const [dx, dz] = [x - mid.x, z - mid.z]
    if (Math.abs(dx * ux + dz * uz) > 7 || Math.abs(dz * ux - dx * uz) > 3.6) return false
    ;[now, at] = [id, 0]
    for (const m of [goo, wet]) m.color.set(SHADES[id].color)
    lands(id)
    return true
  })
  return {
    stop,
    tick(dt: number, time: number) {
      const was = at
      if (now) at += dt
      // what isn't a true color ends with a pop, and the true ones dry up quietly
      if (now && POPS[now] && was < LASTS - 0.7 && at >= LASTS - 0.7) sound.goo('pop')
      if (at > LASTS) [now, at] = [null, 0]
      const on = !!now
      wide += ((on && at < LASTS - 0.7 ? 1 : 0) - wide) * (1 - Math.exp(-(on ? 9 : 5) * dt))
      for (const o of [puddle, rim]) { o.visible = wide > 0.02; o.scale.setScalar(Math.max(0.001, wide * (o === rim ? 1.03 : 1))) }
      drops.forEach((o, i) => {
        const [a, up] = [i * 2.4, 5 + noise(i + 30) * 6]
        const since = now && POPS[now] && at > LASTS - 0.7 ? at - LASTS + 0.7 : at
        const y = STAGE.y + up * since - 11 * since * since
        o.visible = on && y > STAGE.y
        if (o.visible) o.position.set(Math.cos(a) * since * (2 + noise(i + 60) * 3), y, STAGE.z + Math.sin(a) * since * 1.6)
      })
      toys.show(now, at, STAGE.y + 0.06, STAGE.z)
      if (now === 'gold') wet.color.set(SHADES.gold.color).multiplyScalar(0.9 + 0.1 * Math.sin(time * 9))
    },
  }
}
