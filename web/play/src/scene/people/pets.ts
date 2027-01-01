/** A dog that lives in the yard, fetches, and comes along when it is called, and a cat that has the house to itself. Nobody has either before they adopt it: see src/rules/people/pets.ts. */
import * as T from 'three'
import { HOME } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { push, support } from '@/rules/play/walk'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { type Corner, type Solid } from '@/engine/paint/solid'
import type { Toys } from '@/scene/things/toys'
import { story } from '@/state/story'

const lump = (s: Solid, size: Corner, at: Corner, color: T.Color, creases = 60) => s.add(new T.SphereGeometry(0.5, 14, 10).scale(...size).translate(...at), color, creases)
/** A cartoon animal, facing back like everything else; size 1 is a middling dog. */
function build(hood: Neighborhood, kind: 'dog' | 'cat', size: number) {
  const root = new T.Group()
  const part = (name: string, at: Corner, draw: (s: Solid) => void) => {
    const g = hood.thing(`${kind} ${name}`, draw)
    g.position.set(...at)
    root.add(g)
    return g
  }
  const dog = kind === 'dog'
  const night = false
  const shade = (color: string) => { const c = new T.Color(color); return night ? c.multiplyScalar(0.42) : c }
  const [fur, light, dark, white, black] = (dog ? ['#d9a865', '#f3e2c0', '#a8763c'] : ['#8f9aa8', '#e6e8ea', '#6d7887']).concat('#ffffff', '#1c1f24').map(shade)
  const body = part('body', [0, 0, 0], (s) => {
    lump(s, [0.95, 0.95, 2.2], [0, 1.5, 0], fur)
    lump(s, [0.8, 0.8, 0.9], [0, 1.42, -0.72], light)
  })
  const head = part('head', [0, 1.95, -1.1], (s) => {
    lump(s, [0.98, 0.95, 0.95], [0, 0.36, -0.1], fur)
    lump(s, dog ? [0.52, 0.42, 0.72] : [0.42, 0.3, 0.3], dog ? [0, 0.18, -0.66] : [0, 0.18, -0.56], light)
    lump(s, dog ? [0.24, 0.18, 0.18] : [0.12, 0.09, 0.09], dog ? [0, 0.3, -1.02] : [0, 0.26, -0.72], black)
    for (const k of [-1, 1]) {
      lump(s, [0.36, 0.4, 0.2], [k * 0.2, 0.56, -0.49], white)
      lump(s, [0.09, 0.09, 0.06], [k * 0.17, 0.55, -0.6], black)
      if (dog) lump(s, [0.2, 0.7, 0.42], [k * 0.5, 0.26, -0.04], dark)
      else s.add(new T.ConeGeometry(0.2, 0.42, 5).translate(k * 0.28, 0.88, -0.1), dark, 40)
    }
  })
  const legs = [[-0.27, -0.7], [0.27, -0.7], [-0.27, 0.7], [0.27, 0.7]].map(([x, z]) => part('leg', [x, 1.25, z], (s) => {
    s.add(new T.CapsuleGeometry(0.12, 0.95, 3, 8).translate(0, -0.6, 0), fur, 70)
    lump(s, [0.3, 0.22, 0.4], [0, -1.15, -0.05], light)
  }))
  const tail = part('tail', [0, 1.75, 1.0], (s) => s.add(new T.CapsuleGeometry(0.09, dog ? 0.8 : 1.3, 3, 8).rotateX(Math.PI / 2).translate(0, 0, dog ? 0.45 : 0.7), dog ? fur : dark, 70))
  root.scale.setScalar(size)
  return { root, body, head, legs, tail }
}

