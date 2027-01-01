/**
 * The first picture of the site, for somebody who has never heard of any of this: an ordinary house in the evening, and a hole in the air on the lawn.
 * Whoever lives there has come out to look. Nothing else (the user, 2026-12-29: the house and a portal, and nobody from elsewhere, it is too much at the
 * start). What is written on it stands at the lower left, so there it is quiet. Only the portal moves.
 */
import * as T from 'three'
import { raise } from '@/rules/home/house'
import { original } from '@/rules/home/layout'
import { type HOMES, starter } from '@/rules/home/starters'
import { still } from '@/scene/earth/land'
import { buildModel, type Model } from '@/scene/homes/model'
import { buildPerson } from '@/scene/people/person'
import { startGoo } from '@/scene/things/goo'
import type { V } from './studio'
import { pic } from './hello'
import { type Air, build, halo, lens, type Panel } from './scarf'
import { sky, trees } from './scenic'
import { posed } from './tilda'

const [INK, GREEN] = ['#2b2438', '#7bff4a']
const LATE: Air = { sky: ['#070824', '#0d0e3a', '#171656', '#2a1f74', '#4a2f8e', '#83429a', '#cc5c90', '#ff8f70'], sun: '#ffd2b4', way: [-0.62, 0.62, 0.7], power: 0.74, over: '#b8b4ff', under: '#6a4a86', much: 0.8, stars: 420, shade: 110 }
const ROW: [keyof typeof HOMES, number, number][] = [['family', 4, -34], ['bungalow', 84, -40]]
const homes: Model[] = []

/** A hole in the air, with splashes around it. */
function tear(scene: T.Object3D, at: V, size: [number, number], turn = 0) {
  const canvas = document.createElement('canvas')
  const goo = startGoo(canvas, GREEN)!
  // a copy of it, since what WebGL has drawn is gone by the next picture
  const copy = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
  const p = copy.getContext('2d')!
  const paint = (time: number) => { goo.draw({ time, open: 0.4, hole: 0, sign: 0, done: 0, splash: 1 }, [1024, 1024]); p.clearRect(0, 0, 1024, 1024); p.drawImage(canvas, 0, 0) }
  let time = 3
  paint(time)
  const map = new T.CanvasTexture(copy)
  map.colorSpace = T.SRGBColorSpace
  const o = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, fog: false, side: T.DoubleSide }))
  o.position.set(...at)
  o.rotation.y = turn
  scene.add(o)
  return (s: number) => { time += s * 0.4; paint(time); map.needsUpdate = true }
}

/** What moves, and nothing else does. */
const moving: ((s: number) => void)[] = []
const EVENING = pic([2400, 1350], 1, LATE, ({ scene, also, turns }) => {
    const slab = (x: number, z: number, w: number, d: number, y: number, color: string) => { const m = new T.Mesh(new T.BoxGeometry(w, 0.3, d), still(new T.MeshLambertMaterial({ color }))); m.position.set(x, y - 0.15, z); m.receiveShadow = true; scene.add(m) }
    slab(0, 0, 900, 900, -0.02, '#4f9a5c')
    slab(0, 14, 900, 34, 0.02, '#5b5a72')
    for (const z of [-5.6, 33.6]) { slab(0, z, 900, 5.4, 0.34, '#cfc6cc'); slab(0, z + (z < 0 ? 2.9 : -2.9), 900, 0.7, 0.4, '#efe6e4') }
    for (let x = -340; x < 340; x += 26) slab(x, 14, 11, 0.6, 0.06, '#f4d35e')
    for (const [i, m] of homes.entries()) { m.root.position.set(ROW[i][1], 0, ROW[i][2]); scene.add(m.root); slab(ROW[i][1], -20, 4, 26, 0.06, '#cfc6cc') }
    trees(scene, [[-58, 0, -70, 2.6], [-84, 0, -46, 2.2], [-30, 0, -58, 2.6], [38, 0, -66, 3], [98, 0, -56, 2.6], [-128, 0, -40, 2.2], [130, 0, -44, 2.4]], { leaf: ['#2f6a52', '#3f8a5c', '#5aa868'] }, 3)
    sky(scene, (disc) => { disc(-215, 214, 30, '#fff2d0', 0.16); disc(-215, 214, 22, '#fff6e0') })
    // the door
    const at: V = [28.5, 9.4, -11]
    const live = tear(scene, at, [23, 26], -0.42)
    moving.push(live)
    const l = new T.PointLight(GREEN, 520, 46, 1.6); l.position.set(at[0], at[1], at[2] + 6); scene.add(l)
    // whoever lives there, in the light of it
    const me = posed(scene, buildPerson('#fffdf5'), [17.5, 0.32, -5.2], -0.5, { size: 1.15, feel: 'surprised' })
    also(me.root)
    build(scene, (m) => { m.can(0, 0, 0, 0.3, 17, INK, 0.24, 10).box(2, 17, 0, 5, 0.5, 0.8, INK, true).glow(4, 16.7, 0, 0.7, '#ffd98a', 1) }, [-34, 0.3, -4.4])
    turns(halo(scene, [-30, 16.7, -4.4], 4, '#ffd98a', 0.2))
    // somebody left the lights on
    for (const [x, y] of [[-8, 5], [9, 5], [-8, 14], [9, 14]]) { const w = new T.PointLight('#ffb54a', 620, 26, 1.4); w.position.set(ROW[0][1] + x, y, ROW[0][2] - 5); scene.add(w) }
    return lens(43, [-21, 6.4, 45], [-4.6, 11.6, -14])
}, 900)
export const HERO: Record<string, Panel> = {
  'hero-street': { ...EVENING, seconds: 6, make: () => { moving.length = 0; const p = EVENING.make(); return { ...p, tick: (_, s) => { for (const f of moving) f(s) } } }, before: async () => {
    if (!homes.length) for (const [i, [id]] of ROW.entries()) { const plan = starter(id); const m = await buildModel(raise(plan, `hero.${i}.`), 'light', {}); m.furnish(original(plan), false); m.seenFrom(60); m.show({ ground: false, base: true, main: true, up: true, roofs: true }); homes.push(m) }
  } },
}
