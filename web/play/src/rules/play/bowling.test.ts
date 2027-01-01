import { expect, it } from 'vitest'
import { alley, FRAMES, framesOf, type Hall, hallOf, leans, markOf, nextOf, paysFor, PINS, played, regular, send, settled, standing, step, swept, TICK, totalOf } from './bowling'
import { dice } from '../base/rough'
import { waysIn, blocks } from '../people/waiter'

const all = (n: number, many: number) => Array<number>(many).fill(n)

it('counts the games everybody knows', () => {
  expect(totalOf(all(10, 12))).toBe(300)
  expect(totalOf(all(0, 20))).toBe(0)
  expect(totalOf(all(5, 21))).toBe(150)
  expect(totalOf([...all(0, 10).flatMap(() => [9, 1]), 9])).toBe(190)
  expect(totalOf([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1])).toBe(167)
})
it('waits for the balls a strike or a spare still counts', () => {
  expect(framesOf([10])![0]).toEqual({ rolls: [10], total: null, over: true })
  expect(framesOf([10, 3])![0].total).toBe(null)
  expect(framesOf([10, 3, 4])!.slice(0, 3).map((f) => f.total)).toEqual([17, 24, null])
  expect(framesOf([6, 4])![0].total).toBe(null)
  expect(framesOf([6, 4, 5])![0].total).toBe(15)
  expect(framesOf([0, 10, 5, 0])!.slice(0, 2).map((f) => f.total)).toEqual([15, 20])
})
it('knows what the next ball is thrown at', () => {
  expect(nextOf([])).toEqual({ frame: 0, ball: 0, pins: 10 })
  expect(nextOf([7])).toEqual({ frame: 0, ball: 1, pins: 3 })
  expect(nextOf([10])).toEqual({ frame: 1, ball: 0, pins: 10 })
  const nine = all(10, 9)
  expect(nextOf([...nine, 10])).toEqual({ frame: 9, ball: 1, pins: 10 })
  expect(nextOf([...nine, 10, 4])).toEqual({ frame: 9, ball: 2, pins: 6 })
  expect(nextOf([...nine, 4, 6])).toEqual({ frame: 9, ball: 2, pins: 10 })
  expect(nextOf([...nine, 4, 5])).toBe(null)
  expect(nextOf([...nine, 10, 10, 10])).toBe(null)
})
it('writes them down', () => {
  expect([[10], [7, 3], [0, 10], [9, 0], [10, 10, 10], [10, 4, 6], [4, 6, 10]].map((f) => f.map((_, i) => markOf(f, i)).join(''))).toEqual(['X', '7/', '-/', '9-', 'XXX', 'X4/', '4/X'])
})
it('throws out what nobody can have thrown', () => {
  for (const bad of [[11], [-1], [2.5], [7, 4], [...all(10, 9), 4, 7], [...all(10, 9), 10, 4, 7], [...all(0, 20), 0], all(10, 13), [...all(10, 9), 4, 5, 1]]) expect(framesOf(bad)).toBe(null)
})
it('is never paid for a game that is not over', () => {
  expect(totalOf([])).toBe(null)
  expect(totalOf(all(10, 11))).toBe(null)
  expect(totalOf(all(0, 19))).toBe(null)
  expect([0, 99, 100, 150, 200, 300].map(paysFor)).toEqual([0, 9, 15, 30, 60, 270])
})
// the server has to agree on all of these: "npm run content" writes them down, and bowling_test.go reads them
it('writes games down for the server', async () => {
  const roll = dice(77)
  const games = [[], all(10, 12), all(10, 11), all(10, 13), all(0, 20), all(5, 21), [7, 4], [...all(10, 9), 10, 4, 7], [...all(10, 9), 4, 6], [...all(10, 9), 4, 5, 1]]
  for (let n = 0; n < 200; n++) {
    const rolls: number[] = []
    for (let next = nextOf(rolls); next; next = nextOf(rolls)) rolls.push(roll() < 0.35 ? next.pins : Math.floor(roll() * (next.pins + 1)))
    if (n % 9 === 8) rolls.pop()
    if (n % 11 === 10) rolls[Math.floor(roll() * rolls.length)] = Math.floor(roll() * 11)
    games.push(rolls)
  }
  const told = games.map((rolls) => { const total = totalOf(rolls); return { rolls, total, pays: total === null ? 0 : paysFor(total) } })
  await expect(`${JSON.stringify(told)}\n`).toMatchFileSnapshot('../../../../../internal/story/testdata/bowling.json')
})

