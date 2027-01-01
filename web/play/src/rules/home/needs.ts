/** What the story looks for in somebody's home. Without one of these a chore has nowhere to happen, and the next one never comes. */
import { original } from './layout'
import type { Plan, Point } from './plan'
import { QUESTS } from '../story/story'

/** Where something can be put down. */
export const TOPS = ['garagedesk', 'workbench', 'table', 'worktable', 'desktop', 'island', 'dresser', 'sideboard', 'darkdesk', 'desk', 'ottoman', 'bench']
/** Everything that is on the internet these days, and what it is called when it has no signal. A new kind of thing with a screen has to go in here or in OFFLINE. */
export const ONLINE: Record<string, string> = {
  television: 'The television', screen: 'The television', monitor: 'The computer', laptop: 'The laptop', pcshelf: 'The computer', wallpc: 'The computer', computer: 'The computer',
  fridge: 'The fridge', range: 'The stove', dishwasher: 'The dishwasher', washer: 'The washer', dryer: 'The dryer', speaker: 'The speaker', robovac: 'The robot vacuum', smartclock: 'The clock', windowac: 'The air conditioner', hottub: 'The hot tub',
}
/** Dark glass, but nobody at home: windows, cars, and what hangs on the wall and has a page of its own (devices.ts). */
export const OFFLINE = ['arcade', 'glasscase', 'hood', 'fireplace', 'grill', 'cart', 'moto', 'sport', 'van', 'monster', 'camera', 'doorbell', 'thermostat', 'display']
/** Nobody expects these to be on the internet. They are only asked in a house with hardly anything else. */
export const ODD: Record<string, string> = { tub: 'The bathtub, for some reason,', bed: 'The bed, for some reason,', sofa: 'The sofa, for some reason,' }
/** What a kitchen is made of, and what somebody sits on in front of a screen. */
const COOKING = ['range', 'fridge', 'dishwasher', 'pantry', 'sink']
const CHAIRS = ['chair', 'gamer', 'greenchair', 'redchair', 'stool']

/**
 * What one step of the story looks for at home.
 * stops: nothing can stand in for it, and the story ends there. better: the game helps itself, but it looks odd. itself: the game brings it.
 */
