import { expect, it } from 'vitest'
import { against, BENCH, BENCH_ASKS, BOARD, BOARD_OUT, BUILD, CHANNELS, chair, chairs, concern, DELEGATES, DENIES, fits, GUESTS, NOES, NOES_OUT, type No, type Pick3, read, PROMISE, SIGNING, SPEECH, TILDA_HEARS, TOO_EARLY, TRAYS, tune, TWELVE } from './assembly'
import { PEOPLES } from '../people/peoples'
import { QUESTS } from './story'

const ids = DELEGATES.map((d) => d.id)
it('has a table that can be begun anywhere, and closes in one way only', () => {
  expect(DELEGATES.map((d) => d.copy).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  for (let turn = 0; turn < 9; turn++) {
    const places: (string | null)[] = Array(9).fill(null)
    // from the first one on to both sides, as it comes
    for (const i of [0, 1, 8, 2, 7, 3, 4, 6, 5]) {
      const at = (i + turn) % 9
      expect(ids.filter((id) => fits(places, id, at))).toEqual(i ? [ids[i]] : ids)
      places[at] = ids[i]
    }
    expect(places.every(Boolean)).toBe(true)
  }
  // not on top of another, and not somewhere on its own
  expect(fits([ids[0], ...Array(8).fill(null)], ids[4], 4)).toBe(false)
  expect(fits([ids[0], ...Array(8).fill(null)], ids[1], 0)).toBe(false)
})
it('always has one more chair than people, and saves nothing for it', () => {
  const at = (...done: string[]) => ({ done })
  expect([chairs(at()), chairs(at('launch')), chairs(at('concern')), chairs(at('concern', 'launch', 'census'))]).toEqual([0, 0, 10, 12])
  expect(chairs(at('concern', ...GUESTS.map((g) => g.after))) - DELEGATES.length - GUESTS.length).toBe(1)
  for (const g of GUESTS) expect(g.after === 'launch' || QUESTS.some((q) => q.id === g.after), g.after).toBe(true)
})
it('has one sentence in each hall that nobody minds, and it is the same choice', () => {
  const all = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((c): Pick3 => [a, b, c])))
  const fine = (noes: No[]) => all.filter((at) => !against(noes, at).length)
  expect([fine(NOES), fine(NOES_OUT)]).toEqual([[[2, 2, 2]], [[2, 2, 2]]])
  expect(read(BOARD, [2, 2, 2])).toBe('We lend what we have, all at the same moment, until lunch.')
  expect(read(BOARD_OUT, [2, 2, 2])).toBe('We say what we owe, all at the same moment, until lunch.')
  expect(NOES.map((n) => n.who).sort()).toEqual([...ids].sort())
  for (const n of NOES_OUT) expect(PEOPLES.some((p) => p.id === n.who), n.who).toBe(true)
})
it('counts as many things as there are to do', () => {
  const many = (steps: { on: string[]; many?: number }[], on: string) => steps.find((t) => t.on[0] === on)!.many
  const [first, second] = [concern('').steps, chair([]).steps]
  expect([many(first, 'concern:build'), many(first, 'concern:place'), many(second, 'chair:tray')]).toEqual([BUILD.length, DELEGATES.length, TRAYS.length])
  expect(new Set(BUILD.map((b) => b.id)).size).toBe(BUILD.length)
  for (const t of TRAYS) expect(PEOPLES.some((p) => p.id === t.who), t.who).toBe(true)
  expect(CHANNELS).toHaveLength(12)
  expect(TWELVE + 1).toBe(12)
})
it('says nothing on earth that is only said out there', () => {
  const all = JSON.stringify([concern(''), DELEGATES, BUILD, TOO_EARLY, NOES, CHANNELS, BENCH, BENCH_ASKS, TILDA_HEARS, SIGNING, DENIES])
  expect(all).not.toMatch(/alien|your planet|\bPells?\b|\bPim|\bBend\b|sock/i)
  // the letters that can come before you have been at the Layover
  expect(JSON.stringify(GUESTS.filter((g) => ['launch', 'far'].includes(g.after)))).not.toMatch(/alien|your planet|universe/i)
})
it('has everybody hear of the portal from somebody else, so that nobody began it', () => {
  const told = DELEGATES.map((d) => ids.filter((o) => new RegExp({ line: 'Rome', washington: 'Washington' }[o] ?? o, 'i').test(d.heard)))
  expect(told.every((t) => t.length === 1)).toBe(true)
  // whoever one begins with, one comes by all nine and is back
  let at = ids[0]
  const seen = new Set<string>()
  while (!seen.has(at)) { seen.add(at); at = told[ids.indexOf(at)][0] }
  expect([seen.size, at]).toEqual([9, ids[0]])
})
it('ends with a sentence on earth, and with listening out there', () => {
  expect(JSON.stringify(SIGNING)).toContain(PROMISE)
  for (const [who] of SIGNING) expect(!who || ids.includes(who), who).toBe(true)
  expect(chair([]).steps.at(-1)!.on).toEqual(['chair:sit'])
  // nobody knows whether one has heard who has her
  expect(JSON.stringify([SPEECH, DENIES])).not.toMatch(/Tilda|Washington|soldiers from/)
  for (const made of [true, false]) expect(tune([], made).steps.map((t) => t.on[0])).toEqual(['land:layover', 'tune:bell', 'tune:dial'])
})
