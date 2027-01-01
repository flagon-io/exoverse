/**
 * Sitting Line, on Fallow, and the last meeting that has to be: the row of machines, the picnics on their knees, a table out of six trays
 * and nine pieces, and an empty chair. Where everything goes is in rules/places/fallow.ts, what is said in rules/story/assembly.ts, and how it is drawn in
 * machines.ts, flowers.ts and things.ts. What has been done is read off the story, so whoever comes back finds it the way it was left.
 */
import * as T from 'three'
import { against, BEGAN, BOARD_OUT, HARK, LATE_LETTER, NEXT_UP, NOES_OUT, type Pick3, ROWS, SPEECH, TOGETHER, TRAYS, WHISPER } from '@/rules/story/assembly'
import { aroundRow, BOARD_AT, BULK, cartAt, GREETER, HOSTS, hostAt, hush, lent, machineNear, machineX, MANY, middleOf, NEW_AT, OLD, pace, pieceOf, PIECES, ROUTE, ROW, SEATS, wedgeTurn } from '@/rules/places/fallow'
import { COUNT, onThree, TABLE } from '@/rules/places/hall'
import { smallTalk } from '@/rules/lore/talk'
import { PLAIN } from '@/rules/people/looks'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { open as underWay, past, stepOf } from '@/rules/story/story'
import { called } from '@/rules/space/systems'
import { peopleOf } from '@/rules/people/peoples'
import { type Alien, buildAlien, type Shape, stranger as anyone } from '@/scene/people/aliens'
import { folding, kettle, lampOnTable, piece } from '@/game/places/assembly/parts'
import { CARD, tally, wordBoard } from '@/game/places/assembly/wordboard'
import { GUS } from '@/scene/people/cast'
import { hud, note, setHud } from '@/state/game'
import { platter } from '@/game/hands/holding'
import { me as myself } from '@/state/me'
import { buildPerson } from '@/scene/people/person'
import { did, speak, story } from '@/state/story'
import type { Around, Stage } from '@/game/places/towns'
import { atDistance, caught, later, Pile, say, stranger, troupe } from '@/scene/kit/kit'
import { TELLING } from '@/game/places/tellers'
import { evening } from './evening'
import { flowers } from './flowers'
import { bunting, LAP, row } from './machines'
import { card, cart, chair, crate, hub, lunch, map, mark, soup, tray } from './things'

const { sin, cos, PI, min, max, hypot, atan2, floor, abs, exp } = Math
/** The steps of the quest, in their order. */
const [VISIT, BEHALF, HEAR, MOTION, TRAY, LETTER, PUSH, CARDS, SIT, OVER] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const ease = (k: number) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k) }
const toward = (now: number, to: number, by: number) => now + Math.sign(to - now) * min(abs(to - now), by)
const facing = (x: number, z: number, to: readonly number[]) => atan2(-(to[0] - x), -(to[1] - z))
/** How many machines around one have somebody on them who breathes. */
const SEEN = 12
/** How high a tray lies on the ground, and how fast somebody comes over. */
const [LOW, WALK] = [0.42, 5.2]
/** How long the sun takes to go down, once it may. */
const DUSK = 15
type Folk = Stage['folk'][number]
type Host = { f: Folk; t: number; way: Point[]; from: number; down: number; there: boolean }