/** Whether the dog was called to come along. It stays that way when the game is drawn anew. */
let along = false
const ROAM = 34 // feet from the front walk
/** It never goes further than this from there by itself, whatever it is after. */
const LEASH = 60
export type Pets = ReturnType<typeof startPets>
export function startPets(scene: T.Object3D, hood: Neighborhood, toys: Toys, items: Item[]) {
  const dog = build(hood, 'dog', 0.82)
  const cat = build(hood, 'cat', 0.56)
  const home = new T.Group().add(cat.root)
  scene.add(dog.root, home)
  const at = (o: { x: number; z: number }, x: number, z: number) => Math.hypot(o.x - x, o.z - z)
  const [bx, bz] = HOME.HOUSE.start
  const first = hood.home()
  const d = { x: first.x + bx + 7, y: 0, z: first.z + bz + 4, yaw: 1, speed: 0, phase: 0, has: false, there: true, wait: 0, rest: 5, greet: 0, tx: 0, tz: 0 }
  ;[d.tx, d.tz] = [d.x, d.z]
  /** Somewhere else in its yard to have a look at. */
  const stroll = (away?: { x: number; z: number }) => {
    const { x, z } = hood.home()
    for (let i = 0; i < 12; i++) {
      const [a, l] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * ROAM]
      ;[d.tx, d.tz] = [x + bx + Math.cos(a) * l, z + bz + Math.sin(a) * l]
      if (!away || at({ x: d.tx, z: d.tz }, away.x, away.z) > 18) break
    }
    d.rest = 5 + Math.random() * 16
    d.wait = 0
  }
  // where a cat likes to be
  const spots = items.filter((i) => ['cattree', 'sofa', 'bed', 'ottoman', 'rug'].includes(i.kind)).map((i) => ({ x: i.x, z: i.z, y: i.y + (i.kind === 'sofa' ? 1.45 : i.kind === 'bed' ? 2.1 : i.h), turn: Math.random() * 6 }))
  let nap = 0
  let left = 0
  let happy = 0
  let time = 0
  const move = () => {
    if (!spots.length) return
    nap = Math.floor(Math.random() * spots.length)
    const s = spots[nap]
    cat.root.position.set(s.x, s.y - 0.55, s.z)
    cat.root.rotation.y = s.turn
    left = 50 + Math.random() * 80
  }
  move()
  // curled up, with its legs under it
  cat.legs.forEach((l) => (l.visible = false))
  return {
    tick(me: { x: number; y: number; z: number; yaw: number; driving: boolean }, seconds: number) {
      time += seconds
      const { x: hx, z: hz } = hood.home()
      home.position.set(hx, 0, hz)
      const far = Math.hypot(cat.root.position.x + hx - me.x, cat.root.position.z + hz - me.z)
      cat.root.visible = spots.length > 0 && story().pets.includes('cat')
      if ((left -= seconds) < 0 && far > 30) move()
      if (happy > 0) happy -= seconds
      cat.body.scale.y = 1 + Math.sin(time * 1.6) * 0.015
      cat.tail.rotation.set(0.15, 1.3 + Math.sin(time * (happy > 0 ? 5 : 1.1)) * 0.35, 0)
      cat.head.position.y = happy > 0 || far < 9 ? 1.95 : 1.55
      cat.head.rotation.y = far < 9 && cat.root.visible ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(-(me.x - hx - cat.root.position.x), -(me.z - hz - cat.root.position.z)) - cat.root.rotation.y), Math.cos(Math.atan2(-(me.x - hx - cat.root.position.x), -(me.z - hz - cat.root.position.z)) - cat.root.rotation.y)))) : 0

      const away = (o: { x: number; z: number } = d) => Math.hypot(o.x - hx - bx, o.z - hz - bz)
      const beside = () => {
        const p = { x: me.x + Math.cos(me.yaw) * 3, y: me.y, z: me.z - Math.sin(me.yaw) * 3 }
        push(p, () => true, 0.6)
        Object.assign(d, { x: p.x, z: p.z, y: me.y, there: true, has: false, yaw: me.yaw, wait: 0 })
      }
      if (along) {
        // called: it rides along, and hops out where one gets out
        if (me.driving || me.y > 25) {
          dog.root.visible = d.there = false
          return null
        }
        if (!d.there || at(d, me.x, me.z) > 130 || Math.abs(d.y - me.y) > 14) beside()
      } else if (!d.there || away() > 260) {
        // left behind somewhere, it finds its way home
        Object.assign(d, { x: hx + bx + 7, z: hz + bz + 4, y: 0, there: true, has: false })
        stroll()
      }
      dog.root.visible = story().pets.includes('dog') && at(d, me.x, me.z) < 700
      if (!dog.root.visible) return null
      const close = at(d, me.x, me.z)
      // it has things to do, and none of them are right under one's feet
      if (!along && d.greet <= 0 && !d.has && !me.driving && close < 9 && at({ x: d.tx, z: d.tz }, me.x, me.z) < 16) stroll(me)
      if (d.greet > 0) d.greet -= seconds
      const ball = toys.ball
      const fetch = ball.thrown && ball.y > -900 && at(ball, me.x, me.z) > 9 && at(ball, d.x, d.z) < (along ? 160 : 90) && (along || away(ball) < LEASH) && ball.time > 0.5
      if (!along && away(me) > LEASH) d.greet = 0
      let [tx, tz, stop] = along || d.greet > 0 ? [me.x, me.z, 5] : [d.tx, d.tz, 1.5]
      const own = !along && d.greet <= 0 && !fetch && !d.has
      let came = null as 'fetched' | null
      if (d.has) {
        ;[tx, tz, stop] = [me.x, me.z, 4]
        Object.assign(ball, { x: d.x - Math.sin(d.yaw) * 1.7, y: d.y + 1.6, z: d.z - Math.cos(d.yaw) * 1.7, vx: 0, vy: 0, vz: 0, rest: 1, time: 0 })
        ball.o.position.set(ball.x, ball.y, ball.z)
        if (at(d, me.x, me.z) < 5) {
          d.has = false
          ball.rest = 0
          ball.thrown = false
          came = 'fetched'
          d.greet = 1.5
        }
      } else if (fetch) {
        ;[tx, tz, stop] = [ball.x, ball.z, 0.5]
        if (at(d, ball.x, ball.z) < 1.9 && Math.abs(ball.y - d.y) < 3) d.has = true
      }
      const [dx, dz] = [tx - d.x, tz - d.z]
      const left_ = Math.hypot(dx, dz)
      const want = left_ < stop ? 0 : Math.min(own ? (away() > LEASH ? 14 : 3.6) : fetch || d.has ? 25 : 21, (left_ - stop) * 2.4 + 2)
      d.speed += (want - d.speed) * (1 - Math.exp(-7 * seconds))
      const turn = Math.atan2(-dx, -dz)
      if (own && left_ < stop && (d.rest -= seconds) < 0) stroll()
      if (left_ > (own ? stop : 1)) d.yaw += Math.atan2(Math.sin(turn - d.yaw), Math.cos(turn - d.yaw)) * (1 - Math.exp(-9 * seconds))
      const p = { x: d.x - Math.sin(d.yaw) * d.speed * seconds, y: d.y, z: d.z - Math.cos(d.yaw) * d.speed * seconds }
      push(p, () => true, 0.6, 2, 1.1)
      // stuck behind something for a while: it knows another way
      d.wait = want > 2 && Math.hypot(p.x - d.x, p.z - d.z) < want * seconds * 0.25 ? d.wait + seconds : 0
      if (d.wait > (own ? 1 : 2.5)) {
        if (own) stroll()
        else if (along) d.there = false
        else Object.assign(d, { greet: 0, has: false, wait: 0 })
      }
      ;[d.x, d.z] = [p.x, p.z]
      const floor = support(d.x, d.z, d.y + 0.2)
      if (Number.isFinite(floor)) d.y += (floor - d.y) * (1 - Math.exp(-13 * seconds))
      d.phase += d.speed * seconds * 1.5
      const swing = Math.min(0.85, d.speed * 0.07)
      dog.legs.forEach((l, i) => (l.rotation.x = Math.sin(d.phase + (i % 3 ? Math.PI : 0)) * swing))
      const sits = d.speed < 0.4
      dog.body.rotation.x = Math.sin(d.phase * 2) * swing * 0.08
      dog.tail.rotation.set(0.9, Math.sin(time * (happy > 0 || came ? 24 : sits ? 9 : 15)) * 0.6, 0)
      dog.head.rotation.set(sits ? 0.25 : 0, 0, sits ? Math.sin(time * 0.7) * 0.12 : 0)
      dog.root.position.set(d.x, d.y + Math.abs(Math.sin(d.phase)) * swing * 0.2, d.z)
      dog.root.rotation.y = d.yaw
      return came
    },
    /** Which one is close enough to pet. */
    near(x: number, y: number, z: number): 'dog' | 'cat' | null {
      const { x: hx, z: hz } = hood.home()
      const c = cat.root.position
      if (cat.root.visible && Math.hypot(c.x + hx - x, c.z + hz - z) < 5.5 && Math.abs(c.y - y) < 6.5) return 'cat'
      return dog.root.visible && at(d, x, z) < 4.5 && d.speed < 3 ? 'dog' : null
    },
    pet: () => void (happy = 4),
    /** Calls the dog to come along, or sends it back to its yard. Tells which it is now. */
    call(x: number, z: number) {
      along = !along
      if (along && at(d, x, z) > 130) d.there = false
      if (!along) d.greet = 0
      if (!along) stroll()
      return along
    },
    shift([x, z]: Point) {
      d.x -= x
      d.z -= z
      d.tx -= x
      d.tz -= z
    },
    dispose() {
      dog.root.removeFromParent()
      home.removeFromParent()
    },
  }
}
