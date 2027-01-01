/** What one has put up at home, and putting it there: the furniture out of Overdue on Exo, and whatever else came in a box. */
import * as T from 'three'
import { boutiqueOf, type Homely, isHomely } from '@/rules/things/boutiques'
import { rect, turned } from '@/rules/home/house'
import { type Decor, POST, SHELF } from '@/rules/things/shop'
import type { Trinket } from '@/rules/things/shop'
import { type Bare, push, support } from '@/rules/play/walk'
import { type Eyes, homeSpot, lookedAt } from '@/scene/homes/around'
import { note } from '@/state/game'
import { type Homey, homely } from './homely'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { onLand } from '@/game/hands/perks'
import type { startSound } from '@/engine/sound/sound'
import { deed, story } from '@/state/story'
import { DRAW, MOVES } from './trinkets'

type Kind = Trinket | Homely
let wanted: Kind | null = null
/** Out of its box, and into one's hands: the next picture of home has it in front of whoever looks. */
export const unbox = (what: Kind) => void (wanted = what)
export const sizeOf = (what: Kind): readonly [w: number, d: number, h: number] => (isHomely(what) ? boutiqueOf(what).size! : SHELF[what].size)
export const nameOf = (what: Kind) => (isHomely(what) ? boutiqueOf(what).name : SHELF[what].name)
const DOES: Record<Homely, string> = { chair: 'E to say hello', pane: 'E for another view', early: 'E to ask for the time', hearth: 'E to put it out, or wake it', shelf: 'E to take one out', door: 'E to open it' }
type Sound = ReturnType<typeof startSound>
/** What a trinket does back when E is pressed at it, next to what its parts do. */
type Back = [say: string, play: (s: Sound) => void]
const BACK: { [K in Trinket as (typeof SHELF)[K] extends { does: string } ? K : never]: Back } & Partial<Record<Trinket, Back>> = {
  duck: ['It squeaks. It has nothing to add', (s) => s.whistle()], clock: ['It says what it always says', (s) => s.tock(1)], fish: ['It knows one song, and now you do too', (s) => [220, 277, 330, 277, 220, 165].forEach((hz, i) => setTimeout(() => s.sing(hz, 0.4, 0.5), i * 700))],
  globe: ['It turns. Somewhere, everybody holds on', (s) => s.scratch()], button: ['Nothing happens. It works', (s) => s.click()], gum: ['It rattles. It wants a quarter', (s) => s.clang(1)], armor: ['It sounds hollow. It would say that', (s) => s.clang(3)],
  volcano: ['It throws a few small ones', (s) => s.thump(6)], snowglobe: ['It snows. Nobody in there is surprised', (s) => s.click()], butler: ['He bows', (s) => s.tock(1)], machine: ['It is on. You are now in the future, by a second', (s) => s.beep(true)],
  candle: ['Out. It gives you a moment, and lights itself again', (s) => s.toy('open')],
  pineapple: ['The leaf does not come off. This is for the best', (s) => s.click()], moon: ['It says: bring your own air', (s) => s.scratch()],
}
type Part = { o: T.Object3D; tick: (o: T.Object3D, time: number, since: number) => void }
type Made = { o: T.Object3D; is: Homey | null; parts: Part[]; at: number }
const FAR = 90 // feet from the middle of one's home
const SEEN = 260