export function fallow(s: Stage, around: Around) {
  const { sound } = around
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const now = () => { const all = story(); if (past(all, 'chair')) return { i: OVER, now: 0 }; const q = underWay(all).find((o) => o.id === 'chair'); if (!q) return { i: -1, now: 0 }; const a = stepOf(all, q); return { i: a.i, now: a.now } }
  let at = now()
  const add = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, turn = 0) => { o.position.set(x, y, z); o.rotation.y = turn; s.root.add(o); return o }
  const ground = (x: number, z: number) => s.high(x, z)
  const base = ground(0, OLD.z)

  // ---------- the row, and what grows
  let first_ = -1
  const taken = (i: number) => i >= first_ && i < first_ + SEEN
  const line = row(s.root, s.high, taken)
  const field = flowers(s.root, s.high)
  new Pile().put((q) => bunting(q, line.of, line.high)).build(s.root, { far: [220, 700] })
  s.pushes.push(aroundRow)
  s.own.swept = (x, z) => abs(z - ROW - 8) < 60 && abs(x) < machineX(MANY - 1) + 60
  for (let i = HOSTS[4] - 5; i <= HOSTS[5] + 5; i++) { s.walls.push({ x: machineX(i), z: ROW - 0.2, w: 11, d: 12, high: BULK.high, turn: 0 }); s.floors.push({ x: machineX(i), z: ROW + (BULK.lap.from + BULK.lap.to) / 2, w: 9.6, d: BULK.lap.to - BULK.lap.from, turn: 0, y: line.high(i) + LAP }) }
  TELLING.fallow(s, around)

  // ---------- who is on their knees
  const crowd = troupe(s.root, SEEN * 2 + 16, { near: [60, 170] })
  const peoples = ['toad', 'gill', 'moth', 'elf', 'hulk', 'chins', 'lizard', 'hulk', 'moth', 'mycel', 'elf', 'chins'] as const
  for (const [t, i] of HOSTS.entries()) if (peoples[i % SEEN] !== TRAYS[t].who) (peoples as unknown as string[])[i % SEEN] = TRAYS[t].who
  const sitters = Array.from({ length: SEEN * 2 }, (_, n) => {
    const high = 3.6 + ((n * 7) % 5) * 0.42
    const who = peoples[floor(n / 2)]
    const o = { i: 0, low: who === 'mycel' ? 0.05 : high * 0.33 }
    o.i = crowd.add(later(() => { const { alien, scale } = stranger(n * 37 + 11, high, { species: who as Shape, kind: n % 5 === 3 ? 'child' : undefined }); const p = caught(alien, scale, false, undefined, true); alien.dispose(); return p }))
    return o
  })

  // ---------- who has a name
  const roll = dice(4711)
  const names = (who: string, kind: string) => { const job = peopleOf(who as Shape)!.kinds.find((k) => k.id === kind)!.name; return `${called(roll)}, ${job.charAt(0).toLowerCase()}${job.slice(1)}` }
  const somebody = (alien: Alien, who: string, name: string, x: number, z: number, roam: number, lines: string[], face: number): Folk => {
    alien.root.position.set(x, ground(x, z), z); alien.root.rotation.y = face
    s.root.add(alien.root)
    const f: Folk = { alien, who, name, lines, x, z, home: [x, z], roam, to: [x, z], wait: roll() * 6, said: -1, talk: 0, pace: 0 }
    s.folk.push(f)
    return f
  }
  /** Somebody as high as that. */
  const sized = (seed: number, who: string, kind: string, high: number) => { const one = anyone(seed, { species: who as Shape, kind }); const k = high / one.high; one.dispose(); return anyone(seed, { species: who as Shape, kind, size: k }) }
  const HIGH = [6.4, 5.4, 5.6, 3.9, 5.4, 6.2]
  /** How far somebody sinks into what they sit on. The ones with roots stand on it. */
  const sunk = (who: string, high: number) => (who === 'mycel' ? 0.05 : high * 0.33)
  const hosts: Host[] = TRAYS.map(({ who }, t) => { const a = sized(t * 31 + 5, who, t % 2 ? 'elder' : 'adult', HIGH[t]); const [x, z] = hostAt(t); return { f: somebody(a, who, names(who, t % 2 ? 'elder' : 'adult'), x, z, 0, smallTalk(who as Shape, 'fallow', t * 9 + 2), PI), t, way: [], from: 0, down: 0, there: false } })
  // the same people as those that they sit on, only younger. Nobody explains it
  const gardeners = ([[...GREETER, 0], [-46, -58, 9], [66, -52, 11]] as const).map(([x, z, roam], n) => somebody(sized(n * 17 + 3, 'rust', 'adult', 11), 'rust', names('rust', 'adult'), x, z, roam, smallTalk('rust', 'fallow', n * 13 + 1), 0.2))
  const [greeter] = gardeners
  const hark = somebody(buildAlien('lug', '#5fb5ad', '#4a5a78', HARK), 'lug', HARK, ...SEATS.hark, 0, ROWS.again, PI)
  const gus = buildPerson('#fff6e2', GUS, undefined, undefined, { thrifty: true })
  s.root.add(gus.root)
  const g = { x: 0, z: 0, yaw: 0, sits: 1, talks: 0 }

  // ---------- the table, the chair, and what is on them
  const trays = PIECES.map((slot) => { const o = tray(slot); o.root.rotation.order = 'YXZ'; s.root.add(o.root); return { ...o, food: add(lunch()) } })
  const marks = PIECES.map((slot) => { const o = mark(slot); add(o.root, middleOf(slot)[0], base, OLD.z); return o })
  const pieces = Array.from({ length: 9 }, (_, i) => { const o = piece(i); s.root.add(o.root); return o })
  const disc = add(hub(), NEW_AT[0], base + OLD.high, NEW_AT[1])
  const lamp = lampOnTable()
  lamp.body.position.y = lamp.light.position.y = -0.12
  disc.add(lamp.body, lamp.light)
  const pot = add(kettle())
  const meal = add(soup(), OLD.x + 7, base + OLD.high, OLD.z)
  const kitchen = chair()
  add(kitchen.root, SEATS.you[0], base, SEATS.you[1])
  const second = folding('#4a6fb5')
  const next = add(new T.Group().add(second.root), SEATS.next[0], base, SEATS.next[1], 0.12)
  const slip = card()
  s.root.add(slip.root)
  const cloth = map()
  add(cloth.root, OLD.x + 14, base + OLD.high + 0.03, OLD.z)
  const crates = [...SEATS.hosts, SEATS.hark, SEATS.gus].map(([x, z], i) => add(crate(['#d9503f', '#e8b23a', '#4a6fb5', '#5a9a5f', '#b0578f', '#2f8f8c', '#c9542f', '#33507f'][i]), x, ground(x, z), z, facing(x, z, [x, OLD.z]) + (i % 3 - 1) * 0.08))
  const written = wordBoard()
  const easel = add(written.root, BOARD_AT[0], ground(...BOARD_AT), BOARD_AT[1], 0.32)
  const mail = cart()
  s.root.add(mail.root)
  const hands = [platter(myself()?.looks ?? PLAIN), new T.Group().add(platter(myself()?.looks ?? PLAIN))]
  hands[1].scale.x = -1
  s.root.add(...hands)
  s.root.traverse((o) => { if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && o.material instanceof T.MeshLambertMaterial) o.castShadow = o.receiveShadow = true })
  atDistance(s, crowd, 70)
  crowd.build()

  const gets = evening(s.root, [OLD.x + 13, base + 9, OLD.z + 2])

  // ---------- how things are
  let time = 0
  const heard = new Set<number>()
  let laid: number[] = []
  let holds: number | null = null
  /** How a tray gets to where it goes: from there, and since when. */
  const lays = new Map<number, number>()
  let pick: Pick3 = [0, 0, 0]
  let gone = 0
  let given = 0
  let up = 0
  let count: { t: number; pressed: number | null; failed: boolean } | null = null
  let [tries, wrongs] = [0, 0]
  let turned = 0
  let shown = 0
  let [sat, unfolded] = [false, 0]
  let light: number | null = null
  let cheer = 0
  let warned = false
  let fresh = true
  /** Gus has only just been put somewhere. */
  let fresh_ = true
  const settle = () => {
    laid = lent(at.i > TRAY ? 6 : at.i === TRAY ? at.now : 0)
    holds = null; lays.clear(); count = null
    for (const h of hosts) { h.there = at.i > MOTION && laid.includes(h.t); h.way = []; h.down = 0; if (h.there) [h.f.x, h.f.z] = SEATS.hosts[h.t]; else [h.f.x, h.f.z] = line.of(HOSTS[h.t], 3.1, 8) }
    gone = at.i > LETTER ? ROUTE : 0
    given = +(at.i > LETTER); up = +(at.i > PUSH); turned = +(at.i > CARDS); unfolded = +(at.i === OVER)
    if (at.i > MOTION) pick = [2, 2, 2]
    light = at.i === OVER ? 60 : null
    sat = false
  }
  const seat = () => { sat = true; around.to(SEATS.you[0], SEATS.you[1] - 0.1, 0); s.own.low = 1.75 }
  const rise = () => { sat = false; s.own.low = 0 }
  /** What Hark has to say, and what they then say only to you. */
  const hears = () => {
    if (now().i !== SIT || hud().talk) return
    hark.talk = 30
    speak(HARK, SPEECH, () => { hark.talk = 8; speak(HARK, WHISPER, () => {
      if (now().i !== SIT) return
      did('chair:sit'); light = -2.5; sound.chime(true)
      s.later(14, () => note(ROWS.late, 'space')); s.later(24, () => note(ROWS.more, 'space'))
    }) })
  }
  /** Which piece's mark one looks at, with a tray in one's hands. */
  const aimed = () => { const e = around.eyes(); const [x, z] = [e.x - sin(e.yaw) * 5, e.z - cos(e.yaw) * 5]; let best = -1; let near = 9; for (let t = 0; t < 6; t++) { if (laid.includes(t)) continue; const m = middleOf(PIECES[t]); const d = hypot(m[0] - x, (m[1] - z) * 0.4); if (d < near) [best, near] = [t, d] } return best }
  /** Which card of the board. */
  const cardAt = () => { const e = around.eyes(); const r = easel.rotation.y; const [dx, dz] = [e.x - BOARD_AT[0], e.z - BOARD_AT[1]]; const [u, v] = [cos(r) * dx - sin(r) * dz, sin(r) * dx + cos(r) * dz]; const [a, b] = [-sin(e.yaw), -cos(e.yaw)]; const [du, dv] = [cos(r) * a - sin(r) * b, sin(r) * a + cos(r) * b]; if (dv > -0.2 || v < 1) return -1; return max(0, min(2, Math.round((u - (du / dv) * v) / CARD) + 1)) }

  // ---------- what one can do
  const mine: Stage['acts'] = []
  const put = (x: number, z: number, r: number, hint: string, what: () => void) => { const a = { x, z, r, hint, do: what }; mine.push(a); s.acts.push(a) }
  const offers = (m: { x: number; z: number }) => {
    const w = around.eyes().yaw ?? 0
    /** Right in front of one's nose, so that it comes before whoever sits behind it. And behind one, so that whoever is looked at comes first. */
    const nose = (by = 2.4): Point => [m.x - sin(w) * by, m.z - cos(w) * by]
    /** The chair is what one looks at, or stands next to. */
    const [ex, ez] = [SEATS.you[0] - m.x, SEATS.you[1] - m.z]
    const chairs = hypot(ex, ez) < 7 && (hypot(ex, ez) < 2.2 || (-sin(w) * ex - cos(w) * ez) / hypot(ex, ez) > 0.86)
    for (const a of mine) s.acts.splice(s.acts.indexOf(a), 1)
    mine.length = 0
    greeter.sells = at.i === BEHALF ? { hint: 'E: show them the paper', do: () => { sound.mumble(false); speak(greeter.name, ROWS.greeter, () => speak('You', [ROWS.you], () => { greeter.talk = 2.4; speak(greeter.name, [ROWS.ours], () => now().i === BEHALF && did('chair:behalf')) })) } } : undefined
    hark.lines = at.i === OVER ? ROWS.next : ROWS.again
    greeter.roam = at.i > BEHALF ? 7 : 0
    greeter.home = at.i > BEHALF ? [25, -50] : [...GREETER]
    for (const h of hosts) h.f.sells = holds !== null || h.there || h.way.length ? undefined
      : at.i === HEAR ? { hint: heard.has(h.t) ? 'E: ask them again' : 'E: ask who began the war', do: () => { sound.mumble(false); const anew = !heard.has(h.t); heard.add(h.t); speak(h.f.name, BEGAN[TRAYS[h.t].who], () => anew && now().i === HEAR && did('chair:hear')) } }
      : at.i === MOTION ? { hint: 'E: ask about the tray', do: () => { sound.mumble(false); speak(h.f.name, [TRAYS[h.t].say]) } }
      : at.i === TRAY ? { hint: 'E: borrow the tray', do: () => { holds = h.t; sound.thump(1); say(ROWS.lend) } } : undefined
    if (at.i < PUSH) put(...SEATS.you, 5, 'E: look at the chair', () => say(ROWS.before))
    if (at.i === MOTION) { const c = cardAt(); if (c >= 0) put(...BOARD_AT, 13, tally(NOES_OUT, pick, 6), () => {
      pick = pick.map((v, i) => (i === c ? (v + 1) % 3 : v)) as Pick3
      sound.tock(0.6)
      const no = against(NOES_OUT, pick)
      if (!no.length) { cheer = 5; sound.chime(true); return did('chair:motion') }
      const n = no.find((o) => o.gap === c) ?? no[0]
      const h = hosts.find((o) => TRAYS[o.t].who === n.who)
      if (h) h.f.talk = 3
      note(`${h?.f.name.split(',')[0] ?? 'Somebody'}: “${n.say}”`, 'space')
    }) }
    if (at.i === TRAY && holds !== null) { const t = aimed(); if (t >= 0) { const [x, z] = middleOf(PIECES[t]); put(x, z, 11, 'E: lay it down here', () => {
      if (t !== holds) { sound.tock(1); return say(ROWS.wrong[wrongs++ % ROWS.wrong.length]) }
      const h = hosts[holds]
      lays.set(holds, 0); laid.push(holds); holds = null; sound.thump(2)
      h.way = path(h); h.from = h.f.z
      did('chair:tray')
    }) } }
    if (at.i === LETTER && gone >= ROUTE && !given) { const [x, z] = [g.x, g.z]; put(x, z, 9, 'E: sign for it', () => { g.talks = 4; sound.serve('scribble'); speak(LATE_LETTER.from, LATE_LETTER.text, () => { if (now().i !== LETTER) return; did('chair:letter'); s.later(5, () => note(ROWS.off, 'space')) }) }) }
    if (at.i === PUSH && given >= 1 && !count?.failed && hypot(m.x + 1, m.z - OLD.z) < 24) put(...nose(), 30, count ? `${COUNT[min(2, floor(count.t))]}. E: push, on three` : 'E: take a leg, and count to three', () => { if (count) count.pressed ??= count.t; else { count = { t: 0, pressed: null, failed: false }; tries++; note(COUNT[0], 'space'); sound.tock(1) } })
    if (at.i === CARDS && !shown && chairs) put(...nose(), 30, 'E: turn the card over', () => { shown = 0.001; sound.serve('rustle') })
    if (at.i === SIT && !sat && chairs) put(...nose(), 30, 'E: sit down', () => { seat(); note(ROWS.sit, 'space'); s.later(2.2, () => sat && hears()) })
    if (at.i === SIT && sat) put(...nose(), 30, 'E: listen to Hark', hears)
    if (at.i === OVER) { if (sat) put(...nose(-2.4), 4, 'E: get up', () => { rise(); around.to(SEATS.you[0] - 0.4, SEATS.you[1] + 2.6, 0) }); else put(...SEATS.you, 3.4, 'E: sit down', seat) }
  }
  /** Down from the knee, along the row, and around the table to one's place. */
  const path = (h: Host): Point[] => {
    const [x] = hostAt(h.t)
    const side = x < 0 ? -1 : 1
    const [u, v] = SEATS.hosts[h.t]
    const rim: Point[] = v < OLD.z ? [[side * 24, OLD.z + 6], [side * 22, v]] : v === OLD.z ? [[-23, OLD.z + 5]] : [[side * 22, OLD.z + 9]]
    return [[x, ROW + BULK.front + 2.4], [side * 26, ROW + BULK.front + 1], ...rim, [u, v]]
  }
  s.own.marks = () => {
    const to = (p: readonly number[], name: string) => [{ at: [p[0], p[1]] as Point, name }]
    if (at.i === BEHALF) return to(GREETER, 'A gardener')
    if (at.i === HEAR) return hosts.filter((h) => !heard.has(h.t)).slice(0, 3).flatMap((h) => to([h.f.x, h.f.z + 12], 'A picnic'))
    if (at.i === MOTION) return to(BOARD_AT, 'The board')
    if (at.i === TRAY) return holds !== null ? to([0, OLD.z], 'The gap') : hosts.filter((h) => !laid.includes(h.t)).slice(0, 2).flatMap((h) => to([h.f.x, h.f.z + 12], 'A tray'))
    if (at.i === LETTER) return to([mail.root.position.x, mail.root.position.z], 'The mail')
    return at.i === PUSH || at.i === CARDS || at.i === SIT ? to(SEATS.you, 'The empty chair') : []
  }
  s.own.over = () => { rise(); setHud({ reading: false }); gus.dispose(); written.dispose(); kitchen.dispose(); slip.dispose(); cloth.dispose(); line.dispose(); field.dispose() }

  /** Where the edge that one holds is, from the middle of a tray: it is crooked, and each hand is somewhere else on it. */
  const brink = (t: number, x: number) => { const [mx] = middleOf(PIECES[t]); return min(...pieceOf(PIECES[t]).filter((p) => abs(p[1] - OLD.z - x) < 0.25).map((p) => p[0])) - mx }
  const grip = new T.Vector3()
  s.turns.push((dt) => {
    time += dt
    const e = around.eyes()
    const m = { x: s.me.x, z: s.me.z }
    const w = e.yaw ?? 0
    const feet = (typeof e.y === 'number' ? e.y : 5.4) - 5.4 + (s.own.low ?? 0)
    const was = at.i
    at = now()
    if (fresh || at.i < was || at.i > was + 1) { settle(); fresh = false }
    if (at.i === VISIT && m.z < -46) did('visit:fallow')
    if (sat && hypot(m.x - SEATS.you[0], m.z - SEATS.you[1]) > 1.6) rise()

    // ---------- the row
    const near = machineNear(m.x)
    first_ = max(0, min(MANY - SEEN, near - SEEN / 2))
    if (light !== null) light += dt
    gets(light === null ? 0 : ease((light + 2.5) / DUSK), m.x, m.z)
    line.tick(m.x, m.z, light === null ? null : light)
    field.tick(m.x, m.z, calm ? 0 : dt)

    // ---------- the mail comes down the row, and it gets quiet
    const coming = at.i === LETTER && !given
    if (coming && gone < ROUTE) {
      const c = cartAt(gone + 9)
      const waits = hypot(c.x - m.x, c.z - m.z) < 6 || (gone < 1 && m.z > -20)
      const by = waits ? 0 : pace(gone) * dt
      if (!waits && !warned) { warned = true; note(ROWS.cart, 'space') }
      gone = min(ROUTE, gone + by); mail.roll(by)
      if (gone >= ROUTE) sound.serve('rustle')
    }
    const c = cartAt(gone)
    mail.root.visible = gus.root.visible = at.i >= LETTER
    mail.root.position.set(c.x, ground(c.x, c.z) + (calm || gone >= ROUTE ? 0 : 0.03 * sin(gone * 1.7)), c.z); mail.root.rotation.y = c.yaw
    const still_ = coming ? (gone < ROUTE ? hush(gone) : 0.05) : at.i === PUSH && count ? 0.1 : 1
    cheer = max(0, cheer - dt)
    const off = hypot(max(0, abs(m.x) - 900), m.z - ROW)
    if (off < 220) sound.crowd(0.3 * still_ * (1 - off / 220) + 0.02, cheer > 0 ? 0.7 : 0)

    // ---------- on the knees
    for (let i = first_; i < first_ + SEEN; i++) for (const k of [0, 1]) {
      const o = sitters[(i % SEEN) * 2 + k]
      const own = HOSTS.indexOf(i)
      const [x, z] = line.of(i, k ? 3.1 : -3.1, 8)
      const tilt = coming && gone < ROUTE ? max(-1.1, min(1.1, atan2(c.x - x, 40))) : (k ? -0.35 : 0.35) + (calm ? 0 : 0.12 * sin(time * 0.5 + o.i))
      const sways = still_ < 0.3 || calm ? 0.2 : 0.5 + 0.5 * sin(time * (1.5 + (o.i % 5) * 0.2) + o.i)
      crowd.set(o.i, x, line.high(i) + LAP + 0.1 - o.low, z, PI + line.turn(i) + tilt, own >= 0 && k ? 0 : 1, sways)
    }
    crowd.moved()

    // ---------- the six, on their way or at their place
    for (const h of hosts) {
      const o = h.f.alien.root
      const goal = h.way[0]
      if (goal) {
        const [dx, dz] = [goal[0] - h.f.x, goal[1] - h.f.z]
        const far = hypot(dx, dz)
        const go = min(far, WALK * dt)
        if (far > 0.01) { h.f.x += (dx / far) * go; h.f.z += (dz / far) * go }
        o.rotation.y += atan2(sin(atan2(-dx, -dz) - o.rotation.y), cos(atan2(-dx, -dz) - o.rotation.y)) * (1 - exp(-7 * dt))
        h.f.pace = WALK
        if (far - go < 0.05) { h.way.shift(); if (!h.way.length) h.there = true }
      } else {
        const to = h.there ? facing(h.f.x, h.f.z, [min(4, max(-8, h.f.x)), OLD.z]) : coming && gone < ROUTE ? facing(h.f.x, h.f.z, [c.x, c.z]) : PI
        o.rotation.y += atan2(sin(to - o.rotation.y), cos(to - o.rotation.y)) * (1 - exp(-4 * dt))
      }
      const lap = line.high(HOSTS[h.t]) + LAP + 0.1 - sunk(TRAYS[h.t].who, HIGH[h.t])
      const sits = h.there && at.i >= CARDS ? 1.76 - sunk(TRAYS[h.t].who, HIGH[h.t]) : 0
      // it gets up, and climbs down over the shin of whoever it sat on
      const k = h.there ? 1 : h.way.length > 4 || (h.way.length && h.f.z < ROW + BULK.front + 2 && abs(h.f.x) > 32) ? ease((h.f.z - h.from) / (ROW + BULK.front + 2.4 - h.from)) : h.way.length ? 1 : 0
      h.down = toward(h.down, sits, dt * 1.5)
      o.position.set(h.f.x, lap + (ground(h.f.x, h.f.z) - lap) * k + sin(k * PI) * 1.2 + (h.there ? h.down : 0), h.f.z)
    }
    const away = at.i < 0
    hark.x = SEATS.hark[0]; hark.z = SEATS.hark[1] + (away ? 9000 : 0)
    hark.alien.root.position.set(hark.x, away ? -900 : base + (at.i >= CARDS ? 1.76 - hark.alien.high * 0.33 : 0), away ? 9000 : hark.z - (at.i >= CARDS ? 0 : 1.6))
    crates[6].visible = !away; crates[7].visible = at.i > LETTER

    // ---------- Gus: at the wheel, next to his cart, and then at the table
    if (at.i >= LETTER) {
      const arrived = gone >= ROUTE
      const to: Point = at.i > PUSH ? SEATS.gus : arrived ? (at.i > LETTER ? [SEATS.gus[0] + 0.4, SEATS.gus[1]] : [c.x + 1.2, c.z + 4.6]) : [c.x - sin(c.yaw) * 1.4, c.z - cos(c.yaw) * 1.4]
      let go = 0
      if (!arrived) { [g.x, g.z, g.yaw, g.sits] = [to[0], to[1], c.yaw, 1] } else {
        // around the front of the table, never over it
        const aim: Point = at.i > LETTER && g.x < NEW_AT[0] + 3 && g.z < -84 + 40 ? [NEW_AT[0] + 7, -82] : to
        const [dx, dz] = [aim[0] - g.x, aim[1] - g.z]
        const far = hypot(dx, dz)
        if (far > 0.15) { go = min(6, 1.5 + far * 2); const k = min(far, go * dt) / far; g.x += dx * k; g.z += dz * k }
        const yaw = go ? atan2(-dx, -dz) : at.i > LETTER ? facing(g.x, g.z, NEW_AT) : facing(g.x, g.z, [m.x, m.z])
        g.yaw += atan2(sin(yaw - g.yaw), cos(yaw - g.yaw)) * (1 - exp(-7 * dt))
        g.sits = toward(g.sits, +(at.i > PUSH && !go), dt * 2)
      }
      if (fresh_) { [g.x, g.z] = to; fresh_ = false }
      g.talks = max(0, g.talks - dt)
      const high = arrived ? 1.76 : 2.7
      gus.root.position.set(g.x, ground(g.x, g.z) + ease(g.sits) * (high - 2.12 * 5.9 / 5.8), g.z); gus.root.rotation.y = g.yaw
      gus.stride(dt, go, true)
      if (g.sits > 0.4) gus.sit()
      gus.talk(g.talks > 0)
      for (const i of [0, 1] as const) gus.hand(i, !arrived ? grip.set(i ? 0.42 : -0.42, 3.05, -1.5) : null)
    } else fresh_ = at.i !== LETTER - 1

    // ---------- one, two, three
    if (count) {
      const b = count.t
      count.t += dt
      const told = min(2, floor(count.t))
      if (!count.failed && told !== min(2, floor(b))) note(COUNT[told], 'space'), sound.tock(1)
      const late = count.pressed === null ? null : count.pressed - 2
      // the first time somebody goes early here as well
      if (!count.failed && (late === null ? count.t > 2 + TOGETHER / 2 + 0.1 : !onThree(late, TOGETHER))) { count.failed = true; count.t = max(count.t, 2); note(ROWS.early[(tries - 1) % ROWS.early.length], 'space') }
      const good = late !== null && !count.failed && count.t > 2
      if (good) up = toward(up, 1, dt / 1.7)
      else if (count.failed) up = count.t < 3 ? toward(up, 0.32, dt * 0.6) : toward(up, 0, dt * 0.5)
      if (good && up === 1) { count = null; cheer = 6; sound.thump(6); sound.chime(true); did('chair:push') } else if (count?.failed && count.t > 3.2 && up === 0) count = null
    }
    const k = ease(up)
    // all of it goes up at once, and no corner of it quite as fast as the others
    const rise_ = (i: number) => (count?.failed ? 0.12 * sin(time * 9 + i) * up : 0)
    const top = base + LOW + (OLD.high - LOW) * k

    // ---------- the trays
    trays.forEach((o, t) => {
      const slot = PIECES[t]
      const [mx, mz] = middleOf(slot)
      const since = lays.get(t)
      const h = HOSTS[t]
      const flies = new T.Vector3(m.x - sin(w) * 3.5, feet + 3.3 + (calm ? 0 : 0.03 * sin(time * 5)), m.z - cos(w) * 3.5)
      o.food.visible = !laid.includes(t) && holds !== t
      if (laid.includes(t)) {
        const j = since === undefined || calm ? 1 : ease(since / 0.8)
        if (since !== undefined) { lays.set(t, since + dt); if (since > 0.8) lays.delete(t) }
        o.root.position.set(mx, top + rise_(slot), mz)
        if (j < 1) o.root.position.lerp(flies, 1 - j), (o.root.rotation.y = (w + PI / 2) * (1 - j))
        else o.root.rotation.set(0, 0, count?.failed ? 0.03 * sin(time * 8 + slot) * up : 0)
      } else if (holds === t) { o.root.position.copy(flies); o.root.rotation.set(0, w + PI / 2, 0.06) } else {
        const [x, z] = line.of(h, 0, 9.8)
        o.root.position.set(x, line.high(h) + LAP + 0.42, z); o.root.rotation.set(0, PI / 2 + line.turn(h), 0)
        o.food.position.copy(o.root.position); o.food.rotation.copy(o.root.rotation)
      }
      o.legs(laid.includes(t) ? ease((up - 0.3) / 0.7) : 0)
    })
    const over = at.i === TRAY && holds !== null ? aimed() : -1
    marks.forEach((o, t) => { o.root.visible = at.i >= MOTION && at.i <= TRAY && !laid.includes(t); o.pick(t === over) })

    // ---------- the nine pieces come off the cart
    if (at.i > LETTER) given = calm ? 1 : min(1, given + dt / 4)
    pieces.forEach((o, i) => {
      o.root.visible = at.i >= LETTER
      const j = ease(given * 4 - i * 0.33)
      const turn = wedgeTurn(i)
      const b = Math.PI + c.yaw
      const load = new T.Vector3(c.x + sin(b) * (1.4 - 2.6), mail.root.position.y + 1.5 + i * 0.27, c.z + cos(b) * (1.4 - 2.6))
      o.root.position.set(NEW_AT[0], top - 0.12 + rise_(i), NEW_AT[1])
      if (j < 1) o.root.position.lerp(load, 1 - j).setY(o.root.position.y + sin(j * PI) * 3)
      o.root.rotation.set(0, b + atan2(sin(turn - b), cos(turn - b)) * j, 0)
      o.leg(ease((up - 0.3) / 0.7))
    })
    disc.visible = up > 0.98
    pot.visible = at.i >= LETTER
    if (up > 0.98) pot.position.set(NEW_AT[0] + 1.9, base + OLD.high + 0.02, NEW_AT[1] - 1.5); else { const b = PI + c.yaw; pot.position.set(c.x + sin(b) * 4.1 - cos(b) * 1.1, mail.root.position.y + 1.32, c.z + cos(b) * 4.1 + sin(b) * 1.1) }
    meal.visible = at.i > PUSH
    lamp.light.visible = light !== null && light > 0

    // ---------- the chair, its card, and who comes next
    if (shown) { const b = shown; shown += dt; turned = calm ? 1 : min(1, shown / 0.7); if (b < 1.4 && shown >= 1.4 && at.i === CARDS) did('chair:card'), sound.chime(false); if (shown > 9) shown = 0 }
    const [cx, cz] = SEATS.you
    if (shown && shown < 9) {
      // one holds it up, and it goes back to the table by itself
      const j = calm ? 1 : ease(shown / 0.7) * (1 - ease((shown - 8) / 1))
      // a little above the middle, so that what is said about it stays below the two names
      const UP = 0.22
      const tilt = max(-0.7, min(0.5, e.pitch ?? 0))
      // a phone held upright is narrower than the card
      slip.root.scale.setScalar(1 - j * (1 - min(1, (innerWidth / innerHeight) * 1.6)))
      const p = shown > 4 ? [cx + 1.5, base + OLD.high + 0.04, OLD.z + 2.4] : [cx, base + 2.1, cz]
      slip.root.position.set(p[0], p[1], p[2]).lerp(new T.Vector3(e.x - sin(w) * (cos(tilt) * 1.95 - sin(tilt) * UP), e.y + sin(tilt) * 1.95 + cos(tilt) * UP, e.z - cos(w) * (cos(tilt) * 1.95 - sin(tilt) * UP)), j)
      slip.root.rotation.set((-PI / 2) * (1 - j) + tilt * j, w * j + (calm ? 0 : PI * (1 - turned)), 0, 'YXZ')
    } else if (turned) { slip.root.scale.setScalar(1); slip.root.position.set(cx + 1.5, base + OLD.high + 0.04, OLD.z + 2.4); slip.root.rotation.set(-PI / 2, 0, 0.12) } else { slip.root.position.set(cx, base + 2.09, cz); slip.root.rotation.set(PI / 2, 0, 0.1) }
    const { seat: name } = story()
    kitchen.write(at.i === OVER && name === 'map' ? 'EARTH' : '')
    cloth.root.visible = at.i === OVER && name === 'map'
    // the last thing that happens: somebody puts another one next to it
    if (at.i === OVER && unfolded < 1 && light !== null && light > -0.6) { const b = unfolded; unfolded = calm ? 1 : min(1, unfolded + dt * 0.8); if (b < 1 && unfolded === 1) sound.thump(1) }
    next.visible = at.i === OVER; second.open(unfolded)
    if (light !== null && light > 0 && light < 16 && floor(light * 3) !== floor((light - dt) * 3)) sound.tock(0.25 / (1 + light * 0.3))

    easel.visible = at.i === MOTION || at.i === OVER
    setHud({ reading: (at.i === MOTION && cardAt() >= 0 && hypot(m.x - BOARD_AT[0], m.z - BOARD_AT[1]) < 15) || (shown > 0 && shown < 9) })
    // a gardener is eleven feet of iron: they wait until one has gone by
    for (const f of gardeners) if (f.roam && !f.talk && hypot(f.x - m.x, f.z - m.z) < 20) { const [dx, dz] = [f.to[0] - f.x, f.to[1] - f.z]; if (dx * (m.x - f.x) + dz * (m.z - f.z) > 0) f.to = [f.x, f.z] }
    if (at.i === OVER) written.write(NEXT_UP); else written.draw(BOARD_OUT, pick)

    // ---------- what one has in one's hands
    hands.forEach((o, i) => { o.visible = holds !== null; const x = (i ? 1 : -1) * 1.15; const by = holds === null ? 2 : 3.44 + brink(holds, x); o.position.set(m.x - sin(w) * by + cos(w) * x, feet + 3.05 + (calm ? 0 : 0.03 * sin(time * 5)), m.z - cos(w) * by - sin(w) * x); o.rotation.y = w + (i ? -0.8 : 0.8) })
    offers(m)
  })
  // what one can't walk through once it is there: the table, the chairs, the cart
  s.pushes.push((x, z, y, wide) => {
    if (y > base + 3 || abs(x) > 30 || z > -60 || z < -112) return [x, z]
    const box = (u: number, v: number, a: number, b: number): Point | null => { const [dx, dz] = [x - u, z - v]; const [p, q] = [a + wide - abs(dx), b + wide - abs(dz)]; return p > 0 && q > 0 ? (p < q ? [u + Math.sign(dx || 1) * (a + wide), z] : [x, v + Math.sign(dz || 1) * (b + wide)]) : null }
    if (at.i > PUSH) {
      const t = box(OLD.x + 10, OLD.z, 10, OLD.half)
      if (t) return t
      const d = hypot(x - NEW_AT[0], z - NEW_AT[1])
      if (d < TABLE.r + wide) return [NEW_AT[0] + ((x - NEW_AT[0]) / (d || 1)) * (TABLE.r + wide), NEW_AT[1] + ((z - NEW_AT[1]) / (d || 1)) * (TABLE.r + wide)]
    }
    if (at.i >= LETTER && gone >= ROUTE) { const t = box(cartAt(ROUTE).x, cartAt(ROUTE).z, 4.6, 2.4); if (t) return t }
    if (at.i === MOTION) { const t = box(...BOARD_AT, 3, 1); if (t) return t }
    return [x, z]
  })
}
