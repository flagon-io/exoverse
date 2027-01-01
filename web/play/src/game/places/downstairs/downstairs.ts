/**
 * Downstairs: where red goes. It is what one is afraid it is, miles of it, and then it has a reception. The rock, the sea and all that burns are
 * in cavern.ts, who sleeps on it in sleeper.ts, what stands around in downparts.ts, and where one can walk in rules/places/downstairs.ts.
 */
import * as T from 'three'
import type { Bought } from '@/rules/things/boutiques'
import type { Trinket } from '@/rules/things/shop'
import { ashore, bottom, DOWN, FALLS, GATE, HEART, keep, LAVA, line, polar, REACH, ring as ringOf, type RingId, ringAt, RINGS, RIVER, spot, STAIRS, TABLE, WELL } from '@/rules/places/downstairs'
import { boatAt, breathes, covers, crossing, dark, LANDS, opens, over as overAt, SEAT, turnedBy, walks, type Way, yawOf } from '@/rules/story/crossing'
import { type Leaving, leftName, MUG } from '@/rules/story/leaving'
import { dice } from '@/rules/base/rough'
import { past } from '@/rules/story/story'
import type { Shape } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import { play, timeOf, unseen } from '@/game/moments'
import type { Corner, Solid } from '@/engine/paint/solid'
import { story } from '@/state/story'
import { bar, thing } from '@/scene/space/surface'
import { DRAW } from '@/scene/things/trinkets'
import { showpiece } from '@/scene/things/wares'
import { board, type Maker, pick } from '@/game/places/towns'
import { cavern, CLOCK, glowing, round, stairs } from './cavern'
import { BARK, bellows, BONE, type Both, BRASS, cabinet, caseOf, chain, clerk, COAL, cog, COLD, copier, cover as covering, CREAM, cubicle, deadTree, dish, ferry, fork, FROST, furnace, gate, handset, HOT, ICE, IRON, ironTower, lantern, LAVA as RED_HOT, OLD_BONE, OX, PAPER, platform, PLUM, raise, RED, skull, spine, STEEL, telephone, well } from './downparts'
import { can, orb } from '@/scene/kit/exoparts'
import { nightfall } from './crossing'
import { atDistance, box, crowd, letter, loop, paint, Pile, poly, posed, say, sheet, type Sign, troupe } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import { horn, sleeper } from './sleeper'

const TAU = Math.PI * 2
/** For the story: somebody was loud, and somebody large turns over. */
export const disturb = () => { CLOCK.stir.value = 1 }

/** What somebody left, as small as the shelf wants it. */
function relic(what: Leaving): T.Object3D {
  if (what !== MUG && !(what in DRAW)) { const o = showpiece(what as Bought, 1.7).root; return new T.Group().add(((o.rotation.y = Math.PI), o)) }
  const o = thing(what === MUG ? (q) => { can(q, 0, 0, 0, 0.6, 1.3, CREAM, 14); can(q, 0, 0.45, 0, 0.62, 0.3, RED, 14); can(q, 0, 1.26, 0, 0.5, 0.06, BARK, 12); q.add(new T.TorusGeometry(0.36, 0.1, 6, 12).translate(0.72, 0.66, 0), CREAM, 40) } : DRAW[what as Trinket])
  const size = new T.Box3().setFromObject(o).getSize(new T.Vector3())
  o.scale.setScalar(Math.min(1, 1.8 / Math.max(size.x, size.y, size.z)))
  return new T.Group().add(o)
}