export type Need = {
  id: string
  /** In plain words, after "there is no". */
  what: string
  /** Any of these will do. */
  kinds: string[]
  many?: number
  /** Several of one of these are one: a desk full of screens is one computer. */
  once?: string[]
  /** Only where there is one of those, and then so close to it, in feet. */
  by?: { kinds: string[]; feet: number }
  /** Or one of these, as close as that to one of those: the game brings the rest by itself (settle.ts). */
  or?: { kinds: string[]; to: string[]; feet: number }
  how: 'stops' | 'better' | 'itself'
  /** Which steps ask for it: the quest, and what the step counts. */
  steps: [quest: string, on: string][]
  /** What the game does where there is none. */
  instead?: string
  /** What is put there by "Add what's missing", by its name in the catalogue of layout.ts. */
  add?: string
}
/** Everything that a quest at home needs, one entry each. needs.test.ts goes through all the quests, so that a new one can't be forgotten. */
export const NEEDS: Need[] = [
  { id: 'kitchen', what: 'a fridge, stove or sink', kinds: ['fridge', 'range', 'sink', 'faucet'], how: 'stops', steps: [['up', 'use:fridge']], add: 'Fridge' },
  { id: 'table', what: 'a table or desk', kinds: TOPS, how: 'stops', steps: [['dishes', 'dish'], ['leaves', 'rake'], ['leaves', 'rack'], ['blower', 'met'], ['yard', 'out']], add: 'Dining table' },
  { id: 'dishes', what: 'a dishwasher or sink', kinds: ['dishwasher', 'sink', 'faucet', 'vanity'], how: 'stops', steps: [['dishes', 'use:dishwasher']], add: 'Dishwasher' },
  { id: 'bed', what: 'a bed or sofa', kinds: ['bed', 'sofa'], how: 'stops', steps: [['laundry', 'laundry']], add: 'Queen bed' },
  { id: 'washer', what: 'a washer, sink or bathtub', kinds: ['washer', 'sink', 'faucet', 'vanity', 'tub'], how: 'stops', steps: [['laundry', 'use:washer'], ['dryer', 'wet']], add: 'Washer' },
  { id: 'bag', what: 'a fridge, stove or sink', kinds: COOKING, how: 'stops', steps: [['trash', 'trash']], add: 'Fridge' },
  { id: 'dryer', what: 'a dryer, fireplace, stove or bathtub', kinds: ['dryer', 'fireplace', 'range', 'tub'], how: 'stops', steps: [['dryer', 'use:dryer']], add: 'Dryer' },
  { id: 'computer', what: 'a computer with a screen', kinds: ['monitor'], or: { kinds: ['computer'], to: ['desk', 'darkdesk', 'standdesk', 'table', 'worktable', 'desktop', 'garagedesk', 'workbench'], feet: 4 }, how: 'stops', steps: [['wifi', 'desk']], add: 'Monitor on a foot' },
  { id: 'router', what: 'a table or shelf for the router', kinds: ['router', 'racks', 'shelves', 'whitecase', 'bookcase', ...TOPS], how: 'stops', steps: [['wifi', 'router']], add: 'Dining table' },
  { id: 'door', what: 'a door', kinds: ['door'], how: 'stops', steps: [['trash', 'bin']] },
  { id: 'plant', what: 'a kitchen for the fern', kinds: COOKING, how: 'better', steps: [['plant', 'plant']], instead: 'The fern stands at your front door', add: 'Fridge' },
  { id: 'chair', what: 'a chair at the computer', kinds: CHAIRS, by: { kinds: ['monitor'], feet: 5 }, how: 'better', steps: [['wifi', 'desk']], instead: 'You can turn it on, but not sit down at it', add: 'Desk chair' },
  { id: 'online', what: 'three things with a plug, like a fridge, a TV and a washer', kinds: [...Object.keys(ONLINE), ...Object.keys(ODD)], many: 3, once: Object.keys(ONLINE).filter((k) => /computer|laptop|speaker/.test(ONLINE[k])), how: 'better', steps: [['hum', 'online']], instead: 'You hold up your phone instead', add: 'TV on a stand' },
  { id: 'tools', what: 'a workbench or shed for your tools', kinds: ['shedbase', 'plytables', 'garagedesk', 'workbench', 'worktable'], how: 'better', steps: [['leaves', 'rake'], ['blower', 'look'], ['blower', 'met']], instead: 'The leaf blower lies on a table, and Tilda comes out next to it', add: 'Workshop desk' },
  { id: 'garden', what: 'a raised bed to grow things in', kinds: ['garden'], how: 'better', steps: [['garden', 'grow:sown'], ['garden', 'grow:wet'], ['garden', 'grow:picked']], instead: 'There is one in the greenhouse of your lab', add: 'Raised bed, 4 × 4' },
  { id: 'hatch', what: 'a hatch', kinds: ['hatch'], how: 'itself', steps: [['bench', 'hatch:place']], instead: 'Tilda brings one, and you say where it goes' },
  { id: 'storage', what: 'a locker', kinds: [], how: 'itself', steps: [['bench', 'store']], instead: 'It stands with your tools, or outside, against the house' },
  { id: 'bin', what: 'a trash can outside', kinds: ['trashcan'], how: 'itself', steps: [['trash', 'bin'], ['scrap', 'junk']], instead: 'Two of them stand in front of the house' },
  { id: 'mailbox', what: 'a mailbox', kinds: [], how: 'itself', steps: [['mail', 'mail'], ['blower', 'mail']], instead: 'Every street has them' },
  { id: 'leaves', what: 'leaves', kinds: [], how: 'itself', steps: [['hum', 'listen'], ['leaves', 'leaves']], instead: 'They fall by themselves' },
  { id: 'blower', what: 'a leaf blower', kinds: [], how: 'itself', steps: [['blower', 'look'], ['blower', 'fix']], instead: 'It lies with the tools' },
  { id: 'chalk', what: 'chalk', kinds: [], how: 'itself', steps: [['stub', 'chalk']], instead: 'Tilda leaves it there' },
  { id: 'fence', what: 'a bit of fence', kinds: [], how: 'itself', steps: [['gone', 'gone:hat'], ['gone', 'gone:ask'], ['gone', 'gone:book']], instead: 'It stands at the front of the house, that one morning' },
  { id: 'wall', what: 'a bare wall', kinds: [], how: 'itself', steps: [['lost', 'drawn']], instead: 'Any wall of the house will do, on either side' },
  { id: 'ship', what: 'a ship', kinds: [], how: 'itself', steps: [['ship', 'ship:part'], ['ship', 'ship:fix'], ['ship', 'hubcap'], ['ship', 'made:starter']], instead: 'It lands on the lawn' },
]

