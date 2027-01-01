import { numbers } from '../story/records'
import { MARKS, titles } from '../story/achievements'
import { ACTS } from '../story/episodes'
import { ASIDE } from '../story/aside'
import { expect, it } from 'vitest'
import type { Berth } from '../space/calling'
import { content } from './content'
import { after, type Deed } from '../story/deeds'
import { AFTER, ENOUGH, HOURS, places, TONIGHT } from '../story/evening'
import { schemas, world } from './exported'
import { ALL_FLUIDS, REACHES } from '../things/fluids'
import { CROPS } from '../things/garden'
import { ALL_GOODS, type Load } from '../things/goods'
import { LETTERS } from '../story/mail'
import { dayOf, type Ware, WARES, WORK, type Work } from '../story/money'
import { FILL, mainline } from '../story/mainline.fixture'
import { MINE } from '../lab/mine'
import { RING } from '../lab/ring'
import { IDEAS, PAGES } from '../story/notebook'
import { ALL_PETS } from '../people/pets'
import { dice } from './rough'
import { falls, NEW, open, PARTS, QUESTS, type Story, stepOf } from '../story/story'
import { ALL_BOUGHT, ALL_STORES, type Bought, type Homely, HOMELY, stockOf } from '../things/boutiques'
import type { Leaving } from '../story/leaving'
import { type Trinket, TRINKETS } from '../things/shop'
import { ALL_ARTICLES, type ArticleId, stockNow, TRADING } from '../things/stock'
import { LEARN } from '../lore/learnt'
import { ENGINES } from '../space/warp'
import { type Thin, THIN } from '../story/taps'

// both of these fail when the rules changed and the files did not: run "npm run content", and then the tests of the server
it('writes the rules down for the server', async () => {
  await expect(`${JSON.stringify(content(), null, 1)}\n`).toMatchFileSnapshot('../../../../../internal/content/content.json')
})
it('writes down the rest that the server has to know', async () => {
  // the site tells the same story, under the same names
  await expect(`${JSON.stringify(ACTS, null, 1)}\n`).toMatchFileSnapshot('../../../../www/lib/episodes.json')
  await expect(`${JSON.stringify(world(), null, 1)}\n`).toMatchFileSnapshot('../../../../../internal/content/world.json')
  await expect(`${JSON.stringify(schemas(), null, 1)}\n`).toMatchFileSnapshot('../../../../../internal/content/schemas.json')
  // the one of the home file, for everybody: the site hands it out
  await expect(`${JSON.stringify({ $id: 'https://exoverse.io/schemas/home/1.json', title: 'A home for Exoverse', ...(schemas().form as object) }, null, 1)}\n`).toMatchFileSnapshot('../../../../www/public/schemas/home/1.json')
})