export const downstairs: Maker = function* (s, { sound, home, to, eyes }) {
  const roll = dice(666)
  const signs: Sign[] = []
  cavern(s)
  const { nose, breath: asleep } = sleeper(s, signs)
  yield
  // each piece of a ring is seen or not seen by itself
  const piles = new Map<string, Pile>()
  const pile = (id: string) => { let p = piles.get(id); if (!p) piles.set(id, (p = new Pile())); return p }
  const [glow, cold] = [new Pile(), new Pile()]
  const part = (id: RingId, a: number) => pile(`${id} ${a < -0.22 ? 'left' : a > 0.22 ? 'right' : 'mid'}`)
  const p3 = (a: number, r: number, y: number): Corner => { const [x, z] = spot(a, r); return [x, y, z] }
  /** Stands something on a ring. It looks to the middle, or as far away from that as said. */
  const set = (id: RingId, draw: Both, a: number, r: number, turn = 0) => { const [x, z] = spot(a, r); raise(part(id, a), glow, draw, x, bottom(x, z), z, a + Math.PI + turn) }
  /** Something nobody walks through, as wide and deep as it is, on a ring. */
  const block = (a: number, r: number, w: number, d: number, high: number, turn = 0) => { const [x, z] = spot(a, r); const y = bottom(x, z); s.wall(x, z, w, d, y + high, (-(a + turn) * 180) / Math.PI, y - 4) }
  const sign = (text: string, a: number, r: number, up: number, high: number, o: Partial<Sign> = {}) => { const [x, z] = spot(a, r); signs.push({ text, high, ink: '#ffcf8a', under: '#24101c', at: [x, bottom(x, z) + up, z], ...o, turn: a + Math.PI + (o.turn ?? 0) }) }
  const post = (id: RingId, a: number, r: number, h: number, w: number, turn = 0) => set(id, (q) => { for (const k of [-1, 1]) bar(q, [k * w, 0, -0.3], [k * w, h, -0.3], 0.5, STEEL) }, a, r, turn)

  stairs(s, { p: pile('rails') })
  const shove = { x: 0, z: 0 }
  yield
  // only the player is this wide: see voyage.ts
  s.pushes.push((x, z, _, wide) => (wide === 0.9 ? [x + shove.x, z + shove.z] : [x, z]), keep)

  // ---------- the gate, and who sits under it ----------
  const court = pile('court')
  const COURT_Y = RINGS[0].y
  raise(court, glow, gate(GATE.open, 146), 0, COURT_Y, GATE.z)
  for (const k of [-1, 1]) { s.wall(k * (GATE.open + 17), GATE.z, 36, 38, COURT_Y + 180, 0, COURT_Y - 4); s.wall(k * 123, GATE.z, 54, 18, COURT_Y + 80, 0, COURT_Y - 4); s.wall(k * (GATE.open - 7), GATE.z + 40, 16, 60, COURT_Y + 140, 0, COURT_Y - 4) }
  signs.push({ text: 'ABANDON NOTHING. LABEL IT', high: 8, ink: '#ffc23a', at: [0, COURT_Y + 147.4, GATE.z + 16.2], most: 47 }, { text: 'reception is open. reception has always been open', high: 3, ink: '#d8b996', at: [0, COURT_Y + 140.4, GATE.z + 16.2], most: 46 })
  const [dx, dz] = DOWN.reception.at
  raise(court, glow, (q, f, g) => {
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2; const [x, z] = [Math.sin(a) * 15, 3.4 - 12 + Math.cos(a) * 12]; q.add(new T.BoxGeometry(3.6, 3.5, 2.4).rotateY(a).translate(x, 1.75, z), i % 2 ? OX : RED, 30); q.add(new T.BoxGeometry(3.8, 0.5, 3.2).rotateY(a).translate(x, 3.75, z), CREAM, 30) }
    orb(q, 3, 4.3, 3.6, 0.62, BRASS, 10); for (let i = 0; i < 26; i++) { box(q, -7 + ((i * 7) % 4) * 0.14, 4 + i * 0.4, 0.4, 3, 0.36, 2.2, i % 4 ? PAPER : RED, i % 3 === 0); if (i < 15) box(q, 6 - ((i * 5) % 4) * 0.12, 4 + i * 0.4, 0.2, 2.6, 0.36, 2, i % 3 ? PAPER : BRASS, i % 3 === 0) }
    // a lamp, since somebody has to be able to read
    bar(q, [-2.6, 4, 2.6], [-2.6, 6.6, 2.2], 0.2, BRASS); q.add(new T.ConeGeometry(1, 1, 10, 1, true).translate(-2.4, 6.8, 2.8), BRASS, 40); orb(g, -2.4, 6.4, 2.8, 0.42, COLD, 8)
    f.line([-4, 3, 4.8], [4, 3, 4.8])
  }, dx, COURT_Y, dz)
  s.wall(dx, dz + 2.6, 30, 5.4, COURT_Y + 4.4, 0, COURT_Y - 4)
  signs.push({ text: 'RECEPTION', high: 1.7, ink: '#24101c', under: '#ffc23a', at: [0, COURT_Y + 1.9, dz + 4.9] })
  const [nx, nz] = DOWN.numbers.at
  raise(court, glow, (q, _, g) => { box(q, -2, 0, -1.4, 4, 6, 2.8, RED); box(q, -1.4, 6, -1, 2.8, 2, 2, BRASS); sheet(q, -0.7, 3.2, 1.5, 1.4, 2, PAPER); sheet(g, -1.2, 6.4, 1.05, 2.4, 1.2, RED_HOT); bar(q, [0, 8, 0], [0, 13, 0], 0.4, STEEL) }, nx, COURT_Y, nz)
  s.wall(nx, nz, 4, 3, COURT_Y + 8, 0, COURT_Y - 4)
  signs.push({ text: '84', high: 1.5, ink: '#24101c', at: [nx, COURT_Y + 4.3, nz + 1.56] }, { text: 'PLEASE TAKE A NUMBER', high: 1.5, ink: '#24101c', under: '#ffc23a', at: [nx, COURT_Y + 13.6, nz + 0.4] })
  yield
  // the board, which hangs from the gate, and has not moved
  raise(court, glow, (q) => { box(q, -13, 62, -1, 26, 21, 2, COAL); for (const x of [-11, 11]) chain(q, [x, 83, 0], [x, 122, 4], 0, 2.4, STEEL) }, 58, COURT_Y - 24, GATE.z + 9)
  signs.push({ text: 'NOW SERVING', high: 4, ink: '#ffc23a', at: [58, COURT_Y + 55, GATE.z + 11.2] }, { text: 'since a Tuesday', high: 2.4, ink: '#f4dfc0', at: [58, COURT_Y + 40, GATE.z + 11.2] })
  const served = [83, 84].map((n) => { const g = new T.Group(); s.root.add(g); const b = board(`${n}`, 17, '#ff5a1a', null); b.position.set(58, COURT_Y + 47, GATE.z + 11.2); g.add(b); return g })
  for (const k of [-1, 1]) {
    for (let i = 0; i < 2; i++) raise(court, glow, cabinet(42, 18, 74 - i * 14, [OX, PLUM][i], 5 + i + k, true), k * 141, COURT_Y, -228 - i * 44, (-k * Math.PI) / 2)
    s.wall(k * 142, -246, 20, 86, COURT_Y + 70, 0, COURT_Y - 4)
    raise(court, glow, furnace(13, 40, 3 + k, true), k * 116, COURT_Y, -222); s.wall(k * 116, -222, 28, 28, COURT_Y + 40, 0, COURT_Y - 4)
  }
  raise(court, glow, copier, 62, COURT_Y, -224, -0.3); s.wall(62, -224, 8, 6, COURT_Y + 5, 0, COURT_Y - 4)
  signs.push({ text: 'IT IS ONLY WARMING UP', high: 1.3, ink: '#24101c', under: '#f4dfc0', at: [62, COURT_Y + 7.4, -224], turn: -0.3 }, { text: 'DAYS SINCE THE LAST INCIDENT: 0', high: 3, ink: '#24101c', under: '#f4dfc0', at: [-66, COURT_Y + 20, -209.4], most: 38 }, { text: 'YOUR CALL IS IMPORTANT. TO US IT IS A CALL', high: 3, ink: '#24101c', under: '#f4dfc0', at: [66, COURT_Y + 20, -209.4], most: 38 })
  yield
  // drawers up to the edge of the shelf, for as far as one can see
  const names = ['SMALL PRINT', 'LOST LUGGAGE (KEPT)', 'FORMS FOR FORMS', 'HOLD MUSIC', 'REPLY ALL', 'TERMS', 'CONDITIONS', 'THE OTHER SOCK', 'MONDAYS', 'EXPIRED PASSWORDS', 'WARM SEATS', 'STICKERS ON FRUIT', 'WET SLEEVES', 'ALMOST', 'JAMMED PRINTERS', 'CHAIN LETTERS', 'SURVEYS', 'TINY SCREWS']
  for (let i = 0; i < 18; i++) { const k = i % 2 ? -1 : 1; const a = k * (0.155 + Math.floor(i / 2) * 0.064); set('gate', cabinet(66, 26, 66 + ((i * 47) % 50), [OX, PLUM, paint('#6a2a34'), IRON][i % 4], i + 5, i < 8), a, 1428); block(a, 1428, 68, 28, 60); sign(names[i], a, 1414.4, 11.6, 3, { most: 34, ink: '#fff6e4', under: i % 2 ? '#24101c' : '#a02234' }) }
  set('gate', (q, _, g) => { can(q, 0, 0, 0, 4.4, 2, IRON, 14); for (let i = 0; i < 7; i++) q.add(new T.ConeGeometry(3 - i * 0.3, 5 + i, 6).translate(Math.cos(i) * 1.6, 4 + i * 0.4, Math.sin(i) * 1.6), i % 2 ? OX : BARK, 40); for (let i = 0; i < 4; i++) g.add(new T.ConeGeometry(1.7, 7 + i * 2, 6).translate(Math.cos(i * 2) * 1.3, 5 + i, Math.sin(i * 2) * 1.3), i % 2 ? HOT : RED_HOT, 60) }, 0.08, 1335); block(0.08, 1335, 9, 9, 6)
  yield

  // ---------- rock that nobody has found a use for ----------
  const clear = (i: number, a: number, r: number, w: number) => { const o = STAIRS[i - 1]; const d = STAIRS[i]; return (!o || r < o.r - 34 - w || (a - o.a) * o.way < -o.landing - 0.03 - w / r || (a - o.a) * o.way > o.long + 0.05 + w / r) && (!d || r > d.r + 26 + w || Math.abs(a - d.a) > 0.04 + w / r) }
  const busy = Object.values(DOWN).filter((o) => typeof o === 'object').map((o) => o.at)
  const free = (i: number, a: number, r: number, w: number) => { const [x, z] = spot(a, r); return clear(i, a, r, w) && !busy.some(([u, v]) => Math.hypot(u - x, v - z) < w + 14) }
  RINGS.forEach((o, i) => { for (let n = 0; n < 34; n++) {
    const [a, r] = [(roll() * 2 - 1) * (REACH - 0.03), o.to - 6 - roll() * 12]
    if (i === 0 && Math.abs(a) < 0.68) continue
    const w = 5 + roll() * 9
    if (!free(i, a, r, w)) continue
    set(o.id, (q) => { for (let k = 0; k < 3; k++) { const [u, h] = [(k - 1) * w * 0.7, w * (1.6 + roll() * 3.4)]; q.add(new T.ConeGeometry(w * 0.55, h, 5).rotateZ((roll() - 0.5) * 0.5).translate(u, h * 0.4, roll() * 4), k % 2 ? paint('#33202a') : paint('#45262c'), 20) } }, a, r)
    block(a, r, w * 2, w * 1.2, w * 2)
  } })
  yield

  // ---------- the wood ----------
  const wood = ringOf('wood')
  const trees = Array.from({ length: 7 }, (_, i) => deadTree(42 + i * 9, i + 3, 3 + (i % 3)))
  const PHONES = [[0.13, 1232], [-0.1, 1246], [0.31, 1219], [-0.33, 1236], [0.52, 1246], [-0.56, 1222]] as const
  for (let n = 0; n < 88; n++) {
    const a = (roll() * 2 - 1) * (REACH - 0.02)
    const r = wood.from + 14 + roll() * (wood.to - wood.from - 26)
    // there is a path in the middle of it, and it winds
    if (!free(1, a, r, 5) || Math.abs(r - (1232 + Math.sin(a * 21) * 20)) < 9 || PHONES.some(([b, l]) => Math.hypot((a - b) * r, r - l) < 11)) continue
    set('wood', trees[Math.abs(a) < 0.13 ? 0 : n % 7], a, r, roll() * TAU); block(a, r, 4.4, 4.4, 30)
  }
  for (const [a, r] of PHONES) { set('wood', telephone, a, r, Math.PI); block(a, r, 3.6, 3, 7.4) }
  post('wood', 0.235, 1262, 9, 9); sign('CALLBACK WOOD. THEY SAID THEY WOULD CALL', 0.235, 1261.6, 9, 2.6, { most: 24 })
  yield
  // old directories, wherever they fell
  for (let i = 0; i < 40; i++) set('wood', (q) => { for (let k = 0; k < 4; k++) box(q, -1.4 + roll(), k * 0.5, -1 + roll(), 2.6, 0.46, 1.9, k % 2 ? BRASS : PAPER, k === 3) }, (roll() * 2 - 1) * 0.68, wood.from + 20 + roll() * 90, roll() * 6)
  yield

  // ---------- the river ----------
  const river = ringOf('river')
  part('river', 0).put((q, f) => {
    const [a, w] = [RIVER.ford.a, RIVER.ford.w / 2]
    const n = 9
    for (let i = 0; i < n; i++) { const [r0, r1] = [RIVER.from + ((RIVER.to - RIVER.from) * i) / n, RIVER.from + ((RIVER.to - RIVER.from) * (i + 0.94)) / n]; const c = (r: number, k: number) => spot(a + (k * w) / r, r); q.prism([c(r0, -1), c(r0, 1), c(r1, 1), c(r1, -1)], RIVER.bed, RIVER.ford.y, i % 2 ? OX : PLUM); const [u, v] = [c((r0 + r1) / 2, -0.4), c((r0 + r1) / 2, 0.4)]; f.line([u[0], RIVER.ford.y + 0.05, u[1]], [v[0], RIVER.ford.y + 0.05, v[1]]) }
    // piers for the boat
    for (const [r, e] of [[RIVER.to, 1], [RIVER.from, -1]]) for (let i = 0; i < 6; i++) { const c = (u: number, k: number) => spot(RIVER.ferry.a + (k * 7) / r, r + e * u); q.prism([c(i * 2, -1), c(i * 2, 1), c(i * 2 + 1.8, 1), c(i * 2 + 1.8, -1)], river.y, river.y + 0.3, made('planks', '#5a3a3c', { size: 1.5 }), OLD_BONE) }
  })
  for (const r of [1131, 1063]) set('river', (q, _, g) => { for (const k of [-1, 1]) horn(q, [[k * 9, 0, 0], [k * 11, 7, 0], [k * 7, 14, 0], [k * 1, 16, 0]], 1.5, BONE, undefined, 8, 0.4); bar(q, [0, 16, 0], [0, 12, 0], 0.2, IRON); orb(g, 0, 11, 0, 1.1, HOT, 9) }, RIVER.ferry.a, r)
  sign('EXACT CHANGE ONLY', RIVER.ferry.a - 0.022, 1133, 8.4, 2.2, { turn: Math.PI }); post('river', RIVER.ferry.a - 0.022, 1133.4, 8.4, 7, Math.PI)
  sign('NO CHANGE GIVEN. NO CHANGE EVER', RIVER.ferry.a - 0.022, 1133, 5.6, 1.4, { turn: Math.PI, most: 14 })
  yield
  // everybody who had to pay in the smallest coins there are has left a heap of them
  for (let i = 0; i < 26; i++) { const [a, r] = [(roll() * 2 - 1) * 0.68, roll() < 0.5 ? 1036 + roll() * 26 : 1130 + roll() * 14]; if (!free(2, a, r, 5)) continue; const w = 3 + roll() * 7; set('river', (q) => { q.add(new T.ConeGeometry(w, w * 0.8, 9).translate(0, w * 0.4, 0), paint('#a8652e'), 40); for (let k = 0; k < 14; k++) { const b = roll() * 6.28; can(q, Math.cos(b) * w * (0.5 + roll() * 0.7), roll() * w * 0.3, Math.sin(b) * w * (0.5 + roll() * 0.7), 0.6, 0.2, k % 3 ? BRASS : paint('#c97a42'), 7) } }, a, r); block(a, r, w * 1.5, w * 1.5, w * 0.7) }
  for (const a of [-0.45, 0.38]) { set('river', (q) => skull(q), a, 1138, 0.2); block(a, 1138, 66, 40, 60) }
  yield

  // ---------- open plan ----------
  const wind = ringOf('wind')
  const shelters: { x: number; z: number }[] = []
  for (let i = 0; i < 64; i++) {
    const k = i % 2 ? -1 : 1
    // rows of them, with a way between any two
    const [a, r] = [k * (0.04 + Math.floor(i / 6) * 0.052 + Math.floor((i % 6) / 2) * 0.004), 934 + Math.floor((i % 6) / 2) * 25]
    if (!free(3, a, r, 9) || (a < -0.2 && a > -0.36 && r > 970)) continue
    // three walls. The open side is the one the wind doesn't come from, or so they were told
    const t = a + Math.PI + (k * Math.PI) / 2 + 0.06 * (i % 5)
    const [x, z] = spot(a, r)
    set('wind', cubicle(13, 11, i), a, r, t - a - Math.PI); shelters.push({ x, z })
    const [c, e] = [Math.cos(t), Math.sin(t)]
    for (const [u, v, w, d] of [[0, -5.2, 13, 1], [-6.2, 0, 1, 11], [6.2, 0, 1, 11]]) s.wall(x + u * c + v * e, z - u * e + v * c, w, d, wind.y + 7.6, (-t * 180) / Math.PI, wind.y - 4)
  }
  sign('OPEN PLAN', -0.12, 1022, 30, 8); sign('please hold on to something. please hold', -0.12, 1022, 23, 2.6, { most: 40 }); post('wind', -0.12, 1022.4, 28, 16)
  yield

  // ---------- all you can eat ----------
  const feast = ringOf('feast')
  const cloth = made('checker', '#c23a42', { size: 1.5 })
  const open = (m: number, by = 0) => TABLE.gaps.some(([u, v]) => m > u - by && m < v + by)
  for (const k of [-1, 0, 1]) part('feast', k * 0.5).put((q) => {
    const n = 150
    for (let i = 0; i < n; i++) {
      const [a, b] = [-TABLE.ends + (i / n) * TABLE.ends * 2, -TABLE.ends + ((i + 1) / n) * TABLE.ends * 2]
      const m = (a + b) / 2
      if ((m < -0.22 ? -1 : m > 0.22 ? 1 : 0) !== k || open(m)) continue
      const y = feast.y + TABLE.high
      const c = (r: number, e: number) => spot(e, r)
      q.prism([c(TABLE.from, a), c(TABLE.to, a), c(TABLE.to, b), c(TABLE.from, b)], y - 0.5, y, cloth, OLD_BONE, false)
      for (const r of [TABLE.from, TABLE.to]) { const [d, e] = [y - 1.3 - (i % 2) * 0.6, y - 1.3 - ((i + 1) % 2) * 0.6]; q.triangles([p3(a, r, y), p3(b, r, y), p3(b, r, e), p3(a, r, y), p3(b, r, e), p3(a, r, d)], RED); q.line(p3(a, r, y), p3(b, r, y)) }
      if (i % 3 === 0) { const [x, z] = spot(m, 844); box(q, x - 0.5, feast.y, z - 0.5, 1, 3, 1, COAL, false) }
    }
  })
  const onTable = (a: number) => Math.abs(a) < TABLE.ends - 0.01 && !open(a, 0.008)
  for (let i = 0; i < 62; i++) { const a = -0.64 + (i / 61) * 1.28; if (!onTable(a)) continue; const k = i % 9 === 4 ? 1.7 : 0.62 + (i % 4) * 0.13; const [x, z] = spot(a, 843 + (i % 3) * 1.4); part('feast', a).put(dish((i * 3) % 5, k), x, feast.y + TABLE.high, z, roll() * 6) }
  for (const [a, r, k, n] of [[0.5, 884, 5.2, 3], [-0.52, 886, 5.6, 4], [-0.3, 888, 4, 1], [0.27, 806, 3.4, 2], [0.62, 880, 4.4, 0], [-0.24, 803, 3, 3]]) { const [x, z] = spot(a, r); part('feast', a).put(dish(n, k), x, feast.y, z, a); block(a, r, k * 8, k * 8, k * 6) }
  sign('ALL YOU CAN EAT', 0.05, 899, 26, 7); sign('you can’t', 0.05, 899, 19, 4, { hand: true }); post('feast', 0.05, 899.4, 26, 20)
  yield

  // ---------- head office ----------
  const iron = ringOf('iron')
  for (let i = 0; i < 40; i++) {
    const k = i % 2 ? -1 : 1
    const a = k * (0.055 + Math.floor(i / 2) * 0.034)
    const [far, w] = [Math.abs(a), 17 + ((i * 13) % 10)]
    const r = 728 + (i % 3) * 16
    if (!clear(5, a, r, w / 2 + 4) || (a > 0.08 && a < 0.18 && r < 750)) continue
    // low in the middle, so that nobody stands in front of Management
    const h = far < 0.2 ? 60 + ((i * 37) % 50) : far < 0.36 ? 110 + ((i * 53) % 90) : 190 + ((i * 71) % 260)
    set('iron', ironTower(w, h, i, true), a, r); block(a, r, w, w * 0.8, h)
  }
  for (const [a, r, w, h] of [[0.86, 700, 46, 420], [-0.86, 710, 50, 470], [1.0, 720, 40, 300], [-1.02, 715, 44, 340], [1.2, 700, 52, 520], [-1.24, 700, 48, 430], [0.93, 850, 40, 380], [-0.95, 850, 44, 330]]) set('iron', ironTower(w, h, Math.round(r + a * 10), false), a, r)
  set('iron', (q, _, g) => { box(q, -16, 2.7, -3, 32, 0.6, 6, made('wood', '#5a3038', { size: 3 })); for (const x of [-13, 0, 13]) box(q, x - 1, 0, -1, 2, 2.7, 2, STEEL); box(q, -11, 4, -9.4, 22, 11, 0.6, PAPER); for (let i = 0; i < 6; i++) box(q, -9 + i * 3, 5.4, -8.7, 2, 8 - i * 1.5, 0.2, i === 5 ? RED : BRASS, false); for (let i = 0; i < 12; i++) box(q, -14 + i * 2.5, 3.3, (i % 2) * 2.4 - 1.8, 1.4, 0.1 + (i % 3) * 0.4, 1.1, PAPER); orb(g, 0, 17, -3, 1, COLD, 8); for (const x of [-10.5, 10.5]) bar(q, [x, 0, -9.1], [x, 4, -9.1], 0.5, STEEL) }, 0.13, 706)
  block(0.13, 706, 32, 6, 3.4); block(0.13, 715, 23, 1.6, 15)
  sign('THIS COULD HAVE BEEN AN EMAIL', 0.13, 714.2, 16.4, 1.8, { most: 22 }); sign('MINUTES OF THE LAST MEETING: 4,000,000,000', 0.13, 713.9, 14, 0.9, { ink: '#24101c', under: '#f4dfc0', most: 20 })
  sign('HEAD OFFICE', 0, 668, 34, 6, { turn: Math.PI }); sign('to the well: straight on, through the mouth', 0, 668, 29, 2, { turn: Math.PI, most: 30 }); post('iron', 0, 667.6, 36, 17, Math.PI)
  for (const [a, y, seed] of [[1.42, -190, 1], [-1.46, -130, 2]] as const) { const [x, z] = spot(a, 570); raise(pile('hung'), glow, platform(66, seed), x, y, z, a + Math.PI) }
  pile('hung').put((q) => { for (const [a, y, b, h] of [[1.2, 200, 1.42, -188], [-1.22, 240, -1.46, -128], [1.8, 260, 1.42, -188], [-1.8, 300, -1.46, -128]]) chain(q, p3(a, 1450, y), p3(b, 635, h), 120, 34, STEEL) })
  yield

  // ---------- the way over, and the well ----------
  raise(pile('spine'), glow, spine)
  { const [x, z] = spot(0, 330); raise(pile('spine'), glow, (q, _, g) => { skull(q, false, true); for (const k of [-1, 1]) { horn(q, [[k * 34, 104, -8], [k * 72, 112, -14], [k * 100, 146, -6], [k * 88, 186, 14]], 11, BONE, IRON); orb(g, k * 22, 73, 14, 6, HOT, 10) } }, x, bottom(x, z) - 1.5, z) }
  raise(cold, glow, well)
  const icy = (draw: Both, a: number, r: number) => { const [x, z] = spot(a, r); raise(cold, glow, draw, x, WELL.ice, z, a + Math.PI) }
  const wallIn = (a: number, r: number, w: number, d: number, high: number) => { const [x, z] = spot(a, r); s.wall(x, z, w, d, WELL.ice + high, (-a * 180) / Math.PI, WELL.ice - 4) }
  yield
  // a counter cut into the ice, and a shutter that has been halfway down since the beginning
  icy((q, f, g) => {
    for (const x of [-15, 12]) box(q, x, 0, -9, 3, 19, 12, FROST)
    box(q, -15, 15, -9, 30, 5, 12.4, FROST); for (let i = 0; i < 11; i++) q.add(new T.ConeGeometry(1, 4 + (i % 4) * 1.6, 5).rotateX(Math.PI).translate(-14 + i * 2.8, 13.4 - (i % 4) * 0.8, 3), ICE, 30)
    sheet(g, -12, 0, -7, 24, 15, paint('#5fb8e0')); box(q, -12, 0, 1.2, 24, 3.6, 2.6, paint('#5f9fc4'), true, FROST); box(q, -12, 11, 2, 24, 4, 0.6, BRASS); for (let i = 0; i < 5; i++) f.line([-12, 11.4 + i * 0.7, 2.7], [12, 11.4 + i * 0.7, 2.7])
    for (let i = 0; i < 9; i++) box(q, 6 + ((i * 5) % 3) * 0.2, 3.6 + i * 0.5, 1.4, 3, 0.45, 2.2, i % 3 ? PAPER : RED)
    orb(q, -6, 4, 2.4, 0.6, BRASS, 8); box(q, -2, 3.6, 2, 1.6, 0.5, 1.2, OX); bar(q, [-1.2, 4.1, 2.6], [-1.2, 5.6, 2.6], 0.6, BONE)
  }, Math.PI, 146)
  s.wall(HEART[0], HEART[1] - 143.4, 30, 5, WELL.ice + 16, 0, WELL.ice - 4)
  signs.push({ text: 'COMPLAINTS', high: 3, ink: '#fff6e4', under: '#a02234', at: [0, WELL.ice + 17.6, HEART[1] - 142.4] }, { text: 'Quietly. In order. In triplicate', high: 1.1, ink: '#24101c', under: '#e2f7ff', at: [0, WELL.ice + 2, HEART[1] - 142.1] })
  yield
  // drawers that froze shut, with everything still in them
  for (const [i, a] of [2.05, 2.24, -2.6, -2.78, -1.62, -1.8].entries()) { icy(cabinet(24, 9, 40 + (i % 3) * 12, [paint('#5c86ac'), paint('#4a6f98'), paint('#6b9cc0')][i % 3], i + 60, true), a, 158); wallIn(a, 158, 26, 12, 40) }
  // the shelf: what people left here, each with a card. One place in it is free
  icy((q, f) => {
    for (let i = 0; i < 4; i++) box(q, -13, 1.6 + i * 2.6, -1.4, 26, 0.4, 2.8, FROST)
    for (const x of [-13, -4.7, 4, 12.4]) box(q, x, 0, -1.4, 0.6, 11.4, 2.8, paint('#5f9fc4'))
    const what = [(x: number, y: number) => can(q, x, y, 0, 0.6, 1.1, RED, 9), (x: number, y: number) => box(q, x - 0.7, y, -0.6, 1.4, 0.9, 1.2, OX), (x: number, y: number) => orb(q, x, y + 0.7, 0, 0.7, BRASS, 9), (x: number, y: number) => { can(q, x, y, 0, 0.4, 0.4, COAL, 8); can(q, x, y + 0.4, 0, 0.8, 1, paint('#6fae4e'), 7, 0.2) }, (x: number, y: number) => handset(q, x, y + 0.6, 0)]
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { if (i === 4 && j === 1) continue; const [x, y] = [-11.4 + i * 2.8 + (i > 4 ? 0.3 : 0), 2 + j * 2.6]; what[(i * 3 + j * 2) % 5](x, y); sheet(q, x - 0.6, y - 0.36, 1.5, 1.2, 0.3, PAPER); f.line([x - 0.4, y - 0.2, 1.54], [x + 0.3, y - 0.2, 1.54]) }
  }, -2.2, 136)
  wallIn(-2.2, 136, 27, 4, 11)
  const near = (text: string, a: number, r: number, up: number, high: number, o: Partial<Sign> = {}) => { const [x, z] = spot(a, r); signs.push({ text, high, ink: '#24101c', under: '#ffc23a', at: [x, WELL.ice + up, z], turn: a + Math.PI, ...o }) }
  near('THINGS PEOPLE LEFT, AND FELT BETTER', -2.2, 134.2, 13, 1.3, { under: '#e2f7ff' })
  icy(caseOf, 2.5, 122); wallIn(2.5, 122, 6, 5, 8)
  near('EXHIBIT 1', 2.5, 119.4, 2.1, 1.1, { most: 4.8 }); near('EVIDENCE. DO NOT WARM HANDS', 2.5, 119.4, 0.9, 0.7, { most: 4.8, under: '#f4dfc0' })
  const lift = (q: Solid, g: Solid) => { box(q, -5, 0, -5, 10, 0.6, 10, STEEL); for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) bar(q, [x, 0, z], [x, 12, z], 0.5, BRASS); box(q, -5.4, 12, -5.4, 10.8, 1.4, 10.8, OX); for (let i = 0; i < 6; i++) { for (const x of [-4.7, 4.7]) bar(q, [x, 1 + i * 2, -4.7], [x, 1 + i * 2, 4.7], 0.18, BRASS); bar(q, [-4.7, 1 + i * 2, -4.7], [4.7, 1 + i * 2, -4.7], 0.18, BRASS) } box(g, -2.4, 10.6, 4.9, 4.8, 1, 0.3, HOT, false) }
  icy((q, _, g) => { lift(q, g); bar(q, [0, 13, 0], [0, 1300, 0], 0.7, COAL) }, -1.2, 141); wallIn(-1.2, 141, 11, 10, 13); near('UP. EVENTUALLY', -1.2, 135.4, 14.2, 1.2)
  raise(court, glow, (q, _, g) => { lift(q, g); bar(q, [0, 13, 0], [0, 900, 0], 0.7, COAL) }, -44, 0, 32, Math.PI * 0.8); s.wall(-44, 32, 11, 11, 13, 0, -4)
  signs.push({ text: 'EXPRESS. STAFF, AND THE RESIGNED', high: 1.2, ink: '#24101c', under: '#ffc23a', at: [-40.4, 14.6, 27], turn: Math.PI * 0.8, most: 10 })
  yield
  // the door itself, which is an ordinary one, in a wall that is not
  raise(court, glow, (q, _, g) => { for (const k of [-1, 1]) { box(q, k * 15 - 5, 0, -5, 10, 44, 10, STEEL); horn(q, [[k * 15, 44, 0], [k * 26, 60, 0], [k * 24, 82, 0], [k * 8, 96, 0]], 5, BONE, IRON); orb(g, k * 15, 34, -5.4, 1.6, HOT, 9); s.wall(k * 15, 43, 10, 10, 44, 0, -4) } box(q, -20, 40, -4, 40, 8, 8, IRON) }, 0, 0, 43)
  signs.push({ text: 'THANK YOU FOR DROPPING IN', high: 3, ink: '#ffc23a', at: [0, 44, 38.6], turn: Math.PI, most: 36 })
  yield

  for (const [id, p] of piles) p.build(s.root, { dress: glowing(), shadow: id !== 'hung', far: [500, 2400] })
  yield
  cold.build(s.root, { dress: glowing(1), far: [300, 1500] })
  yield
  glow.build(s.root, { lit: true, strength: 0.5, far: [300, 1600] })
  yield

  // ---------- who is here ----------
  // in four lots, each only there while one is near enough to see over an edge: the rest is behind a cliff
  const lots = [[1240, Infinity], [1000, 1300], [760, 1040], [-1, 790]].map(([from, till], i) => {
    const g = new T.Group()
    s.root.add(g)
    const live = troupe(g, 200, { dress: glowing(0.9), near: [70, 260] })
    return { g, live, from, till, people: crowd(s, live, { seed: 666 + i, many: 12, home: ['demon', 'goblin', 'jaw', 'bones'], homely: 0.4 }) }
  })
  const lotAt = (r: number) => lots[r > 1300 ? 0 : r > 1030 ? 1 : r > 785 ? 2 : 3]
  const sparks = troupe(s.root, 60, { lit: true, near: [100, 400] })
  const seen = troupe(s.root, 80, { dress: glowing(0.9), near: [120, 600] })
  for (const p of line(9.2)) lots[0].people.stand(p.x, p.y, p.z, p.face)
  const sit = (a: number, r: number, face: number, tall?: number) => { const [x, z] = spot(a, r); lotAt(r).people.stand(x, bottom(x, z), z, face, tall) }
  const seats = Array.from({ length: 22 }, (_, i) => ({ a: -0.34 + i * 0.031, i })).filter(({ a }) => onTable(a) && Math.abs(a + 0.06) > 0.02)
  for (const { a, i } of seats) sit(a, i % 2 ? 855 : 833, i % 2 ? a : a + Math.PI, 4.6)
  for (let i = 0; i < 9; i++) sit(0.13 + (((i % 5) - 2) * 5.4) / 706, i < 5 ? 711 : 701, i < 5 ? 0.13 : 0.13 + Math.PI, 4.4)
  for (const [a, r, f] of [[-0.1, 1251, 1], [0.31, 1224, 2], [-0.33, 1241, 3], [0.2, 1210, 0.4]]) sit(a, r, a + f)
  const cutlery = posed(fork)
  const forks = seats.filter(({ i }) => i % 2).map(({ a, i }) => ({ i: lots[2].live.add(cutlery), p: p3(a, 854, feast.y + 3.8), a, k: i }))
  const staff = Array.from({ length: 6 }, (_, i) => posed(clerk(i), clerk(i, 1)))
  /** There along a ring, and back a little further out. */
  const arc = (r: number, from: number, till: number, y: number) => { const n = 14; const go = (l: number, back: boolean) => Array.from({ length: n }, (_, i) => p3(back ? till - ((till - from) * i) / (n - 1) : from + ((till - from) * i) / (n - 1), l, y)); return loop([...go(r, false), ...go(r + 7, true)], 0.4) }
  const beat: [number, ReturnType<typeof arc>, number][] = [[1366, arc(1366, -0.4, 0.45, RINGS[0].y), 14], [1052, arc(1052, -0.1, 0.5, river.y), 7], [915, arc(915, -0.5, -0.03, wind.y), 8], [812, arc(812, 0.1, 0.24, feast.y), 5], [672, arc(672, -0.4, -0.05, iron.y), 12]]
  const clerks = beat.flatMap(([r, w, many], k) => Array.from({ length: many }, (_, i) => ({ live: lotAt(r).live, i: lotAt(r).live.add(staff[(i * 5 + k) % 6]), w, at: ((i + roll() * 0.6) / many) * w.long, v: 4.4 + roll() * 3, big: 0.86 + roll() * 0.4, go: 1 })))
  yield
  // paper that got away
  const page = [PAPER, paint('#ffe3b0')].map((c) => posed((q) => poly(q, [[-0.7, 0, -0.95], [0.7, 0.2, -0.95], [0.7, 0, 0.95], [-0.7, 0.2, 0.95]], c), (q) => poly(q, [[-0.7, 0.3, -0.95], [0.7, -0.1, -0.95], [0.7, 0.3, 0.95], [-0.7, -0.1, 0.95]], c)))
  const pages = Array.from({ length: 70 }, (_, i) => ({ i: lots[2].live.add(page[i % 2]), r: wind.from + 8 + roll() * 110, up: 1 + roll() ** 2 * 46, at: roll(), v: 0.02 + roll() * 0.02 }))
  const vane = posed((q) => { bar(q, [-6, 0, 0], [6, 0, 0], 0.5, IRON); q.add(new T.ConeGeometry(1.4, 3, 4).rotateZ(-Math.PI / 2).translate(7, 0, 0), RED, 30); poly(q, [[-6, 0, 0], [-9, 2.4, 0], [-8, 0, 0], [-9, -2.4, 0]], RED); bar(q, [0, -26, 0], [0, 1, 0], 0.7, STEEL) })
  const vanes = [-0.5, -0.33, -0.08, 0.14, 0.3, 0.52].map((a, k) => ({ i: seen.add(vane), p: p3(a, 1018, wind.y + 26), a, k }))
  const lungs = seen.add(posed(bellows(0.05), bellows(1)))
  const LUNGS = { a: -0.29, r: 1000 }
  block(LUNGS.a - 0.045, LUNGS.r, 124, 36, 60)
  yield
  // the boat by itself, since there is a moment in which nothing else is there
  const [deck, light] = [troupe(s.root, 2, { dress: glowing(0.9), near: [120, 600] }), troupe(s.root, 1, { lit: true, near: [100, 400] })]
  const boat = deck.add(posed((q) => ferry(q, q, q)))
  const lamp = light.add(posed(lantern(0), lantern(1)))
  const hand = deck.add(posed(covering(0), covering(1)))
  const cogs = [[0.225, 742, 26, 14], [0.262, 748, 17, 10], [-0.19, 744, 30, 16], [-0.236, 748, 18, 10]].map(([a, r, w, n], k) => ({ i: seen.add(posed(cog(w, 5, n))), p: p3(a, r, iron.y + w + 34), a, w, k }))
  const ember = sparks.add(posed((q) => { q.add(new T.IcosahedronGeometry(0.8, 0), RED_HOT, 20); q.add(new T.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0.3), HOT, 20) }))
  const [ex, ez] = DOWN.ember.at
  const flash = sparks.add(posed((q) => box(q, -3, 0, -2.2, 6, 0.3, 4.4, COLD, false)))
  yield
  // what it breathes out
  const breath = Array.from({ length: 12 }, (_, i) => ({ i: seen.add(posed((q) => round(q, 0, 0, 0, 1, paint('#6a4450')))), k: i % 2, n: Math.floor(i / 2) }))
  // and when it turns over, the ceiling notices
  const rubble = Array.from({ length: 34 }, () => ({ i: seen.add(posed((q) => q.add(new T.IcosahedronGeometry(1, 0), paint('#3b1c22'), 20))), x: 0, z: 0, y: -9999, v: 0, r: 1 }))
  let shaken = 0
  yield

  // how far the story is: whose number it is, what stands on the shelf, and whether somebody has just been very loud
  let been84 = -1
  let mine: { is: string; root: T.Object3D } | null = null
  const told = () => {
    const now = past(story(), 'downstairs') ? 2 : (story().at.downstairs?.[4] ?? 0) > 0 ? 1 : 0
    if (now === 2 && (been84 === 0 || been84 === 1)) disturb()
    been84 = now
    served.forEach((g, i) => (g.visible = +(now > 0) === i))
    const { left } = story()
    if (left === (mine?.is ?? '')) return
    mine?.root.removeFromParent()
    const root = relic(left as Leaving)
    const [x, z] = spot(-2.2, 136)
    const at = new T.Group().add(root)
    at.position.set(x, WELL.ice + 4.6, z)
    at.rotation.y = -2.2 + Math.PI
    const card = board(leftName(left as Leaving), 0.5, '#24101c', '#ffc23a')
    const wide = new T.Box3().setFromObject(card).getSize(new T.Vector3()).x
    if (wide > 2.7) card.scale.setScalar(2.7 / wide)
    card.position.set(-0.2, -0.24, 1.64)
    at.add(card)
    s.root.add(at)
    mine = { is: left, root: at }
  }
  told()
  s.turns.push(told)
  yield

  // the boat: how far over it is, which way it goes, whether somebody is in it, and at which end of it Morrow stands: -1 is the one on this side
  const cross = { u: 0, way: 0, aboard: false, end: -1, turn: Math.PI }
  const pad = { x: 0, z: 0, w: 10, d: 16, turn: 0, y: -9999 }
  s.floors.push(pad)
  /** The first time over plays by itself. Whoever has seen it needs none of what it is made of. */
  const night = unseen('crossing') ? nightfall(s, () => stays) : null
  let stays: T.Object3D[] = []
  let hot = 0
  /** The first crossing as it is right now, for whoever draws the dark. */
  let seenAt: { film: number; way: Way; lamp: Corner; who: Corner } | null = null
  s.turns.push((dt, t) => {
    const e = eyes()
    const feet = typeof e.y === 'number' ? e.y - 5.4 : bottom(s.me.x, s.me.z)
    const [a, r] = polar(s.me.x, s.me.z)
    const here = ringAt(s.me.x, s.me.z, feet)
    const stir = CLOCK.stir.value
    /** How far the first crossing is, if it is on. */
    const film = timeOf('crossing')
    // the wind comes in one long push after the other, and always from the same side
    const gust = Math.max(0, Math.sin(t * 0.62) + 0.35 * Math.sin(t * 1.7)) ** 1.5
    shove.x = shove.z = 0
    if (here === 'wind' && Math.abs(a) < REACH && feet < wind.y + 20) { const lee = shelters.some((o) => Math.hypot(o.x - s.me.x, o.z - s.me.z) < 7); const v = (lee ? 0.6 : 11.5) * gust * Math.min(dt, 0.05); shove.x += Math.cos(a) * v; shove.z -= Math.sin(a) * v }
    if (stir > 0.25) { const k = (stir - 0.25) * 0.5; shove.x += (Math.random() - 0.5) * k; shove.z += (Math.random() - 0.5) * k }
    // the lava is loudest at an edge, and nobody hears it in the ice
    const deep = r < WELL.rim && feet < WELL.y - 12 ? 1 : 0
    if (film !== null) { const d = dark(film); sound.depth({ lava: 0.6 * (1 - d * 0.9), wind: 0, cold: d * 0.35, breath: asleep(t) * (0.3 + 0.7 * d) * breathes(film), stir: opens(film) }) }
    else sound.depth({ lava: (1 - deep) * Math.max(0.15, Math.min(1, 1 - (feet - LAVA) / 480)), wind: here === 'wind' ? Math.min(1, gust) : 0, cold: deep, breath: asleep(t) * Math.max(0.12, 1 - r / 1500), stir: Math.min(1, stir) })
    // nobody stays in there for long: they float, and somebody has a hook
    hot = Math.max(0, hot - dt)
    if (!hot && r > WELL.rim && feet < LAVA + 4) { hot = 2; const p = ashore(s.me.x, s.me.z); to(p[0], p[1], polar(...p)[0]); sound.thump(9); say(pick(['Somebody fishes you out with a very long fork. “Not cooked,” they say, and put you back', 'You were in there for a second. It says so on the form you are handed', 'The lava spits you out. It has standards'])) }
    if (!hot && !cross.aboard && r > RIVER.from && r < RIVER.to && Math.abs(a) < FALLS.from && feet < RIVER.y - 2) { hot = 2; const p = ashore(s.me.x, s.me.z); to(p[0], p[1], a); sound.thump(3); say('Morrow has you out with the boat hook. “That will be exact change”') }
    for (const c of clerks) {
      const o = c.w.at(c.at)
      const [ox, oz] = [s.me.x - o.x, s.me.z - o.z]
      const wait = Math.hypot(ox, oz) < 4.6 && -ox * Math.sin(o.yaw) - oz * Math.cos(o.yaw) > 0
      c.go += ((wait ? 0 : 1) - c.go) * Math.min(1, dt * 6)
      c.at += c.v * c.go * dt
      c.live.set(c.i, o.x, bottom(o.x, o.z) + Math.abs(Math.cos(c.at * 1.1)) * 0.14 * c.go, o.z, o.yaw, c.big, 0.5 + 0.5 * Math.sin(c.at * 1.1) * c.go)
    }
    for (const p of pages) { const u = (p.at + t * p.v) % 1; const [x, z] = spot(-REACH + u * REACH * 2, p.r + Math.sin(t * 0.7 + p.i) * 6); lots[2].live.set(p.i, x, wind.y + p.up + Math.sin(t * 1.3 + p.i) * 2, z, t * 1.3 + p.i, Math.min(1, u * 14, (1 - u) * 14), 0.5 + 0.5 * Math.sin(t * 5 + p.i), Math.sin(t * 2.1 + p.i) * 0.9) }
    for (const v of vanes) seen.set(v.i, ...v.p, v.a + Math.sin(t * 1.9 + v.k) * 0.12 * (1.3 - Math.min(1, gust)))
    seen.set(lungs, ...p3(LUNGS.a, LUNGS.r, wind.y), LUNGS.a - Math.PI / 2, 1, 0.5 - 0.5 * Math.cos(t * 0.62 + 0.4))
    for (const f of forks) lots[2].live.set(f.i, ...f.p, f.a, 1, 0, 0.1 + 0.12 * Math.sin(t * 0.9 + f.k))
    for (const c of cogs) seen.set(c.i, ...c.p, c.a, 1, 0, 0, (c.k % 2 ? -1 : 1) * t * (5 / c.w))
    sparks.set(ember, ex, WELL.ice + 5 + Math.sin(t * 1.4) * 0.16, ez, t * 0.4, been84 === 2 ? 0 : 1.1 + 0.12 * Math.sin(t * 3.1))
    sparks.set(flash, 62, COURT_Y + 4.75, -224, -0.3, (t * 0.45) % 1 < 0.16 ? 1 : 0)
    for (const b of breath) { const u = (t / 9 + 0.56 - b.n * 0.03) % 1; const [x, y, z] = nose[b.k]; seen.set(b.i, x + (b.k ? 1 : -1) * u * 60, y - 10 + u * 70, z + u * 330, 0, u < 0.6 ? 13 * Math.sin((u / 0.6) * Math.PI) * (1 + u * 2.4) : 0) }
    // the boat goes over when somebody has paid
    if (cross.way && film === null) { cross.u += (cross.way * dt) / 7; if (cross.u <= 0 || cross.u >= 1) { const over = cross.u >= 1; const on = cross.aboard; Object.assign(cross, { u: +over, way: 0, aboard: false }); pad.y = -9999; if (on) { const p = spot(RIVER.ferry.a, over ? LANDS.far : LANDS.near); to(p[0], p[1], RIVER.ferry.a + (over ? 0 : Math.PI)); say('Morrow: “Mind the gap. It minds you”') } } }
    const way = (cross.way || (cross.end < 0 ? -1 : 1)) as Way
    const far = film === null ? cross.u * cross.u * (3 - 2 * cross.u) : way > 0 ? overAt(film) : 1 - overAt(film)
    const [bx, , bz] = boatAt(far, 1)
    const by = RIVER.y + Math.sin(t * 1.1) * 0.14 * (film === null ? 1 : 1 - dark(film))
    const roll_ = Math.sin(t * 0.8) * 0.025 * (film === null ? 1 : 1 - 0.8 * dark(film))
    const inBoat = (x: number, y: number, z: number): Corner => { const [u, v, w] = turnedBy([-x, y, z], 1); return [bx + u, by + v, bz + w] }
    deck.set(boat, bx, by, bz, RIVER.ferry.a + Math.PI, 1, 0, 0, roll_)
    // Morrow takes the lamp along to whichever end is the front
    const goal = cross.way || (cross.u < 0.5 ? -1 : 1)
    cross.end = film === null ? cross.end + Math.sign(goal - cross.end) * Math.min(Math.abs(goal - cross.end), dt * 1.4) : walks(film) * way
    const [mx, my, mz] = inBoat(2.8, 0.9, cross.end * 6)
    const cover = film === null ? 0 : covers(film)
    Object.assign(morrow, { x: mx, z: mz }); morrow.alien.root.position.set(mx, my, mz)
    const looks = film === null ? yawOf(goal as Way) : yawOf(way) + (film < 0.4 || (film > 15.2 && film < 18.2) ? Math.PI * (way > 0 ? -0.86 : 0.86) : 0)
    if (morrow.talk <= 0 || film !== null) { cross.turn += Math.atan2(Math.sin(looks - cross.turn), Math.cos(looks - cross.turn)) * (1 - Math.exp(-5 * dt)); morrow.alien.root.rotation.y = cross.turn } else cross.turn = morrow.alien.root.rotation.y
    const lampAt = inBoat(0, 10.3 - 3.4 * (1 - cross.end * cross.end), cross.end * 9.5)
    light.set(lamp, ...lampAt, RIVER.ferry.a, 1, cover, 0, Math.sin(t * 1.3) * 0.05 * (1 - cover))
    deck.set(hand, mx, my, mz, Math.atan2(lampAt[0] - mx, lampAt[2] - mz), cover > 0.02 ? 1 : 0, cover)
    deck.moved(); light.moved()
    seenAt = film === null ? null : { film, way, lamp: lampAt, who: [mx, my, mz] }
    if (cross.aboard) { const [sx, , sz] = inBoat(-SEAT[0] * way, 0, SEAT[2] * way); Object.assign(pad, { x: sx, z: sz, y: by + 0.9 }); to(sx, sz, e.yaw) }
    // a stone for every sin, more or less
    if (stir > 0.5 && (shaken -= dt) < 0) { shaken = 0.12; const o = rubble.find((k) => k.y < -900); if (o) { const [b, d] = [Math.random() * TAU, 24 + Math.random() * 150]; Object.assign(o, { x: s.me.x + Math.cos(b) * d, z: s.me.z + Math.sin(b) * d, y: feet + 210, v: 0, r: 1 + Math.random() * 3.6 }) } }
    for (const o of rubble) { if (o.y > -900) { o.v += 32 * dt; o.y -= o.v * dt; if (o.y < bottom(o.x, o.z)) { if (Math.hypot(o.x - s.me.x, o.z - s.me.z) < 60) sound.thump(2); o.y = -9999 } } seen.set(o.i, o.x, o.y, o.z, o.v * 0.1, o.y > -900 ? o.r : 0, 0, o.v * 0.06) }
    sparks.moved(); seen.moved()
    for (const l of lots) { l.g.visible = r > l.from - 150 && r < l.till + 150; l.live.moved() }
  })

  const someone = (name: string, shape: Shape, skin: string, wear: string, a: number, r: number, face: number, lines: string[]) => { const [x, z] = spot(a, r); return s.someone(name, shape, skin, wear, x, z, 0, lines, face) }
  s.someone('Perpetua', 'demon', '#e0564a', '#24101c', dx, dz, 0, ['Name? No, don’t tell me. I have to ask you, and then I have to forget it', 'You are number 84. Everybody is number 84. It saves paper', 'Complaints is straight down. Everything is straight down, if one stays long enough', 'There is a form for screaming. It is quite popular'], DOWN.reception.face).alien.root.position.y += 1.3
  s.someone('Ambrose, number 83', 'candle', '#f4dfc0', '#c4283a', ...DOWN.next.at, 0, ['I am next. I have been next since there was a next', 'I only went out for a moment. Do you think they called me?'], DOWN.next.face)
  s.someone('Winifred, number 85', 'stilt', '#8ab8a8', '#5a3a48', 6, -236, 0, ['You are 84? Then you are who I am waiting for. Take your time', 'I brought a book. I have finished it. I have finished it a lot'], 2.6)
  s.someone('Pip', 'blob', '#ff8a5a', '#fff6e4', 50, -219, 5, ['It is my first day. It has been my first day since spring', 'They let me carry the ink. Not the pen'])
  s.someone('Brannock', 'boulder', '#7a5a68', '#ff5a1a', -78, -216, 0, ['We burn the third copy. It keeps the first two warm', 'People think it is hot down here because of the lava. It is the paperwork. It is always the paperwork'], Math.PI)
  someone('Odile', 'grove', '#8a6a58', '#4f7a5a', 0.145, 1236, 0.17 + 2, ['They said they would call back. Now they pick up, every time, and it is never for them', 'Do not water the trees. They get their hopes up', 'If it rings, it is for you. It is always for you'])
  const morrow = someone('Morrow', 'hood', '#d8b996', '#33202e', RIVER.ferry.a, 1114, Math.PI, ['Exact change. I have been given a fifty once. We do not talk about it', 'It is ink. All of this has to be signed with something', 'There is a way over on foot. Somebody lost a filing cabinet in there. Nine times'])
  someone('Gudrun', 'hulk', '#b8574a', '#5a3a48', -0.2, 965, -0.2 + Math.PI / 2, ['Somebody left a door open, once. Now they all sit in it', 'In. And out. That is the job. The pension is the same', 'Stand behind a wall when it blows. It is why they have walls. It is not why they have three'])
  someone('Ferrante', 'gullet', '#c2574a', '#efdcb4', -0.06, 829, -0.06 + Math.PI, ['The forks are nine feet long. One can feed anybody at this table, except oneself. It took them a century to look up', 'The plates are small. It is about portion control. It is about control', 'Somebody took the last one, and put the empty box back. Now there is always one more. Always'])
  someone('Baldric', 'jaw', '#8a5a7a', '#24101c', 0.158, 706, 0.158 + Math.PI / 2, ['Let us take this offline. We are offline. We have always been offline', 'Any other business? There is always other business', 'You are late. Everybody is late. It is on the agenda'])
  someone('Isidor', 'bones', '#cfeaf2', '#4a6f98', Math.PI, 148.4, Math.PI, ['Shh. We have never closed a complaint. The stamp is loud', 'You see who sleeps up there. You see what it is lying on. Us', 'It has been asleep since the second week. Nobody knows what it is like awake. Nobody wants to file that'])
  yield

  // ---------- what there is to do ----------
  const act = (at: readonly [number, number], r: number, hint: string | (() => string), what: () => void) => s.act(at[0], at[1], r, hint, what)
  act(DOWN.numbers.from, 4, 'E: take a number', () => { sound.tock(1); say(pick(['It says 84', 'You take another one. It says 84', 'This one says 84 as well, but with more feeling', 'It is out of paper. It writes 84 on your hand'])) })
  act([5, dz + 9], 3, 'E: ring the bell', () => { sound.chime(true); say(pick(['“I am right here,” says Perpetua', 'Everybody on the stairs looks up, and then down again', 'It rings somewhere else entirely'])) })
  act([63, -218], 4.6, 'E: copy something', () => { sound.tock(1); say(pick(['It copies your hand. It keeps the copy', 'LOAD BRIMSTONE IN TRAY 2', 'It makes a copy of the copier. There is less room now', 'Paper jam. The jam is older than you'])) })
  for (const k of [-1, 1]) act([k * 126, -256], 6, 'E: open a drawer', () => { sound.tock(2); say(pick(['Everybody who ever said “I’m five minutes away”. By street', 'A drawer full of pens that worked once', 'Your file. It is thick. Somebody has drawn a moustache on it', 'It is another, smaller cabinet', 'Terms on the left. Conditions on the right. Nobody has read either'])) })
  for (const [a, r] of PHONES) act(spot(a, r + 4), 5, 'E: answer the phone', () => { sound.mumble(false); say(pick(['“We have been trying to reach you.” They have not', 'Somebody breathes. Then: “Oh! I did not think anybody would pick up”', 'It is hold music. After a while one gets to like the second part', '“Is this a good time?” It hangs up before you know', 'It is you, from a minute ago, asking who this is'])) })
  const first = (way: Way) => play(crossing(way, {
    coin: () => sound.coin(), pushes: () => sound.thump(5), stops: () => sound.tock(1), stirs: () => sound.thump(12), wakes: () => sound.thump(20), settles: () => sound.thump(9), bumps: () => sound.thump(7),
    lands: () => Object.assign(cross, { u: way > 0 ? 1 : 0, way: 0, end: way }),
  }))
  const fare = (from: number) => () => { if (cross.way) return say('Morrow is on the way'); if (cross.u !== from) { cross.way = from ? 1 : -1; return say('Morrow nods, somewhere over there, and turns the boat around') } const way = from ? -1 : 1; if (first(way)) return void (cross.way = way); Object.assign(cross, { aboard: true, way }); sound.coin(); say(pick(['Morrow counts it. It is exact. Morrow is a little disappointed', 'You pay with a button. Morrow bites it, and nods'])) }
  act(DOWN.ferry.from, 7, 'E: cross on the ferry', fare(0)); act(spot(RIVER.ferry.a, 1062), 7, 'E: cross on the ferry', fare(1))
  act(DOWN.bellows.from, 6, 'E: lend a hand with the bellows', () => { sound.thump(2); say(pick(['You push. Somewhere to the right forty people lose their notes', 'Gudrun: “In. No. In”', 'It takes both arms and most of your opinion about offices'])) })
  act(spot(0.25, 930), 6, 'E: catch a sheet of paper', () => { sound.tock(1); say(pick(['“As per my last email”', 'It is page two of something. Page one was the important one', 'A birthday card, signed by everybody, for nobody', 'It is blank, and marked urgent'])) })
  act(DOWN.feast.from, 5, 'E: try to eat something', () => { s.hurry(20); sound.tock(1); say(pick(['You feed whoever is across from you. They look at you for a long time, and then they feed you. It is very good', 'You miss. It is a nine-foot fork', 'There is one left. You take it. There is one left'])) })
  for (const a of [0.2, -0.24]) act(spot(a, 828), 5, 'E: take a tiny plate', () => { sound.tock(1); say(pick(['It holds one olive, if the olive agrees', 'You go back for seconds. The line for seconds is a century', 'The soup of the day is Tuesday'])) })
  act(DOWN.meeting.from, 6, 'E: sit in for a minute', () => { sound.mumble(false); say(pick(['It was not a minute', 'Somebody shares their screen. There is no screen', 'You are given an action item. It is to have a follow-up', 'Everybody agrees. They do not say with what'])) })
  act(DOWN.ember.from, 5, 'E: look at Exhibit 1', () => say(been84 === 2 ? 'The case is empty. ON LOAN, says the card, and then your name' : pick(['An ember. It has not gone out. It was the very first complaint: somebody was cold', 'It is warm through the glass. The glass has a complaint in about that'])))
  act(DOWN.shelf.from, 5, 'E: look at what people left', () => say(story().left && Math.random() < 0.6 ? pick(['There it is. The card has your name on it, in your own hand', 'You could take it back. Nobody would stop you. You leave it there', 'Somebody has dusted it']) : pick(['A mug: “World’s Okayest Boss”. The card says: it was not true', 'A key. The card says: I don’t live there any more', 'One glove. The card says: the other one is still looking', 'A phone number, never called. The card says: sorry'])))
  let been = false
  act(DOWN.lift.from, 7, 'E: take the lift up', () => { been = true; to(-36, 24, 0.4); sound.chime(true); say('It takes a while. There is music. It is the same song, but slower') })
  act([-38, 24], 5, () => (been ? 'E: take the lift down' : 'The lift only takes those who have been down there. They want you to see the stairs'), () => { if (!been) return say('It asks for a number. It knows about 84'); to(...DOWN.lift.from, -1.2); sound.chime(true); say('It goes down as if it had been dropped. It has been') })
  s.hints.push(() => {
    const [, r] = polar(s.me.x, s.me.z)
    if (r < WELL.floor) return (been = true), 'Everybody whispers here'
    return Math.abs(r - 654) < 14 && Math.abs(s.me.x) < 40 ? 'Somebody large sleeps out there. The bridge used to be somebody as well' : null
  })
  s.portal(DOWN.out.at[0], DOWN.out.at[1], Math.PI, '#e8384f', 'the way back up', (how) => home(how), 0)
  s.acts[s.acts.length - 1].hint = 'E: go home. It is a long way up'
  yield
  large(s, 'downstairs')
  // last of all, since it puts everything else away
  let dusky = false
  s.turns.push(() => { if (seenAt) night?.at(seenAt.film, seenAt.way, seenAt.lamp, seenAt.who); else if (dusky) night?.rest(); dusky = !!seenAt })
  yield
  for (const l of lots) { atDistance({ ...s, folk: s.folk.filter((f) => lotAt(polar(f.x, f.z)[1]) === l) }, l.live); yield* l.live.ready(); l.live.build() }
  yield
  seen.build(); sparks.build()
  const many = s.root.children.length
  yield
  deck.build(); light.build()
  stays = [morrow.alien.root, ...s.root.children.slice(many)]
  yield
  letter(s.root, signs)
}
