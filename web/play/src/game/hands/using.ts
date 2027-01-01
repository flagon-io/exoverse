/** The things in a house, used by hand: taps that run, a tub that fills, a hot tub to sit in, a stove that glows. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { nameOf } from '@/rules/home/layout'
import { type Point } from '@/rules/home/plan'
import { BOOKS } from '@/rules/home/books'
import { parts } from '@/rules/home/furniture'
import { flow, RUNS, screenOf, seat, LOCKED, SERVED, SNACKS, TELLS, type Use, useOf } from '@/rules/home/uses'
import { blocksWith, LIFT, PACE, riders, rises } from '@/rules/home/desks'
import { air, furnishWalk, type Open, walled } from '@/rules/play/walk'
import { startDesk } from '@/game/work/desk'
import type { startEffects } from '@/game/work/effects'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { switchPc } from '@/scene/homes/pc'
import { buildFront, hasFront } from './fronts'
import { startReading } from './reading'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { load, save } from '@/engine/base/storage'
import { did } from '@/state/story'
import { wishes } from '@/engine/base/wishes'

/** What was shut and isn't any more. The story opens things; until then they only rattle. */
const unlocked = (kind: string) => (load<string[]>('house:unlocked', localStorage) ?? []).includes(kind)

const ARM = 8 // feet from the eyes to something
const AJAR = 1.3 // seconds that a dishwasher stands open, before it starts and after it is done
const NEAR = 70 // feet, for drawing what is running
export type Thing = { key: string; kind: string; x: number; y: number; z: number; w: number; d: number; h: number; turn: number; look?: number; as?: Item['as'] }
export type Seat = { x: number; y: number; z: number; yaw: number; lie: boolean; wet: boolean; /** Where one looks from, when that is not where one sits. */ eye?: { x: number; y: number; z: number; yaw: number; pitch: number } }
type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean; /** To the left or right, -1 to 1. */ steer: number; /** The way the body faces. */ body: number }
type Running = { on: boolean; /** How full, from 0 to 1. */ full: number; time: number; last: number; /** How far its door is open, from 0 to 1. */ open: number }

const WATER = '#8ddcf2'
const [FOAM, STEAM] = ['#ffffff', 1.1]
/** A shape on a screen: x, y, width and height as parts of it, a color, and where it is by then. */
type Bit = [x: number, y: number, w: number, h: number, color: string, moves?: (t: number) => Point]
const hop = (t: number, high: number) => Math.abs(Math.sin(t)) * high
/** From 0 to 1 and back, as even as a clock. */
const there = (t: number) => Math.abs((((t % 2) + 2) % 2) - 1)
const drives_ = (t: number): Point => [there(t * 0.28) * 0.56, hop(t * 9, 0.008)]
const kick = (t: number): Point => [there(t * 0.7) * 0.42, hop(t * 0.7 * Math.PI, 0.3)]
/** What is on: flat scenes of a few shapes each. */
const SHOWS: [string, Bit[]][] = [
  // the one with the car
  ['#7fd3ee', [[0, 0, 1, 0.34, '#76c04f'], [0, 0.1, 1, 0.13, '#565d6b'], [0.74, 0.72, 0.13, 0.18, '#ffe27a'], [0.1, 0.72, 0.2, 0.09, '#fff', (t) => [there(t * 0.05) * 0.3, 0]], [0.62, 0.34, 0.16, 0.3, '#e9b26a'], [0.66, 0.42, 0.07, 0.1, '#5d3a26'],
    [0.06, 0.2, 0.3, 0.13, '#e9764a', drives_], [0.12, 0.33, 0.16, 0.1, '#bfe9f5', drives_], [0.1, 0.14, 0.06, 0.1, '#23202b', drives_], [0.26, 0.14, 0.06, 0.1, '#23202b', drives_]]],
  // the one in space
  ['#1d1b3a', [[0.1, 0.8, 0.03, 0.05, '#fff', (t) => [0, hop(t * 2, 0.02)]], [0.85, 0.7, 0.03, 0.05, '#fff', (t) => [0, hop(t * 2 + 1, 0.02)]], [0.72, 0.14, 0.02, 0.04, '#fff'], [0.24, 0.14, 0.02, 0.04, '#fff'], [0.38, 0.28, 0.26, 0.46, '#e2a873'], [0.2, 0.46, 0.62, 0.07, '#ecca7c'],
    [0.08, 0.14, 0.12, 0.08, '#f4f1e8', (t) => [there(t * 0.2) * 0.66, there(t * 0.13) * 0.5]], [0.06, 0.155, 0.03, 0.05, '#ff7d29', (t) => [there(t * 0.2) * 0.66, there(t * 0.13) * 0.5 - hop(t * 20, 0.01)]]]],
  // the news
  ['#f3c9a0', [[0.06, 0.48, 0.24, 0.4, '#4fa39a'], [0.1, 0.56, 0.05, 0.1, '#fff', (t) => [0, hop(t, 0.1)]], [0.17, 0.56, 0.05, 0.2, '#fff', (t) => [0, hop(t + 1, 0.08)]], [0.36, 0.16, 0.36, 0.36, '#4d6fb5'], [0.51, 0.18, 0.06, 0.3, '#c9543c'],
    ...([[0.42, 0.46, 0.24, 0.34, '#f0b48c'], [0.4, 0.72, 0.28, 0.14, '#5d3a26'], [0.47, 0.64, 0.03, 0.05, '#23202b'], [0.58, 0.64, 0.03, 0.05, '#23202b']] as Bit[]).map(([x, y, w, h, c]): Bit => [x, y, w, h, c, (t) => [Math.sin(t * 1.3) * 0.008, hop(t * 2, 0.012)]]), [0.49, 0.52, 0.1, 0.045, '#8f3b32', (t) => [0, hop(t * 8, 0.025)]],
    [0, 0, 1, 0.16, '#c9402f'], [0.04, 0.05, 0.34, 0.06, '#fff', (t) => [there(t * 0.1) * 0.5, 0]]]],
  // the match, for as long as nobody scores
  ['#c8e8a6', [[0, 0, 1, 0.62, '#4fa35a'], [0, 0.62, 1, 0.12, '#6d7f9a'], [0.495, 0, 0.01, 0.62, '#e9f5df'], [0.04, 0.16, 0.02, 0.36, '#fff'], [0.94, 0.16, 0.02, 0.36, '#fff'],
    [0.18, 0.2, 0.07, 0.22, '#d8432f', (t) => [0, hop(t * 5, 0.04)]], [0.19, 0.42, 0.05, 0.09, '#f0b48c', (t) => [0, hop(t * 5, 0.04)]], [0.74, 0.2, 0.07, 0.22, '#2f5fc4', (t) => [0, hop(t * 5 + 1, 0.04)]], [0.75, 0.42, 0.05, 0.09, '#8a5a3c', (t) => [0, hop(t * 5 + 1, 0.04)]], [0.27, 0.16, 0.04, 0.07, '#fff', kick], [0.03, 0.84, 0.26, 0.11, '#23202b'], [0.06, 0.87, 0.06, 0.05, '#d8432f'], [0.2, 0.87, 0.06, 0.05, '#2f5fc4']]],
]

