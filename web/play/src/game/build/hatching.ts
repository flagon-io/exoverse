/**
 * Putting the hatch down, and somewhere else again: it goes along with where one looks, green where there is room for it and red where there is
 * none, and it says why. On a floor it lies, and on a wall it stands. Where nobody has put it yet, a frame on the ground shows where there would be room. What the rules are is in rules/home/dig.ts.
 */
import * as T from 'three'
import type { Item } from '@/rules/home/layout'
import { MID } from '@/rules/home/dig'
import type { Drawn, Placed } from '@/rules/story/story'
import { air, support } from '@/rules/play/walk'
import { downOf, type Eyes, homeId, homeSpot, kept, levelAt, lookedAt, onWall, suggested, whyNot } from '@/scene/homes/around'
import { type Aim, note } from '@/state/game'
import { buildHatch, type Hatch, opens, ring } from '@/game/lab/hatchgate'
import { below } from '@/rules/lab/labplan'
import { god } from '@/state/god'
import { me } from '@/state/me'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { startSound } from '@/engine/sound/sound'
import { deed, story } from '@/state/story'

const [GREEN, RED] = ['#8dfc5a', '#ff4a3d']
const AWAY = 170 // feet from the middle of one's home
const two = (n: number) => Math.round(n * 100) / 100

