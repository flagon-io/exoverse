/**
 * Everything a player can do that changes their story, their goods or their gun, as one rule from how it was to how it is. The
 * browser runs it to answer at once, and the server runs the same one on what it has kept: that one counts.
 */
import { z } from '../base/zod'
import { award, BEEN, CAPITAL, MARKS, more, titles } from './achievements'
import { ALL_FLUIDS, type Fluid, FLUIDS, type Reach, REACHES, TANK, fluidFor } from '../things/fluids'
import { clear, CROPS, cropOf, dig, GROUND, grown, HANDFULS, inGround, sow, takes, thirsty, tuck, water, worth } from '../things/garden'
import { ALL_GOODS, count, covers, fits, type Good, type Load, plus } from '../things/goods'
import { waiting } from './mail'
import { PAID, paysFor, PINS, totalOf } from '../play/bowling'
import { dayOf, HOUR, HOURLY, type ItemId, forSale, isReady, ITEMS, offers, orders, shopping, TIRED, tired, type Ware, WARES, WORK, type Work } from './money'
import { type Berth, fly, park, recall, summon } from '../space/calling'
import { burn, empty, MINE, mend, type Repair } from '../lab/mine'
import { feed } from '../lab/mother'
import { type Page, PAGES, pin } from './notebook'
import { adopt, ALL_PETS, type Pet } from '../people/pets'
import { LEARN, learn } from '../lore/learnt'
import { TOLD } from '../lore/tellers'
import { due, type Hour, HOURS } from './evening'
import { digs, DRAWERS, errand, errandNeeds, falls, flies, knows, make, move, NEW, open, owned, PARTS, past, POCKETS, type Quest, shut, spend, stepOf, type Story, tell, wants } from './story'
import { reached, sails } from '../space/range'
import { dial, fit, RING, type Segment } from '../lab/ring'
import { mail, putUp, takeDown, type Trinket, TRINKETS, unpack } from '../things/shop'
import { ALL_BOUGHT, ALL_GEAR, type Bought, gear, type Gear, get, HOMELY, type Homely, wear } from '../things/boutiques'
import { ALL_LEAVING, leave, type Leaving } from './leaving'
import { ALL_ARTICLES, type ArticleId, ATONCE, shop, SHOPS, TRADING, useUp } from '../things/stock'
import type { Trade } from '../earth/brands'
import { FOUND_AT, SEASONS } from '../season/calendar'
import { find } from '../season/found'
import { spy } from '../people/skulks'
import { drain, SPOT_ID, tap, THIN, type Thin } from './taps'

