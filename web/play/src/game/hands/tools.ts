/** What one can have in the hand: the row at the bottom of the screen, and how each of them looks. */
import * as T from 'three'
import { useSyncExternalStore } from 'react'
import { rect } from '@/rules/home/house'
import { flies, type Gadget, GADGETS, PARTS, type Story } from '@/rules/story/story'
import { PLAIN } from '@/rules/people/looks'
import { buildGun, type Gun, mine, type Shown } from '@/scene/things/guns/gun'
import { lie, lies, wordFor } from '@/game/hands/guns/armed'
import { type Blaster, buildBlaster } from '@/game/hands/guns/blaster'
import { buildCutter } from '@/game/hands/guns/cutter'
import { MIDDLE } from '@/scene/things/guns/clench'
import { fist } from '@/game/hands/guns/hold'
import { lift, still } from '@/scene/earth/land'
import { me } from '@/state/me'
import type { Grasp, Person } from '@/scene/people/person'
import { pen, Solid } from '@/engine/paint/solid'
import type { Sound } from '@/engine/sound/sound'
import { wish, wishes, type Wishes } from '@/engine/base/wishes'
import { swap } from '@/state/palette'

export type Tool = 'hands' | 'cutter' | 'portalgun' | 'chalk' | 'blaster' | 'club' | 'rake' | 'ball' | 'light' | 'jet' | 'fob' | Gadget
/** hold: stays in the hand. flip: is on or off. use: does something once, and then takes a while. */
export const TOOLS: Record<Tool, { name: string; how: 'hold' | 'flip' | 'use'; say: string }> = {
  hands: { name: 'Hands', how: 'hold', say: 'For everything with a handle' },
  cutter: { name: 'Cutter', how: 'hold', say: 'Hold the mouse button to cut stones and plants. It also opens bolts, and doors that say staff only' },
  portalgun: { name: 'Portal gun', how: 'hold', say: 'Click to shoot a door, walk in, and pick on the map where to. Right click closes it. Blue goes home, and to every gate that has stamped you. A color from your workbench goes in as well: its key again turns from doors to that, and back' },
  chalk: { name: 'Chalk', how: 'hold', say: 'Draws a door on a bare wall at home. There is only ever one: a new one wipes the old one off' },
  blaster: { name: 'Blaster', how: 'hold', say: 'Hold the button to fire, and the right one to aim. It gets hot. So do they' },
  club: { name: 'Golf club', how: 'hold', say: 'Hold the button to swing back, and let go to hit. All of it is not always best' },
  rake: { name: 'Rake', how: 'hold', say: 'Click at a heap of leaves, or hold the button and keep going. It goes back to the other tools when you are done' },
  ball: { name: 'Ball', how: 'hold', say: 'Click to throw it' },
  light: { name: 'Flashlight', how: 'flip', say: 'On and off' },
  jet: { name: 'Jetpack', how: 'flip', say: 'On and off, also with J. Space goes up, Shift goes down' },
  fob: { name: 'Ship key', how: 'use', say: 'Calls your ship to where you are, also with U. It flies here from wherever it stands, and that takes a while. Twice sends it back' },
  moonjar: { name: PARTS.moonjar.name, how: 'use', say: PARTS.moonjar.say },
  tuesday: { name: PARTS.tuesday.name, how: 'use', say: PARTS.tuesday.say },
}
/** How many places the belt has: a key for each, 0 for the last. */
export const PLACES = 10
/** What a belt goes by. */
type Mine = Pick<Story, 'kit'> & Partial<Pick<Story, 'on' | 'done' | 'at'>>
/** Whether one has taken the rake and not brought it back yet. */
export const raking = (s: Mine) => !!s.at?.leaves?.[0] && !s.done?.includes('leaves')
/** What one has for the belt, in the order it comes in. The flashlight has a key of its own. */
export const has = (s: Mine, jetpack: boolean, ball = false): Tool[] => ['hands', ...(s.kit.includes('cutter') ? ['cutter' as const] : []), ...(s.kit.includes('portalgun') ? ['portalgun' as const] : []), ...(s.kit.includes('chalk') ? ['chalk' as const] : []), ...(s.kit.includes('blaster') ? ['blaster' as const] : []), ...(s.on?.includes('club') || store.state.lent ? ['club' as const] : []), ...(raking(s) ? ['rake' as const] : []), ...(ball ? ['ball' as const] : []), ...(jetpack ? ['jet' as const] : []), ...(s.done && flies(s as Story) ? ['fob' as const] : []), ...(Object.keys(GADGETS) as Gadget[]).filter((g) => s.kit.includes(g))]

