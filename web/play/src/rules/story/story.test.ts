import { expect, test } from 'vitest'
import { after } from './deeds'
import { bill, count, covers, fits, ofPlant, ofStone, plus } from '../things/goods'
import { LETTERS, waiting } from './mail'
import { body, siteNamed } from '../space/planets'
import { lifeOf } from '../space/species'
import { numberOf } from './episodes'
import { BUILT, WORLD } from './journey'
import { holders, MESS, PLACE_OF, SCULPTOR, statue } from './trail'
import { ASIDE } from './aside'
import { askOf, built, carried, choresLeft, doorNeeds, doorTo, errand, errandNeeds, FIRST, flies, GODLY, left, make, move, NEW, open, PARTS, plugged, POCKETS, QUESTS, ROOM, rode, roomAtHome, shut, type Story, stepOf, tell, WRECK } from './story'
import { unheard } from '../people/voices'

const start: Story = { ...NEW, begun: true }
/** With the cutter in hand, and all of the ordinary day behind. */
const armed: Story = { ...start, kit: ['cutter'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'bench')).map((q) => q.id) }
const run = (s: Story, ...all: (string | [string, number])[]) => all.reduce((s, e) => tell(s, ...(typeof e === 'string' ? [e] : e) as [string, number?]).story, s)
/** Everything up to the leaf blower, the way one step asks for it after the other. */
const upTo = (id: string) => QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).flatMap((q) => q.steps.flatMap((t) => Array<string>(t.many ?? 1).fill(t.on[0])))
const BREAKFAST = ['use:fridge']