export function startDecor(scene: T.Scene, hood: Neighborhood, sound: ReturnType<typeof startSound>, changed: () => void) {
  const root = new T.Group()
  scene.add(root)
  let up: ({ d: Decor } & Made)[] = []
  let shown: Decor[] | null = null
  let laying: { what: Kind; turn: number; why: string; x: number; y: number; z: number } & Made | null = null
  let aim = -1
  let home = homeSpot(hood)
  let [look, time] = [0, 0]
  const make = (what: Kind): Made => {
    if (!isHomely(what)) {
      const o = hood.thing(`trinket ${what}`, DRAW[what])
      const parts = (MOVES[what] ?? []).map((m, i): Part => { const part = hood.thing(`trinket ${what} ${i}`, m.draw); part.position.set(...m.at); m.tick(part, 0, 1e9); o.add(part); return { o: part, tick: m.tick } })
      return { o, is: null, parts, at: -1e9 }
    }
    const is = homely(what)
    onLand(is.root)
    return { o: is.root, is, parts: [], at: -1e9 }
  }
  const drop = (o: { o: T.Object3D; is: Homey | null }) => { o.is?.dispose(); o.o.removeFromParent() }
  const inScene = (d: Decor) => { const [x, z] = turned(home.x, home.z, home.turn, [d.x, d.z]); return { x, z, turn: home.turn + d.turn } }
  const place = (o: T.Object3D, x: number, y: number, z: number, turn: number) => { o.position.set(x, y, z); o.rotation.y = (-turn * Math.PI) / 180 }
  function settle() {
    home = homeSpot(hood)
    for (const { d, o } of up) { const at = inScene(d); place(o, at.x, d.y, at.z, at.turn) }
  }
  function refresh() {
    const all = story().decor
    if (all === shown) return
    shown = all
    // what stood there goes on doing what it did
    const left = [...up]
    up = all.map((d) => {
      const n = left.findIndex((o) => JSON.stringify(o.d) === JSON.stringify(d))
      if (n >= 0) return left.splice(n, 1)[0]
      const made = make(d.what)
      root.add(made.o)
      return { d, ...made }
    })
    left.forEach(drop)
    settle()
    changed()
  }
  /** Why it can't stand there, or nothing. */
  function against(l: { what: Kind; x: number; y: number; z: number; turn: number }, eyes: Eyes): string {
    const [w, d] = sizeOf(l.what)
    if (!Number.isFinite(l.y)) return 'There is nothing to stand it on'
    if (Math.hypot(l.x - home.x, l.z - home.z) > FAR) return 'It belongs at home'
    for (let k = 0.1; k < 0.95; k += 0.1) {
      const [x, z] = [eyes.x + (l.x - eyes.x) * k, eyes.z + (l.z - eyes.z) * k]
      const at = { x, y: l.y + 6.6, z }
      push(at, () => false, 0.15, 0.4)
      if (Math.hypot(at.x - x, at.z - z) > 0.02) return 'There is a wall in the way'
    }
    const [long, short] = [Math.max(w, d), Math.min(w, d)]
    const across = w >= d
    for (let u = -long / 2 + short / 2; u <= long / 2 - short / 2 + 0.01; u += Math.max(0.6, (long - short) / 4)) {
      const [x, z] = turned(l.x, l.z, l.turn, across ? [u, 0] : [0, u])
      const at = { x, y: l.y, z }
      push(at, () => false, short / 2, 5)
      if (Math.hypot(at.x - x, at.z - z) > 0.05) return 'There is no room for it here'
      if (Math.abs(support(x, z, l.y + 0.4) - l.y) > 0.2) return 'The floor is not level here'
    }
    return ''
  }
  function stop() { if (laying) drop(laying); laying = null }
  function take(what: Kind, eyes: Eyes) {
    stop()
    if (!story().things[what]) return
    if (story().decor.length >= POST.up) return note('There is no room left at home for one more', 'decor')
    if (Math.hypot(eyes.x - home.x, eyes.z - home.z) > FAR + 30) return note(`${nameOf(what)}: this is for your home. Go there first`, 'decor')
    const made = make(what)
    root.add(made.o)
    laying = { what, turn: Math.round((-eyes.yaw * 180) / Math.PI / 15) * 15, ...made, why: '', x: 0, y: 0, z: 0 }
  }
  function build() {
    if (!laying) return
    const { what, x, y, z, turn, why } = laying
    if (why) return note(why, 'decor')
    const [u, v] = turned(0, 0, -home.turn, [x - home.x, z - home.z])
    stop()
    if (!deed({ do: 'put', what, x: Math.round(u * 100) / 100, y: Math.round(y * 1000) / 1000, z: Math.round(v * 100) / 100, turn: ((Math.round(turn - home.turn) % 360) + 360) % 360 })) return note('Not now', 'decor')
    sound.thump(8)
    refresh()
  }
  refresh()
  return {
    laying: () => !!laying,
    solids: (): Bare[] => up.map(({ d }) => { const at = inScene(d); const [w, deep, h] = sizeOf(d.what); return { kind: 'decor', outline: rect(-w / 2, -deep / 2, w, deep).map((p) => turned(at.x, at.z, at.turn, p)), low: d.y, high: d.y + h } }),
    key(code: string): boolean {
      if (laying) {
        if (code === 'KeyE') return build(), true
        if (code === 'KeyR') return (laying.turn += 15), true
        if (code === 'KeyQ') return stop(), sound.click(), true
        return false
      }
      const on = up[aim]
      if (!on) return false
      if (code === 'KeyE' && !isHomely(on.d.what)) {
        const back = BACK[on.d.what]
        if (!back) return false
        on.at = time
        back[1](sound)
        note(back[0], 'decor')
        return true
      }
      if (code === 'KeyE' && on.is) { const say = on.is.use(); if (say) note(say, 'decor'); return true }
      if (code === 'KeyQ') {
        if (deed({ do: 'take', n: aim })) { sound.thump(4); note(`${nameOf(on.d.what)}: back in its box. It is with your things (I)`, 'decor'); aim = -1; refresh() }
        return true
      }
      return false
    },
    wheel(by: number): boolean {
      if (!laying) return false
      laying.turn += by * 15
      return true
    },
    hint(): { say: string; hint: string } | null {
      if (laying) return { say: nameOf(laying.what), hint: laying.why || 'E to put it here, R or the wheel to turn it, Q to leave it in its box' }
      const on = up[aim]
      return on ? { say: nameOf(on.d.what), hint: `${isHomely(on.d.what) ? `${DOES[on.d.what]}, ` : BACK[on.d.what] ? `E to ${(SHELF[on.d.what] as { does?: string }).does}, ` : ''}Q to pack it up` } : null
    },
    tick(eyes: Eyes, seconds: number) {
      time += seconds
      if ((look -= seconds) < 0) { look = 0.7; home = homeSpot(hood); settle() }
      refresh()
      const near = Math.hypot(eyes.x - home.x, eyes.z - home.z) < SEEN
      root.visible = near
      if (wanted) { const what = wanted; wanted = null; take(what, eyes) }
      if (!near && !laying) return void (aim = -1)
      const at = new T.Vector3()
      for (const { d, o, is, parts, at: used } of up) {
        for (const p of parts) p.tick(p.o, time, time - used)
        if (!is) continue
        const t = inScene(d)
        const [dx, dz] = turned(0, 0, -t.turn, [eyes.x - o.position.x, eyes.z - o.position.z])
        const [ax, az] = [o.position.x - eyes.x, o.position.z - eyes.z]
        const seen = (-Math.sin(eyes.yaw) * ax - Math.cos(eyes.yaw) * az) / (Math.hypot(ax, az) || 1) > 0.5
        is.watch(at.set(dx, eyes.y - d.y, dz), seen)
        is.tick(seconds, { speed: 0, grounded: true, vy: 0, turn: 0 })
      }
      if (laying) {
        aim = -1
        if (!eyes.afoot) return stop()
        const far = Math.max(...sizeOf(laying.what).slice(0, 2)) / 2 + 3.6
        const [x, z] = [eyes.x - Math.sin(eyes.yaw) * far, eyes.z - Math.cos(eyes.yaw) * far]
        Object.assign(laying, { x, z, y: support(x, z, eyes.y - 4) })
        laying.why = against(laying, eyes)
        place(laying.o, x, (Number.isFinite(laying.y) ? laying.y : eyes.y - 5) + (laying.why ? 0.5 + Math.sin(time * 8) * 0.12 : 0.02), z, laying.turn)
        for (const p of laying.parts) p.tick(p.o, time, 1e9)
        laying.is?.tick(seconds, { speed: 0, grounded: true, vy: 0, turn: 0 })
        return
      }
      aim = lookedAt(eyes, up.map(({ d, o }, n) => ({ what: n, x: o.position.x, y: d.y, z: o.position.z, mid: Math.min(3.6, sizeOf(d.what)[2] * 0.6) })), 8, undefined, 0.88)?.what ?? -1
    },
    shift([x, z]: readonly [number, number]) {
      home = { ...home, x: home.x - x, z: home.z - z }
      settle()
    },
    state: () => ({ up: up.map((o) => o.d.what), laying: laying && { what: laying.what, why: laying.why }, aim }),
    dispose() { stop(); up.forEach(drop); root.removeFromParent() },
  }
}
