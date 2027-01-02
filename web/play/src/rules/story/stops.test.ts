import { EIGHTY } from '../places/eighty'
import { expect, it } from 'vitest'
import { ASIDE } from './aside'
import { BELOW, BEYOND, CLOSER, FARTHER, GIANTS, MOON, OUTSIDE, PLANETS, WORLD } from './journey'
import { landmark } from '../earth/landmarks'
import { news, nearest, passed, type Passing, TALKS } from './passing'
import { POCKET_SITES, SITES } from '../space/planets'
import { dueAt, faces, GATES, offBy, onBeat, roman, seen, standing, STOPS, stopAt, stopOn, sung, tour, wrongBy } from './stops'
import { NEW, QUESTS, stepOf, type Story, tell } from './story'

const quest = (id: string) => QUESTS.find((q) => q.id === id)!
/** Somebody for whom only one quest is left. */
const at = (id: string, step = 0): Story => ({ ...NEW, begun: true, done: QUESTS.filter((q) => q.id !== id && !q.soon).map((q) => q.id), at: { [id]: quest(id).steps.map((t, n) => (n < step ? (t.many ?? 1) : 0)) } }) as Story

it('has something to do, or something that happens by itself, for every step of the way', () => {
  // what the ship, the workbench and the notebook say by themselves
  const ELSEWHERE = /^(mix:(?!two|three)|land:|made:|idea:|near:|sight:|eye:|real:|deep:|clear:|gap:|through:|slow:|ball:far$|look:opportunity$|bent$|bell:|spoon:|watch:|cut:oddium$|leash$|out:star$|back:galaxy$|red:same$|below:shelf$|eighty:in$|blue$|farewell:|chairs:|lamp:)/
  for (const q of [...WORLD, ...QUESTS.filter((q) => q.id === 'stones').map((q) => ({ ...q, steps: q.steps.slice(0, 1) })), ...MOON, ...PLANETS, ...CLOSER, ...GIANTS, ...BEYOND, ...FARTHER, ...OUTSIDE, ...BELOW, ...ASIDE]) for (const step of q.steps) for (const on of step.on) {
    const stops = STOPS.filter((s) => s.quest === q.id && s.tasks[on])
    expect([on, stops.length === 1 || on in TALKS || ELSEWHERE.test(on)]).toEqual([on, true])
  }
})
it('asks at no stop for something that is not there', () => {
  for (const s of STOPS) {
    expect(quest(s.quest), s.quest).toBeTruthy()
    if ('mark' in s.on) expect(landmark(s.on.mark)).toBeTruthy()
    else expect([...SITES, ...POCKET_SITES].some((o) => o.id === ('site' in s.on ? s.on.site : ''))).toBe(true)
    const known = new Set([...s.props, ...s.folk].map((o) => o.id))
    expect(known.size).toBe(s.props.length + s.folk.length)
    for (const [on, t] of Object.entries(s.tasks)) {
      const step = quest(s.quest).steps.find((o) => o.on.includes(on))
      expect([s.name, on, !!step]).toEqual([s.name, on, true])
      const ids = t.do === 'touch' || t.do === 'pick' ? t.of : t.do === 'ask' ? t.of.map((q) => q.at) : t.do === 'talk' ? [t.to] : t.do === 'along' ? [t.with] : t.do === 'fetch' ? [t.to, ...Object.keys(t.items)] : t.do === 'shade' ? [t.at, ...t.of] : t.do === 'lower' ? [t.at, t.of] : 'at' in t ? [t.at] : []
      for (const id of ids) expect([on, id, known.has(id)]).toEqual([on, id, true])
      // as many of them as the step counts
      if (t.do === 'touch' || t.do === 'ask') expect(t.of.length).toBeGreaterThanOrEqual(step!.many ?? 1)
      if (t.do === 'ask') for (const q of t.of) expect(q.right).toBeLessThan(q.options.length)
      if (t.do === 'talk' && t.options) expect(t.replies).toHaveLength(t.options.length)
      if (t.do === 'pick') expect(t.of).toContain(t.right)
      if (t.do === 'dial') expect(t.says).toHaveLength(2)
      // a clock that can be set right with whole pennies
      if (t.do === 'weigh') expect(Array.from({ length: t.most }, (_, i) => wrongBy(t, i + 1))).toContain(0)
    }
  }
})
it('sends the tour where the story is, and back to where it was', () => {
  expect(tour({ ...NEW, begun: true } as Story)).toEqual([])
  expect(tour(at('burglary')).slice(0, 1).map((t) => [t.stop.quest, t.now])).toEqual([['burglary', true]])
  expect(tour(at('burglary')).slice(1).every((t) => !t.now)).toBe(true)
  // what is next is in the year 80, and no tour goes there: the statue is only to look at until then
  const forum = (n: number) => tour(at('mess', n)).find((t) => t.stop.quest === 'mess')?.now
  expect([0, 1, 2, 3].map(forum)).toEqual([true, false, false, true])
  expect(tour(at('opening')).some((t) => t.now)).toBe(false)
  expect(stopAt('eiffel')!.quest).toBe('tower')
  expect(stopOn('pluto')!.quest).toBe('census')
  expect([stopOn(EIGHTY, at('opening', 1))!.quest, stopOn(EIGHTY, at('mess', 1))!.quest]).toEqual(['opening', 'mess'])
})
it('goes through a stop from the first step to the last by what is due there', () => {
  for (const s of STOPS) {
    let now = at(s.quest)
    const steps = quest(s.quest).steps
    for (let guard = 0; guard < 40 && !now.done.includes(s.quest); guard++) {
      const due = dueAt(now, s)
      // what happens by itself, like landing, is told; everything else has to be on offer
      const on = due?.all[0][0] ?? steps[stepOf(now, quest(s.quest)).i].on[0]
      if (!due) expect(on).toMatch(/^(land:|ring:|rover:|look:|ball:|made:|idea:|bell:|door:|stone:|eighty:|mess:|brew:|opened$|calm$|bell$|logbook$|farewell:|chairs:|lamp:|visit:concern$|fence:|river:)/)
      const next = tell(now, on)
      expect([s.quest, on, next.moved]).toEqual([s.quest, on, true])
      now = next.story
    }
    expect(now.done, s.quest).toContain(s.quest)
    expect(dueAt(now, s)).toBeNull()
  }
})
it('leaves things lying only while they matter', () => {
  const s = stopAt('henge')!
  const five = s.props.find((p) => p.id === 'five')!
  expect([0, 1, 2].map((n) => standing(at('henge', n), s, five))).toEqual([false, false, true])
  expect(standing({ ...at('henge'), done: QUESTS.map((q) => q.id) }, s, five)).toBe(false)
})
// they never took one away from the next: XXVIIII is what it says there
it('knows the numbers over the arches', () => {
  expect([23, 29, 40, 44, 52, 54].map(roman)).toEqual(['XXIII', 'XXVIIII', 'XXXX', 'XXXXIIII', 'LII', 'LIIII'])
  expect(GATES.map((g) => g.number)).toContain(52)
})
it('is fair in its small games', () => {
  expect([offBy(3, 3, 12), offBy(9, 3, 12), offBy(0, 11, 12)]).toEqual([0, 1, 1 / 6])
  expect([onBeat(6.1, 3, 0.2), onBeat(5.9, 3, 0.2), onBeat(4.5, 3, 0.2)]).toEqual([true, true, false])
  expect([sung([1, 3], 0, 1), sung([1, 3], 1, 0)]).toEqual([1, null])
  // yaw 0 looks up the plan
  const t = { from: [0, 0] as [number, number], within: 5, to: [0, -100] as [number, number] }
  expect([faces({ x: 0, z: 0, yaw: 0 }, t), faces({ x: 0, z: 0, yaw: 1 }, t), faces({ x: 9, z: 0, yaw: 0 }, t)]).toEqual(['yes', 'no', 'far'])
  const guard = { x: 0, z: 0, yaw: 0 }
  expect([seen(guard, 0, -20, 30), seen(guard, 0, 20, 30), seen(guard, 0, 3, 30), seen(guard, 0, -40, 30)]).toEqual([true, false, true, false])
})

