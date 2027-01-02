/**
 * Ferren, who is the information at the Layover, and the errand with the chairs: there is a party, there aren't enough of them, and Ferren gives one the key
 * to a kitchen in the back. It is a tidy one, with one cup in the sink, and it takes a while until one sees that somebody lives there. Much later somebody asks
 * whether one remembers where the chairs are, so nobody gets past it: see the steps `chairs:` of `weekend` in rules/story/story.ts.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { past, type Story, wants } from '@/rules/story/story'
import { chair } from '@/scene/kit/coats'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, say } from '@/scene/kit/kit'
import { bar, ring } from '@/scene/space/surface'
import { ask, did, speak, story } from '@/state/story'
import type { Around, Stage } from '../towns'

const [WALL, TRIM, TILE, TILE2, WOOD, WHITE, YELLOW, STEEL, INK, MINT, NIGHT, LAMP] = ['#e9dfc6', '#b98f5c', '#d8cfba', '#b9ad95', '#9a6a45', '#fff6e6', '#ffd23f', '#aab3bc', '#23202b', '#8fcfb8', '#1c1c44', '#ffd27a'].map(paint)
/** Where the kitchen is: behind the airlock, where nobody gets to on foot. x and z of its middle, half of its width and depth, and how high it is. */
const ROOM = { x: 0, z: 100, w: 12, d: 9, high: 10.5 }
/** Where one stands who has come in there. */
export const KITCHEN: Point = [ROOM.x, ROOM.z + 5.4]
/** The door to it in the hall, past the end of the baggage belt, and where the party is. */
const DOOR: Point = [62, -1]
export const PARTY = { x: -24, z: -106 }
/** Around the table, and the one behind the refrigerator. */
const CHAIRS: [x: number, z: number, turn: number][] = [[-5.6, 0.4, -Math.PI / 2], [0.4, 0.4, Math.PI / 2], [-2.6, -2.9, Math.PI], [-2.6, 3.6, 0]]
const FRIDGE = { x: 9.8, z: -5 }
/** Where the fifth one is stuck, with its back to the wall: one sees half of it. */
const STUCK = { x: 7.5, z: -7.7 }