/** What is behind the keys from 1 on, the way the player has put it: whatever is new goes to the first free place. */
export function rowOf(s: Mine, jetpack: boolean, ball = false, { belt, off }: Pick<Wishes, 'belt' | 'off'> = wishes()): (Tool | null)[] {
  const own = has(s, jetpack, ball)
  const row = Array.from({ length: PLACES }, (_, i) => (own.includes(belt?.[i] as Tool) ? (belt![i] as Tool) : null))
  for (const t of own) {
    if (row.includes(t) || off.includes(t)) continue
    // a place that belongs to something one hasn't got right now stays free for it
    const free = row.findIndex((o, i) => !o && !belt?.[i])
    const i = free < 0 ? row.indexOf(null) : free
    if (i >= 0) row[i] = t
  }
  return row
}
/** Puts something on a key, and whatever was there where that came from. to: null takes it off the belt. */
export function lay(row: (Tool | null)[], t: Tool, to: number | null) {
  const next = [...row]
  const from = next.indexOf(t)
  if (from >= 0) next[from] = to === null ? null : next[to]
  const out = to !== null && from < 0 ? next[to] : null
  if (to !== null) next[to] = t
  const off = wishes().off.filter((o) => o !== t)
  wish({ belt: next, off: [...off, ...(to === null ? [t] : []), ...(out ? [out] : [])] })
}

type State = { hand: Tool; /** Whether one has picked up the ball. */ ball: boolean; /** Whether one has picked up the old club on the moon, which stays there. */ lent: boolean; on: Tool[]; /** When each gadget was used last, by the clock of the page. */ used: Partial<Record<Gadget, number>> }
type Store = { state: State; listeners: Set<() => void> }
const fresh_ = (): Store => ({ state: { hand: 'hands', ball: false, lent: false, on: [], used: {} }, listeners: new Set() })
// while the game is worked on, this file is loaded again under a game that runs, and the belt must not end up with hands of its own
const store: Store = process.env.NODE_ENV === 'production' ? fresh_() : ((globalThis as { hands_?: Store }).hands_ ??= fresh_())
const { listeners } = store
const set = (change: Partial<State>) => {
  store.state = { ...store.state, ...change }
  listeners.forEach((l) => l())
}
export const tools = () => store.state
export const useTools = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), tools, tools)
export const take = (hand: Tool) => store.state.hand !== hand && set({ hand })
/** The key of something on the belt. The portal gun has two things in it, and turns to the other one when it is in the hand already. */
export const reach = (hand: Tool) => void ((hand === 'portalgun' && store.state.hand === hand && swap()) || take(hand))
/** The ball lies in the yard, until somebody picks it up. */
export const hold = (ball: boolean) => set({ ball, hand: ball ? 'ball' : store.state.hand === 'ball' ? 'hands' : store.state.hand })
/** Takes the old club, or lays it down again. */
export const borrow = (lent: boolean) => store.state.lent !== lent && set({ lent, hand: lent ? 'club' : store.state.hand === 'club' ? 'hands' : store.state.hand })
export const flip = (t: Tool, on: boolean) => store.state.on.includes(t) !== on && set({ on: on ? [...store.state.on, t] : store.state.on.filter((o) => o !== t) })
/** Seconds until a gadget can be used again, or 0. */
export const waitFor = (g: Gadget) => Math.max(0, GADGETS[g].wait - (performance.now() - (store.state.used[g] ?? -Infinity)) / 1000)
export const working = (g: Gadget) => (performance.now() - (store.state.used[g] ?? -Infinity)) / 1000 < GADGETS[g].lasts
/** The next thing in the row, or the one before: the wheel turns through what stays in the hand. */
export function turnTo(row: (Tool | null)[], by: number) {
  const all = row.filter((t): t is Tool => !!t && TOOLS[t].how === 'hold')
  take(all[(all.indexOf(store.state.hand) + by + all.length) % all.length] ?? 'hands')
}
export function useUp(g: Gadget): boolean {
  if (waitFor(g)) return false
  set({ used: { ...store.state.used, [g]: performance.now() } })
  return true
}

