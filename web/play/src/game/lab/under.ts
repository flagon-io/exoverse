/**
 * The lab, which one gets into through the hatch: a round hall under a ribbed dome, with a landing from which one sees all of it. This puts it together. What stands
 * in it and where is data (rules/lab/labplan.ts, and what somebody changed in the Editor: labstore.ts). The hall itself is in labhall.ts, what moves at the stations in
 * labparts.ts, the big machine under its tarpaulin in labring.ts, and the rooms that come later in labrooms.ts.
 */
import * as T from 'three'
import { beenTo } from '@/rules/story/achievements'
import { parts } from '@/rules/home/furniture'
import { BEHIND, type DoorId, doorOf, floorsAt, GALLERY, HALL, hasDoor, hasSeat, inward, kept, landingOf, NICHE, polar, reachOf, REACH, ROOMS, SEAT, STATIONS, type StationId, stationOf, within } from '@/rules/lab/labplan'
import { placeFunnel, placeGlass } from '@/rules/lab/labstop'
import { FRONT_PARTS, GATE } from '@/rules/lab/labware'
import { markOf, type ShadeId, SHADES } from '@/rules/things/palette'
import { LANDMARKS } from '@/rules/earth/landmarks'
import type { Item } from '@/rules/home/layout'
import { type Moment, seenAs, type Stood, turning } from '@/rules/story/moments'
import { body, SITES, type V3 } from '@/rules/space/planets'
import { arrives, UNDER, wants } from '@/rules/story/story'
import { letGo, setHud } from '@/state/game'
import { BLUE } from './hatchgate'
import { hall, HOME_SKY, ROW, ROW_COUNT, type SkyLook } from './labhall'
import { buildRows, drawParts, rad, seat } from './labkit'
import { buildBeam, buildBench, buildDrawers, buildFinds, buildKettle, buildRobot, buildScreens, buildTank, type Find, near } from './labparts'
import { bared, bowlOf, comesThrough, funnelOf, has, sheet, startMachine } from './labring'
import { startRooms } from './labrooms'
import { startYourGun } from './yourgun'
import { labItems, watchLab } from '@/state/labstore'
import { free, play, timeOf, unseen } from '@/game/moments'
import { deed, story } from '@/state/story'
import { loaded } from '@/state/palette'
import { comesOutOfBlack } from '@/scene/earth/famous/blackdoor'
import { lookOf } from '@/scene/space/surface'
import { type Maker, pick } from '@/game/places/towns'
import { Pile, say } from '@/scene/kit/kit'

export { startFarEnd } from './labring'

/** Which lamps the light in each piece belongs to. */
const WAKES: Record<string, number> = { labgate: ROW.gate, labbench: ROW.bench, labdrawers: ROW.store, labfinds: ROW.finds, labtank: ROW.finds, labscreens: ROW.finds, labkettle: ROW.low }
const ALL_MIXES = (Object.keys(SHADES) as ShadeId[]).map(markOf)
/** What a quest may ask for in here, and where that is. */
const ASKED: [on: string, at: StationId | DoorId][] = [
  ['store', 'store'], ['take', 'store'], ['bench:look', 'bench'], ['gun:take', 'bench'], ['made', 'bench'], ['made:camp', 'bench'], ['made:starter', 'bench'], ['made:burner', 'bench'],
  ...['drained', 'tarp:read', 'tarp', 'still:note', 'still:valve'].map((o): [string, StationId] => [o, 'machine']), ...['ring:left', 'ring:right', 'ring:face', 'ring:dial', 'land:downstairs'].map((o): [string, StationId] => [o, 'ring']),
  ['mother:shelf', 'mother'], ['mother:green', 'mother'], ['grow:sown', 'greenhouse'], ['grow:wet', 'greenhouse'], ['grow:picked', 'greenhouse'],
  ...ALL_MIXES.map((o): [string, DoorId] => [o, 'range']),
  ...BEHIND.map((o): [string, DoorId] => [o, SEAT.id]),
]
const NAMES: Partial<Record<StationId | DoorId, string>> = { store: 'The drawers', bench: 'The workbench', machine: 'The big machine', ring: 'The ring', dock: 'A new door', mother: 'Mother’s room', greenhouse: 'The greenhouse', range: 'The range', seat: SEAT.name }