const room: Draw = (q, f) => {
  const { w, d, high } = ROOM
  for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) q.flat([[-w + i * 2, -d + k * 2], [-w + i * 2 + 2, -d + k * 2], [-w + i * 2 + 2, -d + k * 2 + 2], [-w + i * 2, -d + k * 2 + 2]], () => 0.02, (i + k) % 2 ? TILE : TILE2)
  q.flat([[-w, -d], [w, -d], [w, d], [-w, d]], () => high, WALL, true)
  for (const [x, z, a, b] of [[-w - 0.4, -d, 0.4, d * 2], [w, -d, 0.4, d * 2], [-w, -d - 0.4, w * 2, 0.4], [-w, d, w * 2, 0.4]]) { box(q, x, 0, z, a, high, b, WALL); box(q, x - 0.06, 0, z - 0.06, a + 0.12, 0.6, b + 0.12, TRIM) }
  // along the back: cupboards, and a sink with one cup in it
  for (let i = 0; i < 5; i++) { const x = -11.6 + i * 3.4; box(q, x, 0, -8.9, 3.3, 3.5, 2.6, MINT); box(q, x + 1.4, 2.6, -6.34, 0.5, 0.16, 0.16, STEEL, false); box(q, x, 6.4, -8.9, 3.3, 3, 1.5, MINT); orb(q, x + 2.9, 6.8, -7.3, 0.13, STEEL, 7) }
  box(q, -11.8, 3.5, -9, 17.4, 0.3, 2.9, WHITE)
  box(q, -4.9, 3.82, -8.5, 3, 0.04, 1.9, STEEL); box(q, -4.6, 3.87, -8.2, 2.4, 0.02, 1.3, INK, false); bar(q, [-3.4, 3.8, -8.7], [-3.4, 5.1, -8.7], 0.16, STEEL); bar(q, [-3.4, 5.1, -8.7], [-3.4, 5, -7.9], 0.16, STEEL)
  can(q, -4, 3.88, -7.6, 0.3, 0.5, WHITE, 12, 0.34); f.line([-3.6, 4.2, -7.6], [-3.5, 4.1, -7.6])
  // tea towels, hung up by size
  for (const [i, c] of [YELLOW, WHITE, MINT].entries()) box(q, -10.6 + i * 1.3, 2 + i * 0.25, -6.26, 1, 1.3 - i * 0.25, 0.06, c)
  // the refrigerator, which has been in front of something for a long time
  box(q, FRIDGE.x - 1.8, 0, FRIDGE.z - 1.5, 3.6, 7.2, 3, WHITE); f.line([FRIDGE.x - 1.8, 4.9, FRIDGE.z + 1.52], [FRIDGE.x + 1.8, 4.9, FRIDGE.z + 1.52]); for (const y of [3.4, 5.4]) bar(q, [FRIDGE.x - 1.4, y, FRIDGE.z + 1.66], [FRIDGE.x - 1.4, y + 1, FRIDGE.z + 1.66], 0.16, STEEL)
  box(q, FRIDGE.x - 0.3, 5.8, FRIDGE.z + 1.5, 1.2, 0.8, 0.03, YELLOW)
  // a table with a cloth on it that somebody irons
  for (const x of [-4, -1.4]) for (const z of [-0.9, 1.5]) box(q, x, 0, z, 0.24, 2.6, 0.24, WOOD)
  box(q, -4.7, 2.6, -1.7, 4.2, 0.14, 4.2, YELLOW); for (const z of [-1.72, 2.46]) box(q, -4.7, 1.7, z, 4.2, 0.94, 0.05, YELLOW); for (const x of [-4.72, -0.54]) box(q, x, 1.7, -1.7, 0.05, 0.94, 4.2, YELLOW)
  can(q, -2.6, 2.74, 0.4, 0.3, 0.7, WHITE, 10, 0.2); for (const a of [0, 2, 4]) { bar(q, [-2.6, 3.3, 0.4], [-2.6 + Math.sin(a) * 0.4, 4.3, 0.4 + Math.cos(a) * 0.4], 0.05, MINT); orb(q, -2.6 + Math.sin(a) * 0.4, 4.35, 0.4 + Math.cos(a) * 0.4, 0.17, paint('#ff8fa8'), 8) }
  // a coat and an umbrella by the door, and the door
  bar(q, [6.6, 0, 8.6], [6.6, 6, 8.6], 0.2, WOOD); box(q, 6, 2.6, 8.1, 1.2, 3, 0.6, paint('#7c8aa8')); bar(q, [7.6, 0.1, 8.6], [7.4, 3.4, 8.7], 0.26, INK)
  box(q, -2, 0, 8.8, 4, 7.6, 0.3, WOOD); orb(q, 1.5, 3.6, 8.7, 0.2, YELLOW, 9); box(q, -1.6, 0.03, 6.4, 3.2, 0.08, 2, paint('#7a4a3a'))
}
/** What shines: a lamp over the table, and a window over the sink with a good deal of dark in it. */
const shines: Draw = (q) => {
  bar(q, [-2.6, 10.5, 0.4], [-2.6, 7.6, 0.4], 0.07, INK); can(q, -2.6, 6.9, 0.4, 1.1, 0.8, LAMP, 16, 0.4)
  q.triangles([[11.94, 3.6, -1], [11.94, 3.6, 4], [11.94, 7.8, 4], [11.94, 3.6, -1], [11.94, 7.8, 4], [11.94, 7.8, -1]], NIGHT)
  for (let i = 0; i < 14; i++) orb(q, 11.9, 4 + ((i * 53) % 35) / 10, -0.7 + ((i * 37) % 45) / 10, 0.05, WHITE, 5)
}
/** Somebody's table at a party: too small, with soup on it. */
const party: Draw = (q) => {
  q.flat(ring(28, 4).map(([x, z]): Point => [x, z]), () => 2.9, WOOD); can(q, 0, 2.6, 0, 4, 0.3, WOOD, 28); can(q, 0, 0, 0, 0.6, 2.6, STEEL, 10); can(q, 0, 0, 0, 2, 0.2, STEEL, 16)
  can(q, 0.4, 2.9, -0.4, 1, 1, STEEL, 16); for (const a of [0.4, 1.9, 3.3, 5]) can(q, Math.sin(a) * 2.9, 2.9, Math.cos(a) * 2.9, 0.5, 0.3, WHITE, 12, 0.62)
  for (let i = 0; i < 9; i++) orb(q, Math.sin(i * 2.4) * (1 + (i % 3)), 2.96, Math.cos(i * 2.4) * (1 + (i % 3)), 0.09, i % 2 ? YELLOW : paint('#ff8fa8'), 5)
}