const ids = (s: Story) => open(s).map((q) => q.id)
test('one thing leads to the next, and never to more than three at once', () => {
  expect(open(NEW)).toEqual([])
  expect(ids(start)).toEqual(['up'])
  let s = run(start, ...BREAKFAST)
  expect(ids(s)).toEqual(['dishes', 'plant', 'laundry'])
  expect(ids(run(s, 'dish', 'dish', 'dish', 'use:sink'))).toEqual(['plant', 'laundry', 'trash'])
  // played one quest after the other, there is always something to do
  s = start
  for (const q of QUESTS.slice(0, QUESTS.findIndex((o) => o.id === 'bureau'))) {
    expect(ids(s)).toContain(q.id)
    expect(ids(s).length).toBeLessThanOrEqual(3)
    for (const t of q.steps) s = run(s, [t.on[0], t.many ?? 1])
  }
  expect(ids(s)).toEqual(['bureau'])
  expect(ids(run(start, ...upTo('blower')))).toEqual(['blower'])
})
test('what has been ordered is waited for, and not asked for again', () => {
  const buy = QUESTS.find((q) => q.id === 'plug')!.steps.find((t) => t.on.includes('bought:plug'))!
  expect(askOf(start, buy, true)).toBe(buy.say)
  expect(askOf(start, buy, false)).toBe(buy.say)
  expect(askOf({ ...start, parcels: [{ what: 'plug', due: 0 }] }, buy, true)).toBe(buy.wait)
  const letter = QUESTS.find((q) => q.id === 'mail')!.steps[0]
  expect(askOf(start, letter, false)).toBe(letter.wait)
  expect(askOf(start, letter, true)).toBe(letter.say)
})
test('the car waits for the pile, and for nothing that can wait as well', () => {
  let s = run(start, ...BREAKFAST)
  expect(choresLeft(s)).toEqual(['laundry'])
  s = run(s, 'laundry', 'use:washer')
  expect(choresLeft(s)).toEqual([])
  expect(choresLeft(run(start, ...upTo('blower')))).toEqual([])
  expect(choresLeft(armed)).toEqual([])
})
test('what one picks up at home is in the bag until it is where it belongs', () => {
  const s = run(start, ...BREAKFAST)
  expect(carried(s)).toEqual([])
  expect(carried(run(s, 'dish', 'dish', 'laundry'))).toEqual([{ kind: 'dish', many: 2 }, { kind: 'laundry', many: 1 }])
  expect(carried(run(s, 'dish', 'dish', 'dish', 'use:sink', 'trash'))).toEqual([{ kind: 'trash', many: 1 }])
})
test('a step only counts once the one before it is done, and has its say once', () => {
  const s = run(start, ...BREAKFAST)
  expect(run(s, 'use:dishwasher', 'bin')).toBe(s)
  const mugs = QUESTS.find((q) => q.id === 'dishes')!
  expect(stepOf(run(s, 'dish', 'dish'), mugs)).toMatchObject({ i: 0, now: 2, many: 3 })
  expect(tell(run(s, 'dish', 'dish'), 'dish').said).toEqual([])
  expect(tell(run(s, 'dish', 'dish', 'dish'), 'use:sink').said).toEqual([mugs.steps[1].then])
})
/** What the story is about, without the short ones beside the road, and what can wait. */
const onward = (s: Story) => open(s).filter((q) => !q.spare && !ASIDE.includes(q)).map((q) => q.id)
test('the world opens with the cutter, and not before', () => {
  let s = run(start, ...upTo('blower'), 'look', 'fix', 'fix', 'fix')
  expect(shut(s)).toBe(true)
  s = run(s, 'met')
  expect([shut(s), s.kit]).toEqual([false, ['cutter']])
  expect(onward(s)).toEqual(['bench'])
  expect(onward(armed)).toEqual(['bench'])
  expect(shut(GODLY)).toBe(false)
})
test('no quest asks for the cutter or the gun before somebody has it', () => {
  /** All that has to be done before a quest. */
  const before = (id: string): Set<string> => new Set((QUESTS.find((q) => q.id === id)?.after ?? []).flatMap((a) => [a, ...before(a)]))
  const gives = (part: string) => QUESTS.find((q) => q.pays?.part === part)!.id
  expect([gives('cutter'), gives('portalgun')]).toEqual(['blower', 'gun'])
  for (const q of QUESTS.filter((o) => !o.soon)) {
    const has = before(q.id)
    const words = [...(q.hello ?? []), ...q.steps.flatMap((t) => [t.say, t.then ?? ''])].join(' ')
    const asks = q.steps.flatMap((t) => t.on)
    if (/\b(your|a|the) cutter\b/i.test(words) || asks.some((o) => /^(cut:|thin:|tap:|mine:)/.test(o))) expect(has.has('blower'), `${q.id} needs the cutter`).toBe(true)
    if (/your portal gun/i.test(words) || asks.some((o) => /^(opened$|blue$|brew:|gold:fill)/.test(o))) expect(has.has('gun'), `${q.id} needs the gun`).toBe(true)
  }
})
test('it can be played to the end, on what its quests pay and ask for', () => {
  let s = armed
  for (const q of QUESTS.filter((q) => !s.done.includes(q.id) && !q.soon)) {
    // in the order they are written down there is always the next one, and never a long list next to it. What can't be seen coming is in no list
    if (q.hush) expect(ids(s)).not.toContain(q.id)
    else expect(ids(s)[0]).toBe(q.id)
    expect(onward(s).length, ids(s).join()).toBeLessThanOrEqual(5)
    for (const step of q.steps) s = tell(s, step.on[0], step.many ?? 1).story
  }
  expect(open(s)[0].id).toBe('errand0')
  s = tell(s, 'errand').story
  expect(open(s)[0].id).toBe('errand1')
})
test('nobody flies before their ship is home, whole and started', () => {
  expect([flies(armed), built(armed), doorTo(armed)?.site]).toEqual([false, null, undefined])
  let s = run(after({ ...armed, at: { bench: [] } }, { do: 'hatch', home: 'house', x: 12, y: 0.1, z: -20, turn: 90 })!.story, 'land:lab', 'bench:look')
  expect([onward(s), doorTo(s)]).toEqual([['bureau'], null])
  s = run(s, 'stamp', 'bureau:ask')
  expect([onward(s), s.tank]).toEqual([['lost'], { charge: 1 }])
  s = run(s, 'land:lostfound', 'lost:ask', 'sock', 'sock', 'sock', 'lost:sign')
  // she gives the gun away once she has seen what they bring back, and not before
  expect([onward(s), s.kit.includes('portalgun')]).toEqual([['gun'], false])
  s = run(s, 'gun:take')
  expect([onward(s), s.kit.includes('portalgun'), doorTo(s)]).toEqual([['shot'], true, null])
  s = run(s, 'blue')
  // her door is there for what the gun can't find, and stays as long as one is on foot, since a tap takes rock and fiber
  expect([onward(s), doorTo(s)]).toEqual([['yard', 'capital'], FIRST])
  s = run(s, `land:${FIRST.site}`, ...Array(12).fill('cut:rock'), ...Array(8).fill('cut:fiber'), 'home', 'store')
  expect(doorTo(s)).toEqual(FIRST)
  s = run(s, 'capital', 'capital:ask')
  expect(onward(s)).toEqual(['pages', 'office'])
  // once around the world, and it turns to the moon
  s = { ...s, done: [...s.done, ...WORLD.map((q) => q.id), 'launch'] }
  expect(onward(s)).toEqual(['pages', 'wreck'])
  // the notebook can wait for as long as one likes
  s = run(s, 'notebook', 'idea:hungry', 'idea:spots', 'idea:line')
  s = { ...s, done: [...s.done, 'loud', 'wet', 'hot', 'fed'] }
  expect([doorTo(s), left(s), built(s)]).toEqual([WRECK, { pieces: 4, hull: true }, null])
  s = run(s, 'land:wreck', 'wreck', 'wreck', 'wreck')
  expect([left(s), carried(s)]).toEqual([{ pieces: 1, hull: true }, [{ kind: 'piece', many: 3 }]])
  s = run(s, 'wreck', 'rope')
  expect([left(s), built(s), carried(s)]).toEqual([{ pieces: 0, hull: false }, 0, [{ kind: 'piece', many: 4 }]])
  // the rest of it is at home, and was a trash can until now
  s = run(s, 'home', 'junk')
  expect([onward(s), built(s), carried(s), doorTo(s)]).toEqual([['scrap'], 0, [{ kind: 'piece', many: 4 }, { kind: 'junk', many: 1 }], WRECK])
  s = run(s, 'junk', 'junk', 'junk', 'ship:part')
  expect([onward(s), built(s), carried(s)]).toEqual([['ship'], 1, [{ kind: 'piece', many: 3 }, { kind: 'junk', many: 4 }]])
  // she makes it when it is its turn, and not before
  const rich = { ...s, stash: PARTS.starter.cost }
  expect(make(rich, 'starter')).toBe(null)
  s = run(s, 'ship:part', 'ship:part', 'ship:part', 'ship:part', 'ship:part')
  expect([built(s), carried(s)]).toEqual([6, [{ kind: 'junk', many: 2 }]])
  s = run(s, 'ship:part', 'ship:part', 'hubcap', 'hubcap', 'hubcap')
  expect([built(s), carried(s)]).toEqual([8, [{ kind: 'hubcap', many: 3 }]])
  // her door always leads to something that is still missing
  expect(doorTo(s)).toEqual(FIRST)
  expect(doorTo({ ...s, goods: { rock: 30, fiber: 20 } })).toEqual(WRECK)
  expect(doorTo({ ...s, goods: { metal: 12, rock: 30 } })).toEqual(FIRST)
  expect(make(s, 'starter')).toBe(null)
  s = make({ ...s, goods: { metal: 12 }, stash: { rock: 40, fiber: 20 } }, 'starter')!
  expect([s.goods, s.stash]).toEqual([{}, { rock: 10 }])
  s = run(s, 'made', 'made:starter', 'ship:fix', 'ship:fix')
  // and once nothing is missing, it goes to the moon and back for good
  expect([flies(s), doorNeeds(s), doorTo(s), carried(s)]).toEqual([false, null, WRECK, []])
  s = run(s, 'ship:fix')
  expect([flies(s), built(s), onward(s)]).toEqual([true, 8, ['tinker']])
  expect(flies(GODLY)).toBe(true)
})
test('the door on the moon is dead until somebody has found its plug and pushed it in', () => {
  const before = { ...armed, done: [...armed.done, 'yard', 'bench', 'bureau', 'lost', 'gun', 'shot', 'capital', ...WORLD.map((q) => q.id)] }
  let s = run(before, 'pad:see', 'pad:ask', 'pad:suit', 'pad:lift', 'pad:seat', 'ride:go', 'ride:stage', 'ride:stage', 'ride:switch')
  expect([rode(s), plugged(s), doorTo(s)]).toEqual([false, false, FIRST])
  s = run(s, 'ride:window', 'land:base', 'rover:take', 'land:wreck')
  // one has landed, and nothing there counts before the door runs. Whoever goes home by the menu gets the short ride
  expect([rode(s), plugged(s), ids(s).includes('wreck')]).toEqual([true, false, false])
  expect(run(s, 'wreck', 'rope')).toEqual(s)
  s = run(s, 'door:look', 'door:out')
  expect(plugged(s)).toBe(false)
  s = run(s, 'door:in', 'land:wreck')
  expect([plugged(s), doorTo(s), s.done.includes('launch'), s.at.wreck]).toEqual([true, WRECK, true, [1]])
  expect(left(run(s, 'wreck'))).toEqual({ pieces: 3, hull: true })
})
test('nobody knows how to make green before they have mixed it, and it is nothing to be built', () => {
  const q = QUESTS.find((o) => o.pays?.part === 'door')!
  expect([q.id, q.steps.at(-1)!.on]).toEqual(['awake', ['mix:three']])
  expect(Object.keys(PARTS)).not.toContain('door')
})
test('what is put into the funnel is on the shelf when one gets there', () => {
  const s: Story = { ...start, kit: ['cutter', 'portalgun'], things: { duck: 1 }, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'red')).filter((q) => !q.soon).map((q) => q.id), at: { red: [1] } }
  const put = after(s, { do: 'leave', what: 'duck' })!.story
  expect([put.left, put.things, put.done.includes('red'), ids(put)[0]]).toEqual(['duck', {}, true, 'downstairs'])
  const there: Story = { ...put, at: { downstairs: [1, 1, 1, 1, 1, 3, 1] } }
  expect(after(there, { do: 'tell', what: 'below:shelf', many: 1 })!.story.at.downstairs).toHaveLength(8)
  expect(after({ ...there, left: '' }, { do: 'tell', what: 'below:shelf', many: 1 })).toBe(null)
})
test('once Tilda is gone nobody hears from her', () => {
  const gone = QUESTS.findIndex((q) => q.id === 'gone')
  const behind = (id: string): string[] => (QUESTS.find((q) => q.id === id)!.after ?? []).flatMap((a) => [a, ...behind(a)])
  const before = new Set(behind('gone'))
  // whatever she begins, she has begun before that, or it can't begin any more
  for (const q of QUESTS.slice(0, gone)) if (q.hello && !q.from && !q.until && !q.spare) for (const id of q.after ?? []) expect(before, q.id).toContain(id)
  // and what can wait until then is simply there, without a word from her
  const late: Story = { ...start, kit: ['cutter', 'portalgun'], done: QUESTS.slice(0, gone).map((q) => q.id).filter((id) => id !== 'opening') }
  expect([ids(late).includes('opening'), unheard(late, QUESTS.find((q) => q.id === 'opening')!)]).toEqual([true, false])
  for (const q of QUESTS.slice(gone)) if (q.hello) expect(q.from, q.id).toBeTruthy()
  const s: Story = { ...start, kit: ['cutter', 'portalgun'], done: [...before, 'opening'] }
  expect(ids(s)).not.toContain('mess')
  expect(ids({ ...s, at: { mess: [1] } })).toContain('mess')
})
test('around the world there is one thread, and those who have written can all be visited, in any order or not at all', () => {
  const [first, last] = ['tower', 'pin'].map((id) => QUESTS.findIndex((q) => q.id === id))
  const visits = QUESTS.slice(first, last).filter((q) => q.spare).map((q) => q.id)
  for (const id of ['seconds', 'henge', 'copy', 'row', 'souvenir', 'opening', 'mess']) expect(visits).toContain(id)
  // all of them have written by then, and none of them calls
  const written: Story = { ...armed, done: [...QUESTS.slice(0, first).map((q) => q.id), 'tower', 'borrowed'] }
  for (const id of ['seconds', 'copy', 'row', 'souvenir']) expect([id, open(written).some((q) => q.id === id), unheard(written, QUESTS.find((q) => q.id === id)!)]).toEqual([id, true, false])
  const aside = [...visits, ...ASIDE.map((q) => q.id)]
  const ids = (s: Story) => open(s).map((q) => q.id).filter((id) => !aside.includes(id))
  const from: Story = { ...armed, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'tower')).map((q) => q.id) }
  const trail = QUESTS.slice(QUESTS.findIndex((q) => q.id === 'tower'), QUESTS.findIndex((q) => q.id === 'pin') + 1).map((q) => q.id).filter((id) => !aside.includes(id))
  expect(trail).toEqual(['tower', 'borrowed', 'hands', 'orange', 'concern', 'pin'])
  trail.forEach((id, i) => expect(ids({ ...from, done: [...from.done, ...trail.slice(0, i)] })).toEqual([id]))
  // and nobody gets to the pin without all of it
  const behind = (id: string): string[] => (QUESTS.find((q) => q.id === id)!.after ?? []).flatMap((a) => [a, ...behind(a)])
  expect(trail.slice(0, -1).filter((id) => !behind('pin').includes(id))).toEqual([])
  for (const id of visits) expect(behind('pin'), id).not.toContain(id)
})
test('going back in time solves nothing, and what it breaks stays broken', () => {
  for (const q of QUESTS) expect([q.id, (q.after ?? []).filter((id) => id === 'opening' || (id === 'mess'))]).toEqual([q.id, q.id === 'mess' ? ['opening'] : []])
  const at = (done: string[], n: number) => statue({ done, at: { mess: MESS.steps.map((_, i) => (i < n ? 1 : 0)) } })
  expect([at([], 0), at(['opening'], 0), at(['opening'], 1), at(['opening'], 2), at(['opening'], 3), at(['opening', 'mess'], 4)]).toEqual([0, 1, 1, 2, 3, 3])
  expect(SCULPTOR.first.say).toHaveLength(SCULPTOR.first.ask.length)
})
test('no place on the trail is left out by mistake', () => {
  const all = holders('')
  expect(Object.keys(all).sort()).toEqual(Object.keys(PLACE_OF).sort())
  for (const q of Object.values(all)) { expect(numberOf(q.chapter), q.chapter).toBeTruthy(); expect(QUESTS.some((o) => o.id === q.id)).toBe(BUILT[PLACE_OF[q.id]]) }
})
test('there is always enough left to get the starter with', () => {
  // the door to all of it stays open until one has it, and everything else that takes metal comes later
  for (const [k, p] of Object.entries(PARTS)) if (k !== 'starter') expect(p.after).toBeTruthy()
  expect(count(PARTS.starter.cost)).toBeLessThan(POCKETS)
})
test('every quest can be reached, and everybody is told what to do', () => {
  for (const q of QUESTS) {
    for (const id of q.after ?? []) expect(QUESTS.some((o) => o.id === id)).toBe(true)
    expect(q.steps.length).toBeGreaterThan(0)
  }
  for (let n = 0; n < 40; n++) expect(Object.values(errandNeeds(n))[0]).toBeGreaterThan(0)
  expect(new Set(Array.from({ length: 40 }, (_, n) => errand(n).say)).size).toBeGreaterThan(4)
})
test('parts take what they are made of', () => {
  expect(make({ ...start, goods: PARTS.blade.cost }, 'blade')).toBe(null)
  expect(make(armed, 'blade')).toBe(null)
  expect(make({ ...armed, goods: PARTS.blade.cost }, 'blade')).toBe(null)
  const s = make({ ...armed, kit: ['cutter', 'starter'], goods: { ...PARTS.blade.cost, rock: 3 } }, 'blade')!
  expect(s.kit).toEqual(['cutter', 'starter', 'blade'])
  expect(s.goods).toEqual({ rock: 3 })
  expect(make(s, 'blade')).toBe(null)
})
test('pockets and bins hold so much and no more, and the bench takes from both', () => {
  const full = { ...start, goods: { rock: 100, oddium: 1 }, stash: { rock: 390 } }
  const s = move(full, full.goods, 'stash')
  expect([s.goods, s.stash]).toEqual([{ rock: 91 }, { rock: 399, oddium: 1 }])
  expect(move(s, { rock: 1 }, 'stash')).toBe(s)
  expect(roomAtHome({ ...s, drawers: 1 })).toBe(700)
  expect(count(move({ ...start, stash: { rock: 300 } }, { rock: 300 }, 'goods').goods)).toBe(POCKETS)
  const made = make({ ...armed, kit: ['cutter', 'portalgun', 'starter'], goods: { metal: 8 }, stash: { metal: 8, crystal: 9 } }, 'blade')!
  expect([made.goods, made.stash]).toEqual([{}, { metal: 6, crystal: 5 }])
  expect(fits({ rock: 9, oddium: 2 }, 4)).toEqual({ oddium: 2, rock: 2 })
})
test('the mail comes when there is a reason for it, and each letter once', () => {
  expect(waiting(start)).toEqual([])
  const s = run(start, ...upTo('mail'))
  expect(waiting(s).map((l) => l.id)).toEqual(['lawn'])
  expect(waiting({ ...s, read: ['lawn'] })).toEqual([])
  // the quest that asks for a letter always has one to read
  expect(waiting({ ...s, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'blower')).map((q) => q.id), read: ['lawn'] }).map((l) => l.id)).toEqual(['thursday'])
  expect(new Set(LETTERS.map((l) => l.id)).size).toBe(LETTERS.length)
  for (const l of LETTERS) if (l.after) expect(QUESTS.some((q) => q.id === l.after && !q.soon)).toBe(true)
})
test('what is missing is delivered for money', () => {
  const cost = { rock: 30, metal: 16, crystal: 6 }
  expect(bill({}, cost, 400)).toEqual({ uses: {}, cash: 400 })
  expect(bill(cost, cost, 400).cash).toBe(0)
  const half = bill({ rock: 30 }, cost, 400)
  expect(half.cash).toBeGreaterThan(200)
  expect(half.cash).toBeLessThan(400)
  expect(half.uses.rock).toBe(30)
  expect(covers(plus({ rock: 5 }, { rock: 2 }, -1), { rock: 3 })).toBe(true)
})
test('the first door leads somewhere green, with somebody friendly, and enough to cut', () => {
  const b = body(FIRST.space)
  expect(siteNamed(FIRST.site)?.on).toBe(FIRST.space)
  expect(b.world?.kind).toBe('lush')
  const { plants, beasts } = lifeOf(b)
  expect(plants.length).toBeGreaterThan(2)
  expect(beasts.some((a) => !a.shy)).toBe(true)
  expect(ofStone(b, 0.5, 0.5)).toEqual({ rock: 2 })
  expect(ofStone(b, 2.4, 0.1)).toMatchObject({ crystal: 2, oddium: 1 })
  expect(ofStone(body('moon'), 1, 0.5).metal).toBeGreaterThan(0)
  expect(ofPlant('cap', 9).goo).toBeGreaterThan(0)
})
test('lets the laundry go on into the dryer whenever somebody feels like it', () => {
  const s = run(start, 'use:fridge', 'laundry', 'use:washer')
  expect(ids(s)).toContain('dryer')
  expect(carried(run(s, 'wet'))).toEqual([{ kind: 'wet', many: 1 }])
  expect(run(s, 'wet', 'use:dryer').done).toContain('dryer')
})
test('nobody ever has to extend the storage for the story', () => {
  const costs = Object.values(PARTS).map((p) => count(p.cost)).sort((a, b) => b - a)
  // anything at the bench fits into the pockets, and the four dearest together into the drawers as they come
  expect(costs[0]).toBeLessThan(POCKETS)
  expect(costs[0] + costs[1] + costs[2] + costs[3]).toBeLessThan(ROOM)
})

test('leaves one portal at home once the gate in the lab runs', () => {
  const s = { ...GODLY, done: GODLY.done.filter((id) => id !== 'ring') }
  expect(doorTo(s)).toEqual(WRECK)
  expect(doorTo(GODLY)).toBe(null)
})
