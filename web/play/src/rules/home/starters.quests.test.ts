/** Whether an ordinary day, and the one after it, can happen in every home we give away: what a quest names is there, in a room where one looks for it, and somebody on foot gets to it. */
import { beforeAll, describe, expect, it } from 'vitest'
import { doorsOf, roomy, seek } from '../things/barewall'
import { readBlueprint } from './blueprint.schema'
import { lockerOf, wayDown } from './hatch'
import { inside, raise, turned } from './house'
import { original, outlineOf, overlap, stood } from './layout'
import { LETTERS } from '../story/mail'
import { ONLINE } from './needs'
import { aimedAt, type At, bedside, bench, beside, beds, blowerAt, clear, doorAt, fern, dishes, meetAt, NEXT_TO, one, perch, rakeAt, type Thing, toolsAt } from './placing'
import type { Floor } from './plan'
import { HOMES, shedless, starter } from './starters'
import { QUESTS } from '../story/story'
import { screenOf } from './uses'
import { addLot, push, support } from '../play/walk'

const all = (Object.keys(HOMES) as (keyof typeof HOMES)[]).flatMap((id) => [[id, 'a shed', starter(id)], [id, 'no shed', shedless(id)]] as const)

describe.each(all)('the starter %s with %s', (id, shed, plan) => {
  const house = raise(readBlueprint(plan))
  const items = original(plan)
  const things: Thing[] = items.map((i) => ({ ...i }))
  const [craft] = HOMES[id]()
  const gadgets: Thing[] = house.DEVICES.filter((d) => d.size && ['router', 'computer'].includes(d.kind)).map((d) => ({ kind: d.kind, x: d.at[0], y: d.y, z: d.at[1], w: d.size![0], h: d.size![1], d: d.size![2], turn: d.turn }))
  const full = [...things, ...gadgets]
  const of = (kind: string) => things.filter((t) => t.kind === kind)
  const floorOf = (y: number): Floor => (y > 9 ? 'up' : 'main')
  /** The number of the room that something is in, or -1 outside. */
  const room = (t: At) => craft.rooms.findLastIndex((r) => r.floor === floorOf(t.y) && t.x > r.x && t.x < r.x + r.w && t.z > r.z && t.z < r.z + r.d)
  /** Whether something is in the same room as one of these: that is what makes it a kitchen, or a bedroom. */
  const with_ = (t: At | null, ...kinds: string[]) => !!t && room(t) >= 0 && things.some((o) => kinds.includes(o.kind) && room(o) === room(t))
  const open = (device: string) => /door/.test(device)
  /** Everywhere one can walk to from the street, up the stairs as well. */
  let been: At[] = []
  beforeAll(() => {
    addLot('home', house, { x: 0, z: 0, turn: 0 })
    const STEP = 0.5
    const seen = new Set<string>()
    const [x, z] = house.HOUSE.start
    const todo: At[] = [{ x: Math.round(x), y: 0, z: Math.round(z) }]
    while (todo.length) {
      const p = todo.pop()!
      const key = `${p.x} ${p.z} ${Math.round(p.y)}`
      if (seen.has(key) || Math.abs(p.x) > 45 || Math.abs(p.z) > 55) continue
      seen.add(key)
      been.push(p)
      for (const [u, v] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
        const w = { x: p.x + u, y: p.y, z: p.z + v }
        w.y = support(w.x, w.z, p.y)
        if (p.y - w.y > 1.5) continue
        const [a, b] = [w.x, w.z]
        push(w, open)
        if (Math.hypot(w.x - a, w.z - b) < 0.12) todo.push({ x: a, y: w.y, z: b })
      }
    }
  })
  /** Whether somebody gets close enough to touch it. */
  const near = (t: At | null | undefined, far = 3.2) => !!t && been.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < far && t.y - p.y > -1 && t.y - p.y < 6)
  const front = (t: Thing): At => { const [x, z] = turned(t.x, t.z, t.turn, [0, t.d / 2 + 1]); return { x, y: t.y, z } }

  it('wakes one up beside a bed, with the pile next to it', () => {
    const [bed] = beds(things)
    expect(bed.kind).toBe('bed')
    expect(room(bed)).not.toBe(-1)
    expect(with_(bed, 'range', 'sofa')).toBe(false)
    const at = bedside(things)
    expect(room(at!)).toBe(room(bed))
    expect(near(at)).toBe(true)
    const pile = beside(bed, 0.7)
    expect(room(pile!)).toBe(room(bed))
    expect(near(pile)).toBe(true)
  })
  it('has a kitchen with everything for breakfast, the plant and the bag', () => {
    for (const kind of ['fridge', 'range', 'sink', 'dishwasher']) {
      expect(of(kind).length, kind).toBeGreaterThan(0)
      expect(with_(of(kind)[0], 'range'), kind).toBe(true)
      expect(near(front(of(kind)[0])), kind).toBe(true)
    }
    const { at } = fern(full)
    expect(with_(at, 'range')).toBe(true)
    expect(near(at)).toBe(true)
    // and it stands in no cabinet, whose door would hide it
    expect(full.filter((o) => o.h > 1 && at!.y > o.y - 0.5 && at!.y + 0.5 < o.y + o.h && inside(outlineOf(o as never), at!.x, at!.z)).map((o) => o.kind)).toEqual([])
    const bag = beside(one(things, ...NEXT_TO.bag)!, 0.6)
    expect(with_(bag, 'range')).toBe(true)
    expect(near(bag)).toBe(true)
  })
  it('has its sink under a window or on an outer wall, with the dishwasher next to it and nobody squeezed in', () => {
    const [sink] = of('sink')
    const [x, z] = turned(sink.x, sink.z, sink.turn, [0, -sink.d / 2 - 1])
    expect(room({ x, y: sink.y, z })).toBe(-1)
    const dish = of('dishwasher').map((o) => { const [u, v] = turned(0, 0, -sink.turn, [o.x - sink.x, o.z - sink.z]); return Math.abs(v) < 0.5 ? Math.abs(u) - (o.w + sink.w) / 2 : 99 })
    expect(Math.min(...dish)).toBeLessThan(0.6)
    const [a, b] = turned(sink.x, sink.z, sink.turn, [0, sink.d / 2 + 1.3])
    expect(near({ x: a, y: sink.y, z: b }, 0.8)).toBe(true)
  })
  it('has a bed of earth in the yard, and something green inside', () => {
    const beds_ = of('garden')
    expect(beds_.length).toBeGreaterThan(0)
    for (const g of beds_) { expect(room(g)).toBe(-1); expect(near(g)).toBe(true); for (const d of house.DOORS) expect(Math.hypot(d.x - g.x, d.z - g.z), d.name).toBeGreaterThan(4.5) }
    expect(things.some((t) => t.kind === 'plant' && room(t) >= 0 && near(t))).toBe(true)
  })
  it('has no curtain in a bookcase, and nothing else in the room of another', () => {
    // flat on a wall or on the floor, tucked under a table, or made to go together: a window box over the border, a seat in front of the curtains
    const flat = ['rug', 'lino', 'bathmat', 'path', 'crown', 'wainscot', 'beam', 'tiled', 'papered', 'band', 'sidings', 'cornerboard', 'staircase', 'porch', 'stoop', 'monitorarm', 'chair', 'bistro']
    const pairs = ['windowbox border', 'border windowbox', 'windowseat drapes', 'drapes windowseat']
    const big = stood(plan).filter((i) => !flat.includes(i.kind))
    const wrong = big.flatMap((a, n) => big.slice(n + 1).filter((b) => a.layer === b.layer && a.y + 0.06 < b.y + b.h && b.y + 0.06 < a.y + a.h && !pairs.includes(`${a.kind} ${b.kind}`) && overlap(outlineOf(a, 0.04), outlineOf(b, 0.04))).map((b) => `${a.key} in ${b.key}`))
    expect(wrong).toEqual([])
  })
  it('has three places for dirty dishes, all in reach', () => {
    const at = dishes(full).map((m) => m.at)
    expect(at).toHaveLength(3)
    for (const a of at) { expect(near(a), `${room(a)} ${a.x} ${a.z}`).toBe(true); expect(room(a)).not.toBe(-1) }
  })
  it('washes and dries, and has room for the hose and the board next to that', () => {
    for (const kind of ['washer', 'dryer']) { expect(with_(of(kind)[0], 'bed', 'sofa')).toBe(false); expect(near(front(of(kind)[0]))).toBe(true) }
    for (const at of [beside(one(things, ...NEXT_TO.hose)!, 0.6), beside(one(things, ...NEXT_TO.board)!, 0.8)]) { expect(at).not.toBeNull(); expect(near(at)).toBe(true) }
  })
  it('has a computer that one sits down at, and a router beside it', () => {
    const chairs = things.filter((t) => /chair|gamer/.test(t.kind) && screenOf(t, things))
    expect(chairs.length).toBeGreaterThan(0)
    const [chair] = chairs
    const screen = screenOf(chair, things)!
    expect(Math.abs(((((screen.turn - chair.turn) % 360) + 360) % 360) - 180)).toBeLessThan(30)
    expect(near(chair)).toBe(true)
    const desk = things.filter((t) => t.kind === 'desk').sort((a, b) => Math.hypot(a.x - screen.x, a.z - screen.z) - Math.hypot(b.x - screen.x, b.z - screen.z))[0]
    expect(screen.y).toBeCloseTo(desk.y + desk.h, 1)
    for (const kind of ['keyboard', 'mouse']) expect(of(kind)[0].y, kind).toBeCloseTo(desk.y + desk.h, 1)
    const router = gadgets.find((g) => g.kind === 'router')!
    expect(near(router)).toBe(true)
    expect(Math.hypot(router.x - desk.x, router.z - desk.z)).toBeLessThan(5)
    expect(gadgets.some((g) => g.kind === 'computer' && Math.hypot(g.x - desk.x, g.z - desk.z) < 5)).toBe(true)
  })
  it('has three things to get back on the internet', () => {
    const kinds = new Set(things.filter((t) => t.kind in ONLINE && near(front(t))).map((t) => ONLINE[t.kind]))
    expect(kinds.size).toBeGreaterThanOrEqual(3)
  })
  it('has the television on something, and a sofa in front of it', () => {
    for (const tv of of('television')) {
      const stand = things.find((t) => t.kind === 'tvstand' && Math.hypot(t.x - tv.x, t.z - tv.z) < 1)
      expect(tv.y).toBeCloseTo(stand!.y + stand!.h, 1)
      expect(things.some((s) => {
        const [x, z] = turned(0, 0, -tv.turn, [s.x - tv.x, s.z - tv.z])
        return s.kind === 'sofa' && s.y < tv.y && z > 5 && z < 16 && Math.abs(x) < 3 && Math.abs((((s.turn - tv.turn) % 360) + 360) % 360 - 180) < 1
      })).toBe(true)
    }
    expect(of('television').length).toBeGreaterThan(0)
  })
  it('has whatever belongs on something standing on it', () => {
    const loose = things.filter((t) => ['monitor', 'keyboard', 'mouse', 'tablelamp', 'coffeemaker', 'television'].includes(t.kind)).concat(gadgets.filter((g) => g.y > 1.5 && g.y !== 11))
    const wrong = loose.filter((t) => !things.some((s) => { if (s === t || Math.abs(s.y + s.h - t.y) > 0.12) return false; const [x, z] = turned(0, 0, -s.turn, [t.x - s.x, t.z - s.z]); return Math.abs(x) < s.w / 2 && Math.abs(z) < s.d / 2 })).map((t) => t.kind)
    expect(wrong).toEqual([])
  })
  it('has a place for the tools, and a workbench with room for a door and for Tilda', () => {
    const tools = toolsAt(things)!
    expect(tools.kind).toBe(shed === 'a shed' ? 'shedbase' : 'garagedesk')
    expect(near(perch(tools, full))).toBe(true)
    const desk = bench(things)!
    expect(desk.kind).toBe('garagedesk')
    expect(near(front(desk))).toBe(true)
    expect(near(perch(desk, full, 1))).toBe(true)
    const door = doorAt(desk)
    expect(door).not.toBeNull()
    expect(near(door)).toBe(true)
    // and nobody has to squeeze past the furniture: it is on the floor of the same room, or the next
    expect(Math.hypot(door!.x - desk.x, door!.z - desk.z)).toBeLessThan(9)
    const host = beside({ kind: '', ...door!, w: 3, d: 1, h: 0, turn: 0 }, 0.7)
    expect(near(host)).toBe(true)
  })
  it('has the leaf blower in plain sight, in reach, and nothing else that answers for it', () => {
    const lying = blowerAt(full)!
    expect(lying.crate).toBeUndefined()
    // it stays where it is, however often one asks
    expect(blowerAt(full)).toEqual(lying)
    // nothing over it, on it or right next to it
    if (shed === 'a shed') expect(items.filter((i) => i.h > 0.1 && Math.hypot(i.x - lying.x, i.z - lying.z) < 1.2 && i.y > lying.y - 0.5 && i.y < lying.y + 2.5).map((i) => i.kind)).toEqual([])
    const stands = been.filter((p) => Math.abs(p.y - (lying.y - 3)) < 1.2 && Math.hypot(p.x - lying.x, p.z - lying.z) < 5)
    expect(stands.length).toBeGreaterThan(3)
    const props = [{ ...lying, id: 'blower', mid: 0.7 }, { ...rakeAt(full)!.at, id: 'rake', mid: 2.4 }]
    for (const p of stands) for (const u of [0, 0.7, -0.7]) {
      const eyes = { x: p.x, y: p.y + 5.4, z: p.z }
      const [x, z] = turned(lying.x, lying.z, lying.turn, [u, 0])
      const to = [x - eyes.x, lying.y + 0.7 - eyes.y, z - eyes.z]
      const way = to.map((n) => n / Math.hypot(...to))
      expect(aimedAt(props[0], eyes, way)).toBeGreaterThan(aimedAt(props[1], eyes, way))
    }
    if (shed !== 'a shed') return
    // the rake leans on a wall, with the locker there as well, and not in front of the blower
    const locker = lockerOf(house, items, wayDown(house, items)).item
    const rake = rakeAt(full, [locker])!
    expect(rake.leans).toBe(true)
    expect(Math.hypot(rake.at.x - lying.x, rake.at.z - lying.z)).toBeGreaterThan(2.5)
    expect(near(rake.at)).toBe(true)
    expect(Math.hypot(rake.at.x - locker.x, rake.at.z - locker.z)).toBeGreaterThan(2)
    // four feet of free floor from the door to it
    const [a, b] = house.SITE.shed_door!
    const [from, to] = [[(a[0] + b[0]) / 2, a[1] - 2.6], [lying.x, lying.z + 3.4]]
    for (let k = 0; k <= 1; k += 0.1) expect(clear(from[0] + (to[0] - from[0]) * k, 0.2, from[1] + (to[1] - from[1]) * k, 2), k.toFixed(1)).toBe(true)
  })
  it('has open ground outside for a door in the air, and for Tilda', () => {
    const { lot } = house.SITE
    const at = meetAt(house, (p) => p, (p) => !lot || inside(lot, ...p))!
    expect(room(at)).toBe(-1)
    expect(near(at, 2)).toBe(true)
    // in front of the house, to one side of the way to its door
    const [x, z] = house.HOUSE.start
    expect(at.z).toBeGreaterThan(z)
    expect(Math.abs(at.x - x)).toBeGreaterThan(6)
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(24)
    expect(near(beside({ kind: '', ...at, w: 1, d: 1, h: 0, turn: 0 }, 1, 2.2))).toBe(true)
  })
  it('has a bare wall for a door of chalk', () => {
    const at = seek([...things, ...doorsOf(house)], 0)
    expect(at).not.toBeNull()
    expect(roomy(at!)).toBe(true)
    expect(near(at, 2.5)).toBe(true)
    // and not half of it over a door that happens to be shut
    expect(doorsOf(house).filter((d) => Math.abs(d.y - at!.y) < 3 && Math.hypot(d.x - at!.x, d.z - at!.z) < 2.5).map((d) => [d.x, d.z])).toEqual([])
  })
  it('has a locker with STORAGE on it that one can get to, by the tools', () => {
    const { where, item } = lockerOf(house, items, wayDown(house, items))
    if (shed === 'a shed') expect(where).toMatch(/^shed/)
    expect(near(front(item))).toBe(true)
    if (where !== 'bench') return
    const desk = bench(things)!
    expect(Math.hypot(desk.x - item.x, desk.z - item.z)).toBeLessThan(12)
  })
  it('has a way down', () => {
    const { where, item } = wayDown(house, items)
    expect(where).toBe(shed === 'a shed' ? 'shed' : 'yard')
    expect(near(item, 5)).toBe(true)
  })
  it('has an open way from the street to its front door, where the parcels lie', () => {
    const [x, z] = house.HOUSE.start
    const door = house.DOORS.filter((d) => !d.gate && d.y < 3).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
    const n = Math.ceil(Math.abs(door.z - z))
    expect(near({ x: door.x, y: 0, z }, 1)).toBe(true)
    const p = { y: 0 }
    for (let i = 1; i < n; i++) {
      const at = { x: door.x, z: z + ((door.z - z) * i) / n }
      const y = support(at.x, at.z, p.y + 1.5)
      const w = { x: at.x, y, z: at.z }
      push(w, () => true)
      expect(Math.hypot(w.x - at.x, w.z - at.z), `${at.x} ${at.z}`).toBeLessThan(0.15)
      p.y = y
    }
  })
  it('has nothing in front of a door', () => {
    expect(house.DOORS.filter((d) => !d.gate && !near({ x: d.x, y: d.y, z: d.z }, 2)).map((d) => d.name)).toEqual([])
  })
})

it('names no room that not every home has', () => {
  // the story is told in homes that people bring as well, and most have no basement, and many no garage
  const told = JSON.stringify([QUESTS.map((q) => q.steps), LETTERS.filter((l) => l.id !== 'inspector')])
  expect(told.match(/.{30}\byour (garage|basement|attic|closet|shed)\b.{10}/gi) ?? []).toEqual([])
  expect(told.match(/.{30}\bin the (garage|basement|attic|closet|shed)\b.{10}/gi) ?? []).toEqual([])
})