// ---------- how they look ----------
const paint = (c: string) => new T.Color(c)
/** Where the end of anything else is. */
const TIP = new T.Vector3(0, 0.05, -0.68)
/** In feet, held at the origin, with its front to -z. The portal gun and the blaster have more to them: gun.ts and guns/. */
export const DRAWN: Partial<Record<Tool, (s: Solid) => void>> = {
  chalk(s) {
    s.add(new T.CylinderGeometry(0.05, 0.06, 0.4, 10).rotateX(Math.PI / 2).translate(0, 0, -0.32), paint('#f6f3ea'), 40)
    s.add(new T.CylinderGeometry(0.063, 0.063, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0, -0.18), paint('#35b8ae'), 40)
  },
  ball(s) { s.add(new T.IcosahedronGeometry(0.24, 2), paint('#f3efe2'), 180) },
  moonjar(s) {
    s.add(new T.CylinderGeometry(0.16, 0.16, 0.34, 14), paint('#bfe8f2'), 40)
    s.add(new T.CylinderGeometry(0.12, 0.12, 0.08, 14).translate(0, 0.21, 0), paint('#b9854a'), 40)
    s.add(new T.SphereGeometry(0.08, 10, 8).translate(0, 0, -0.12), paint('#f1ecd2'), 60)
  },
  tuesday(s) {
    s.prism(rect(-0.18, -0.18, 0.36, 0.36), -0.12, 0.02, paint('#33363f'))
    s.add(new T.CylinderGeometry(0.12, 0.14, 0.1, 16).translate(0, 0.07, 0), paint('#d5402f'), 40)
  },
}
/** What it looks like in front of one's own eyes: to the right, down, and out. */
const HELD = new T.Vector3(0.3, -0.195, -0.75)
/** The cutter takes both hands and more room, so it hangs lower, with its tip up: or one's left hand would hide it. */
const LOW = new T.Vector3(0.27, -0.34, -0.75)
/** What the others are told about it, or nothing. */
export const inHand = () => wordFor(tools().hand, mine())
/** Seconds from the click to the shot, with light and sound. */
export const CHARGE = 0.32
const FISTS: Partial<Record<Tool, Grasp>> = { chalk: 'fist', moonjar: 'fist', tuesday: 'fist', ball: 'palm' }
/**
 * What is in the hand, before one's own eyes or, seen from behind, in the hand of whoever carries it. It has weight: it comes up when it is taken and goes
 * down again, trails behind when one looks around, and dips with every step. now: what gun it is, for a film.
 */
