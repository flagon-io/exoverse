import { describe,expect,it } from 'vitest'
import { HOUSEHOLD,newMember } from './household'
import { type Chance,clock,decide,DEEDS,deedOf,finish,live,mood,newSim,onDuty,type Sim,wish,worth } from './life'
import { ours,shopsOn,tradeOf } from '../earth/shops'

const half = () => 0.5
const me = { ...newMember('adult', [], 4), traits: ['bookish' as const], job: 'developer' as const }
const all = Object.values(DEEDS).map((deed): Chance => ({ deed, target: null, place: null, far: 1 }))
const setting = { hour: 13, cash: 500, meals: 5 }
const but = (needs: Partial<Sim['needs']>): Sim => ({ ...newSim(half), needs: { food: 90, sleep: 90, toilet: 90, clean: 90, fun: 90, company: 90, ...needs } })
const MONDAY = Date.parse('2026-01-05T00:00:00Z')
const HOUR = 3_600_000

describe('a day', () => {
  it('goes to whatever is needed the most', () => {
    expect(decide(but({ toilet: 8 }), me, all, setting, half)?.deed.id).toBe('toilet')
    expect(['cook', 'eatout', 'snack']).toContain(decide(but({ food: 10 }), me, all, setting, half)?.deed.id)
    expect(decide(but({ clean: 8 }), me, all, setting, half)?.deed.id).toBe('shower')
    expect(decide(but({ sleep: 25 }), me, all, { ...setting, hour: 23.5 }, half)?.deed.id).toBe('sleep')
  })
  it('keeps people from sleeping at noon, shopping at night and spending what they do not have', () => {
    const go = (id: string, now = setting) => worth(but({ sleep: 40 }), me, all.find((c) => c.deed.id === id)!, now)
    expect(go('sleep')).toBe(-Infinity)
    expect(go('groceries', { ...setting, hour: 3 })).toBe(-Infinity)
    expect(go('groceries', { ...setting, cash: 3 })).toBe(-Infinity)
    expect(go('cook', { ...setting, meals: 0 })).toBe(-Infinity)
    expect(worth(but({}), { ...me, age: 'child' }, all.find((c) => c.deed.id === 'groceries')!, setting)).toBe(-Infinity)
  })
  it('sends somebody out for food when the kitchen is empty', () => {
    expect(decide(but({ food: 70 }), me, all, { ...setting, meals: 0 }, half)?.deed.id).toBe('groceries')
  })
  it('gets through a week without anybody falling apart', () => {
    let [sim, at, cash, meals] = [newSim(half), MONDAY, 400, 6]
    let k = 0
    const roll = () => ((k = (k * 16807 + 11) % 2147483647), k / 2147483647)
    let low = 100
    const did = new Set<string>()
    for (let n = 0; n < 7 * 24 * 12; n++) {
      const { hour } = clock(at, 0)
      sim = { ...sim, wants: wish(sim, me, () => true, roll) }
      if (!sim.doing) {
        const left = onDuty(me, at, 0)
        const next = left ? null : decide(sim, me, all, { hour, cash, meals }, roll)
        const [deed, takes] = left ? ['work', left * 60] : [next!.deed.id, next!.deed.takes]
        did.add(deed)
        sim = { ...sim, doing: { deed, target: null, place: null, since: at, until: at + takes * 60_000, asked: false } }
      }
      sim = live(sim, me, 1 / 12)
      at += HOUR / 12
      if (at >= sim.doing!.until!) {
        const end = finish(sim, me, at)
        ;[sim, cash, meals] = [end.sim, cash + end.cash, Math.max(0, meals + end.meals)]
      }
      if (n > 288) low = Math.min(low, mood(sim))
    }
    expect(low).toBeGreaterThan(12)
    expect(cash).toBeGreaterThan(400)
    expect(sim.joy).toBeGreaterThan(50)
    for (const d of ['sleep', 'work', 'toilet', 'shower']) expect(did).toContain(d)
    expect(did.size).toBeGreaterThan(9)
  })
})
describe('work', () => {
  it('has its hours', () => {
    expect(onDuty(me, MONDAY + 10 * HOUR, 0)).toBeCloseTo(7)
    expect(onDuty(me, MONDAY + 20 * HOUR, 0)).toBe(0)
    expect(onDuty(me, MONDAY - 14 * HOUR, 0)).toBe(0) // on a Sunday
    expect(onDuty({ ...me, age: 'child' }, MONDAY + 9 * HOUR, 0)).toBeCloseTo(6)
    expect(onDuty(me, MONDAY + 17 * HOUR, -7 * 3600)).toBeCloseTo(7) // at ten there
  })
  it('pays for the hours, and shapes what one feels like', () => {
    const sim: Sim = { ...newSim(half), doing: { deed: 'work', target: null, place: null, since: MONDAY, until: MONDAY + 8 * HOUR, asked: false } }
    expect(finish(sim, me, MONDAY + 8 * HOUR).cash).toBe(62 * 8)
    expect(finish(sim, me, MONDAY + 4 * HOUR).cash).toBe(62 * 4)
    const wants = (job: 'developer' | 'builder') => wish(newSim(half), { ...me, job }, () => true, () => 0)[0].deed
    expect(wants('developer')).not.toBe(wants('builder'))
  })
})
it('makes a wish come true only for whoever sees it through', () => {
  const sim: Sim = { ...newSim(half), wants: [{ deed: 'read', text: 'Finish that book' }], doing: { deed: 'read', target: null, place: null, since: 0, until: HOUR, asked: false } }
  expect(finish(sim, me, HOUR)).toMatchObject({ came: { deed: 'read' }, sim: { joy: 25, wants: [] } })
  expect(finish(sim, me, HOUR / 4).came).toBe(null)
})
it('takes a whole family', () => {
  const members = [newMember('adult', [], 1), newMember('teen', [], 2), newMember('child', [], 3)]
  expect(HOUSEHOLD.safeParse({ name: 'Us', members }).success).toBe(true)
  expect(members[2].looks.tall).toBeLessThan(5)
  for (const t of members.flatMap((m) => m.traits)) expect(t).toBeTruthy()
})

describe('shops', () => {
  it('knows them by what they sell, and never by their own name', () => {
    expect(tradeOf({ shop: 'supermarket', building: 'retail' })).toBe('groceries')
    expect(tradeOf({ building: 'yes' })).toBe(null)
    expect(ours(77, 'bank')).toBe(ours(77, 'bank'))
  })
  it('finds them on a tile', () => {
    const square = [[0, 0], [100, 0], [100, 80], [0, 80]].map(([lon, lat]) => ({ lat, lon }))
    const [shop] = shopsOn([{ type: 'way', id: 9, tags: { shop: 'doityourself', name: 'Real Name', building: 'retail' }, geometry: square }, { type: 'way', id: 10, tags: { building: 'house' }, geometry: square }], (p) => [p.lon, p.lat], () => true)
    expect(shop).toMatchObject({ trade: 'hardware', at: [50, 40] })
    expect(JSON.stringify(shop)).not.toContain('Real Name')
  })
})
it('knows every deed by its name', () => {
  for (const [id, d] of Object.entries(DEEDS)) expect(d.id).toBe(id)
  expect(deedOf('work').name).toBe('Go to work')
})
