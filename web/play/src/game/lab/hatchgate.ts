/**
 * The hatch: a round frame with an iris in it. Shut it passes for a drain cover. For whoever may use it, it opens as they come up to it, and
 * is full of blue, and one steps in and out of the gate in the lab. It lies on a floor or a lawn, or hangs on a wall; there the frame comes
 * apart and grows until one fits through. Where it is at home: hatching.ts, and what the rules are: rules/home/dig.ts.
 */
import * as T from 'three'
import { HALF, MID, OPEN } from '@/rules/home/dig'
import { PAD } from '@/rules/home/hatch'
import type { Item } from '@/rules/home/layout'
import { BEHIND } from '@/rules/lab/labplan'
import type { Point } from '@/rules/home/plan'
import { digs, QUESTS, type Placed, type Story, UNDER, wants } from '@/rules/story/story'
import { unheard } from '@/rules/people/voices'
import { type Down, downOf, type Eyes, lookedAt } from '@/scene/homes/around'
import { GROUND } from '@/scene/earth/grass'
import { still } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { story } from '@/state/story'
import { GOO } from '@/game/places/towns'

const FROM = QUESTS.find((q) => q.steps.some((t) => t.on.includes('hatch:place')))
/** It opens for whoever Tilda has given it to, once she has. */
export const opens = (s: Story) => digs(s) && !(FROM && unheard(s, FROM))
/** Whether the story has something to do in the lab. */
export const below = (s: Story) => [`land:${UNDER.site}`, 'take', 'tarp:read', 'tarp', 'still:note', 'still:valve', 'ring:left', 'ring:right', 'ring:face', 'ring:dial', ...BEHIND].some((o) => wants(s, o))

// ---------- the way back ----------
let coming = false
/** One comes out of it, instead of wherever one was last. */
export const comeOut = () => void (coming = true)
export const comingOut = () => coming
export const cameOut = () => void (coming = false)

// ---------- what it looks like ----------
/** That of every door which isn't one's own. */
export const BLUE = '#3f9dff'
const [MANY, IN, STEEL, IRON] = [8, 1.3, '#59626d', '#343a42']
const [TURN, DISC] = [(Math.PI * 2) / MANY, 24]
const at = (r: number, a: number): Point => [Math.cos(a) * r, Math.sin(a) * r]
const arc = (r: number, a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => at(r, a + ((b - a) * i) / n))
/** One edge of a blade, from the rim to the middle: straight blades would look like a pie. */
const edge = (a: number) => Array.from({ length: 7 }, (_, i) => at(IN * (1 - i / 6), a + (i / 6) * 1.15))
const color = (c: string) => new T.Color(c)

/** A ring around it, for where it could go, and an arrow at the side one stands on. up: around all it needs on a wall. */
export const ring = (hood: Neighborhood, c: string, up: boolean) => hood.thing(`hatch ring ${c} ${up}`, (s: Solid) => {
  const r = (up ? OPEN : HALF + 0.45) + 0.1
  for (let i = 0; i < 24; i++) { const [a, b] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2]; s.flat([at(r, a), at(r, b), at(r + 0.28, b), at(r + 0.28, a)], () => 0.08, color(c)) }
  if (!up) s.flat([[-0.6, r + 0.5], [0.6, r + 0.5], [0, r + 1.3]], () => 0.08, color(c))
})
export function buildHatch(hood: Neighborhood) {
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  // in the grass it lies on a slab, and the grass keeps off it
  const pad = hood.thing('hatch pad', (s: Solid) => s.prism(arc(HALF + 0.45, 0, Math.PI * 2 * (1 - 1 / DISC), DISC - 1), -PAD - 0.3, 0, color('#b9b6ad')))
  pad.children[0].layers.enable(GROUND)
  // the frame is in eight pieces, for the wall
  const frame = Array.from({ length: MANY }, (_, i) => {
    const o = hood.thing('hatch frame', (s: Solid) => {
      const [a, b] = [-TURN / 2, TURN / 2]
      s.prism([...arc(HALF, a, b, 4), ...arc(IN, b, a, 4)], 0, 0.15, color(STEEL))
      s.prism(arc(0.07, 0, Math.PI * 1.7, 6).map(([x, z]): Point => [x + 1.47, z]), 0.15, 0.19, color(IRON))
    })
    o.rotation.y = -i * TURN
    root.add(o)
    return o
  })
  const blades = Array.from({ length: MANY }, (_, i) => {
    const o = hood.thing('hatch blade', (s: Solid) => {
      const [a, b] = [-TURN / 2, TURN / 2]
      const from = ([x, z]: Point): Point => [x - IN, z]
      s.prism([...arc(IN, a, b, 3), ...edge(b).slice(1), ...edge(a).slice(1, -1).reverse()].map(from), 0.05, 0.1, color(IRON))
      // studs, as on any drain cover
      for (const [r, k] of [[1.05, 0.12], [0.78, 0.42], [0.5, 0.78]]) s.prism(arc(0.09, 0, Math.PI * 1.7, 6).map(([x, z]) => { const [u, v] = at(r, k); return from([x + u, z + v]) }), 0.1, 0.13, color(STEEL))
    })
    const pin = new T.Group().add(o)
    pin.rotation.y = -i * TURN
    o.position.x = IN
    root.add(pin)
    return o
  })
  const goo = still(new T.ShaderMaterial({ uniforms: { time: { value: Math.random() * 20 }, tint: { value: color(BLUE) } }, side: T.DoubleSide, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GOO }))
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), goo)
  sheet.position.y = 0.035
  root.add(pad, sheet)
  let [up, k] = [false, 0]
  function open(share: number) {
    k = share
    // it shoots a little past where it stops
    const e = k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-5.5 * k) * Math.cos(k * 8)
    const far = up ? (OPEN - HALF) * e : 0
    frame.forEach((o, i) => o.position.set(Math.cos(i * TURN) * far, 0, Math.sin(i * TURN) * far))
    const shut = Math.max(0.001, 1 - Math.min(1, e))
    for (const o of blades) { o.position.x = IN + far; o.scale.set(shut, 1, shut); o.rotation.y = Math.min(1, e) * 1.3; o.visible = shut > 0.02 }
    // shut, there is still a speck of it under the iris: the card learns how to draw it before it opens
    sheet.scale.setScalar(k > 0 ? IN + 0.05 + far * 1.02 : 0.01)
  }
  open(0)
  return {
    root, open,
    /** Puts it there. lift: how far over it, for one that isn't put down yet. */
    put(d: Placed, lift = 0) {
      up = !!d.up
      root.position.set(d.x, d.y + (up ? MID : 0) + lift, d.z)
      root.rotation.set(up ? Math.PI / 2 : 0, (-d.turn * Math.PI) / 180, 0)
      pad.visible = !up && d.y <= PAD + 0.01
      open(k)
    },
    tick(seconds: number) { if (k > 0) goo.uniforms.time.value += seconds },
    /** The rest belongs to the neighborhood, which has it for all of them. */
    dispose() { root.removeFromParent(); goo.dispose(); sheet.geometry.dispose() },
  }
}
export type Hatch = ReturnType<typeof buildHatch>