/** What there is to say about a door that comes by itself. */
const NEWS: Record<DoorId, string> = {
  dock: 'You have a ship to mend, and the wall has heard about it', greenhouse: 'There is a door in that wall, and it smells of wet earth', mother: 'A new door, a small one. Somebody has put a lamp on behind it',
  range: 'Another door. This one is padded on the inside', seat: 'That wall had no door in it yesterday. You needed a seat',
}
const sum = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
/** Paint for what comes from the earth, where every place has the same ground. */
const EARTHLY = [['#c96f4a', '#e8c07a', '#f3e6c8'], ['#5b8f6a', '#c98f5c', '#efe0b8'], ['#4f7fb0', '#d8d2c4', '#f0b24a'], ['#a85d73', '#d9b98c', '#f6ead2'], ['#7d8a80', '#d9503f', '#f3e6c8']] as const
/** One thing from every journey, the oldest first. */
function findsOf(): Find[] {
  return [...beenTo(story())].flatMap((mark): Find[] => {
    const [how, id] = [mark.slice(0, mark.indexOf(':')), mark.slice(mark.indexOf(':') + 1)]
    const n = sum(mark)
    if (how === 'land') {
      const site = SITES.find((o) => o.id === id)
      if (!site || id === UNDER.site) return []
      const { ground, low, light } = lookOf(site.on)
      return [{ id: mark, name: site.name, ground, low, light, kind: (n >>> 6) % 6 }]
    }
    if (how !== 'seen') return []
    const name = LANDMARKS.find((l) => l.id === id)?.name
    const [ground, low, light] = EARTHLY[n % EARTHLY.length]
    return name ? [{ id: mark, name, ground, low, light, kind: 1 + ((n >>> 6) % 5) }] : []
  })
}
/** The sky of the last place one has been to. That of home until then. */
function lastSky(): SkyLook {
  const marks = [...beenTo(story())].filter((m) => m.startsWith('land:') && m !== `land:${UNDER.site}`)
  for (const m of marks.reverse()) { const site = SITES.find((o) => o.id === m.slice(5)); if (site && body(site.on).world) return lookOf(site.on) }
  return HOME_SKY
}

const TANK = ['It waves back, with whatever that is', 'It has looked at you for a while, and has come to a conclusion', 'It draws a small house on the inside of the glass. It is yours']
const BOARD = ['An equation as long as an arm. Under it: = LUNCH', 'Somebody has proved that it can not be done. Under that somebody has written DONE', 'A drawing of a duck, with forces', 'THERE IS CAKE. IT IS IN THE FRIDGE. IT IS NOT A TRICK. T.', 'DON’T TOUCH THE BUTTON. Under it: WHICH BUTTON? Under that: NEVER MIND', 'DON’T GO OUT THERE ALONE. TAKE THIS. An arrow points at an empty nail']
/** The oldest screen of them has been working on something. Whoever keeps asking is there when it is done. */
const THINKS = ['One screen only shows a small wheel that turns. It says that it is nearly there', 'It has been nearly there for seven and a half million years, it says', '42', 'It would like to know what the question was. Nobody has written it down']
const ROBOT = ['It turns around once, so that you see all of it', 'It shows you a corner. It is a very clean corner', 'It sweeps where you have stood. It means nothing by it']

