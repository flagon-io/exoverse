import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS, award, beenTo, COUNTED, due, GROUPS, MARKS, passing, progress, tallyOf, titles, told, WALKS, WONDERS } from './achievements'
import { after, type Deed } from './deeds'
import { EVENING } from './evening'
import { through } from './evening.fixture'
import { LEARN } from '../lore/learnt'
import { SHELF } from '../things/shop'
import { NEW, open, QUESTS, type Story } from './story'

const T = 1_800_000_000
const go = (s: Story, ...all: Deed[]) => all.reduce((now, d) => after(now, d, T)?.story ?? now, s)
const tell = (what: string): Deed => ({ do: 'tell', what, many: 1 })
const begun: Story = { ...NEW, begun: true }

describe('the list', () => {
  it('has names, ids and titles that are there once, and something in every group', () => {
    for (const all of [ACHIEVEMENTS.map((a) => a.id), ACHIEVEMENTS.map((a) => a.name), ACHIEVEMENTS.flatMap((a) => a.pays?.flatMap((p) => p?.title ?? []) ?? [])]) expect(new Set(all).size).toBe(all.length)
    for (const g of Object.keys(GROUPS)) expect(ACHIEVEMENTS.filter((a) => a.group === g).length, g).toBeGreaterThan(3)
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(60)
  })
  it('only asks for what somebody can do today', () => {
    const [ready, stars] = [new Set(QUESTS.filter((q) => !q.soon).map((q) => q.id)), [...MARKS, ...Object.keys(LEARN)]]
    for (const a of ACHIEVEMENTS) {
      expect([...a.steps].sort((x, y) => x - y), a.id).toEqual(a.steps)
      expect(a.pays?.length ?? a.steps.length, a.id).toBe(a.steps.length)
      if (a.until) expect(ready, a.id).toContain(a.until)
      let most = 0
      for (const f of a.of.flatMap((f) => f.split('|'))) {
        const [kind, id] = [f.split(':')[0], f.slice(f.indexOf(':') + 1)]
        if (kind === 'quest') expect(ready, a.id).toContain(id), most++
        else if (['been', 'lore', 'well'].includes(kind) && !id.startsWith('capital:')) {
          const n = stars.filter((m) => (id.endsWith('*') ? m.startsWith(id.slice(0, -1)) : m === id)).length
          expect(n, `${a.id}: ${f}`).toBeGreaterThan(0)
          most += n
          // three times is what it takes to know somebody well
          if (kind === 'well') for (const m of stars.filter((m) => m.startsWith(id.slice(0, -1)))) expect(LEARN[m]).toBeGreaterThanOrEqual(3)
        } else most = Infinity
      }
      expect(most, a.id).toBeGreaterThanOrEqual(a.steps.at(-1)!)
    }
  })
  it('pays money only for what the server has counted itself, and never much', () => {
    for (const a of ACHIEVEMENTS) if (a.pays?.some((p) => p?.cash)) expect(a.of.filter((f) => !COUNTED.test(f)), a.id).toEqual([])
    for (const p of ACHIEVEMENTS.flatMap((a) => a.pays ?? [])) for (const t of p?.things ?? []) expect('given' in SHELF[t]).toBe(false)
    expect(Math.max(...ACHIEVEMENTS.flatMap((a) => a.pays?.map((p) => p?.cash ?? 0) ?? []))).toBeLessThanOrEqual(1500)
  })
  it('is never for one quest, which pays for itself', () => {
    for (const a of ACHIEVEMENTS) if (a.of.every((f) => f.startsWith('quest:'))) expect(a.steps[0], a.id).toBeGreaterThan(1)
  })
  it('gives nothing away before the Layover', () => {
    const early = ACHIEVEMENTS.filter((a) => told(begun, a, open(begun)))
    expect(early.length).toBeGreaterThan(30)
    for (const a of early) expect(`${a.name} ${a.say} ${a.pays?.map((p) => p?.title)}`, a.id).not.toMatch(/alien|creature|species|layover|zorbo|exo\b|out there|people you have never/i)
  })
  it('says nothing about one evening', () => {
    for (const a of ACHIEVEMENTS) expect(`${a.name} ${a.say}`, a.id).not.toMatch(/\bpells?\b|evening|hum it|the tune|come home|knock|secret|hidden/i)
    for (const a of ACHIEVEMENTS) expect(a.of.filter((f) => f.startsWith('evening') || Object.keys(EVENING).includes(f)), a.id).toEqual([])
  })
  it('has walks that somebody can walk', () => {
    for (const w of WALKS) for (const [i, [name, lat, lon]] of w.spots.slice(1).entries()) {
      const [, la, lo] = w.spots[i]
      const feet = Math.hypot((lat - la) * 364_000, (lon - lo) * 364_000 * Math.cos((lat * Math.PI) / 180))
      expect(feet, `${w.id}: ${name}`).toBeGreaterThan(700)
      expect(feet, `${w.id}: ${name}`).toBeLessThan(6500)
    }
  })
})
describe('reaching one', () => {
  it('takes standing there, and some of it on foot', () => {
    for (const l of WONDERS) expect(passing(l, false), l.id).toContain(`seen:${l.id}`)
    const [, lat, lon] = WALKS[1].spots[1]
    expect([passing({ lat, lon }, true), passing({ lat, lon }, false), passing({ lat: 0, lon: -30 }, true)]).toEqual([['way:broadway/1'], [], []])
  })
  it('counts places once, on the server too, and only those there are', () => {
    const s = go(begun, tell('seen:rio'), tell('seen:christ'), tell('seen:christ'), tell('capital:FR'), tell('capital:nowhere'), tell('way:mall/0'))
    expect(s.been).toEqual(['seen:christ', 'capital:FR', 'way:mall/0'])
    expect(due(s).map((r) => r.of.id)).toEqual(['rio'])
    // nobody has stood on Pluto who couldn't have got there
    expect(after(begun, tell('land:pluto'), T)).toBeNull()
  })
  it('is written down once, and stays', () => {
    const s = go(begun, tell('seen:christ'), { do: 'award' })
    expect(s.won).toEqual({ rio: [T] })
    expect(after(s, { do: 'award' }, T + 5)).toBeNull()
    const rich = go({ ...begun, cash: 1200 }, { do: 'award' }, { do: 'pay', cash: 1000 })
    expect([rich.won.savings, after(rich, { do: 'award' }, T)]).toEqual([[T], null])
  })
  it('hands over what there is for it, and a title to whoever has earned it', () => {
    const s = go({ ...begun, tally: { sold: 600 }, done: ['up', 'dishes', 'plant', 'laundry', 'trash'] }, { do: 'award' })
    expect([s.cash - begun.cash, s.won.sold]).toEqual([250, [T]])
    expect(titles(s)).toEqual(['Functional adult'])
    expect(go(s, { do: 'title', what: 'Moonwalker' }).title).toBe('')
    expect(go(s, { do: 'title', what: 'Functional adult' }).title).toBe('Functional adult')
    expect(go(s, { do: 'title', what: 'Functional adult' }, { do: 'title', what: '' }).title).toBe('')
  })
  it('knows where somebody has been from the quests they have done', () => {
    const all = beenTo(through)
    for (const m of ['seen:eiffel', 'seen:colosseum', 'land:apollo17', 'land:pluto']) expect(all).toContain(m)
    const s = award(through, T)!
    expect(tallyOf(s)[0]).toBeGreaterThan(20)
    expect(progress(s).get('robots')).toBeGreaterThan(3)
    expect(award(s, T)).toBeNull()
  })
  it('counts how often, by what happened', () => {
    const s = go({ ...begun, done: through.done, kit: ['cutter', 'portalgun'] }, { do: 'launch' }, { do: 'launch' }, { do: 'bowl', rolls: Array(20).fill(0) }, { do: 'earn', by: 'letter', cash: 10 })
    expect(s.tally).toEqual({ launched: 2, games: 1, gutter: 1, earned: 10 })
  })
})
