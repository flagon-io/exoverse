/**
 * What a landscape is made of, for the comics and the ages: sky, clouds, ridges one behind the other, trees, grass, flowers and rocks. Everything round
 * is really round here, so that its shadow has one clean edge.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import { soft } from './hands'
import { flat } from './scarf'
import type { V } from './studio'

/** Flat things in the sky, far away: [x, y] at a distance of 400. */
export const sky = (scene: T.Object3D, draw: (disc: (x: number, y: number, r: number, color: string, much?: number) => void, ring: (x: number, y: number, r: number, w: number, color: string, tilt?: number) => void, cloud: (x: number, y: number, k: number, color: string) => void) => void, z = -400) => {
  let n = 0
  const put = (g: T.BufferGeometry, x: number, y: number, color: string, much = 1) => { const o = new T.Mesh(g, flat(color, much)); o.position.set(x, y, z + n++ * 0.6); scene.add(o); return o }
  draw((x, y, r, color, much) => { put(new T.CircleGeometry(r, 72), x, y, color, much) }, (x, y, r, w, color, tilt = 0.4) => { const o = put(new T.RingGeometry(r, r + w, 80).scale(1, 0.26, 1), x, y, color); o.rotation.z = tilt }, (x, y, k, color) => { const o = new T.Shape(); o.moveTo(-30, 0); o.bezierCurveTo(-34, 9, -22, 12, -18, 9); o.bezierCurveTo(-16, 22, 4, 22, 6, 12); o.bezierCurveTo(12, 18, 22, 14, 21, 7); o.bezierCurveTo(30, 9, 33, 2, 28, 0); o.closePath(); put(new T.ShapeGeometry(o, 16).scale(k, k, 1), x, y, color) })
}
/** Ridges, one behind the other, as flat as paper: [color, how high, how much up and down], the farthest first. */
export const ridges = (scene: T.Object3D, seed: number, all: [string, number, number][]) => { const roll = dice(seed); all.forEach(([color, y, much], i) => { const [a, b, c] = [roll() * 6, roll() * 6, 30 + roll() * 30]; const o = new T.Mesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(-700, -80), ...Array.from({ length: 141 }, (_, j) => { const x = -700 + j * 10; return new T.Vector2(x, y + much * (Math.sin(x / c + a) * 0.6 + Math.sin(x / (c * 0.43) + b) * 0.4)) }), new T.Vector2(700, -80)])), flat(color)); o.position.z = -385 + i * 14; o.userData.land = true; scene.add(o) }) }
/** A sun with rings of light around it, each of them flat. */
export const sunny = (scene: T.Object3D, x: number, y: number, r: number, color: string, ring = '#ffffff', many = 3) => sky(scene, (disc) => { for (let i = many; i > 0; i--) disc(x, y, r * (1 + i * 0.55), ring, 0.16); disc(x, y, r, color) }, -396)
/** Round, or an egg. */
export const blob = (x: number, y: number, z: number, r: number, high = 1, deep = 1) => new T.SphereGeometry(r, 26, 18).scale(1, high, deep).translate(x, y, z)
/** A tree with a crown of many balls, darker below and lighter where the light comes from. */
export type Wood = { trunk?: string; leaf: [dark: string, mid: string, light: string]; kind?: 'round' | 'pine' | 'tall' | 'bare' }
export function trees(scene: T.Object3D, all: [x: number, y: number, z: number, k: number][], { trunk = '#6a4632', leaf, kind = 'round' }: Wood, seed = 1) {
  const roll = dice(seed)
  return soft(scene, (c) => {
    for (const [x, y, z, k] of all) {
      const lean = (roll() - 0.5) * 0.9 * k
      const p = (a: number, b: number, d = 0): V => [x + a * k, y + b * k, z + d * k]
      if (kind === 'pine') {
        c.add(worm([p(0, -0.6), p(0, 4)], [0.5 * k, 0.4 * k], { sides: 8, steps: 2 }), paint(trunk))
        for (let i = 0; i < 4; i++) c.add([new T.ConeGeometry((3.3 - i * 0.66) * k, 4.2 * k, 14).translate(x, y + (3.6 + i * 2.35) * k, z)], paint(leaf[i < 1 ? 0 : i < 3 ? 1 : 2]))
        continue
      }
      const top = kind === 'tall' ? 11 : 7.4
      c.add(worm([p(0, -0.8), p(lean * 0.1, top * 0.45), [x + lean, y + top * k, z]], [0.85 * k, 0.52 * k, 0.36 * k], { sides: 9, steps: 6 }), paint(trunk))
      for (const s of [-1, 1]) c.add(worm([p(0, top * 0.5), p(s * 1.1, top * 0.72), p(s * 2.2, top * 0.95, 0.4)], [0.36 * k, 0.26 * k, 0.16 * k], { sides: 7, steps: 5 }), paint(trunk))
      if (kind === 'bare') { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; c.add(worm([p(a * 0.5, top * 0.8), p(a * 2.2, top * 1.15 + (i % 2)), p(a * 3.4, top * 1.4 + (i % 3) * 0.7)], [0.24 * k, 0.15 * k, 0.05 * k], { sides: 6, steps: 6 }), paint(trunk)) } continue }
      const balls: [number, number, number, number, number][] = kind === 'tall' ? [[0, 11, 0, 2.6, 0], [-1.3, 13, 0.7, 2.1, 1], [1.3, 13.6, 0.5, 2.1, 1], [0, 16, 0.4, 2, 2], [-0.4, 18, 0.3, 1.3, 2]] : [[0, 8, -0.4, 3.5, 0], [-2.7, 7.6, 0.6, 2.3, 0], [2.8, 7.8, 0.4, 2.4, 0], [-1.5, 9.8, 1.2, 2.4, 1], [1.8, 10, 1, 2.3, 1], [0.2, 8.4, 2.2, 2.1, 1], [-0.7, 11.4, 1.1, 1.9, 2], [-2.6, 9.2, 1.9, 1.2, 2]]
      for (const [a, b, d, r, tone] of balls) c.add([blob(x + lean + a * k, y + b * k, z + d * k, r * k * (0.92 + roll() * 0.16), 0.92)], paint(leaf[tone]))
    }
  })
}
/** Tufts of grass, five blades each. */
export const grass = (scene: T.Object3D, spots: [x: number, y: number, z: number, k: number][], colors: string[], seed = 2) => {
  const roll = dice(seed)
  const g = soft(scene, (c) => spots.forEach(([x, y, z, k], n) => { for (let i = 0; i < 5; i++) { const [a, h] = [(i - 2) * 0.27 + (roll() - 0.5) * 0.12, (1.1 + roll() * 0.7) * k * (i % 2 ? 0.8 : 1)]; c.add([new T.ConeGeometry(0.13 * k, h, 5).translate(0, h / 2, 0).rotateZ(-a).rotateX((roll() - 0.5) * 0.4).translate(x + a * 0.6 * k, y - 0.1, z)], paint(colors[(n + i) % colors.length])) } }))
  g.traverse((o) => { o.castShadow = false })
  return g
}
/** Flowers that have petals. */
export const flowers = (scene: T.Object3D, spots: [x: number, y: number, z: number, k: number][], colors: string[], stem = '#4f8a3a', seed = 3) => {
  const roll = dice(seed)
  return soft(scene, (c) => spots.forEach(([x, y, z, k], n) => {
    const [h, tilt] = [(1.1 + roll() * 0.9) * k, (roll() - 0.5) * 0.5]
    const at: V = [x + Math.sin(tilt) * h * 0.4, y + h, z]
    c.add(worm([[x, y - 0.1, z], [x + (at[0] - x) * 0.3, y + h * 0.5, z], at], [0.06 * k, 0.05 * k, 0.05 * k], { sides: 5, steps: 4 }), paint(stem))
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + tilt; c.add([new T.SphereGeometry(0.2 * k, 9, 6).scale(1, 0.34, 0.8).rotateX(0.55).translate(at[0] + Math.cos(a) * 0.24 * k, at[1] + Math.sin(a) * 0.12 * k, at[2] + Math.sin(a) * 0.22 * k)], paint(colors[n % colors.length])) }
    c.add([new T.SphereGeometry(0.13 * k, 9, 6).translate(at[0], at[1] + 0.06 * k, at[2] + 0.06 * k)], paint('#ffd84a'))
  }))
}
/** Rocks with corners. */
export const rocks = (scene: T.Object3D, all: [x: number, y: number, z: number, r: number][], colors: string[], seed = 4) => {
  const roll = dice(seed)
  return soft(scene, (c) => all.forEach(([x, y, z, r], i) => {
    const g = new T.DodecahedronGeometry(r, 0)
    c.add([g.scale(1.15 + roll() * 0.3, 0.66 + roll() * 0.22, 0.9 + roll() * 0.2).rotateY(roll() * 6).rotateZ((roll() - 0.5) * 0.4).translate(x, y + r * 0.3, z)], paint(colors[i % colors.length]))
  }))
}
/** n spots on the ground, where `ok` allows it. */
export const strew = (seed: number, n: number, [x0, x1]: [number, number], [z0, z1]: [number, number], high: (x: number, z: number) => number, ok: (x: number, z: number) => boolean = () => true, [k0, k1]: [number, number] = [0.8, 1.3]) => {
  const roll = dice(seed)
  const out: [number, number, number, number][] = []
  for (let i = 0; i < n; i++) { const [x, z, k] = [x0 + roll() * (x1 - x0), z0 + roll() * (z1 - z0), k0 + roll() * (k1 - k0)]; if (ok(x, z)) out.push([x, high(x, z), z, k]) }
  return out
}
/** Smoke, steam or breath: rings of light, one above the other. */
export const smoke = (scene: T.Object3D, at: V, k = 1, color = '#fff6ea', many = 5, way = 0.5) => soft(scene, (c) => { for (let i = 0; i < many; i++) c.add([blob(at[0] + Math.sin(i * 1.3) * 0.6 * k + i * way * k, at[1] + i * 1.7 * k, at[2], (0.7 + i * 0.32) * k, 0.8)], paint(color)) }).traverse((o) => { o.castShadow = false })