const LOAD = z.partialRecord(z.enum(ALL_GOODS as [Good, ...Good[]]), z.number().int().min(0).max(2000))
const at = z.number().min(-2000).max(2000)
const bed = z.string().min(1).max(120)
const square = z.number().int().min(0).max(575)
const quarters = z.number().int().min(1).max(15)
/** A home, by its lot. */
const HOME_ID = /^[\w .:-]{1,80}$/
/** How many homes it is remembered for. */
export const HATCHES = 40
/** A place for the ship. */
const berth = z.strictObject({ on: z.string().min(1).max(40), site: z.string().max(80), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180), x: z.number().min(-1e5).max(1e5), z: z.number().min(-1e5).max(1e5), yaw: z.number().min(-10).max(10) }) satisfies z.ZodType<Berth>
const crop = z.enum(CROPS.map((c) => c.letter) as [string, ...string[]])
const page = z.enum(PAGES.map((p) => p.id) as [Page['id'], ...Page['id'][]])
export const DEED = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('begin') }),
  /** From the first morning on. */
  z.strictObject({ do: z.literal('over') }),
  z.strictObject({ do: z.literal('tell'), what: z.string().max(60), many: z.number().int().min(1).max(3) }),
  /** One thing that came apart. */
  z.strictObject({ do: z.literal('cut'), what: LOAD }),
  z.strictObject({ do: z.literal('move'), what: LOAD, to: z.enum(['stash', 'goods']) }),
  z.strictObject({ do: z.literal('read'), letter: z.string().max(40) }),
  z.strictObject({ do: z.literal('make'), part: z.enum(Object.keys(PARTS) as [keyof typeof PARTS, ...(keyof typeof PARTS)[]]) }),
  z.strictObject({ do: z.literal('brew'), fluid: z.enum(ALL_FLUIDS as [Fluid, ...Fluid[]]) }),
  z.strictObject({ do: z.literal('portal'), to: z.enum(REACHES as [Reach, ...Reach[]]) }),
  /** Through a blue one, to a gate that has stamped them: which one, by its number. */
  z.strictObject({ do: z.literal('blue'), to: z.string().regex(/^[0-9a-f]{12}$/) }),
  /** Another row in the wall of drawers in the lab; and Mother's jar, on its shelf. */
  z.strictObject({ do: z.literal('drawers') }),
  z.strictObject({ do: z.literal('shelf') }),
  /** A door on a wall at home, with chalk. */
  z.strictObject({ do: z.literal('chalk'), x: at, y: at, z: at, turn: at }),
  /** The way down to the lab: in which home, and where on its plan. As often as one likes. */
  z.strictObject({ do: z.literal('hatch'), home: z.string().regex(HOME_ID), x: at, y: z.number().min(-40).max(40), z: at, turn: at, up: z.literal(true).optional() }),
  z.strictObject({ do: z.literal('errand') }),
  /** Through one of the doors that stand still. The way back is free, and needs no deed. */
  z.strictObject({ do: z.literal('door') }),
  /** Off the earth in one's own ship. Coming back is free as well. */
  z.strictObject({ do: z.literal('launch') }),
  /** One's own ship: somebody is at its wheel, has got out of it, has called it, or thought better of that. */
  z.strictObject({ do: z.literal('fly'), at: berth }),
  z.strictObject({ do: z.literal('park'), at: berth }),
  z.strictObject({ do: z.literal('call'), at: berth }),
  z.strictObject({ do: z.literal('recall') }),
  /** What comes next in the moon mine, and what is in its crate. */
  z.strictObject({ do: z.literal('mend'), what: z.enum(MINE.map((m) => m.id) as [Repair, ...Repair[]]) }),
  z.strictObject({ do: z.literal('empty') }),
  /** What is missing of the ring in the lab, and a charge to hold it open. */
  z.strictObject({ do: z.literal('fit'), what: z.enum(RING.map((r) => r.id) as [Segment, ...Segment[]]) }),
  z.strictObject({ do: z.literal('dial') }),
  /** The garden: a crop into some quarters of a square, water for a few squares at once, and out again by hand or by trowel. */
  z.strictObject({ do: z.literal('sow'), bed, square, crop, q: quarters }),
  z.strictObject({ do: z.literal('water'), bed, squares: z.array(square).min(1).max(64) }),
  z.strictObject({ do: z.literal('pull'), bed, square, q: quarters }),
  z.strictObject({ do: z.literal('pick'), bed, square }),
  /** A handful for Mother. */
  z.strictObject({ do: z.literal('feed'), crop }),
  /** Two pages of the notebook to each other. */
  z.strictObject({ do: z.literal('pin'), a: page, b: page }),
  /** Somebody met, a place seen, something read: see lore/learnt.ts. */
  z.strictObject({ do: z.literal('learn'), what: z.string().max(60).refine((w) => w in LEARN) }),
  /** Something of the last evening: see evening.ts. */
  z.strictObject({ do: z.literal('home'), what: z.enum(HOURS as [Hour, ...Hour[]]) }),
  /** A tap on a thin spot, or a better one; and what the lines have brought home. */
  z.strictObject({ do: z.literal('tap'), kind: z.enum(THIN as [Thin, ...Thin[]]), spot: z.string().regex(SPOT_ID) }),
  z.strictObject({ do: z.literal('drain') }),
  /** Something that a season has left in the street, and where. */
  z.strictObject({ do: z.literal('find'), season: z.enum(SEASONS.map((s) => s.id) as [string, ...string[]]), spot: z.string().regex(FOUND_AT) }),
  /** Somebody who is extinct was looked in the eye, and where. */
  z.strictObject({ do: z.literal('spy'), spot: z.string().regex(FOUND_AT) }),
  /** Work that pays by the piece, and what was picked up. */
  z.strictObject({ do: z.literal('earn'), by: z.enum(Object.keys(WORK) as [Work, ...Work[]]), cash: z.number().int().min(1).max(10_000) }),
  /** For breakfast, a song, a game: whatever is gone afterwards. */
  z.strictObject({ do: z.literal('pay'), cash: z.number().int().min(1).max(1_000_000) }),
  z.strictObject({ do: z.literal('buy'), ware: z.enum(Object.keys(WARES) as [Ware, ...Ware[]]) }),
  /** What a quest needs, over the counter of a shop. */
  z.strictObject({ do: z.literal('fetch'), item: z.enum(Object.keys(ITEMS) as [ItemId, ...ItemId[]]) }),
  /** Ordered from the Heap, unpacked at the door, put up at home, and packed again. */
  z.strictObject({ do: z.literal('mail'), what: z.enum([...TRINKETS, ...Object.keys(ITEMS)] as [Trinket | ItemId, ...(Trinket | ItemId)[]]) }),
  z.strictObject({ do: z.literal('unpack') }),
  z.strictObject({ do: z.literal('put'), what: z.enum([...TRINKETS, ...HOMELY] as [Trinket | Homely, ...(Trinket | Homely)[]]), x: at, y: at, z: at, turn: at }),
  z.strictObject({ do: z.literal('take'), n: z.number().int().min(0).max(1000) }),
  /** An animal from a shop for pets. */
  z.strictObject({ do: z.literal('adopt'), pet: z.enum(ALL_PETS as [Pet, ...Pet[]]) }),
  /** From one of the stores on Exo, for money or for goods; and on, or off again. */
  z.strictObject({ do: z.literal('get'), what: z.enum(ALL_BOUGHT as [Bought, ...Bought[]]) }),
  z.strictObject({ do: z.literal('wear'), what: z.enum(ALL_BOUGHT as [Bought, ...Bought[]]), on: z.boolean() }),
  /** The few of those things that an ordinary shop on the earth has too. */
  z.strictObject({ do: z.literal('gear'), what: z.enum(ALL_GEAR as [Gear, ...Gear[]]) }),
  /** Over the counter of a shop on the earth: at says which one, by its number. And out of the bag again. */
  z.strictObject({ do: z.literal('shop'), trade: z.enum(TRADING as [Trade, ...Trade[]]), at: z.number().int().min(0).max(SHOPS - 1), what: z.enum(ALL_ARTICLES as [ArticleId, ...ArticleId[]]), many: z.number().int().min(1).max(ATONCE) }),
  z.strictObject({ do: z.literal('use'), what: z.enum(ALL_ARTICLES as [ArticleId, ...ArticleId[]]) }),
  /** Out of the pockets, over the counter of a Bureau. */
  z.strictObject({ do: z.literal('sell'), what: LOAD }),
  /** Something of one's own, on the shelf Downstairs. */
  z.strictObject({ do: z.literal('leave'), what: z.enum(ALL_LEAVING as [Leaving, ...Leaving[]]) }),
  /** One of the orders on the board, which is another one tomorrow. */
  z.strictObject({ do: z.literal('order'), day: z.number().int().min(0).max(1_000_000), n: z.number().int().min(0).max(2) }),
  /** A game of bowling, ball by ball. */
  z.strictObject({ do: z.literal('bowl'), rolls: z.array(z.number().int().min(0).max(PINS)).max(21) }),
  /** Whatever has been achieved and is not written down yet; and what somebody calls themselves, or nothing. */
  z.strictObject({ do: z.literal('award') }),
  z.strictObject({ do: z.literal('title'), what: z.string().max(60) }),
])
export type Deed = z.infer<typeof DEED>
export type Outcome = { story: Story; finished: Quest[]; begun: Quest[]; said: string[]; /** What fit into the pockets. */ got: Load }