// ---------- the one at home ----------
const NEAR = 7 // feet, from where it opens
/** go: into the lab. */
export function startHatch(scene: T.Object3D, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, go: () => void) {
  let own: { is: Hatch; at: Down; seen: string } | null = null
  let [look, share, armed, far] = [0, 0, false, 99]
  let hint = ''
  const drop = () => { own?.is.dispose(); own = null; share = 0 }
  function find() {
    const at = downOf(hood, items)
    if (!at) return drop()
    const seen = JSON.stringify([at.x, at.y, at.z, at.turn, at.up])
    if (!own) { own = { is: buildHatch(hood), at, seen: '' }; scene.add(own.is.root) }
    if (own.seen === seen) return
    if (own.seen) share = 0
    armed = false
    Object.assign(own, { at, seen })
    own.is.put(at)
  }
  return {
    hint: () => (hint ? { say: opens(story()) ? 'The lab' : 'A drain cover', hint } : null),
    tick(eyes: Eyes, seconds: number, /** Somebody is about to put it somewhere else. */ held: boolean) {
      if ((look -= seconds) < 0) { look = 0.3; find() }
      hint = ''
      if (!own) return
      const { at, is } = own
      const [dx, dz] = [eyes.x - at.x, eyes.z - at.z]
      const [s, c] = [Math.sin((at.turn * Math.PI) / 180), Math.cos((at.turn * Math.PI) / 180)]
      // along the wall, and off it
      const [u, v] = [dx * c + dz * s, dz * c - dx * s]
      const level = Math.abs(eyes.y - 5 - at.y) < 2.2
      far = Math.hypot(dx, dz)
      const may = opens(story()) && !held && eyes.afoot && level && (!at.up || v > 0)
      const to = may && far < (share > 0 ? NEAR + 1.5 : NEAR) ? 1 : 0
      if (to && !share) sound.clang(3)
      if (!to && share === 1) sound.tock(0.4)
      const was = share
      share = to ? Math.min(1, share + seconds / 0.7) : Math.max(0, share - seconds / 0.45)
      if (share !== was) is.open(share)
      is.root.visible = !held
      is.tick(seconds)
      if (far > 2.3) armed = true
      if (level && !held && lookedAt(eyes, [{ ...at, mid: at.up ? MID : 0.1 }], 9)) hint = opens(story()) ? 'Step in. K puts the hatch somewhere else' : 'Shut, and not by you. Somebody will know more'
      // over it, or right in front of it and on the way in
      const there = at.up ? v < 1.5 && Math.abs(u) < 1.5 && Math.sin(eyes.yaw) * -s + Math.cos(eyes.yaw) * c > 0.4 : far < 0.95
      if (share > 0.75 && armed && there) { armed = false; go() }
    },
    shift([x, z]: readonly [number, number]) { if (own) { own.at = { ...own.at, x: own.at.x - x, z: own.at.z - z }; own.seen = JSON.stringify([own.at.x, own.at.y, own.at.z, own.at.turn, own.at.up]); own.is.put(own.at) } },
    dispose: drop,
  }
}