export function startHatching(scene: T.Object3D, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>) {
  const root = new T.Group()
  scene.add(root)
  let laying: ({ at: Placed; /** How it is turned on a floor. */ turn: number; why: string; is: Hatch; /** Around it, for a floor and for a wall. */ yes: T.Group[]; no: T.Group[]; /** What was looked at last. */ seen: string }) | null = null
  /** Where there would be room, for as long as nobody has said where it goes. */
  let first: Drawn | null = null
  let there: Drawn | null = null
  let [aim, atHome] = [false, false]
  let [look, wait, time] = [0, 0, 0]
  let told = ''
  const mark = ring(hood, GREEN, false)
  mark.visible = false
  root.add(mark)
  const place = (o: T.Object3D, at: Drawn) => { o.position.set(at.x, at.y, at.z); o.rotation.y = (-at.turn * Math.PI) / 180 }
  // with everything at hand there is one from the start, where there is room for it
  const stands = () => !!story().hatch[homeId()] || god()
  const missing = () => opens(story()) && !stands()
  const say = (text: string) => note(text, 'lab')

  function stop() { laying?.is.dispose(); laying = null }
  function take(turn: number) {
    const is = buildHatch(hood)
    const [yes, no] = [GREEN, RED].map((c) => [false, true].map((up) => ring(hood, c, up)))
    is.root.add(...yes, ...no)
    root.add(is.root)
    laying = { at: { x: 0, y: 0, z: 0, turn }, turn, why: '', is, yes, no, seen: '' }
  }
  function put(at: Placed): boolean {
    const { x, y, z, turn, up } = kept(hood, at)
    return !!deed({ do: 'hatch', home: homeId(), x: two(x), y: two(y), z: two(z), turn: two(((turn % 360) + 360) % 360), ...(up && { up }) })
  }
  function build() {
    if (!laying) return
    if (laying.why) { sound.tock(0.4); return say(laying.why) }
    const before = stands()
    if (!put(laying.at)) return say('Not now')
    told = homeId()
    stop()
    sound.clang(9)
    sound.thump(9)
    if (before) say('It minds that less than you would')
  }
  /** Where one looks at a wall, if it isn't the floor that one looks at. */
  function wallSeen(eyes: Eyes, floor: number): Placed | null {
    if (eyes.pitch < -0.62) return null
    const [c, s] = [Math.cos(eyes.pitch), Math.sin(eyes.pitch)]
    const [dx, dz] = [-Math.sin(eyes.yaw), -Math.cos(eyes.yaw)]
    for (let k = 1; k < 12; k += 0.3) {
      const y = Math.max(floor + 1, Math.min(floor + 6, eyes.y + s * k))
      if (eyes.y + s * k < floor + 0.4) return null
      if (!air(eyes.x + dx * c * k, y, eyes.z + dz * c * k)) return onWall(hood, items, eyes.x + dx * c * k, support(eyes.x + dx * c * (k - 0.9), eyes.z + dz * c * (k - 0.9), floor + 0.6), eyes.z + dz * c * k, [dx, dz])
    }
    return null
  }
  /** Follows the eyes: up on a wall that one looks at, or else over the floor, as far off as one looks down, and on this side of a wall. */
  function follow(eyes: Eyes) {
    const l = laying!
    const floor = support(eyes.x, eyes.z, eyes.y - 4)
    const [dx, dz] = [-Math.sin(eyes.yaw), -Math.cos(eyes.yaw)]
    let far = Math.max(3.4, Math.min(12, (eyes.y - floor) / Math.max(0.05, Math.tan(-eyes.pitch))))
    for (let k = 0.5; k < far; k += 0.4) if (!air(eyes.x + dx * k, floor + 5, eyes.z + dz * k)) { far = Math.max(1.5, k - 1.5); break }
    const wall = wallSeen(eyes, floor)
    let at: Placed = wall ?? { x: eyes.x + dx * far, y: floor, z: eyes.z + dz * far, turn: l.turn }
    const seen = [at.x, at.z].map((n) => Math.round(n * 8)).join() + ` ${at.turn} ${floor.toFixed(1)}`
    if (seen === l.seen && wait > 0) return
    l.seen = seen
    wait = 0.3
    // close to where it would go by itself, it goes there
    if (wall) at.y = wall.y < 0.35 ? levelAt(hood, items, at.x - dx * 2, at.z - dz * 2, wall.y) : wall.y
    else if (first && Math.hypot(first.x - at.x, first.z - at.z) < 1.6 && Math.abs(first.y - at.y) < 1.5 && Math.abs(Math.sin(((first.turn - at.turn) * Math.PI) / 360)) < 0.4) at = { ...first }
    else at.y = levelAt(hood, items, at.x, at.z, support(at.x, at.z, floor + 0.5))
    let why = whyNot(hood, items, at)
    // an inch to the side is nothing to say no about
    // along a wall it may only slide
    if (why && wall) for (const by of [0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const b = { ...at, x: at.x + Math.cos((at.turn * Math.PI) / 180) * by, z: at.z + Math.sin((at.turn * Math.PI) / 180) * by }
      if (why && !whyNot(hood, items, b)) { at = b; why = '' }
    }
    else if (why) for (const by of [0.45, 0.9]) for (let i = 0; i < 8 && why; i++) {
      const b = { ...at, x: at.x + Math.cos((i * Math.PI) / 4) * by, z: at.z + Math.sin((i * Math.PI) / 4) * by }
      if (!whyNot(hood, items, b)) { at = b; why = '' }
    }
    Object.assign(l, { at, why })
  }
  return {
    laying: () => !!laying,
    /** Where it would go, while there is none at home and somebody could put it down; and where it is, when the story wants them below. */
    where: (): Aim[] => (laying || !atHome ? [] : missing() ? (first ? [[first.x, first.z, first.y]] : []) : there && below(story()) ? [[there.x, there.z, there.y]] : []),
    key(code: string, eyes: Eyes): boolean {
      if (laying) {
        if (code === 'KeyK' || code === 'KeyX') return stop(), true
        if (code === 'KeyE') return build(), true
        if (code === 'KeyR') return (laying.turn += 15), (laying.seen = ''), true
        return false
      }
      if (code !== 'KeyK' || !atHome || !opens(story()) || !(missing() || aim)) return false
      // its front to whoever puts it down, and straight along the house if that is nearly so
      const turn = (-eyes.yaw * 180) / Math.PI - homeSpot(hood).turn
      take(Math.round(turn / 15) * 15 + homeSpot(hood).turn)
      return true
    },
    wheel(by: number): boolean {
      if (laying) laying.turn += by * 15
      return !!laying
    },
    hint: (): { say: string; hint: string } | null => (laying ? { say: 'The hatch', hint: laying.why || `E to put it here, ${laying.at.up ? '' : 'R to turn it, '}K to stop` } : null),
    tick(eyes: Eyes, seconds: number) {
      time += seconds
      wait -= seconds
      if ((look -= seconds) < 0) {
        look = 0.5
        const h = homeSpot(hood)
        atHome = !!me() && Math.hypot(eyes.x - h.x, eyes.z - h.z) < AWAY
        const at = story().hatch
        const open = opens(story())
        first = atHome && open && (missing() || laying) ? suggested(hood, items) : null
        const down = atHome ? downOf(hood, items) : null
        there = down
        aim = !!down && !!lookedAt(eyes, [{ ...down, mid: down.up ? MID : 0.1 }], 9, undefined, 0.86)
        if (missing() && atHome && told !== homeId() && Object.keys(at).length) { told = homeId(); say('Your hatch came along. Press K, and put it wherever you like') }
        if (down?.moved && told !== `moved ${homeId()}`) { told = `moved ${homeId()}`; say('Something stands where your hatch was, so it has moved over. K puts it somewhere else') }
      }
      mark.visible = !!first && !laying && missing()
      if (mark.visible) { place(mark, { ...first!, y: first!.y + 0.02 }); mark.scale.setScalar(1 + Math.sin(time * 3) * 0.03) }
      if (!laying) return
      if (!eyes.afoot || !atHome) return stop()
      follow(eyes)
      const { why, is, yes, no, at } = laying
      is.put(at, at.up ? 0 : why ? 0.45 + Math.sin(time * 8) * 0.1 : 0.03)
      for (const i of [0, 1]) { yes[i].visible = !why && !!at.up === !!i; no[i].visible = !!why && !!at.up === !!i }
    },
    shift([x, z]: readonly [number, number]) {
      for (const p of [laying?.at, first, there]) if (p) { p.x -= x; p.z -= z }
      if (laying) laying.seen = ''
    },
    dispose() { stop(); root.removeFromParent() },
  }
}