export const under: Maker = function* (s, { go, home, to, eyes, sound, wanted }) {
  const items = labItems()
  const root = s.root
  let asked = 0
  const at = (id: StationId) => stationOf(items, id)
  /** Whether one is about to see it for the first time. Then it is dark, and wakes up. */
  const first = arrives(story()) && unseen('lab-wakes')
  const rows = buildRows(root, ROW_COUNT)
  const doors = ROOMS.filter((r) => hasDoor(story(), r.id))
  const shown = yield* hall(s, rows, doors, lastSky())
  yield

  // ---------- what stands in it ----------
  const still = new Pile()
  for (const i of items) {
    if (i.kind === 'labmachine' || i.kind === 'labtubes' || (i.key === STATIONS.jar && !doors.some((r) => r.id === 'mother'))) continue
    // the fronts of the drawers come out of the wall, so they are drawn with the arm that pulls them
    const all = parts(i.kind, i.w, i.h, i.d, i.look).slice(0, i.kind === 'labdrawers' ? -FRONT_PARTS : undefined)
    still.put(drawParts(all, false, i.kind.startsWith('lab') ? '' : i.kind), i.x, i.y, i.z, rad(-i.turn))
    rows.pile(WAKES[i.kind] ?? ROW.bench).put(drawParts(all, true), i.x, i.y, i.z, rad(-i.turn))
    if (i.kind === 'labgate') for (const k of [-1, 1]) { const [x, z] = [i.x + Math.cos(rad(i.turn)) * k * (i.w / 2 - 0.7), i.z + Math.sin(rad(i.turn)) * k * (i.w / 2 - 0.7)]; s.wall(x, z, 1.4, i.d, i.y + i.h, i.turn) }
    else if (i.h > 0.15) s.wall(i.x, i.z, i.w, i.d, i.y + i.h, i.turn, i.y)
  }
  still.build(root)
  yield
  rows.build()
  const own = (i: Item) => { const g = seat(new T.Group(), i); root.add(g); return g }
  const act = (id: StationId, r: number, hint: string | (() => string), what: () => void) => { const i = at(id); if (!i) return; const [x, z] = reachOf(i, id); s.act(x, z, r, hint, what, i.y) }
  const day = at('bench') ? startYourGun(s, at('bench')!, sound) : null
  const store = at('store') && buildDrawers(own(at('store')!), at('store')!, sound)
  const bench = at('bench') && buildBench(own(at('bench')!), at('bench')!, rows)
  yield
  const tank = at('tank') && buildTank(own(at('tank')!), at('tank')!, rows)
  const screens = at('screens') && buildScreens(own(at('screens')!))
  const kettle = at('kettle') && buildKettle(own(at('kettle')!), at('kettle')!, sound)
  yield
  const finds = findsOf()
  if (at('finds')) buildFinds(own(at('finds')!), at('finds')!, finds)
  const solid = items.filter((i) => i.h > 0.15 && i.kind !== 'labmachine')
  const robot = buildRobot(s, (x, z) => solid.some((i) => { const [u, v] = near(i, x, z); return Math.abs(u) < i.w / 2 + 1.4 && Math.abs(v) < i.d / 2 + 1.4 }))
  yield

  act('store', 5.5, () => (wants(story(), 'store') ? 'E: put away what you brought' : wants(story(), 'take') ? 'E: take a few stones out' : 'E: the drawers'), () => {
    const i = at('store')!
    store?.fetch(near(i, s.me.x, s.me.z)[0])
    letGo()
    setHud({ over: 'storage' })
  })
  act('bench', 6, () => { const h = day?.act()?.hint; return (typeof h === 'function' ? h() : h) ?? 'E: the workbench' }, () => { const hers = day?.act(); if (hers) return void hers.do(); sound.click(); letGo(); setHud({ over: 'bench' }) })
  act('tank', 5, 'E: wave', () => { tank?.wave(); sound.mumble(false); say(pick(TANK)) })
  act('screens', 5, () => (has('loud') ? 'E: read along' : 'Screens. They show what is on in here, which is not much'), () => { const old = THINKS[++asked - 4]; sound.beep(has('loud') || !!old); say(old ?? (has('loud') ? pick(['Passwords, mostly', 'Somebody on your street is looking up whether cats can do that', 'It says: 143 VISITORS. Since when, it does not say']) : 'There is nothing on. It is on in high resolution')) })
  act('kettle', 4, 'E: put the kettle on', () => void (kettle?.on() || say('It is on. It does not go faster when you look')))
  act('board', 5, 'E: read the board', () => say(pick(BOARD)))
  act('finds', 5.5, () => (finds.length ? 'E: look at what you have brought back' : 'Empty glasses. They are for what you bring back'), () => {
    if (!finds.length) return say('Go somewhere, and there is something in the first one')
    sound.tock(0.3)
    say(`From ${pick(finds.slice(-18)).name}. You did not pack that. It was in your pocket all the same`)
  })
  s.acts.push(Object.assign(robot.at, { hint: 'E: say that it is very clean in here', do: () => { robot.praise(); sound.chime(false); say(pick(ROBOT)) } }))

  // ---------- the gate ----------
  const gate = at('gate')!
  const start = landingOf(items)
  s.own.begin = { x: start.x, y: start.y, z: start.z, yaw: Math.PI - rad(start.turn) }
  const goo = sheet(GATE.r)
  goo.o.position.y = GATE.y
  own(gate).add(goo.o)
  let [armed, gone] = [false, false]
  act('gate', 3.4, 'E: go home. Walking in does it, too', () => { gone = true; home() })

  // ---------- the big machine, and the rooms ----------
  const machine = at('machine')!
  placeFunnel(funnelOf(machine))
  const tubes = at('taps')!
  placeGlass(bowlOf(tubes))
  const big = startMachine(s, machine, tubes, { go, eyes, sound, wanted })
  if (comesThrough()) { const b = big.back(); s.own.begin = { x: b.x, y: 0.55, z: b.z, yaw: b.yaw }; s.later(0, () => to(b.x, b.z, b.yaw)) }
  // out of the year 80 one stands in front of the door, with one's back to it, whether it is still there or not
  if (comesOutOfBlack()) { const [x, z] = within(SEAT, 0, -7); const yaw = Math.PI - rad(inward(SEAT.at)); s.own.begin = { x, y: 0, z, yaw }; s.later(0, () => to(x, z, yaw)) }
  yield
  const met = (id: DoorId) => !unseen(`door-${id}`)
  const rooms = yield* startRooms(s, items, sound, met, () => { const me = eyes(); if (gone || !me.afoot || (me.y ?? 0) > GALLERY.y) return; gone = true; go({ space: 'eighty', site: 'eighty' }, { tint: '#0b0a10', inside: true }) })
  yield

  // ---------- where one can walk, and look ----------
  s.roof(HALL.wall + HALL.dome - 2)
  s.decks.push(floorsAt)
  s.pushes.push((x, z, y, wide) => kept(x, z, y, wide, rooms.open()))
  /** How far it is that way to the shell. */
  const shellAhead = ([x, y, z]: V3, [dx, dy, dz]: V3, most: number, step: number) => {
    const open = rooms.open()
    for (let far = step; far < most; far += step) {
      const [a, h, b] = [x + dx * far, y + dy * far, z + dz * far]
      const r = Math.hypot(a, b)
      const top = r < HALL.r ? HALL.wall + Math.sqrt(1 - (r / HALL.r) ** 2) * HALL.dome : 24
      if (h > top - 0.8) return far - step
      if (r < HALL.r - 0.9 || (Math.abs(a) < NICHE.half - 0.9 && b < -30 && b > NICHE.to + 0.9)) continue
      const [u, v] = kept(a, b, 0, 0.6, open)
      if (Math.hypot(u - a, v - b) > 0.02) return far - step
    }
    return most
  }
  s.own.clear = (p, d, most) => shellAhead(p, d, most, 0.5)
  s.shots.push((p, d, most) => { const far = shellAhead(p, d, Math.min(most, 140), 1.5); return far < Math.min(most, 140) ? { far } : null })

  // ---------- light: a few lamps, always as many, and brighter as the rows wake up ----------
  const lamps = ([[0, 13, 3, '#ffd9a0', 44, 0.85, ROW.bench], [-26, 12, 0, '#ffe3b8', 40, 0.6, ROW.store], [26, 12, 2, '#ffe3b8', 40, 0.6, ROW.finds], [0, 15, -30, '#9fd8ff', 46, 0.6, ROW.rest]] as const).map(([x, y, z, c, reach, bright, row]) => {
    const l = new T.PointLight(c, 0, reach, 0.35)
    l.position.set(x, y, z)
    root.add(l)
    return { l, bright, row }
  })
  const cold = new T.PointLight(BLUE, Math.PI * 0.8, 40, 0.4)
  cold.position.set(gate.x, gate.y + GATE.y, gate.z - 5)
  root.add(cold)
  /** The light of the place itself, which has to go down with the rest as long as nothing is awake. */
  let sky: { l: T.Light; full: number }[] | null = null
  const awake = () => { let n = 0; for (let i = 1; i < rows.many; i++) n += rows.at(i); return n / (rows.many - 1) }
  const shine = (k: number) => { for (const o of sky ?? []) o.l.intensity = o.full * (0.1 + 0.62 * k) }

  // ---------- the first time, and the doors that were not there yesterday ----------
  for (let i = 0; i < rows.many; i++) rows.set(i, first && i !== ROW.gate ? 0 : 1, true)
  const wake = (i: number) => { if (rows.at(i) > 0.5) return; rows.set(i, 1); sound.clang(3 + (i % 3)) }
  let [begun, waits] = [!first, 0]
  const spot = (id: StationId, y: number) => (): V3 => { const i = at(id)!; return [i.x, y, i.z] }
  const reveal = () => play({
    id: 'lab-wakes', seconds: 11.5, still: 9.6,
    eyes: [[0.8, (o) => [o.x, o.y, o.z], () => [0, 5, 0]], [2.4, (o) => [o.x, o.y + 0.3, o.z - 1], spot('bench', 6)], [3.9, (o) => [o.x, o.y + 0.6, o.z - 2], spot('store', 7)], [5.7, (o) => [o.x, o.y + 0.9, o.z - 2.5], spot('finds', 7)], [7.9, (o) => [o.x, o.y + 0.9, o.z - 2.5], () => shown.view], [9.8, (o) => [o.x, o.y + 0.4, o.z - 1], spot('machine', 9)]],
    says: [[0.4, 'It is dark, and something in here has noticed you'], [8.4, 'It is yours. All of it']],
    cues: [[1.5, () => wake(ROW.bench)], [3, () => wake(ROW.store)], [4.7, () => wake(ROW.finds)], [5.6, () => wake(ROW.gallery)], [6.2, () => wake(ROW.low)], [6.7, () => wake(ROW.high)], [7.2, () => { wake(ROW.top); sound.warp('charge') }], [8.8, () => { wake(ROW.rest); sound.chime(true) }]],
  })
  const news = [...doors.map((r): DoorId => r.id), ...(hasSeat(story()) ? [SEAT.id] : [])].filter((id) => !met(id))
  /** All that are new, in one go: from one to the next, the way around the hall. It is a surprise once, and not four times in a row. */
  const opens = (ids: DoorId[]) => {
    const spots = ids.map((id): V3 => { const [x, z] = polar(doorOf(id).at, HALL.r); return [x, 6, z] })
    const at = (n: number) => 2 + n * 2.2
    const over = at(ids.length - 1) + 2.4
    const began = play({
      id: `door-${ids[0]}`, seconds: over + 1.2, still: at(0) + 1.4, stills: spots.map((_, n) => [n ? at(n) - 0.4 : 0, at(n) + 1.4]),
      eyes: [...turning(0.2, 1.6, () => spots[0]), ...spots.flatMap((p, n): Moment['eyes'] => [...(n ? [[at(n) - 0.4, (o: Stood): V3 => [o.x, o.y, o.z], () => p] as Moment['eyes'][number]] : []), [n === ids.length - 1 ? over : at(n) + 0.9, (o) => [o.x, o.y, o.z], () => p]])],
      says: ids.length > 1 ? [[1.2, `${['', '', 'Two', 'Three', 'Four', 'Five'][ids.length]} doors, and none of them was there yesterday. The lab makes room when it likes somebody`]] : [[1.3, NEWS[ids[0]]]],
      cues: ids.map((id, n) => [at(n), () => rooms.unlock(id)]),
    })
    if (began) for (const id of ids.slice(1)) deed({ do: 'learn', what: seenAs(`door-${id}`) })
    return began
  }

  // ---------- what is asked for ----------
  const beam = buildBeam(s)
  let [asks, look] = [null as { x: number; y: number; z: number; high: number; name: string } | null, 0]
  function find() {
    asks = null
    if (timeOf('lab-wakes') !== null || !begun) return
    const [on, there] = ASKED.find(([o]) => wants(story(), o)) ?? []
    if (!on || !there) return
    // a color goes into the gun first, and that happens at the taps
    const id = there === 'range' && !ALL_MIXES.some((o) => wants(story(), o) && o === `mix:${loaded()?.id}`) ? 'ring' : there
    const name = on === 'gun:take' ? 'Tilda' : id !== there ? 'The taps' : NAMES[id] ?? ''
    if (id in REACH) { const i = at(id as StationId); if (i) { const large = id === 'machine' || id === 'ring'; const [x, z] = large ? big.asked(on) : reachOf(i, id as StationId); asks = { x, y: large && bared() ? 0.55 : i.y, z, high: 7, name } } return }
    if (id === SEAT.id ? !hasSeat(story()) : !doors.some((r) => r.id === id)) return
    const [x, z] = polar(doorOf(id as DoorId).at, HALL.r - 3)
    asks = { x, y: 0, z, high: 8, name }
  }
  s.own.marks = () => (asks ? [{ at: [asks.x, asks.z], name: asks.name }] : [])

  s.turns.push((dt, time) => {
    if (!sky) { sky = []; root.parent?.traverseVisible((o) => { if (o instanceof T.DirectionalLight || o instanceof T.HemisphereLight) sky!.push({ l: o, full: o.intensity }) }) }
    if (!begun) {
      waits += dt
      if (free() && reveal()) begun = true
      // nothing hangs on it: whoever can not watch right now has the lamps go on around them
      else if (waits > 6) { begun = true; for (let i = 1; i < rows.many; i++) s.later(i * 0.35, () => wake(i)) }
    } else if (news.length && timeOf('lab-wakes') === null && free()) { const now = news.splice(0).toSorted((a, b) => doorOf(b).at - doorOf(a).at); if (!opens(now)) now.forEach((id) => rooms.unlock(id)) }
    rows.tick(dt)
    const k = awake()
    shine(k)
    for (const { l, bright, row } of lamps) l.intensity = Math.PI * bright * rows.at(row)
    cold.intensity = Math.PI * (0.8 + 0.06 * Math.sin(time * 1.7))
    goo.turn(dt)
    shown.tick(dt, time)
    const mine = (id: StationId) => near(at(id)!, s.me.x, s.me.z) as readonly [number, number]
    store?.tick(dt, mine('store'), rows.at(ROW.store))
    day?.tick(dt, time)
    bench?.tick(dt, time, mine('bench'), rows.at(ROW.bench))
    tank?.tick(dt, time, mine('tank'), rows.at(ROW.finds))
    screens?.tick(dt, has('loud'), rows.at(ROW.finds))
    kettle?.tick(dt, time)
    robot.tick(dt, time, rows.at(ROW.low))
    big.tick(dt, time, rows.at(ROW.rest))
    rooms.tick(dt, time, k)
    if ((look -= dt) < 0) { look = 0.4; find() }
    beam.tick(dt, time, asks)
    // into the gate, for whoever has been out of it
    const me = eyes()
    const [u, v] = near(gate, me.x, me.z)
    const close = Math.abs(u) < 3.6 && v < 1.6 && (me.y ?? 0) > gate.y - 1
    if (v > 3 || Math.abs(u) > 5) armed = true
    if (armed && close && me.afoot && !gone) { gone = true; home() }
  })

  // somebody has moved things around in the Editor: one steps through once more, and it is all where it should be
  const stop = watchLab(() => { if (labItems() !== items && !gone) { gone = true; go(UNDER, { tint: BLUE, inside: true }) } })
  const rest = s.own.over
  s.own.over = () => { rest?.(); stop(); day?.dispose(); for (const o of sky ?? []) o.l.intensity = o.full }
}