export function startUsing(scene: T.Object3D, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, effects: ReturnType<typeof startEffects>, open: Open, say: (text: string, key?: string) => void, /** Raises a desk at home by so many feet. */ raise: (key: string, feet: number) => void) {
  const root = new T.Group()
  scene.add(root)
  const runs = new Map<string, Running>()
  const shown = new Map<string, { root: T.Group; tick: (seconds: number, t: Thing, r: Running) => void }>()
  let things: Thing[] = []
  let aim: { t: Thing; use: Use; at: Point } | null = null
  let sat: { t: Thing; seat: Seat } | null = null
  /** The computer one sits at: which screen, and what is on it. */
  let desk: { key: string; on: ReturnType<typeof startDesk> } | null = null
  /** What was taken from a bookcase. */
  let book: ReturnType<typeof startReading> | null = null
  let [look, time] = [0, 0]
  /** The desks at home that go up and down: how high they are, where they are going, and what goes along. Which are up is remembered. */
  const up = new Set(load<string[]>('house:desks', localStorage) ?? [])
  const lifts = new Map(items.filter((i) => rises(i.kind)).map((i) => { const at = up.has(i.key) ? LIFT : 0; return [i.key, { at, to: at, with: riders(i, items).map((o) => o.key) }] }))
  const liftOf = (key: string) => { for (const [k, l] of lifts) if (k === key || l.with.includes(key)) return l.at; return 0 }
  let settled = !lifts.size // whether they are drawn, and in the way, where they are
  let eyes: Eyes = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, afoot: false, steer: 0, body: 0 }
  const running = (key: string) => runs.get(key) ?? { on: false, full: 0, time: 0, last: -9, open: 0 }
  const change = (key: string, now: Partial<Running>) => runs.set(key, { ...running(key), ...now })
  /** Without lines of its own: the pen goes around it, which is enough for something this small. */
  const plain = (o: T.Group) => { o.children[1]?.removeFromParent(); return o }
  const block = (name: string, color: string) => hood.thing(`use ${name} ${color}`, (s: Solid) => s.prism([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0, 1, new T.Color(color)))
  const pipe = (name: string, color: string, foot = 1) => plain(hood.thing(`use pipe ${name}`, (s: Solid) => s.part({ form: 'round', x: [-0.5, 0.5], y: [0, 1], z: [-0.5, 0.5], tone: 0, foot }, 0, 0, 0, 0, new T.Color(color))))
  const ball = (color: string) => plain(hood.thing(`use ball ${color}`, (s: Solid) => s.part({ form: 'ball', x: [-0.5, 0.5], y: [-0.5, 0.5], z: [-0.5, 0.5], tone: 0 }, 0, 0, 0, 0, new T.Color(color))))
  /** A spot of a thing, in the scene. */
  const spot = (t: Thing, u: number, v: number) => turned(t.x, t.z, t.turn, [u, v])

  function find(): Thing[] {
    const h = hood.home()
    const own = items.filter((i) => useOf(i.kind)).map((i): Thing => { const [x, z] = turned(h.x, h.z, h.turn, [i.x, i.z]); return { key: i.key, kind: i.kind, x, y: i.y + (rises(i.kind) ? 0 : liftOf(i.key)), z, w: i.w, d: i.d, h: i.h + (rises(i.kind) ? liftOf(i.key) : 0), turn: i.turn + h.turn, look: i.look, as: i.as } })
    return [...own, ...hood.things().filter((t) => useOf(t.kind) && !rises(t.kind))]
  }
  /** The tap that belongs to a sink. */
  const tapOf = (t: Thing) => t.kind === 'sink' && t.as?.tap === false ? things.filter((o) => o.kind === 'faucet' && Math.hypot(o.x - t.x, o.z - t.z) < 3).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0] ?? t : t

  /** What moves on something while it runs. */
  function build(t: Thing): { root: T.Group; tick: (seconds: number, t: Thing, r: Running) => void } | null {
    const g = new T.Group()
    const use = useOf(t.kind)!
    const f = flow(t)
    const put = (o: T.Object3D) => (g.add(o), o)
    if (f) {
      const drops = f.wide > 0.3 ? [0, 1, 2, 3, 4, 5, 6].map((i) => ({ o: put(pipe('jet', WATER)), x: i ? Math.cos(i * 1.047) * f.wide * 0.36 : 0, z: i ? Math.sin(i * 1.047) * f.wide * 0.36 : 0 })) : [{ o: put(pipe('jet', WATER)), x: 0, z: 0 }]
      const pond = f.basin && put(block('pond', WATER))
      const foam = f.basin ? [0, 1, 2].map(() => put(ball(FOAM))) : []
      let far = 0
      return { root: g, tick(seconds, _, r) {
        far = r.on ? Math.min(1, far + seconds * 5) : 0
        const level = f.basin ? f.basin.floor + (f.basin.full - f.basin.floor) * r.full : f.to
        const end = f.from[1] - (f.from[1] - Math.max(f.to, level)) * far
        for (const { o, x, z } of drops) {
          o.visible = r.on
          o.position.set(f.from[0] + x, end, f.from[2] + z)
          const thick = f.wide > 0.3 ? 0.035 : f.wide * (1 + Math.sin(time * 23 + x) * 0.12)
          o.scale.set(thick, Math.max(0.01, f.from[1] - end), thick)
        }
        if (!pond || !f.basin) return
        const { x, z, floor } = f.basin
        pond.visible = r.full > 0.02
        pond.position.set((x[0] + x[1]) / 2, floor, (z[0] + z[1]) / 2)
        pond.scale.set(x[1] - x[0], Math.max(0.01, level - floor), z[1] - z[0])
        foam.forEach((o, i) => {
          o.visible = r.on && r.full > 0.05
          const a = time * 5 + i * 2.1
          o.position.set(f.from[0] + Math.cos(a) * f.wide * 1.4, level, f.from[2] + Math.sin(a) * f.wide * 1.4)
          o.scale.setScalar(f.wide * (0.9 + 0.3 * Math.sin(a * 2)))
        })
      } }
    }
    if (use === 'spa') {
      const all = Array.from({ length: 22 }, (_, i) => ({ o: put(ball(i % 3 ? FOAM : WATER)), x: (((i * 0.618) % 1) - 0.5) * (t.w - 1.7), z: (((i * 0.414 + 0.3) % 1) - 0.5) * (t.d - 1.7), k: i * 1.7 }))
      let puff = 0
      return { root: g, tick(seconds, at, r) {
        for (const b of all) {
          b.o.visible = r.on
          const s = 0.5 + 0.5 * Math.sin(time * 5 + b.k)
          b.o.position.set(b.x + Math.sin(time + b.k) * 0.12, at.h - 0.5 + s * 0.04, b.z)
          b.o.scale.set(0.12 + s * 0.2, 0.06 + s * 0.1, 0.12 + s * 0.2)
        }
        if ((puff -= seconds) < 0 && r.on) {
          puff = 0.32
          const [x, z] = spot(at, (Math.random() - 0.5) * at.w * 0.6, (Math.random() - 0.5) * at.d * 0.6)
          effects.puff(x, at.y + at.h + 0.2, z, STEAM * 0.5, 0, 1.6, 0)
        }
      } }
    }
    if (use === 'fire' || use === 'cook') {
      const wood = use === 'fire'
      const flames = Array.from({ length: wood ? 9 : 4 }, (_, i) => ({ i, o: put(wood ? pipe(i % 2 ? 'flame' : 'fire', i % 2 ? '#ffd24a' : '#ff7d29', 5) : pipe('coil', '#ff5a2c')) }))
      // the back of the fireplace is lit by it
      const glow = t.kind === 'fireplace' ? put(block('glow', '#8a3a22')) : null
      return { root: g, tick(_, at, r) {
        if (glow) {
          glow.visible = r.on
          glow.position.set(0, 0.12, -at.d / 2 + 0.12)
          glow.scale.set(at.w - 2.3, 1.5 + 0.12 * Math.sin(time * 6) + 0.07 * Math.sin(time * 11), 0.02)
        }
        for (const { i, o } of flames) {
          o.visible = r.on
          if (at.kind === 'firepit') {
            // all around the middle, and the ones there are the highest
            const [a, s] = [i * 2.4, 0.7 + 0.3 * Math.sin(time * (7 + (i % 3)) + i * 2)]
            const far = i ? 0.22 + (i % 3) * 0.13 : 0
            o.position.set(Math.cos(a) * far, at.h * 0.45, Math.sin(a) * far)
            o.scale.set(0.15, (1.9 - far * 2) * s, 0.15)
            continue
          }
          if (at.kind === 'patioheater') {
            const a = (i / flames.length) * 2 * Math.PI
            o.position.set(Math.cos(a) * 0.36, at.h - 1.2, Math.sin(a) * 0.36)
            o.scale.set(0.05, 0.42 + 0.08 * Math.sin(time * 9 + i), 0.05)
            continue
          }
          if (wood) {
            const s = 0.7 + 0.3 * Math.sin(time * (7 + (i % 3)) + i * 2)
            o.position.set((i - 4) * 0.17, 0.42, (i % 2 ? 0.08 : -0.04))
            o.scale.set(0.09, (i % 2 ? 0.6 : 1.05) * s * (1.2 - Math.abs(i - 4) * 0.13), 0.09)
          } else {
            const [u, v, wide] = [[-1, -1, 0.5], [1, -1, 0.7], [-1, 1, 0.7], [1, 1, 0.5]][i]
            o.position.set(u * at.w * 0.24, at.h + 0.026, v * at.d * 0.2 + 0.05)
            o.scale.set(wide, 0.012, wide)
          }
        }
      } }
    }
    if (use === 'snack') {
      const front = buildFront(t, hood.thing)
      return { root: front.root, tick: (_, __, r) => front.open(r.open) }
    }
    if (use === 'machine') {
      const front = hasFront(t.kind) ? buildFront(t, hood.thing) : null
      if (front) g.add(front.root)
      const lamp = put(ball('#7dff62'))
      let puff = 0
      return { root: g, tick(seconds, at, r) {
        front?.open(r.open)
        lamp.visible = r.on && !r.open && time % 1 < 0.7
        lamp.position.set(at.w * 0.36, at.kind === 'dishwasher' ? at.h - 0.16 : at.h - 0.22, at.d / 2 + 0.04)
        lamp.scale.setScalar(0.08)
        if (r.on && !r.open && (puff -= seconds) < 0) {
          puff = 1.4
          const [x, z] = spot(at, (Math.random() - 0.5) * at.w * 0.6, at.d / 2)
          effects.puff(x, at.y + at.h, z, 0.22, 0, 0.9, 0)
        }
      } }
    }
    if (use === 'watch') {
      const stand = t.kind === 'television'
      const [y0, y1, z] = t.kind === 'projector' ? [1.21, t.h - 0.16, -t.d / 2 + 0.24] : stand ? [0.4, t.h - 0.05, 0.095] : [0.1, t.h - 0.07, t.d / 2 + 0.015]
      const wide = t.w - (stand ? 0.1 : t.kind === 'projector' ? 0.32 : 0.14)
      const scenes = SHOWS.map(([back, bits]) => {
        const s = new T.Group()
        const moving = ([[0, 0, 1, 1, back], ...bits] as Bit[]).map(([x, y, w, h, color, moves], k) => {
          const o = block('pane', color)
          const to = ([u, v]: Point) => o.position.set((x + u + w / 2 - 0.5) * wide, y0 + (y + v) * (y1 - y0), z + k * 0.004)
          to([0, 0])
          o.scale.set(w * wide, h * (y1 - y0), 0.004)
          s.add(o)
          return () => moves && to(moves(time))
        })
        g.add(s)
        return { s, moving }
      })
      return { root: g, tick: (_, __, r) => scenes.forEach(({ s, moving }, i) => { s.visible = r.on && Math.floor(time / 9) % SHOWS.length === i; if (s.visible) for (const m of moving) m() }) }
    }
    if (use === 'desk') {
      if (desk?.key !== t.key) return null
      g.add(desk.on.mesh)
      return { root: g, tick: (seconds) => desk?.on.tick(seconds, eyes.steer) }
    }
    return null
  }
  const power = (t: Thing, on: boolean) => { change(t.key, { on }); switchPc(t.key, on) }
  let tried = 0
  function use(t: Thing, how: Use) {
    const r = running(t.key)
    const on = !r.on
    did(`use:${t.kind === 'laundrysink' ? 'sink' : t.kind}`)
    if (how === 'tap' || how === 'shower' || how === 'bath' || how === 'spa' || how === 'cook' || how === 'fire' || how === 'watch') {
      change(t.key, { on, last: time })
      sound.click()
      if (how === 'watch') say(on ? 'On' : 'Off', 'use')
      return
    }
    if (how === 'power') return (sound.click(), power(t, on))
    if (how === 'machine') {
      change(t.key, { on, time: 0, last: time })
      sound.door()
      return say(on ? { washer: 'Washing', dryer: 'Drying', dishwasher: 'Doing the dishes' }[t.kind]! : 'Stopped', 'use')
    }
    if (how === 'locked' && unlocked(t.kind)) {
      change(t.key, { on })
      return sound.door()
    }
    if (how === 'locked') {
      change(t.key, { last: time })
      sound.door()
      const lines = LOCKED[t.kind]
      return say(lines[tried++ % lines.length], 'use')
    }
    if (how === 'raise') {
      const l = lifts.get(t.key)
      if (!l) return
      l.to = l.to ? 0 : LIFT
      if (l.to) up.add(t.key)
      else up.delete(t.key)
      save('house:desks', [...up], localStorage)
      settled = false
      sound.click()
      return say(l.to ? 'Going up' : 'Going down', 'use')
    }
    // whoever wants the computer puts the book down first, or it would be in front of the screen
    if (how === 'desk' && book) { book.dispose(); book = null }
    // at a desk that is up one works on one's feet
    if (how === 'desk' && (t.kind === 'arcade' || liftOf(t.key) > 0.5)) return stand(t)
    if (how === 'desk') {
      const chair = things.filter((s) => useOf(s.kind) === 'sit' && Math.hypot(s.x - t.x, s.z - t.z) < 8 && screenOf(s, things)).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0]
      return chair ? sit(chair, [0, 0]) : say('It needs a chair in front of it', 'use')
    }
    if (how === 'book') {
      sound.step(true, false)
      if (book) {
        say(`${book.book.title}, back on the shelf`, 'use')
        book.dispose()
        book = null
        return
      }
      book = startReading(BOOKS[Math.floor(Math.random() * BOOKS.length)], sound)
      root.add(book.root)
      return say(`${book.book.title}. Sit down to read it`, 'use')
    }
    if (how === 'flush') return sound.flush()
    if (how === 'snack' && hasFront(t.kind)) {
      // whoever wants more only has to reach in again
      if (!r.on) sound.door()
      return change(t.key, { on: true, time: r.on ? 0.3 : 0, last: -9 })
    }
    if (how === 'snack') {
      sound.munch()
      const all = SERVED[t.kind] ?? SNACKS
      if (t.kind === 'grill' || t.kind === 'outdoorkitchen') for (let i = 0; i < 5; i++) { const [x, z] = spot(t, (Math.random() - 0.5) * 1.4, 0); effects.puff(x, t.y + t.h * 0.9, z, 0.5, 0, 1.8, 0) }
      return say(all[Math.floor(Math.random() * all.length)], 'use')
    }
    if (how === 'tell') {
      const all = TELLS[t.kind]
      return say(all[tried++ % all.length], 'use')
    }
    if (how === 'pop') {
      if (time - r.last < 1.5) return
      change(t.key, { last: time })
      const [x, z] = spot(t, 0, t.d / 2 + 1.5)
      effects.pow(x, t.y + t.h, z, 1)
      for (let i = 0; i < 10; i++) { const [u, v] = spot(t, 0, t.d / 2 + 6); effects.puff(x, t.y + t.h, z, 0.5, (u - x) * (0.6 + Math.random()), 3 + Math.random() * 4, (v - z) * (0.6 + Math.random())) }
      sound.tock(1)
      return say('$9,500, and it goes pop', 'use')
    }
    if (how === 'water') {
      const [x, z] = [t.x, t.z]
      for (let i = 0; i < 4; i++) effects.puff(x + (Math.random() - 0.5) * t.w * 0.5, t.y + t.h * 0.7, z + (Math.random() - 0.5) * t.d * 0.5, 0.18, 0, -2, 0)
      sound.pour()
      return say('It looks happier already', 'use')
    }
  }
  function sit(t: Thing, at: Point) {
    const s = seat(t, at)
    const [x, z] = spot(t, s.x, s.z)
    sat = { t, seat: { x, y: t.y + s.y, z, yaw: Math.PI - ((t.turn + s.turn) * Math.PI) / 180, lie: useOf(t.kind) === 'lie', wet: t.kind === 'hottub' } }
    if (t.kind === 'hottub') { change(t.key, { on: true }); sound.splash() }
    else sound.step(true, false)
    // with a book one reads, and in front of a screen one sits at the computer
    boot(book || t.kind === 'hottub' ? null : screenOf(t, things.filter((s) => liftOf(s.key) < 0.5)))
  }
  /** Stands in front of a screen, on the floor that its desk stands on. */
  function stand(t: Thing) {
    const [x, z] = spot(t, 0, t.kind === 'arcade' ? t.d / 2 + 1 : 2.6)
    const floor = t.kind === 'arcade' ? t.y : items.find((i) => lifts.get(i.key)?.with.includes(t.key))!.y
    sat = { t, seat: { x, y: floor + (2.75 * wishes().tall) / 5.8, z, yaw: Math.PI - (t.turn * Math.PI) / 180, lie: false, wet: false } }
    boot(t)
  }
  /** Starts the computer of a screen for whoever is in front of it. */
  function boot(screen: Thing | null) {
    if (screen && screen.kind !== 'arcade') did('desk')
    const pane = screen && parts(screen.kind, screen.w, screen.h, screen.d).find((p) => p.tone === 'screen')
    if (screen && pane) {
      desk = { key: screen.key, on: startDesk(pane.x[1] - pane.x[0], pane.y[1] - pane.y[0], sound, say, screen.kind === 'arcade') }
      desk.on.mesh.position.set(0, (pane.y[0] + pane.y[1]) / 2, pane.z[1] + 0.012)
      change(screen.key, { on: true })
      // and with the screen the computer it belongs to
      const pc = screen.kind !== 'arcade' && things.filter((t) => useOf(t.kind) === 'power').map((t) => ({ t, far: Math.hypot(t.x - screen.x, t.z - screen.z) + Math.abs(t.y - screen.y) })).filter((o) => o.far < 10).sort((a, b) => a.far - b.far)[0]
      if (pc) power(pc.t, true)
    }
    if (sat && (desk || book)) sat.seat.eye = { x: eyes.x, y: eyes.y, z: eyes.z, yaw: eyes.yaw, pitch: eyes.pitch }
  }
  /** Gets up. */
  function rise() {
    sat = null
    if (!desk) return
    change(desk.key, { on: false })
    shown.get(desk.key)?.root.removeFromParent()
    shown.delete(desk.key)
    desk.on.dispose()
    desk = null
  }
  /** Brings the eyes to the screen, or over the book. */
  function lean(seconds: number) {
    const e = sat?.seat.eye
    if (!sat || !e) return
    const screen = desk && things.find((t) => t.key === desk!.key)
    if (desk && !screen) return rise()
    let want = { x: sat.seat.x, y: sat.seat.y + (sat.seat.lie ? 1.3 : 2.5), z: sat.seat.z, yaw: sat.seat.yaw, pitch: -0.42 }
    if (desk && screen) {
      const { mesh } = desk.on
      const { width, height } = mesh.geometry.parameters
      const [x, z] = spot(screen, 0, mesh.position.z + Math.max(height, (width * innerHeight) / innerWidth) * 1.25)
      want = { x, y: screen.y + mesh.position.y, z, yaw: (-screen.turn * Math.PI) / 180, pitch: 0 }
    }
    const k = 1 - Math.exp(-8 * seconds)
    for (const n of ['x', 'y', 'z', 'pitch'] as const) e[n] += (want[n] - e[n]) * k
    e.yaw += Math.atan2(Math.sin(want.yaw - e.yaw), Math.cos(want.yaw - e.yaw)) * k
  }
  const NAMES: Partial<Record<string, string>> = { computer: 'Computer', wallpc: 'Computer', sink: 'Sink', laundrysink: 'Laundry sink', faucet: 'Faucet', vanity: 'Sink', shower: 'Shower', tub: 'Bathtub', toilet: 'Toilet', hottub: 'Hot tub', range: 'Stove', fireplace: 'Fireplace', washer: 'Washer', dryer: 'Dryer', dishwasher: 'Dishwasher', fridge: 'Fridge', screen: 'TV', television: 'TV', monitor: 'Computer', standdesk: 'Standing desk', plant: 'Plant', bed: 'Bed', sofa: 'Sofa', chair: 'Chair', stool: 'Stool', gamer: 'Chair', bench: 'Bench', ottoman: 'Ottoman', greenchair: 'Chair', redchair: 'Chair', tufted: 'Ottoman', shelves: 'Bookcase', bookcase: 'Bookcase', whitecase: 'Bookcase', fibervault: 'Fiber vault', firepit: 'Fire pit', patioheater: 'Patio heater', grill: 'Pellet grill', outdoorkitchen: 'Outdoor kitchen', popcorn: 'Popcorn cart', sauna: 'Sauna', swingset: 'Swing', hammock: 'Hammock', trampoline: 'Trampoline', projector: 'Projector', arcade: 'Arcade cabinet', cannon: 'Confetti cannon', telescope: 'Telescope', aquarium: 'Aquarium' }
  const called = (kind: string) => NAMES[kind] ?? nameOf(kind)
  return {
    around: () => things,
    /** Somebody has emptied one of these, done or not: it does not go on without what was in it. */
    still: (kind: string) => things.forEach((t) => t.kind === kind && running(t.key).on && change(t.key, { on: false })),
    /** Whether a key was meant for something in the room. */
    key(code: string): boolean {
      if (sat) {
        if (code === 'KeyQ' && sat.t.kind === 'hottub') return (use(sat.t, 'spa'), true)
        const mine = /^(Key[EWASDFXQ]|Space|Arrow.*)$/.test(code)
        if (desk) {
          if (mine && desk.on.key(code)) rise()
          return mine || code === 'KeyV'
        }
        if (book) {
          const by = ['KeyE', 'KeyD', 'ArrowRight', 'Space'].includes(code) ? 1 : code === 'KeyA' || code === 'ArrowLeft' ? -1 : 0
          if (by ? !book.turn(by) : mine) rise()
          return mine || code === 'KeyV'
        }
        if (['KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyF', 'KeyX'].includes(code)) return (rise(), true)
        return false
      }
      if (!aim || (code !== 'KeyE' && code !== 'KeyQ')) return false
      const { t, use: how, at } = aim
      if (how === 'sit' || how === 'lie' || how === 'jump' || (how === 'spa' && code === 'KeyE')) return (code === 'KeyE' && sit(t, at), true)
      if (code === 'KeyQ' && how !== 'spa') return false
      use(tapOf(t), how)
      return true
    },
    /** Where one sits, until one gets up. */
    seat: (): Seat | null => sat?.seat ?? null,
    /** Whether what one looks at is in one's own hands or on the desk, and nothing behind it counts. */
    busy: () => !!sat?.seat.eye,
    leave: () => rise(),
    hint(): { say: string; hint: string } | null {
      if (desk) return desk.on.hint()
      if (sat && book) return { say: book.book.title, hint: `${book.last() ? 'E to close it' : 'E for the next page'}, A to go back, X to get up` }
      if (sat) return { say: called(sat.t.kind), hint: sat.t.kind === 'hottub' ? 'E to get out, Q for the jets' : 'E to get up' }
      if (!aim) return null
      const { t, use: how } = aim
      const { on, full } = running(tapOf(t).key)
      const hint = how === 'jump' ? 'E to jump on it' : how === 'pop' ? 'E to light it' : how === 'tell' ? 'E to look' : how === 'desk' && t.kind === 'arcade' ? 'E to play' : how === 'sit' ? 'E to sit down' : how === 'lie' ? 'E to lie down' : how === 'spa' ? `E to get in, Q for the jets` : how === 'flush' ? 'E to flush' : how === 'locked' ? (!unlocked(t.kind) ? 'E to try to open it' : running(t.key).on ? 'E to shut it' : 'E to open it') : how === 'snack' ? 'E for a snack' : how === 'water' ? 'E to water it' : how === 'raise' ? `E to ${lifts.get(t.key)?.to ? 'lower' : 'raise'} it` : how === 'desk' ? (liftOf(t.key) > 0.5 ? 'E to work standing up' : 'E to sit down at it') : how === 'book' ? (book ? `E to put ${book.book.title} back` : 'E to take a book')
        : `E to turn it ${on ? 'off' : 'on'}`
      return { say: called(t.kind) + (how === 'bath' && full > 0.02 ? `, ${Math.round(full * 100)}% full` : ''), hint }
    },
    tick(now: Eyes, seconds: number) {
      time += seconds
      eyes = now
      if (!settled) {
        settled = true
        for (const [key, l] of lifts) {
          const left = l.to - l.at
          // it starts and stops softly
          const step = Math.min(Math.abs(left), seconds * PACE * Math.min(1, 0.25 + Math.min(l.at + 0.02, LIFT + 0.02 - l.at) * 5))
          l.at += Math.sign(left) * step
          if (l.at !== l.to) settled = false
          raise(key, l.at)
        }
        look = 0
        if (settled) furnishWalk(blocksWith(items, liftOf))
      }
      if ((look -= seconds) < 0) {
        look = 0.3
        things = find()
      }
      if (sat && !things.some((t) => t.key === sat!.t.key)) rise()
      if (sat && useOf(sat.t.kind) === 'jump') sat.seat.y = sat.t.y + sat.t.h - 0.1 + Math.abs(Math.sin(time * 2.6)) * 3.2
      if (sat?.t.kind === 'sauna' && Math.random() < seconds * 3) { const [x, z] = spot(sat.t, 0, -sat.t.d / 2 + 1.2); effects.puff(x, sat.t.y + 3, z, 0.4, 0, 1, 0) }
      lean(seconds)
      if (book) {
        book.root.visible = eyes.afoot || !!sat
        book.tick(seconds, sat?.seat.eye ?? eyes, !!sat?.seat.eye, eyes.body)
      }
      // ---------- what is pointed at ----------
      aim = null
      const way = [-Math.sin(eyes.yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(eyes.yaw) * Math.cos(eyes.pitch)]
      let best = ARM
      if (eyes.afoot && !sat) for (const t of things) {
        if (Math.abs(t.x - eyes.x) > ARM + 5 || Math.abs(t.z - eyes.z) > ARM + 5) continue
        const how = useOf(t.kind)!
        const [ox, oz] = turned(0, 0, -t.turn, [eyes.x - t.x, eyes.z - t.z])
        const [dx, dz] = turned(0, 0, -t.turn, [way[0], way[2]])
        const small = t.kind === 'faucet' || (t.kind === 'sink' && t.h < 1.5) ? 0.1 : 0
        const box = [[-t.w / 2 - small, t.w / 2 + small], [t.y - (t.kind === 'sink' && t.h < 1.5 ? 0.7 : 0), t.y + Math.max(0.2, t.h)], [-t.d / 2 - small, t.d / 2 + small]]
        let [from, to] = [0, best]
        ;[[ox, dx], [eyes.y, way[1]], [oz, dz]].forEach(([o, d], i) => {
          const [a, b] = Math.abs(d) < 1e-6 ? (o > box[i][0] && o < box[i][1] ? [-1e9, 1e9] : [1e9, -1e9]) : [(box[i][0] - o) / d, (box[i][1] - o) / d].sort((p, q) => p - q)
          ;[from, to] = [Math.max(from, a), Math.min(to, b)]
        })
        if (from > to || from >= best) continue
        // not through a wall
        let clear = true
        for (let k = 0.8; k < from - 0.9 && clear; k += 0.4) clear = air(eyes.x + way[0] * k, eyes.y + way[1] * k, eyes.z + way[2] * k, open)
        // what it stands in or against may be that close, such as a worktop, but no wall is in between
        for (let k = Math.max(0.1, from - 0.9); k < from - 0.1 && clear; k += 0.1) clear = !walled(eyes.x + way[0] * k, eyes.y + way[1] * k, eyes.z + way[2] * k)
        if (clear) [best, aim] = [from, { t, use: how, at: [ox + dx * (how === 'spa' ? 0 : from + 0.2), oz + dz * (how === 'spa' ? 0 : from + 0.2)] }]
      }
      // ---------- what runs ----------
      const heard = { water: 0, bubbles: 0, motor: 0, fire: 0 }
      const near = new Set<string>()
      for (const t of things) {
        const how = useOf(t.kind)!
        if (how === 'raise') { const l = lifts.get(t.key); if (l && l.at !== l.to) heard.motor = Math.max(heard.motor, 0.7 / (1 + (Math.hypot(t.x - eyes.x, t.y + 2 - eyes.y, t.z - eyes.z) / 7) ** 2)); continue }
        const far = Math.hypot(t.x - eyes.x, t.y + 1 - eyes.y, t.z - eyes.z)
        const r = running(t.key)
        const f = flow(t)
        if (f?.basin) {
          const full = Math.max(0, Math.min(1, r.full + ((r.on ? 1 : t.kind === 'tub' ? -0.35 : -1.6) * seconds) / f.basin.long))
          if (full !== r.full) change(t.key, { full })
          // the overflow keeps up with it, but nobody lets a tub run for good
          if (r.on && t.kind === 'tub' && full >= 1) change(t.key, { on: false })
        }
        if (hasFront(t.kind) && (r.on || r.open || time - r.last < AJAR)) {
          const fridge = how === 'snack'
          const now = r.time + seconds
          if (fridge && r.on) {
            change(t.key, { time: now })
            if (r.time < 0.7 && now >= 0.7) { sound.munch(); say(SNACKS[Math.floor(Math.random() * SNACKS.length)], 'use') }
            if (now > 3) { change(t.key, { on: false }); sound.door() }
          }
          const to = (fridge ? r.on : time - r.last < AJAR) ? 1 : 0
          change(t.key, { open: to ? Math.min(1, r.open + seconds * 2.2) : Math.max(0, r.open - seconds * 2.2) })
        }
        if (r.on && how === 'machine') {
          change(t.key, { time: r.time + seconds })
          if (r.time > RUNS[t.kind]) {
            change(t.key, { on: false, last: time })
            if (far < 60) { sound.chime(false); say(`${called(t.kind)}: done`, 'use') }
          }
        }
        if (r.on) {
          const loud = 1 / (1 + (far / 7) ** 2)
          if (how === 'tap' || how === 'bath' || how === 'shower') heard.water = Math.max(heard.water, loud * (how === 'tap' ? 0.7 : 1))
          if (how === 'spa') heard.bubbles = Math.max(heard.bubbles, loud)
          if (how === 'machine') heard.motor = Math.max(heard.motor, loud)
          if (how === 'fire') heard.fire = Math.max(heard.fire, loud)
        }
        if (far > NEAR || !(r.on || r.full || running(t.key).open)) continue
        near.add(t.key)
        let s = shown.get(t.key)
        if (!s) {
          const made = build(t)
          if (!made) continue
          shown.set(t.key, (s = made))
          root.add(s.root)
        }
        s.root.position.set(t.x, t.y, t.z)
        s.root.rotation.y = (-t.turn * Math.PI) / 180
        s.tick(seconds, t, running(t.key))
      }
      for (const [key, s] of shown) if (!near.has(key)) { s.root.removeFromParent(); shown.delete(key) }
      sound.house(heard)
    },
    shift([x, z]: Point) {
      for (const t of things) { t.x -= x; t.z -= z }
      if (sat) for (const p of [sat.seat, sat.seat.eye]) if (p) { p.x -= x; p.z -= z }
    },
    dispose: () => { rise(); book?.dispose(); root.removeFromParent() },
  }
}