const BEDS = ['yard 0', 'laid box']
/** Something in the garden: of what is asked for, or sowing. Few squares, so that things get in each other's way. */
function grow(what: string | undefined, roll: () => number): Deed {
  const [bed, square] = [BEDS[Math.floor(roll() * 2)], Math.floor(roll() * 4)]
  if (what === 'wet') return { do: 'water', bed, squares: roll() < 0.6 ? [0, 1, 2, 3] : [square] }
  if (what === 'picked') return { do: 'pick', bed, square }
  return { do: 'sow', bed, square, crop: CROPS[Math.floor(roll() * CROPS.length)].letter, q: roll() < 0.5 ? 15 : [1, 3, 5, 8, 10, 12][Math.floor(roll() * 6)] }
}
/** Things people do and try, some of them on purpose and some of them nonsense, and what comes of it. The server has to agree on all of it. */
function runs() {
  const [works, wares] = [Object.keys(WORK) as Work[], Object.keys(WARES) as Ware[]]
  const said = [...new Set(QUESTS.flatMap((q) => q.steps.flatMap((t) => t.on))), 'made', 'nothing at all']
  return Array.from({ length: 60 }, (_, n) => {
    const roll = dice(n * 131 + 9)
    const of = <T,>(all: readonly T[]) => all[Math.floor(roll() * all.length)]
    const load = (most: number): Load => Object.fromEntries(ALL_GOODS.filter(() => roll() < 0.4).map((g) => [g, Math.floor(roll() * most)]))
    const rich: Load = Object.fromEntries(ALL_GOODS.map((g) => [g, 60]))
    const from: Story = n % 3 === 0 ? { ...NEW } : { ...NEW, begun: true, kit: n % 3 === 1 ? ['cutter', 'portalgun'] : ['cutter', 'portalgun', 'starter', 'blade', 'door', 'coil', 'lens'], stash: rich, tank: { green: n % 3 && 2, charge: n % 2 }, done: n % 6 === 5 ? QUESTS.filter((q) => !q.soon).map((q) => q.id) : [], errands: n % 9, cash: 150 + (n % 4) * 900, goods: n % 2 ? { rock: 50, metal: 25, oddium: 3 } : {} }
    // every fourth of them is about to repair the mine, or has repaired some of it
    if (n % 4 === 2) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'mine')).map((q) => q.id), goods: { rock: 40, metal: 60, crystal: 9 }, stash: rich, tank: { charge: n % 3 }, ...(n % 8 === 6 && { mine: { built: 1 + (n % 3), at: 1_800_000_000 }, at: { mine: [1, 1, 1, 1, 1].slice(0, 3 + (n % 3)) } }) })
    // and some have a jar in the lab already, and things to put into it
    if (n % 6 === 4) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'mother')).map((q) => q.id), mother: { here: n % 12 === 4, given: [], ate: '', at: 0 }, basket: { l: 3, t: 2, h: 1 } })
    // and some have picked up a stub of chalk
    if (n % 6 === 1) Object.assign(from, { begun: true, kit: ['cutter', 'starter', 'blade', 'chalk'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'lost')).map((q) => q.id) })
    // and some are about to find out what hums under their shed
    if (n % 6 === 3) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade', 'chalk'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'pages')).map((q) => q.id), goods: { rock: 60, fiber: 40, metal: 20 }, stash: n % 12 === 3 ? rich : {}, ideas: n % 12 === 3 ? ['spots', 'line'] : [] })
    // and some stand in front of two thirds of a ring
    if (n % 12 === 11) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade', 'chalk', 'blaster'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'ring')).map((q) => q.id), goods: { metal: 60, rock: 20 }, stash: rich, tank: { charge: 3 }, mine: { built: n % 24 === 11 ? 4 : 3, at: 1_800_000_000 } })
    // and some have a leaf blower without a spark
    if (n % 24 === 9) Object.assign(from, { begun: true, kit: [], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'blower')).map((q) => q.id), at: { blower: [1, 1] }, cash: 90 })
    // some stand in front of the funnel, and have to part with something
    if (n % 12 === 1) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'red')).filter((q) => !q.soon).map((q) => q.id), at: { red: [1] }, bought: ['halo', 'umbrella', 'chair'], on: ['halo'], things: { chair: 1, gnome: 2, coal: 1 }, decor: [{ what: 'lamp', x: 1, y: 2.5, z: 3, turn: 0 }] })
    // and some have had their own green for longer than a day, and one of these doors is the wrong one
    if (n % 12 === 7) Object.assign(from, { begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade', 'chalk', 'blaster', 'door'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'door') + 1).filter((q) => !q.soon).map((q) => q.id), at: n % 24 === 7 ? { ward: [1] } : {}, green: 1_799_990_000, tank: { green: 4, charge: n % 24 === 7 ? 1 : 0 } })
    // some have had things sent home already
    if (n % 3 === 2) Object.assign(from, { things: { gnome: 2, duck: 1 }, decor: [{ what: 'lamp', x: 1, y: 2.5, z: 3, turn: 0 }], parcels: [{ what: 'rug', due: 1_800_000_000 }] })
    let s = from
    // from a few minutes to half a day from one to the next, and once in a while a clock that goes backwards
    // some of them live through the last days of a year
    const late = n % 12 === 9
    let clock = late ? 1_798_600_000 : 1_800_000_000 + n * 7919
    const deeds = Array.from({ length: 70 }, (): { deed: Deed; at: number } => {
      clock += Math.floor(roll() < 0.03 ? -7200 : roll() < 0.8 ? roll() * 400 : roll() * 43_200)
      const now = open(s).filter((q) => !ASIDE.includes(q)).map((q) => stepOf(s, q).step?.on).filter((o) => !!o)
      // most of the time what helps, or nobody would get anywhere
      const next = now.length && roll() < 0.6 ? of(of(now)!) : null
      const [what, which] = next?.split(':') ?? []
      const pick = next ? { cut: 1, mail: 2, made: 3, brew: 4, opened: 5, store: 7, errand: 8, door: which === 'stone' || which === 'spoon' ? 0 : 11, sold: 12, bought: 17, mine: 18, grow: 20, mother: which === 'shelf' ? 6 : 24, room: 10, bench: 10, drawn: 25, idea: 26, tap: 27, drained: 28, ring: 29, leave: 39 }[what] ?? 0 : Math.floor(roll() * 43)
      const deed: Deed =
        late && roll() < 0.5 ? { do: 'find', season: roll() < 0.9 ? 'newyear' : 'midwinter', spot: `12 -7 ${Math.floor(roll() * 4)}` }
        : late && roll() < 0.3 ? { do: 'spy', spot: `12 -7 ${Math.floor(roll() * 4)}` }
        : falls(s, clock) && roll() < 0.6 ? { do: 'tell', what: 'ward:fall', many: 1 }
        // somebody hears what is wanted next, or what has been wanted all along
        : roll() < 0.12 ? { do: 'tell', what: `hear:${(roll() < 0.8 && open(s).length ? of(open(s)) : of(QUESTS)).id}`, many: 1 }
        : pick === 1 ? { do: 'cut', what: which && which !== 'rock' ? { [which]: 3 } : load(12) }
        : pick === 2 ? { do: 'read', letter: of(LETTERS).id }
        : pick === 3 ? { do: 'make', part: (which && which in PARTS ? which : of(Object.keys(PARTS))) as 'blade' }
        : pick === 4 ? { do: 'brew', fluid: of(ALL_FLUIDS) }
        : pick === 5 ? (which || next || roll() < 0.5 ? { do: 'portal', to: of(REACHES) } : { do: 'blue', to: of(['0123456789ab', 'ba9876543210', 'cafecafecafe']) })
        : pick === 6 ? (roll() < 0.6 ? { do: 'drawers' } : { do: 'shelf' })
        : pick === 7 ? { do: 'move', what: roll() < 0.5 ? s.goods : load(80), to: roll() < 0.7 ? 'stash' : 'goods' }
        : pick === 8 ? { do: 'errand' }
        : pick === 9 ? { do: 'begin' }
        : pick === 11 ? (roll() < 0.5 ? { do: 'door' } : { do: 'tell', what: `stamp:${of(['0123456789ab', 'ba9876543210', 'cafecafecafe'])}`, many: 1 })
        : pick === 12 ? { do: 'sell', what: roll() < 0.6 ? Object.fromEntries(Object.entries(s.goods).map(([g, m]) => [g, Math.ceil(m * roll())])) : load(9) }
        : pick === 13 ? { do: 'earn', by: of(works), cash: 1 + Math.floor(roll() * 260) }
        : pick === 14 ? { do: 'pay', cash: 1 + Math.floor(roll() * 90) }
        : pick === 15 ? { do: 'buy', ware: of(wares) }
        : pick === 16 ? { do: 'order', day: dayOf(clock) - (roll() < 0.1 ? 1 : 0), n: Math.floor(roll() * 3) }
        : pick === 17 ? (roll() < 0.6 ? { do: 'fetch', item: 'plug' } : { do: 'mail', what: 'plug' })
        : pick === 18 ? (which && which !== 'empty' ? { do: 'mend', what: which as 'drill' } : roll() < 0.7 ? { do: 'empty' } : { do: 'mend', what: of(MINE).id })
        : pick === 19 ? { do: 'launch' }
        : pick === 20 || pick === 21 ? grow(which, roll)
        : pick === 22 ? { do: 'pull', bed: of(BEDS), square: Math.floor(roll() * 4), q: 1 + Math.floor(roll() * 15) }
        : pick === 23 ? grow(roll() < 0.5 ? 'wet' : 'picked', roll)
        : pick === 24 ? { do: 'feed', crop: of([...Object.keys(s.basket), of(CROPS).letter]) }
        : pick === 25 && roll() < 0.4 ? { do: 'hatch', home: of(['house', 'way 12']), x: -8.5, y: 0.1, z: Math.floor(roll() * 9), turn: 90, ...(roll() < 0.3 && { up: true as const }) }
        : pick === 25 ? { do: 'chalk', x: 12.5, y: 0, z: -3 + Math.floor(roll() * 9), turn: 90 }
        : pick === 26 ? { do: 'pin', a: of(IDEAS.find((i) => i.id === which)?.of ?? PAGES.map((p) => p.id)), b: of(IDEAS.find((i) => i.id === which)?.of ?? PAGES.map((p) => p.id)) }
        : pick === 27 ? { do: 'tap', kind: (which ?? of(THIN)) as Thin, spot: of(['0123456789ab', '0123456789ab', '0123456789ab', 'ba9876543210']) }
        : pick === 28 ? { do: 'drain' }
        : pick === 29 ? (which && which !== 'dial' ? { do: 'fit', what: which as 'left' } : roll() < 0.7 ? { do: 'dial' } : { do: 'fit', what: of(RING).id })
        : pick === 30 ? { do: 'mail', what: roll() < 0.1 ? 'moon' : of(TRINKETS.slice(0, 12)) }
        : pick === 31 ? { do: 'unpack' }
        : pick === 32 ? { do: 'put', what: of<Trinket | Homely>([...(Object.keys(s.things) as Trinket[]), ...(Object.keys(s.things) as Trinket[]), 'duck']), x: 4.25, y: 0.12, z: -7, turn: 45 }
        : pick === 33 ? { do: 'take', n: Math.floor(roll() * 2) }
        : pick === 34 ? { do: 'adopt', pet: roll() < 0.5 ? 'dog' : 'cat' }
        : pick === 35 ? { do: 'get', what: roll() < 0.8 ? of(stockOf(of(ALL_STORES), clock)) : of(ALL_BOUGHT) }
        : pick === 36 ? { do: 'wear', what: of<Bought>([...s.bought, ...s.bought, 'halo']), on: roll() < 0.6 }
        : pick === 37 ? { do: 'put', what: of(HOMELY), x: 2, y: 0, z: 1.5, turn: -30 }
        : pick === 38 ? { do: 'gear', what: 'club' }
        : pick === 40 || pick === 41 ? (() => { const [trade, at] = [of(TRADING), Math.floor(roll() * 4) * 1234]; return { do: 'shop', trade, at, what: of(roll() < 0.9 ? stockNow(trade, at, clock) : ALL_ARTICLES), many: 1 + Math.floor(roll() * roll() * 5) } })()
        : pick === 42 ? { do: 'use', what: of<ArticleId>([...(Object.keys(s.bag) as ArticleId[]), 'apple']) }
        : pick === 39 ? { do: 'leave', what: of<Leaving>(['mug', 'halo', 'gnome', 'lamp', 'chair', 'umbrella', 'coal', 'moon']) }
        : pick === 10 && roll() < 0.25 ? { do: 'over' }
        : { do: 'tell', what: next ?? of(said), many: 1 + Math.floor(roll() * 1.3) }
      s = after(s, deed, clock)?.story ?? s
      return { deed, at: clock }
    })
    s = from
    return { from, steps: deeds.map(({ deed, at }) => { const out = after(s, deed, at); if (!out) return { deed, at }; s = out.story; return { deed, at, story: s, finished: out.finished.map((q) => q.id), begun: out.begun.map((q) => q.id), said: out.said, got: out.got } }) }
  })
}
/** The same for the ship: flown, parked, called and sent elsewhere, twice and in the wrong order. */
function called() {
  const berth = (on: string, site = '', lat = 0, lon = 0, x = 0, z = 0): Berth => ({ on, site, lat, lon, x, z, yaw: 1.25 })
  const places = [berth('earth', '', 12.5, -160.25), berth('earth', '', 12.51, -160.2), berth('earth', '', -44, 179.5), berth('earth', '', -43, -179), berth('moon', 'tycho', 0, 0, 40, -31.5), berth('moon', 'moon 12.5 -8', 0, 0, 1, 2), berth('mars', 'gale'), berth('pluto', 'pluto'), berth('layover'), berth('proximab', 'proximab'), berth('x25b', 'x25b 0 0'), berth('candy', 'sugarfall'), berth('mars', 'tycho'), berth('mars'), berth('lost', 'lostfound')]
  return Array.from({ length: 24 }, (_, n) => {
    const roll = dice(n * 977 + 3)
    const from: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun', 'starter', ...ENGINES.slice(0, n % 4)], done: n % 12 === 11 ? [] : QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'ship') + 1).map((q) => q.id), tank: { charge: 9 }, mine: { built: n % 3 ? 0 : MINE.length, at: 0 } }
    let [s, clock] = [from, 1_800_000_000 + n * 7919]
    const steps = Array.from({ length: 60 }, () => {
      clock += Math.floor(roll() < 0.7 ? roll() * 30 : roll() * 400)
      const [what, at] = [roll(), places[Math.floor(roll() * places.length)]]
      const deed: Deed = what < 0.55 ? { do: 'call', at } : what < 0.7 ? { do: 'recall' } : what < 0.85 ? { do: 'fly', at } : { do: 'park', at }
      const out = after(s, deed, clock)
      if (!out) return { deed, at: clock }
      s = out.story
      return { deed, at: clock, story: s, finished: out.finished.map((q) => q.id), begun: out.begun.map((q) => q.id), said: out.said, got: out.got }
    })
    return { from, steps }
  })
}
const before = (id: string) => QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).filter((q) => !q.soon).map((q) => q.id)
/** Whom one has met and what one has read: it counts from the Layover on, each only so often. */
function learned() {
  return Array.from({ length: 6 }, (_, n) => {
    const roll = dice(n * 311 + 7)
    const from: Story = { ...NEW, begun: true, done: before(n % 3 !== 1 ? 'layover' : n > 3 ? 'ward' : 'claim'), at: n % 3 === 2 ? { layover: [1] } : {} }
    let s = from
    const steps = Array.from({ length: 30 }, (_, i) => {
      const [deed, at]: [Deed, number] = [{ do: 'learn', what: ['people/moth', 'people/moth', 'place/vesper', 'note/nine', 'people/lift', 'who/dolores', 'moment/crossing', 'moment/first-door', 'moment/layover', 'moment/own-green'][Math.floor(roll() * 10)] }, 1_800_000_000 + i]
      const out = after(s, deed, at)
      if (!out) return { deed, at }
      s = out.story
      return { deed, at, story: s, finished: [], begun: [], said: out.said, got: out.got }
    })
    return { from, steps }
  })
}
/** What was achieved, by whoever is somewhere in the story and has done a bit of everything: written down, and once. */
function achieved() {
  const marks = [...MARKS, 'capital:US-CO', 'capital:FR', 'capital:JP', 'capital:nowhere', 'seen:nowhere']
  return Array.from({ length: 24 }, (_, n) => {
    const roll = dice(n * 431 + 29)
    const some = <V>(all: V[], share: number) => all.filter(() => roll() < share)
    const from: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun', ...(n % 2 ? (['starter', 'blade', 'burner', 'fold', 'throat', 'lens'] as const) : [])], done: QUESTS.slice(0, Math.floor((QUESTS.length * n) / 20)).filter((q) => !q.soon).map((q) => q.id), cash: Math.floor(roll() * 20_000),
      lore: Object.fromEntries(some(Object.keys(LEARN), n / 30).map((k) => [k, 1 + Math.floor(roll() * 3)])), stamps: Array.from({ length: n }, (_, i) => `${i}`.padStart(12, 'a')), basket: Object.fromEntries(some(CROPS, 0.5).map((c) => [c.letter, 1])),
      tally: Object.fromEntries(['sold', 'orders', 'picked', 'emptied', 'launched', 'opened', 'brewed', 'drawn', 'doors', 'unpacked', 'fed', 'drained', 'games', 'best', 'used', 'called', 'earned'].map((k) => [k, Math.floor(roll() ** 2 * 700)])), errands: n, mine: { built: n % 5, at: 0 }, rides: some(['moto', 'van', 'cart'] as const, 0.5) as Story['rides'], pets: some([...ALL_PETS], 0.5) }
    let s = from
    const steps = Array.from({ length: 40 }, (_, i) => {
      const r = roll()
      const earned = titles(s)
      const deed: Deed = r < 0.6 ? { do: 'tell', what: marks[Math.floor(roll() * marks.length)], many: 1 } : r < 0.72 ? { do: 'award' } : r < 0.84 ? { do: 'title', what: roll() < 0.2 ? '' : (earned[Math.floor(roll() * earned.length)] ?? 'Moonwalker') } : { do: 'bowl', rolls: Array(20).fill(roll() < 0.4 ? 0 : 4) }
      const at = 1_800_000_000 + i * 60
      const out = after(s, deed, at)
      if (!out) return { deed, at }
      s = out.story
      return { deed, at, story: s, finished: out.finished.map((q) => q.id), begun: out.begun.map((q) => q.id), said: out.said, got: out.got }
    })
    return { from, steps }
  })
}
/** The last evening: the same few places again and again, and new ones, around the number that it takes, and then all of it in the wrong order. */
function evenings() {
  const known = Object.keys(LEARN).filter((k) => !k.startsWith('moment/') && !k.startsWith('who/'))
  return Array.from({ length: 8 }, (_, n) => {
    const roll = dice(n * 577 + 13)
    // some have not been far enough, some are still on their way through, and some lack only a few
    const done = QUESTS.filter((q) => !q.soon && (n % 4 !== 1 || q.id !== AFTER)).map((q) => q.id)
    const bare: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done, at: { downstairs: [1, 1, 1] }, taps: n % 2 ? { loud: { spot: '0123456789ab', level: 1, at: 0 } } : {}, stamps: ['0123456789ab', 'ba9876543210'] }
    const lacks = ENOUGH - places(bare).size - (n % 4 === 2 ? 60 : 6)
    const from: Story = { ...bare, lore: Object.fromEntries(known.filter((k) => !places(bare).has(k)).slice(0, lacks).map((k) => [k, 1])) }
    let s = from
    const steps = Array.from({ length: 90 }, (_, i) => {
      const r = roll()
      const next = HOURS.find((h) => !s.evening.includes(h))
      const deed: Deed = r < 0.3 ? { do: 'learn', what: known[Math.floor(roll() ** 2 * known.length)] } : r < 0.4 ? { do: 'tell', what: `stamp:${['0123456789ab', 'cafecafecafe', 'feedfeedfeed'][Math.floor(roll() * 3)]}`, many: 1 } : r < 0.46 ? { do: 'blue', to: ['0123456789ab', 'cafecafecafe', 'badbadbadbad'][Math.floor(roll() * 3)] } : { do: 'home', what: next && r < 0.75 ? next : HOURS[Math.floor(roll() * HOURS.length)] }
      const at = 1_800_000_000 + i
      const out = after(s, deed, at)
      if (!out) return { deed, at }
      s = out.story
      return { deed, at, story: s, finished: out.finished.map((q) => q.id), begun: out.begun.map((q) => q.id), said: out.said, got: out.got }
    })
    return { from, steps }
  })
}
it('records what comes of what, for the server to do the same', async () => {
  // the last evening is compared even while it is switched off
  const now = TONIGHT.on
  TONIGHT.on = true
  const all = [...runs(), ...called(), ...learned(), ...achieved(), ...evenings()]
  TONIGHT.on = now
  const done = new Set(all.flatMap((r) => r.steps.flatMap((t) => (t.story ? [t.deed.do] : []))))
  expect([...done].sort().length, [...done].join()).toBe(57) // each kind of deed worked at least once
  await expect(`${JSON.stringify(all)}\n`).toMatchFileSnapshot('../../../../../internal/story/testdata/runs.json')
})
it('plays the main line for the server', async () => {
  const { played, stuck, story } = mainline()
  expect(stuck).toEqual([])
  await expect(`${JSON.stringify({ fill: FILL, played, story, numbers: Object.fromEntries([...numbers(story)].filter(([, n]) => n)) })}\n`).toMatchFileSnapshot('../../../../../internal/story/testdata/mainline.json')
})