it('fits as many lanes as there is room for, and leaves a way to them', () => {
  const door = { u: 0, w: 6, h: 8, panes: 2, at: 0, glass: 7 }
  expect(hallOf({ w: 20, d: 30, door })).toBe(null)
  for (const [w, d] of [[14, 60], [24, 58], [46, 80], [46, 110], [38, 70]]) for (const u of [0, w / 2 - 5, 5 - w / 2]) {
    const h = hallOf({ w, d, door: { ...door, u } })
    expect(h, `${w} by ${d}`).not.toBe(null)
    const { lanes, foul, long, run, all: things } = h as Hall
    expect(lanes.length).toBeGreaterThan(1)
    expect(Math.abs(lanes[0]) + 2.55).toBeLessThan(w / 2)
    expect(foul - long).toBeGreaterThan(-d)
    for (const f of things) expect(f.z - f.d / 2, 'nothing stands where one takes a run').toBeGreaterThan(run)
    const ways = waysIn({ w, d }, blocks(things))
    for (const x of lanes) expect(ways([u, -2], [x, run + 0.5]), `${w} by ${d}, door at ${u}, lane at ${x}`).not.toBe(null)
  }
})

it('leaves pins alone that nothing has touched', () => {
  const a = alley(60)
  for (let i = 0; i < 480; i++) step(a)
  expect(standing(a).length).toBe(PINS)
  expect(Math.max(...a.pins.map(leans))).toBe(0)
})
it('knocks over nothing from the gutter', () => {
  for (const turn of [-0.08, 0.08]) { const a = alley(60); send(a, { x: 0, turn, power: 0.6, spin: 0 }); expect(played(a)).toBe(0); expect(a.ball!.gutter).not.toBe(0) }
})
it('curves the way it was turned, and late', () => {
  const at = (spin: number, y: number) => { const a = alley(60); send(a, { x: 0, turn: 0, power: 0.6, spin }); while (a.ball!.y < y) step(a); return a.ball!.x }
  expect(at(-1, 59)).toBeLessThan(-0.9)
  expect(at(1, 59)).toBeGreaterThan(0.9)
  expect(at(0, 59)).toBe(0)
  expect(Math.abs(at(1, 30))).toBeLessThan(at(1, 59) * 0.3)
})
it('does the same thing twice, and always comes to an end', () => {
  const once = () => { const a = alley(44); send(a, { x: 0.4, turn: -0.012, power: 0.7, spin: 0.3 }); played(a); return JSON.stringify(a.pins) }
  expect(once()).toBe(once())
  for (let n = 0; n < 12; n++) {
    const a = alley(44); send(a, regular(a, 0.5, n * 7 + 1)); played(a)
    expect(settled(a)).toBe(true)
    expect(a.pins.every((p) => Number.isFinite(p.x + p.y + p.tx + p.ty))).toBe(true)
  }
})
it('is a game: some strikes, mostly not, and the left ones can be hit again', () => {
  let [strikes, spares, games] = [0, 0, 0]
  const sums: number[] = []
  for (let g = 0; g < 6; g++) {
    const rolls: number[] = []
    const a = alley(60)
    for (let next = nextOf(rolls); next; next = nextOf(rolls)) {
      if (next.pins === PINS) Object.assign(a, alley(60)); else swept(a)
      send(a, regular(a, 0.7, g * 100 + rolls.length))
      const n = played(a)
      expect(n).toBeLessThanOrEqual(next.pins)
      rolls.push(n)
      if (n === PINS && next.pins === PINS) strikes++
      if (n === next.pins && n < PINS) spares++
    }
    games++
    sums.push(totalOf(rolls)!)
  }
  expect(strikes / (games * FRAMES)).toBeGreaterThan(0.05)
  expect(strikes / (games * FRAMES)).toBeLessThan(0.5)
  expect(spares).toBeGreaterThan(0)
  expect(sums.reduce((p, q) => p + q, 0) / games).toBeGreaterThan(80)
  expect(sums.reduce((p, q) => p + q, 0) / games).toBeLessThan(210)
}, 20_000)
it('has a moment that is short enough for the fastest ball', () => expect(TICK * 30).toBeLessThan(0.2))
it('goes the same way for whoever only hears how the ball left the hand', () => {
  for (let i = 0; i < 12; i++) {
    const [mine, theirs] = [alley(60), alley(60)]
    const how = regular(mine, 0.6, i)
    for (const k of ['x', 'turn', 'power', 'spin'] as const) how[k] = Math.round(how[k] * 1e5) / 1e5
    send(mine, how)
    // however many moments fit into one picture there
    send(theirs, JSON.parse(JSON.stringify(how)) as typeof how)
    expect(played(theirs)).toBe(played(mine))
    expect(standing(theirs)).toEqual(standing(mine))
  }
})