const ship: Passing = { at: 'earth', own: [0, 0, 9e9], was: [0, 0, 9e9], radius: 6371, pressure: 0, slow: 1, beside: null, eye: 'plain', real: false }
it('notices what one flies past, and only that', () => {
  expect(passed(ship)).toEqual([])
  expect(passed({ ...ship, at: 'jupiter', radius: 70_000, own: [0, 0, 69_000], pressure: 40 })).toContain('deep:jupiter')
  expect(passed({ ...ship, at: 'jupiter', radius: 70_000, own: [0, 0, 80_000] })).toContain('clear:jupiter')
  const saturn = (r: number) => passed({ ...ship, at: 'saturn', radius: 60_000, was: [r * 60_000, 3000, 0], own: [r * 60_000, -3000, 0] })
  // between the clouds and the rings, and neither through the rings nor through the planet
  expect([1.1, 1.8, 0.6].map((r) => saturn(r).includes('gap:saturn'))).toEqual([true, false, false])
  expect(passed({ ...ship, at: 'hole', slow: 1.6 })).toContain('slow:hole')
  expect(passed({ ...ship, beside: 'voyager1' })).toEqual(['near:voyager1'])
  // straight through, however far one gets in one step
  expect(nearest([-10, 1, 0], [10, 1, 0])).toBeCloseTo(1)
})
it('talks only about what the story has come to', () => {
  const by: Passing = { ...ship, beside: 'voyager1' }
  expect(news(at('hello'), by).tell).toEqual(['near:voyager1'])
  expect(news(at('hello', 1), by).talk?.[0]).toBe('hello:sound')
  expect(news({ ...at('hello'), done: QUESTS.map((q) => q.id) }, by)).toEqual({ tell: [], talk: null })
  for (const t of Object.values(TALKS)) expect(t.replies).toHaveLength(t.options.length)
})