/** Something that a home doesn't have. quest: where the story stops, or looks odd, first. add: what to put there. */
export type Lack = { id: string; what: string; stops: boolean; quest: string; name: string; instead?: string; add?: string; steps: [quest: string, on: string][] }
/** What there is of a thing: its kind, and where. */
type Some = { kind: string; x: number; z: number; y: number }
/** Everything that counts in a home. items: how it is furnished, if that isn't only what is on the plan. */
function there(plan: Plan, items: Some[]): Some[] {
  const mid = (q: Point[], n: 0 | 1) => q.reduce((s, p) => s + p[n], 0) / q.length
  return [
    ...items.map(({ kind, x, y, z }) => ({ kind: kind.startsWith('garden ') ? 'garden' : kind, x, y, z })),
    ...Object.values(plan.floors).flatMap((f) => [...f.devices.map((d) => ({ kind: d.kind, x: d.at[0], z: d.at[1], y: d.y })), ...f.doors.map(() => ({ kind: 'door', x: 0, z: 0, y: 0 }))]),
    // a bed can be part of the yard as well
    ...plan.site.solids.filter(([kind]) => kind === 'bed').map(([, q]) => ({ kind: 'garden', x: mid(q, 0), z: mid(q, 1), y: 0 })),
  ]
}
/** What a home doesn't have of all that, what stops the story first. The server says the same: internal/content/needs.go. */
export function lacks(plan: Plan, items: Some[] = original(plan)): Lack[] {
  const all = there(plan, items)
  const short = (n: Need) => {
    const some = all.filter((t) => n.kinds.includes(t.kind))
    const near = (from: Some[], kinds: string[], feet: number) => from.some((t) => all.some((o) => kinds.includes(o.kind) && Math.hypot(t.x - o.x, t.z - o.z) < feet && Math.abs(t.y - o.y) < 4))
    if (n.by) return all.some((t) => n.by!.kinds.includes(t.kind)) && !near(some, n.by.kinds, n.by.feet)
    if (n.or && near(all.filter((t) => n.or!.kinds.includes(t.kind)), n.or.to, n.or.feet)) return false
    return some.filter((t, i) => !n.once?.includes(t.kind) || some.findIndex((o) => o.kind === t.kind) === i).length < (n.many ?? 1)
  }
  const order = (l: Lack) => (l.stops ? 0 : 1000) + QUESTS.findIndex((q) => q.id === l.quest)
  const out = NEEDS.filter((n) => n.how !== 'itself' && short(n)).map((n): Lack => ({ id: n.id, what: n.what, stops: n.how === 'stops', quest: n.steps[0][0], name: QUESTS.find((q) => q.id === n.steps[0][0])!.name, ...(n.instead && { instead: n.instead }), ...(n.add && { add: n.add }), steps: n.steps })).sort((a, b) => order(a) - order(b))
  // one fridge is enough for all that a fridge is asked for
  return out.filter((l, i) => !l.add || out.findIndex((o) => o.add === l.add) === i).map((l) => ({ ...l, steps: out.filter((o) => o === l || (o.add && o.add === l.add && o.stops === l.stops)).flatMap((o) => o.steps) }))
}
/** How many of them stop the story, and where: "3 things missing. The story stops at The dishes". */
export function tell(all: Lack[]): string {
  const [stops, first] = [all.filter((l) => l.stops).length, all[0]]
  if (!first) return ''
  return stops ? `${stops} ${stops > 1 ? 'things' : 'thing'} missing. The story stops at “${first.name}”` : `The story works here, and ${all.length > 1 ? `${all.length} more things` : 'one more thing'} would help`
}
/** What is missing for a step that somebody has to do now, or nothing. */
export const lackFor = (all: Lack[], quest: string, on: string[]) => all.find((l) => l.stops && l.steps.some(([q, o]) => q === quest && on.includes(o)))
/**
 * Why nobody can live in a home, or null. Tilda comes and goes by a door in its yard, so there has to be one. The lab needs
 * nothing but a spot for the hatch, which goes on any floor. A flat that is drawn high up gives itself away. The server says the same.
 */
export function landless({ house }: Plan): string | null {
  const low = Math.min(...Object.values(house.zones).flatMap((all) => all.map(([, y]) => y)))
  return low > HIGH_UP && low < Infinity && !house.steps.some(([, , , from]) => from < HIGH_UP) ? LANDLESS : null
}
const HIGH_UP = 6 // feet over the ground in front of it
export const LANDLESS = 'This is one floor of a building, with no ground of its own. Your neighbor comes through the yard, so an apartment can’t be used.'