/** How often a step of a quest has been done. */
const often = (s: Story, what: string) => (past(s, 'weekend') ? 9 : wants(s, what) ? (s.at.weekend?.[STEPS.indexOf(what) + BEFORE] ?? 0) : reached(s, what) ? 9 : 0)
const STEPS = ['chairs:ask', 'chairs:take', 'chairs:fifth', 'chairs:put']
/** How many steps the quest has before them. */
const BEFORE = 3
const reached = (s: Story, what: string) => past(s, 'weekend') || (s.at.weekend?.length ?? 0) > STEPS.indexOf(what) + BEFORE

export function chairs(s: Stage, a: Around, dress: (m: T.MeshLambertMaterial) => T.Material, info: { x: number; z: number }) {
  const { sound } = a
  const on = { near: [60, 200] as [number, number], far: [260, 900] as [number, number], dress }
  // ---------- Ferren, next to the counter ----------
  const ferren = s.someone('Ferren', 'paper', '#f4ecd8', '#4f7a8a', info.x + 10.6, info.z + 1, 0, [
    'Information. Is it about the umbrellas?', 'I have put a sign up for five minutes. I have been standing behind it, to see whether it is true', 'Please don’t lean on that. It isn’t that it breaks. It is that I would hear it',
    'Everybody who comes in writes their name into the book. Nobody has to. I sleep better',
  ], -Math.PI / 2)
  const here = () => past(story(), 'claim') || wants(story(), 'claim:slip') || wants(story(), 'claim:number') || wants(story(), 'claim:take')
  const hello = ferren.lines
  const at: Point = [ferren.x, ferren.z]
  const errand = { hint: 'E: ask Ferren about chairs', do: () => { ferren.talk = 4; sound.mumble(false); ask('Ferren', [
    'Chairs? How many? Oh dear. We had enough in the spring.',
    'There are four in the kitchen in the back. They’re good ones. You would bring them back, wouldn’t you? People say yes, and then they sit on them somewhere else.',
    'This is the key. There is only the one.',
  ], ['“I’ll bring them back.”'], () => { ferren.talk = 3; speak('Ferren', ['There’s a fifth. But I wouldn’t.'], () => did('chairs:ask')) }) } }
  s.turns.push(() => {
    // as long as nobody has laid anything on the counter there is nobody to be seen, and nobody to talk to
    const z = here() ? at[1] : -1e4
    if (ferren.z !== z) { Object.assign(ferren, { z, home: [at[0], z], to: [at[0], z] }); ferren.alien.root.position.z = z }
    ferren.sells = wants(story(), 'chairs:ask') ? errand : undefined
    ferren.lines = wants(story(), 'chairs:take') || wants(story(), 'chairs:fifth') ? ['The door behind the baggage belt. And would you mind your feet? There’s a mat'] : hello
  })

  // ---------- the kitchen ----------
  new Pile().put(room, ROOM.x, 0, ROOM.z).build(s.root, on)
  new Pile().put(shines, ROOM.x, 0, ROOM.z).build(s.root, { lit: true, near: [60, 160], far: [60, 200], strength: 0.5 })
  s.lamp(ROOM.x - 2, 6.4, ROOM.z + 0.5, '#ffdca0', 30, 1.1)
  for (const [x, z, w, d] of [[-ROOM.w - 0.4, 0, 1, 20], [ROOM.w + 0.4, 0, 1, 20], [0, -ROOM.d - 0.4, 26, 1], [0, ROOM.d + 0.4, 26, 1], [-3.2, -7.4, 17.4, 3], [FRIDGE.x, FRIDGE.z, 3.8, 4], [-2.6, 0.4, 4.4, 4.4]]) s.wall(ROOM.x + x, ROOM.z + z, w, d, ROOM.high)
  const inside = () => Math.abs(s.me.x - ROOM.x) < ROOM.w + 2 && Math.abs(s.me.z - ROOM.z) < ROOM.d + 2
  const clear = s.own.clear
  s.own.clear = (p, d, most) => Math.min(clear?.(p, d, most) ?? most, inside() && d[1] > 0 ? Math.max(0, (ROOM.high - 0.7 - p[1]) / d[1]) : most)

  // the door in the hall, which has been there all the time
  const leaf: Draw = (q) => { box(q, -2.6, 0, -0.9, 5.2, 8.6, 0.7, TRIM); box(q, -2, 0.1, -1.1, 4, 7.8, 0.3, paint('#4f7a8a')); orb(q, 1.5, 3.7, -1.3, 0.24, YELLOW, 9) }
  new Pile().put(leaf, DOOR[0], 0, DOOR[1]).build(s.root, on)
  const key = () => reached(story(), 'chairs:ask')
  s.act(DOOR[0], DOOR[1] - 4, 5, () => (key() ? 'E: unlock the kitchen' : 'E: try the door'), () => {
    if (!key()) { sound.tock(0.4); return say('Locked. KITCHEN, it says. And under that, smaller: please knock, and then please don’t') }
    sound.clang(3)
    a.to(...KITCHEN, 0)
    if (wants(story(), 'chairs:take') && !often(story(), 'chairs:take')) s.later(0.8, () => say('It is a tidy kitchen. There is a yellow cloth on the table, and one cup in the sink'))
  }, 0)
  s.act(ROOM.x, ROOM.z + 7.4, 3, 'E: back to the hall', () => { sound.thump(4); a.to(DOOR[0], DOOR[1] - 5, 0) }, 0)

  // ---------- four chairs, and a fifth ----------
  const one = (n: number) => new Pile().put(chair(n)).build(new T.Group(), on)
  const there = CHAIRS.map(([x, z, turn], i) => s.put(one(i), ROOM.x + x, ROOM.z + z, turn))
  const stuck = s.put(one(4), ROOM.x + STUCK.x, ROOM.z + STUCK.z, 0.3)
  stuck.rotation.z = 0.12
  CHAIRS.forEach(([x, z], i) => {
    const mine = () => wants(story(), 'chairs:take') && there[i].visible
    s.act(ROOM.x + x, ROOM.z + z, 2.7, () => (mine() ? 'E: take the chair' : ''), () => { if (!mine()) return; gone.add(i); sound.tock(0.6); did('chairs:take') }, 0)
  })
  /** Which of them one has taken since one came in: the story only knows how many. */
  const gone = new Set<number>()
  let [pulls, rattle] = [0, 0]
  s.act(ROOM.x + FRIDGE.x - 2.6, ROOM.z + FRIDGE.z + 1.6, 3.4, () => (wants(story(), 'chairs:fifth') ? ['E: get the fifth one out', 'E: pull harder', 'E: from the other side'][pulls] : 'E: look behind the refrigerator'), () => {
    if (!wants(story(), 'chairs:fifth')) return say(past(story(), 'weekend') ? 'The fifth chair is still there. Nobody has needed it' : 'There is a fifth chair behind it. It looks as if it has been there for a while')
    rattle = 0.6
    sound.thump(5 + pulls * 2)
    if (++pulls < 3) return say(['It moves by an inch, and then it moves back', 'The refrigerator hums at you'][pulls - 1])
    pulls = 0
    did('chairs:fifth')
  }, 0)

  // ---------- the party ----------
  const table = s.put(new Pile().put(party).build(new T.Group(), on), PARTY.x, PARTY.z)
  s.wall(PARTY.x, PARTY.z, 7, 7, 3)
  const brought = [0.8, 2.3, 3.9, 5.5].map((at, i) => s.put(one(i), PARTY.x + Math.sin(at) * 5.4, PARTY.z + Math.cos(at) * 5.4, at))
  const [cups, guests] = [() => reached(story(), 'chairs:ask') || wants(story(), 'chairs:ask'), () => reached(story(), 'chairs:put')]
  s.turns.push((dt) => {
    const now = story()
    const taken = often(now, 'chairs:take')
    if (past(now, 'weekend')) there.forEach((o) => (o.visible = true))
    else {
      // whoever comes back in the middle of it finds as many gone as they have
      for (let i = 0; gone.size < Math.min(4, taken); i++) gone.add(i)
      there.forEach((o, i) => (o.visible = !gone.has(i)))
    }
    rattle = Math.max(0, rattle - dt)
    stuck.position.x = ROOM.x + STUCK.x + Math.sin(rattle * 50) * rattle * 0.25
    table.visible = cups() && !past(now, 'weekend')
    brought.forEach((o) => (o.visible = guests() && !past(now, 'weekend')))
  })
}