/** What only counts when it really happened here, and not because somebody says so. */
export const EARNED = /^(cut:|made|brew:|store$|sold$|order$|bought:|errand$|hatch:place$|opened$|blue$|door$|launch$|mine:|ring:|grow:|mother:|drawn$|stamp$|mail$|idea:|tap:|drained$|leave$|take$)/
/** The first time in a Visitors' Bureau, with its number. */
export const STAMP = /^stamp:[0-9a-f]{12}$/
/** The most that a single stone or plant has in it. */
export const MOST = 60

/** What small jobs have paid so far in the hour that is counted. */
const hourAt = (s: Story, now: number) => (now < s.hour.since || now - s.hour.since >= HOUR ? { since: now, sum: 0 } : s.hour)
/** How things are after a deed, or null where it can't be done. now: in seconds, by the clock of whoever counts. */
export function after(s: Story, d: Deed, now = Math.floor(Date.now() / 1000)): Outcome | null {
  const out = doing(s, d, now)
  if (!out) return null
  // whoever has already made what is asked for, or worked it out, doesn't have to do so again
  for (;;) {
    const has = open(out.story).flatMap((q) => stepOf(out.story, q).step?.on ?? []).find((o) => (o === 'gun:take' && out.story.kit.includes('portalgun')) || out.story.kit.some((p) => o === `made:${p}`) || out.story.ideas.some((i) => o === `idea:${i}`) || (o === 'hatch:place' && Object.keys(out.story.hatch).length > 0) || (o === 'mother:shelf' && out.story.mother.here) || (o === 'store' && !count(out.story.goods) && count(out.story.stash) > 0) || (o === 'take' && count(out.story.goods) > 0) || (o === 'sold' && (out.story.tally.sold ?? 0) > 0))
    if (!has) return out
    heard(out, has, 1)
  }
}
function heard(out: Outcome, what: string, many: number) {
  const t = tell(out.story, what, many)
  if (!t.moved) return
  out.story = t.story
  out.finished.push(...t.finished)
  out.begun.push(...t.begun)
  out.said.push(...t.said)
}
function doing(s: Story, d: Deed, now: number): Outcome | null {
  const out: Outcome = { story: s, finished: [], begun: [], said: [], got: {} }
  const say = (what: string, many = 1) => heard(out, what, many)
  // whoever had an idea before anybody asked for it has it at once when they do
  const think = () => { for (const _ of out.story.ideas) for (const i of out.story.ideas) say(`idea:${i}`) }
  switch (d.do) {
    case 'begin': return s.begun ? null : { ...out, story: { ...s, begun: true } }
    case 'over': return { ...out, story: NEW }
    case 'tell':
      // nobody has seen Pluto who couldn't have got there
      if (EARNED.test(d.what) || !reached(s, d.what)) return null
      // what is on the shelf already can only be shown by whoever has put it there
      if (d.what === 'below:shelf' && !s.left) return null
      if (d.what === 'ward:fall') {
        const q = falls(s, now)
        if (!q) return null
        out.story = { ...s, at: { ...s.at, [q.id]: [] } }
        say(d.what)
        out.begun.push(q)
        return out
      }
      // somebody has heard what a quest is about, and that is how it begins: see voices.ts
      if (d.what.startsWith('hear:')) {
        const q = open(s).find((o) => o.id === d.what.slice(5) && !o.id.startsWith('errand'))
        return !q || s.at[q.id] ? null : { ...out, story: { ...s, at: { ...s.at, [q.id]: [] } } }
      }
      if (STAMP.test(d.what)) {
        const id = d.what.slice(6)
        if (!s.stamps.includes(id) && s.stamps.length < 500) out.story = { ...s, stamps: [...s.stamps, id] }
        say('stamp')
      } else say(d.what, d.many)
      // where somebody has been is kept, whether or not a quest has asked for it
      if ((MARKS.includes(d.what) || CAPITAL.test(d.what)) && !s.been.includes(d.what) && s.been.length < BEEN) out.story = { ...out.story, been: [...s.been, d.what] }
      if (d.what === 'notebook' && out.story !== s) think()
      // the blue one gets a charge out of the gun, or the spare from the trolley when there is none in it
      if (d.what === 'ward:blue' && out.story !== s && (s.tank.charge ?? 0) > 0) out.story = { ...out.story, tank: { ...out.story.tank, charge: s.tank.charge! - 1 } }
      // what one says about the chair is kept, and is said once
      if (out.story !== s && (d.what === 'chair:map' || d.what === 'chair:blank')) out.story = { ...out.story, seat: d.what === 'chair:map' ? 'map' : 'blank' }
      return out.story === s ? null : out
    case 'cut': {
      if (shut(s) || count(d.what) > MOST) return null
      out.got = fits(d.what, POCKETS - count(s.goods))
      if (!count(out.got)) return null
      out.story = { ...s, goods: plus(s.goods, out.got) }
      for (const g of ALL_GOODS) if (out.got[g]) say(`cut:${g}`, out.got[g])
      return out
    }
    case 'move': {
      out.story = move(s, d.what, d.to)
      if (out.story === s) return null
      say(d.to === 'stash' ? 'store' : 'take')
      return out
    }
    case 'read': {
      const l = waiting(s).find((o) => o.id === d.letter)
      if (!l) return null
      out.story = { ...s, read: [...s.read, l.id], goods: plus(s.goods, l.goods ?? {}), cash: s.cash + (l.cash ?? 0) }
      say('mail')
      return out
    }
    case 'make': {
      const next = make(s, d.part)
      if (!next) return null
      out.story = next
      say('made')
      say(`made:${d.part}`)
      return out
    }
    case 'brew': {
      const { needs, cost, makes, soon } = FLUIDS[d.fluid]
      const has = s.tank[d.fluid] ?? 0
      if (soon || !s.kit.includes(needs) || !covers(owned(s), cost) || has + makes > TANK) return null
      out.story = { ...spend(s, cost), tank: { ...s.tank, [d.fluid]: has + makes } }
      out.story = more(out.story, 'brewed', makes)
      say(`brew:${d.fluid}`)
      return out
    }
    case 'portal': {
      const f = fluidFor(s, d.to)
      if (!f) return null
      out.story = { ...s, tank: { ...s.tank, [f]: s.tank[f]! - 1 }, green: s.green || (f === 'green' ? now : 0) }
      out.story = more(out.story, 'opened')
      say('opened')
      return out
    }
    case 'blue': {
      // it only makes one end. The other one is a gate that knows them, and nothing is used up
      if (!s.kit.includes('portalgun') || !s.stamps.includes(d.to)) return null
      out.story = more(s, 'opened')
      say('blue')
      return out
    }
    case 'drawers': {
      if (!digs(s) || s.drawers >= DRAWERS.most || !covers(owned(s), DRAWERS.cost)) return null
      out.story = { ...spend(s, DRAWERS.cost), drawers: s.drawers + 1 }
      return out
    }
    case 'shelf': {
      if (s.mother.here || !wants(s, 'mother:shelf')) return null
      out.story = { ...s, mother: { ...s.mother, here: true } }
      say('mother:shelf')
      return out
    }
    case 'chalk': {
      if (!s.kit.includes('chalk')) return null
      const { do: _, ...where } = d
      out.story = more({ ...s, chalk: where }, 'drawn')
      say('drawn')
      return out
    }
    case 'hatch': {
      const { do: _, home, ...where } = d
      if (!digs(s)) return null
      if (!(home in s.hatch) && Object.keys(s.hatch).length >= HATCHES) return null
      out.story = { ...s, hatch: { ...s.hatch, [home]: where } }
      say('hatch:place')
      return out
    }
    case 'door': {
      // until one's own ship runs nobody can press a charge, so the Office pays; and the first time is on the house whenever it comes
      const next = !flies(s) ? s : (burn(s) ?? (wants(s, 'capital') ? s : null))
      if (!next) return null
      out.story = more(next, 'doors')
      say('door')
      return out
    }
    case 'launch': {
      // nothing is used up by it: the ship runs on the best that it has
      if (!flies(s)) return null
      out.story = more(s, 'launched')
      say('launch')
      return out
    }
    case 'fly': case 'park': case 'call': case 'recall': {
      if ((d.do === 'fly' || d.do === 'park') && !sails(s, d.at.on)) return null
      const next = d.do === 'recall' ? recall(s, now) : (d.do === 'fly' ? fly : d.do === 'park' ? park : summon)(s, d.at, now)
      if (!next) return null
      out.story = d.do === 'call' ? more(next, 'called') : next
      return out
    }
    case 'mend': {
      const next = mend(s, d.what, now)
      if (!next) return null
      out.story = next
      say(`mine:${d.what}`)
      return out
    }
    case 'fit': {
      const next = fit(s, d.what)
      if (!next) return null
      out.story = next
      say(`ring:${d.what}`)
      return out
    }
    case 'dial': {
      const next = dial(s)
      if (!next) return null
      out.story = next
      say('ring:dial')
      return out
    }
    case 'empty': {
      const next = empty(s, now)
      if (!next) return null
      out.story = more(next.story, 'emptied')
      say('mine:empty')
      return out
    }
    case 'sow': {
      const c = cropOf(d.crop)
      if (!c || !takes(c, d.q)) return null
      const garden = dig(s.garden, d.bed, d.square, tuck(s.garden[d.bed]?.[d.square] ?? [], sow(c, now, d.q, d.bed)))
      if (inGround(garden) > GROUND) return null
      out.story = { ...s, garden }
      if (c.herb) say('grow:sown')
      return out
    }
    case 'water': {
      let [garden, herb] = [s.garden, false]
      for (const i of d.squares) {
        const all = garden[d.bed]?.[i] ?? []
        // rain begins a little before the soil is dry
        if (!all.some((p) => thirsty(p, now, 60))) continue
        herb ||= all.some((p) => cropOf(p.c)?.herb)
        garden = dig(garden, d.bed, i, all.map((p) => water(p, now)))
      }
      if (garden === s.garden) return null
      out.story = { ...s, garden }
      if (herb) say('grow:wet')
      return out
    }
    case 'pull': {
      const all = s.garden[d.bed]?.[d.square] ?? []
      const left = clear(all, d.q)
      if (left.length === all.length && left.every((p, i) => p.q === all[i].q)) return null
      return { ...out, story: { ...s, garden: dig(s.garden, d.bed, d.square, left) } }
    }
    case 'pick': {
      const all = s.garden[d.bed]?.[d.square] ?? []
      const ripe = all.filter((p) => grown(p, now) >= 1)
      if (!ripe.length) return null
      const basket = { ...s.basket }
      for (const p of ripe) basket[p.c] = Math.min(HANDFULS, (basket[p.c] ?? 0) + 1)
      // the neighbors buy the rest over the fence, until they have had enough for an hour
      const hour = hourAt(s, now)
      const cash = Math.min(HOURLY - hour.sum, ripe.reduce((sum, p) => sum + worth(cropOf(p.c)!, p.q), 0))
      out.story = { ...s, basket, garden: dig(s.garden, d.bed, d.square, all.filter((p) => !ripe.includes(p))), cash: s.cash + cash, hour: { since: hour.since, sum: hour.sum + cash } }
      out.story = more(out.story, 'picked', ripe.length)
      if (ripe.some((p) => cropOf(p.c)!.herb)) say('grow:picked')
      return out
    }
    case 'feed': {
      const next = feed(s, d.crop, now)
      if (!next) return null
      out.story = more(next.story, 'fed')
      say(next.told)
      return out
    }
    case 'learn': {
      // whoever tells a comic waits with each chapter until one is far enough along
      const next = TOLD[d.what]?.[s.lore[d.what] ?? 0]
      // what plays by itself does so once, also before there is anybody else
      const lore = (knows(s) || d.what.startsWith('moment/')) && (!next || past(s, next)) ? learn(s.lore, d.what) : null
      return lore && { ...out, story: { ...s, lore } }
    }
    case 'home': return due(s, d.what) ? { ...out, story: { ...s, evening: [...s.evening, d.what] } } : null
    case 'pin': {
      const idea = pin(s, d.a, d.b)
      if (!idea) return null
      out.story = { ...s, ideas: [...s.ideas, idea.id] }
      think()
      return out
    }
    case 'tap': {
      const next = tap(s, d.kind, d.spot, now)
      if (!next) return null
      out.story = next
      say(`tap:${d.kind}`)
      return out
    }
    case 'drain': {
      const next = drain(s, now)
      if (!next) return null
      out.story = more(next.story, 'drained', count(next.got))
      out.got = next.got
      say('drained')
      return out
    }
    case 'errand': {
      const wants = open(s).find((q) => q.id === errand(s.errands).id)
      const needs = errandNeeds(s.errands)
      if (!wants || !covers(owned(s), needs)) return null
      out.story = spend(s, needs)
      say('errand')
      return out
    }
    case 'earn': {
      const hour = hourAt(s, now)
      if (d.cash > WORK[d.by] || hour.sum + d.cash > HOURLY) return null
      return { ...out, story: more({ ...s, cash: s.cash + d.cash, hour: { since: hour.since, sum: hour.sum + d.cash } }, 'earned', d.cash) }
    }
    case 'pay': return s.cash < d.cash ? null : { ...out, story: { ...s, cash: s.cash - d.cash } }
    case 'buy': {
      const price = WARES[d.ware]
      if (!forSale(s, d.ware) || s.cash < price) return null
      return { ...out, story: { ...s, cash: s.cash - price, ...(isReady(d.ware) ? { kit: [...s.kit, d.ware] } : { rides: [...s.rides, d.ware] }) } }
    }
    case 'fetch': {
      const price = ITEMS[d.item].price
      if (shopping(s) !== d.item || s.cash < price) return null
      out.story = { ...s, cash: s.cash - price }
      say(`bought:${d.item}`)
      return out
    }
    case 'mail': {
      const next = mail(s, d.what, now)
      return next && { ...out, story: next }
    }
    case 'unpack': {
      const next = unpack(s, now)
      if (!next) return null
      out.story = more(next.story, 'unpacked')
      if (next.what in ITEMS) say(`bought:${next.what}`)
      return out
    }
    case 'put': {
      const next = putUp(s, { what: d.what, x: d.x, y: d.y, z: d.z, turn: d.turn })
      return next && { ...out, story: next }
    }
    case 'adopt': {
      const next = adopt(s, d.pet)
      if (!next) return null
      out.story = next
      return out
    }
    case 'take': {
      const next = takeDown(s, d.n)
      return next && { ...out, story: next }
    }
    case 'get': {
      const next = get(s, d.what, now)
      return next && { ...out, story: next }
    }
    case 'gear': {
      const next = gear(s, d.what)
      return next && { ...out, story: next }
    }
    case 'shop': {
      const next = shop(s, d.trade, d.at, d.what, d.many, now)
      return next && { ...out, story: next }
    }
    case 'use': {
      const next = useUp(s, d.what)
      return next && { ...out, story: more(next, 'used') }
    }
    case 'wear': {
      const next = wear(s, d.what, d.on)
      return next && { ...out, story: next }
    }
    case 'leave': {
      const next = wants(s, 'leave') ? leave(s, d.what) : null
      if (!next) return null
      out.story = next
      say('leave')
      return out
    }
    case 'sell': {
      if (shut(s) || !count(d.what) || !covers(s.goods, d.what)) return null
      const worn = { ...s.worn }
      for (const g of ALL_GOODS) if (d.what[g]) worn[g] = [Math.min(TIRED, tired(s, g, now) + d.what[g]), now]
      out.story = { ...s, goods: plus(s.goods, d.what, -1), cash: s.cash + offers(s, d.what, now), worn }
      out.story = more(out.story, 'sold', count(d.what))
      say('sold')
      return out
    }
    case 'order': {
      const day = dayOf(now)
      const o = d.day === day ? orders(s, now).find((o) => o.n === d.n) : null
      if (shut(s) || !o || o.done || (s.goods[o.good] ?? 0) < o.many) return null
      out.story = { ...s, goods: plus(s.goods, { [o.good]: o.many }, -1), cash: s.cash + o.pays, orders: { day, done: [...(s.orders.day === day ? s.orders.done : []), d.n] } }
      // an order is a sale as well, only a better one
      out.story = more(more(out.story, 'orders'), 'sold', o.many)
      say('order')
      say('sold')
      return out
    }
    case 'find': {
      const next = find(s, d.season, d.spot, now)
      return next && { ...out, story: next }
    }
    case 'spy': {
      const next = spy(s, d.spot, now)
      return next && { ...out, story: next }
    }
    case 'bowl': {
      const total = totalOf(d.rolls)
      if (total === null) return null
      const day = dayOf(now)
      const done = s.bowled.day === day ? s.bowled.done : []
      // only so many a day are paid for, and the rest is for the honor
      if (done.length < PAID) out.story = { ...s, cash: s.cash + paysFor(total), bowled: { day, done: [...done, total] } }
      out.story = more(out.story, 'games')
      if (total > (s.tally.best ?? 0)) out.story = { ...out.story, tally: { ...out.story.tally, best: total } }
      if (!total) out.story = more(out.story, 'gutter')
      return out
    }
    case 'award': {
      const next = award(s, now)
      return next && { ...out, story: next }
    }
    case 'title': return s.title === d.what || (d.what && !titles(s).includes(d.what)) ? null : { ...out, story: { ...s, title: d.what } }
  }
}