export function startHand(root: () => T.Object3D, sound?: Pick<Sound, 'gun'>, now?: () => Shown) {
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))]
  const make = (draw: (s: Solid) => void) => { const s = new Solid(); draw(s); return new T.Group().add(...s.build(faces, lines)) }
  const made = new Map<Tool, T.Object3D>()
  const still_ = matchMedia('(prefers-reduced-motion: reduce)')
  let gun: Gun | null = null
  let blaster: Blaster | null = null
  let cutter: ReturnType<typeof buildCutter> | null = null
  let shown: T.Object3D | null = null
  let grasp: { o: T.Group; of: string } | null = null
  let by: { is: Person; lies: boolean } | null = null
  let [time, kick, up, stride, steams, cuts] = [0, 0, 1, 0, 0, false]
  let charging: { at: number; then: () => void } | null = null
  const [trail, last] = [new T.Vector2(), new T.Vector2(NaN)]
  const tip = new T.Vector3()
  const mist = still(new T.MeshLambertMaterial({ color: '#f1f6f4' }))
  const puff = new T.IcosahedronGeometry(0.05, 1)
  let puffs: { o: T.Mesh; age: number; size: number; v: T.Vector3 }[] = []
  /** The hand around it, in one's own skin and sleeve. */
  function held(into: T.Object3D, how: Grasp | null) {
    const looks = me()?.looks ?? PLAIN
    const of = `${looks.skin} ${looks.top} ${looks.topColor} ${looks.bottomColor} ${how === 'two' || how === 'bar' ? how : ''}`
    if (how && grasp?.of !== of) {
      grasp?.o.removeFromParent()
      grasp?.o.traverse((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) c.geometry.dispose() })
      grasp = { o: fist(looks, faces, lines, how === 'bar' ? 'bar' : how === 'two'), of }
      grasp.o.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = false })
    }
    if (!grasp) return
    if (grasp.o.parent !== into) into.add(grasp.o)
    if (how) grasp.o.position.set(0, how === 'fist' ? -MIDDLE : 0, how === 'fist' ? -0.04 : 0)
    grasp.o.visible = !!how
  }
  function steam(seconds: number) {
    if (steams > 0 && shown && Math.floor(steams * 9) !== Math.floor((steams -= seconds) * 9)) {
      const o = new T.Mesh(puff, mist)
      o.position.copy(tip)
      root().add(o)
      puffs.push({ o, age: 0, size: 0.26 + Math.random() * 0.34, v: new T.Vector3((Math.random() - 0.5) * 0.16, 0.24 + Math.random() * 0.16, (Math.random() - 0.5) * 0.16) })
    }
    puffs = puffs.filter((p) => {
      p.age += seconds
      const k = p.age / 0.8
      p.o.position.addScaledVector(p.v, seconds)
      p.o.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, k) ** 0.6 * Math.PI) * p.size))
      return k < 1 || (p.o.removeFromParent(), false)
    })
  }
  const letGo = () => { by?.is.carry(null); by = null; shown?.removeFromParent(); shown = null }
  return {
    tip,
    /** It jumps back in the hand. */
    kick(k = 1) { kick = k; if (k > 1 && shown === blaster?.root) blaster?.fire() },
    /** The edge is in something, and pulls. */
    cuts: (on: boolean) => void (cuts = on),
    /** Holds its breath, and then lets go. With nothing in the tank it only says so. */
    charge(then: () => void) {
      if (charging) return
      if (!gun || shown !== gun.root || !gun.loaded()) return then()
      charging = { at: 0, then }
      sound?.gun('charge')
    },
    /** at: the eyes. who: whoever carries it, where one is seen from outside: they have been moved to where they are, and taken their stride. */
    tick(seconds: number, tool: Tool, at: { x: number; y: number; z: number; yaw: number; pitch: number }, visible: boolean, who: Person | null, moving: number) {
      const calm = still_.matches
      time += seconds * (1 + Math.min(2, moving * 0.35))
      kick *= Math.exp(-9 * seconds)
      steam(seconds)
      const draw = DRAWN[tool]
      const next = !visible ? null : tool === 'portalgun' ? (gun ??= buildGun(faces, lines, now)).root : tool === 'cutter' ? (cutter ??= buildCutter(faces, lines, now)).root : tool === 'blaster' ? (blaster ??= buildBlaster(faces, lines)).root : draw ? (made.get(tool) ?? made.set(tool, make(draw)).get(tool)!) : null
      // what was in the hand goes down first, where one sees it do that
      const goes = !!shown && next !== shown && visible && !who && !by && !calm && up > 0
      if (goes) up = Math.max(0, Math.min(up, 0.6) - seconds / 0.2)
      else if (next !== shown) {
        letGo()
        shown = next
        up = calm ? 1 : 0
        if (next && (next === gun?.root || next === blaster?.root)) sound?.gun('up')
        else if (next && next === cutter?.root) sound?.gun('dial')
      }
      const is = shown
      const [isGun, isBlaster, isCutter] = [!!is && is === gun?.root, !!is && is === blaster?.root, !!is && is === cutter?.root]
      if (charging && (!isGun || goes)) charging = null
      if (!is) return void (cuts = false)
      const how: Grasp = isGun ? (gun!.two() ? 'two' : 'grip') : isBlaster ? 'grip' : isCutter ? 'bar' : (FISTS[goes ? [...made].find(([, o]) => o === is)![0] : tool] ?? 'fist')
      let k = 0
      let go: (() => void) | null = null
      if (charging && seconds) {
        k = Math.min(1, (charging.at += seconds) / CHARGE)
        if (k === 1) [go, charging] = [charging.then, null]
      } else if (charging) k = charging.at / CHARGE
      if (!goes) up = Math.min(1, up + seconds / 0.3)

      // ---------- weight ----------
      const [dx, dy] = Number.isNaN(last.x) ? [0, 0] : [Math.atan2(Math.sin(at.yaw - last.x), Math.cos(at.yaw - last.x)), at.pitch - last.y]
      last.set(at.yaw, at.pitch)
      trail.x = Math.max(-0.16, Math.min(0.16, (trail.x + (Math.abs(dx) < 1 ? dx : 0)) * Math.exp(-10 * seconds)))
      trail.y = Math.max(-0.12, Math.min(0.12, (trail.y + dy) * Math.exp(-10 * seconds)))
      stride += Math.min(moving, 15) * 0.62 * seconds
      const comes = 1 - (1 - up) ** 3 * Math.cos(up * 4)
      if (who) {
        if (by?.is !== who) {
          by?.is.carry(null)
          by = { is: who, lies: lies(who) }
        }
        held(is, null)
        who.carry(is, how)
        who.hold(at.pitch, kick)
      } else {
        if (by) by.is.carry(null), (by = null)
        if (is.parent !== root()) root().add(is)
        const walks = calm ? 0 : Math.min(1, moving / 9)
        const shakes = calm ? 0 : k * k * 0.006 + (cuts ? 0.0022 : 0)
        const q = new T.Quaternion().setFromEuler(new T.Euler(at.pitch, at.yaw, 0, 'YXZ'))
        const sway = calm ? 0 : Math.sin(time * 1.6) * 0.004
        // in a narrow window the edge of the picture is closer: farther out and lower, so that the middle stays free
        const near = Math.max(0.3, Math.min(1, innerWidth / innerHeight / 1.4))
        const hangs = isCutter ? LOW : HELD
        is.position.set(
          hangs.x * near ** 0.6 + trail.x * 0.42 + Math.sin(stride) * 0.014 * walks + Math.sin(time * 71) * shakes,
          hangs.y - (1 - near) * 0.24 + sway - trail.y * 0.3 - Math.abs(Math.cos(stride)) * 0.022 * walks - (1 - comes) * 0.34 + Math.sin(time * 83) * shakes,
          hangs.z + kick * (isGun || isBlaster || isCutter ? 0.07 : 0.08) + k * 0.05 - (1 - near) * 0.5,
        ).applyQuaternion(q).add(at as unknown as T.Vector3)
        // it points a little to the middle, where one looks, and so one sees its side
        if (isGun || isBlaster || isCutter) q.multiply(new T.Quaternion().setFromEuler(new T.Euler((isCutter ? 0.14 : 0) + (calm ? 0.3 : 1) * Math.min(1.6, kick) * 0.13 - (1 - comes) * 0.9 - trail.y * 0.7 + Math.cos(stride * 2) * 0.008 * walks, (isCutter ? 0.06 : 0.2) - trail.x * 0.8, (isCutter ? 0 : 0.03) + trail.x * 0.9 + Math.sin(stride) * 0.018 * walks, 'YXZ')))
        is.quaternion.copy(q)
        // it is half as large and half as far off, which looks the same and doesn't stick into walls
        is.scale.setScalar(0.5)
        held(is, how === 'palm' ? null : how)
      }
      if (isGun) { gun!.charge(k); gun!.tick(seconds, moving, { calm }) }
      if (isCutter) cutter!.tick(seconds, moving, { cutting: cuts, calm })
      if (isBlaster) blaster!.tick(seconds)
      lie(is, !!by?.lies)
      is.updateWorldMatrix(true, false)
      tip.copy(isGun ? gun!.tip : isCutter ? cutter!.tip : isBlaster ? blaster!.tip : TIP).applyMatrix4(is.matrixWorld)
      if (by?.lies) tip.y += lift(tip.x, tip.z)
      go?.()
    },
    /** The portal gun has shot. */
    fire() { kick = 1.6; gun?.fire(); if (!still_.matches) steams = 0.8; if (gun) mist.color.copy(gun.color()).lerp(new T.Color('#ffffff'), 0.72) },
    /** Whether there is anything in it. */
    full: () => !!shown,
    hide() { letGo(); charging = null; for (const p of puffs) p.o.removeFromParent(); puffs = [] },
    dispose() {
      this.hide()
      gun?.dispose()
      blaster?.dispose()
      cutter?.dispose()
      for (const o of [...made.values(), ...(grasp ? [grasp.o] : [])]) o.traverse((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) c.geometry.dispose() })
      for (const m of [faces, lines, mist, puff]) m.dispose()
    },
  }
}
