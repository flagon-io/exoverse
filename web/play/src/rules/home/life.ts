/**
 * What the people of a household need, what they feel like, and what they get up to about it. Nothing here knows where anything is:
 * whoever moves them says what there is to do around them, and how far off it is.
 */
import { grown, jobOf, type Member, TRAITS } from './household'
import type { Trade } from '../earth/shops'

export const NEEDS = { food: 'Hunger', sleep: 'Energy', toilet: 'Bladder', clean: 'Hygiene', fun: 'Fun', company: 'Company' } as const
export type Need = keyof typeof NEEDS
/** From 0, which is bad, to 100. */
export type Needs = Record<Need, number>
/** How many points of each go in an hour awake. */
const FADES: Needs = { food: 9, sleep: 5.8, toilet: 13, clean: 4.6, fun: 6.5, company: 4.2 }

export type Deed = {
  id: string
  /** On a button, and while it is being done. */
  name: string
  doing: string
  /** The things in a house it can be done with, the best ones first; or the shops. Without either it happens wherever one is. */
  with?: string[]
  trade?: Trade[]
  /** How many minutes of the household's clock it takes, and what all of it gives. */
  takes: number
  gives: Partial<Needs>
  /** Dollars. */
  costs?: number
  /** Only for the grown. */
  old?: true
  /** From when to when it is any good, in hours. */
  open?: [from: number, to: number]
  /** Meals it brings home, or eats up. */
  meals?: number
  /** Done sitting or lying down. */
  rest?: true
  /** With somebody else of the household. */
  together?: true
  /** Out on the street, for a walk. */
  out?: true
  /** The skill it is practice for. */
  skill?: Skill
}
export const SKILLS = { cooking: 'Cooking', handiness: 'Handiness', knowledge: 'Knowledge', fitness: 'Fitness', charm: 'Charm', games: 'Games' } as const
export type Skill = keyof typeof SKILLS
const SEATS = ['sofa', 'armchair', 'windowseat', 'deckchair', 'swing', 'chair', 'bistro', 'gamer', 'stool', 'ottoman', 'bench', 'greenchair', 'redchair', 'tufted']
export const DEEDS = {
  sleep: { id: 'sleep', name: 'Go to bed', doing: 'Asleep', with: ['bed'], takes: 480, gives: { sleep: 100 }, rest: true },
  nap: { id: 'nap', name: 'Take a nap', doing: 'Taking a nap', with: ['sofa', 'bed'], takes: 60, gives: { sleep: 18 }, rest: true, open: [11, 19] },
  toilet: { id: 'toilet', name: 'Use the bathroom', doing: 'In the bathroom', with: ['toilet'], takes: 6, gives: { toilet: 100, clean: -4 } },
  wash: { id: 'wash', name: 'Wash hands', doing: 'Washing up', with: ['vanity', 'sink', 'faucet'], takes: 3, gives: { clean: 9 } },
  shower: { id: 'shower', name: 'Take a shower', doing: 'In the shower', with: ['shower', 'tub'], takes: 18, gives: { clean: 85, sleep: 2 } },
  soak: { id: 'soak', name: 'Sit in the hot tub', doing: 'Soaking', with: ['hottub', 'tub'], takes: 45, gives: { fun: 30, sleep: 8, clean: 12 }, rest: true },
  snack: { id: 'snack', name: 'Have a snack', doing: 'Raiding the fridge', with: ['fridge'], takes: 10, gives: { food: 24 }, meals: -0.4 },
  cook: { id: 'cook', name: 'Cook a meal', doing: 'Cooking', with: ['range'], takes: 40, gives: { food: 72, fun: 6 }, meals: -1, old: true, skill: 'cooking' },
  watch: { id: 'watch', name: 'Watch TV', doing: 'Watching TV', with: ['television', 'screen'], takes: 60, gives: { fun: 34 }, rest: true },
  read: { id: 'read', name: 'Read a book', doing: 'Reading', with: SEATS, takes: 55, gives: { fun: 26, sleep: 2 }, rest: true, skill: 'knowledge' },
  play: { id: 'play', name: 'Play a game', doing: 'Gaming', with: ['gamer', 'greenchair', 'monitor', 'television'], takes: 60, gives: { fun: 44 }, rest: true, skill: 'games' },
  billiards: { id: 'billiards', name: 'Play pool', doing: 'Playing pool', with: ['pool'], takes: 40, gives: { fun: 36, company: 8 }, skill: 'games' },
  laundry: { id: 'laundry', name: 'Do the laundry', doing: 'Doing laundry', with: ['washer', 'dryer'], takes: 12, gives: { clean: 6 }, old: true },
  dishes: { id: 'dishes', name: 'Do the dishes', doing: 'Doing the dishes', with: ['dishwasher', 'sink'], takes: 12, gives: { clean: 2 } },
  plants: { id: 'plants', name: 'Water the plants', doing: 'Talking to the plants', with: ['plant'], takes: 10, gives: { fun: 9 } },
  tinker: { id: 'tinker', name: 'Fix something', doing: 'Fixing something that worked', with: ['workbench', 'worktable', 'racks', 'rack', 'dishwasher'], takes: 45, gives: { fun: 22, clean: -10 }, old: true, skill: 'handiness' },
  chat: { id: 'chat', name: 'Chat', doing: 'Chatting', takes: 25, gives: { company: 45, fun: 12 }, together: true, skill: 'charm' },
  phone: { id: 'phone', name: 'Call a friend', doing: 'On the phone', with: SEATS, takes: 25, gives: { company: 36, fun: 6 }, rest: true, skill: 'charm' },
  yoga: { id: 'yoga', name: 'Practice yoga', doing: 'Doing yoga, more or less', takes: 30, gives: { fun: 18, clean: -8 }, skill: 'fitness' },
  stroll: { id: 'stroll', name: 'Go for a walk', doing: 'Out for a walk', takes: 30, gives: { fun: 26, company: 6 }, out: true, open: [6, 21], skill: 'fitness' },
  groceries: { id: 'groceries', name: 'Buy groceries', doing: 'Buying groceries', trade: ['groceries', 'corner', 'greens'], takes: 35, gives: { fun: 2, company: 6 }, costs: 85, meals: 9, old: true, open: [7, 22] },
  hardware: { id: 'hardware', name: 'Go to the hardware store', doing: 'Looking at screws', trade: ['hardware'], takes: 40, gives: { fun: 26 }, costs: 30, old: true, open: [7, 21], skill: 'handiness' },
  coffee: { id: 'coffee', name: 'Get a coffee', doing: 'Having a coffee', trade: ['coffee', 'tea', 'bakery', 'donuts'], takes: 25, gives: { fun: 14, company: 14, sleep: 14, toilet: -20 }, costs: 6, open: [6, 20], old: true },
  eatout: { id: 'eatout', name: 'Eat out', doing: 'Eating out', trade: ['food', 'burgers', 'pizza', 'tacos', 'noodles', 'trattoria', 'bistro', 'sushi', 'curry', 'steak', 'seafood', 'chicken', 'kebab', 'sandwiches'], takes: 45, gives: { food: 88, company: 18, fun: 14 }, costs: 18, open: [10.5, 22], old: true },
  library: { id: 'library', name: 'Go to the library', doing: 'At the library', trade: ['library'], takes: 70, gives: { fun: 34, company: 8 }, open: [9, 20], old: true, skill: 'knowledge' },
  gym: { id: 'gym', name: 'Work out', doing: 'Working out', trade: ['gym'], takes: 60, gives: { fun: 24, company: 12, clean: -30, sleep: -8 }, costs: 5, open: [6, 22], old: true, skill: 'fitness' },
  cinema: { id: 'cinema', name: 'See a film', doing: 'At the pictures', trade: ['cinema'], takes: 130, gives: { fun: 80, company: 16 }, costs: 14, open: [12, 23], old: true },
  park: { id: 'park', name: 'Go to the park', doing: 'In the park', trade: ['park'], takes: 60, gives: { fun: 38, company: 20 }, open: [7, 20], old: true, skill: 'fitness' },
} as const satisfies Record<string, Deed>
export type DeedId = keyof typeof DEEDS
/** What the job calls for. Its place and its hours come from the job. */
export const WORK: Deed = { id: 'work', name: 'Go to work', doing: 'At work', takes: 480, gives: {} }
export const deedOf = (id: string): Deed => (id === 'work' ? WORK : ((DEEDS as Record<string, Deed>)[id] ?? DEEDS.phone))

export type Want = { deed: string; text: string }
/** One thing somebody is up to. until: on the household's clock, once they are there. */
export type Doing = { deed: string; /** What it is done with, and what that is called. */ target: string | null; place: string | null; since: number; until: number | null; /** Told to by whoever plays. */ asked: boolean }
export type Sim = {
  needs: Needs
  /** How their life goes on the whole, which only wants that come true make better. */
  joy: number
  skills: Partial<Record<Skill, number>>
  wants: Want[]
  doing: Doing | null
  /** What they were asked to do next. */
  queue: string[]
  /** The day they last went to work, and what they did lately, so that they don't do it again and again. */
  worked: number
  lately: string[]
  /** What there is to tell of the day, the newest first. */
  diary: { at: number; text: string }[]
}
export const newSim = (roll: () => number = Math.random): Sim => ({ needs: Object.fromEntries(Object.keys(NEEDS).map((k) => [k, 62 + Math.round(roll() * 30)])) as Needs, joy: 0, skills: {}, wants: [], doing: null, queue: [], worked: -1, lately: [], diary: [] })

/** How somebody is doing altogether, from 0 to 100: the worst need weighs the most. */
export function mood({ needs }: Pick<Sim, 'needs'>): number {
  const all = Object.values(needs)
  return Math.round(all.reduce((a, b) => a + b, 0) / all.length * 0.55 + Math.min(...all) * 0.45)
}
export const moodName = (n: number) => (n > 78 ? 'Happy' : n > 60 ? 'Fine' : n > 42 ? 'So-so' : n > 25 ? 'Grumpy' : 'Miserable')

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** The hour and the day of a moment, on the clocks of a place that is some seconds from Greenwich. */
export function clock(at: number, zone: number) {
  const here = at + zone * 1000
  const day = Math.floor(here / DAY)
  return { hour: (((here % DAY) + DAY) % DAY) / HOUR, day, week: (((day + 4) % 7) + 7) % 7 }
}
/** Whether somebody should be at work, and for how much longer in hours. early: how long the way there takes. */
export function onDuty(m: Pick<Member, 'age' | 'job'>, at: number, zone: number, early = 0): number {
  const { from, to, days } = jobOf(m)
  const { hour, week } = clock(at, zone)
  return days.includes(week) && hour >= from - early && hour < to - 0.5 ? to - hour : 0
}

const kept = (n: number) => Math.max(0, Math.min(100, n))
/** Lets some time go by on the household's clock. */
export function live(sim: Sim, m: Pick<Member, 'age' | 'job'>, hours: number): Sim {
  const d = sim.doing?.until ? sim.doing : null
  const deed = d && deedOf(d.deed)
  const asleep = d?.deed === 'sleep'
  const job = d?.deed === 'work' ? jobOf(m) : null
  const needs = { ...sim.needs }
  for (const k of Object.keys(NEEDS) as Need[]) {
    const fades = FADES[k] * (asleep ? (k === 'food' || k === 'toilet' ? 0.35 : k === 'sleep' ? 0 : 0.15) : job && (k === 'food' || k === 'toilet') ? 0.35 : 1)
    const gives = deed ? ((deed.gives[k] ?? 0) / (deed.takes / 60)) : 0
    const takes = job ? ((job.takes as Partial<Needs>)[k] ?? 0) : 0
    needs[k] = kept(needs[k] + (gives - fades - takes) * hours)
  }
  const skill = deed?.skill
  return { ...sim, needs, ...(skill && { skills: { ...sim.skills, [skill]: Math.min(10, (sim.skills[skill] ?? 0) + (hours * 0.7) / (1 + (sim.skills[skill] ?? 0) * 0.5)) } }) }
}
/** Whether what they do has done its work before its time is up. */
export function enough(sim: Sim, hour: number): boolean {
  const d = sim.doing
  if (d?.deed === 'sleep') return sim.needs.sleep >= 99 && hour > 5.5 && hour < 21
  if (d?.deed === 'shower') return sim.needs.clean >= 100
  return false
}

/** Something to be done around here: with what, and how many minutes away on the household's clock. */
export type Chance = { deed: Deed; target: string | null; place: string | null; far: number }
export type Setting = { hour: number; cash: number; meals: number; /** Whether it is wet or dark outside. */ foul?: boolean }
/** How badly somebody needs something: next to nothing while there is plenty, and more than anything else at the end. */
const urge = (n: number) => ((100 - n) / 100) ** 2.6 * 4
/** How good an idea something is right now. */
export function worth(sim: Sim, m: Member, { deed, far }: Chance, { hour, cash, meals, foul }: Setting): number {
  if (deed.old && !grown(m.age) && !(m.age === 'teen' && deed.id === 'cook')) return -Infinity
  if (deed.open && (hour < deed.open[0] || hour > deed.open[1])) return -Infinity
  if ((deed.costs ?? 0) > cash || (deed.meals ?? 0) + meals < 0) return -Infinity
  let sum = 0
  for (const [k, gives] of Object.entries(deed.gives) as [Need, number][]) sum += gives > 0 ? Math.min(gives, 100 - sim.needs[k]) * urge(sim.needs[k]) : gives * urge(sim.needs[k]) * 0.6
  if (deed.id === 'sleep') {
    // people sleep at night, whatever they feel like at noon
    const night = hour > 21.5 || hour < 5
    if (!night && sim.needs.sleep > 12) return -Infinity
    if (night) sum = sum * 1.4 + (100 - sim.needs.sleep) * 0.9 + (hour > 23 || hour < 5 ? 30 : 0)
  }
  // an empty kitchen is everybody's business
  if (deed.id === 'groceries') sum += Math.max(0, 4 - meals) * 20
  for (const t of m.traits) sum += (TRAITS[t].likes as Record<string, number>)[deed.id] ?? 0
  if (sim.wants.some((w) => w.deed === deed.id)) sum += 24
  const times = sim.lately.filter((l) => l === deed.id).length
  if (deed.id !== 'toilet') sum -= times * 22
  if (deed.out && foul) sum -= 40
  return sum - far * 0.35 - (deed.costs ?? 0) * 0.12
}
/** What they do next, by themselves. The roll keeps them from being clockwork. */
export function decide(sim: Sim, m: Member, chances: Chance[], now: Setting, roll: () => number): Chance | null {
  let best: { c: Chance; score: number } | null = null
  for (const c of chances) {
    const score = worth(sim, m, c, now) + roll() * 9
    if (score > -1e6 && (!best || score > best.score)) best = { c, score }
  }
  return best?.c ?? null
}

/** Things one feels like without a job telling one to. */
const WANTS: Want[] = [
  { deed: 'coffee', text: 'Have a coffee somewhere else' }, { deed: 'cook', text: 'Cook something that takes effort' }, { deed: 'read', text: 'Finish that book' }, { deed: 'watch', text: 'See how that show ends' }, { deed: 'chat', text: 'Tell somebody about the dream' },
  { deed: 'play', text: 'Beat that one level' }, { deed: 'stroll', text: 'Walk around the block' }, { deed: 'hardware', text: 'Buy a tool for no reason' }, { deed: 'eatout', text: 'Eat something from a paper bag' }, { deed: 'billiards', text: 'Sink the eight on purpose' },
  { deed: 'soak', text: 'Sit in hot water' }, { deed: 'plants', text: 'Apologize to the plants' }, { deed: 'cinema', text: 'See something on a very large wall' }, { deed: 'park', text: 'Lie on some grass' }, { deed: 'library', text: 'Smell old paper' }, { deed: 'laundry', text: 'Wear something clean tomorrow' }, { deed: 'phone', text: 'Call somebody back' },
]
/** Three things they feel like: one from the job, one from what they are like, and one from nowhere. can: what there is to do around here at all. */
export function wish(sim: Sim, m: Member, can: (deed: string) => boolean, roll: () => number): Want[] {
  const out = sim.wants.filter((w) => can(w.deed)).slice(0, 3)
  const ok = (w: Want) => can(w.deed) && !out.some((o) => o.deed === w.deed) && !(deedOf(w.deed).old && !grown(m.age)) && !sim.lately.slice(-3).includes(w.deed)
  const one = (all: readonly Want[]) => {
    const left = all.filter(ok)
    if (left.length && out.length < 3) out.push(left[Math.floor(roll() * left.length)])
  }
  const work = jobOf(m).wants
  if (!out.some((o) => work.some((w) => w.text === o.text))) one(work)
  one(WANTS.filter((w) => m.traits.some((t) => w.deed in TRAITS[t].likes)))
  while (out.length < 3 && WANTS.some(ok)) one(WANTS)
  return out
}
export const JOY = 25
/** Ends what they were doing. Says which want came true with it, and what it earned or cost. */
export function finish(sim: Sim, m: Member, at: number): { sim: Sim; came: Want | null; cash: number; meals: number } {
  const d = sim.doing
  if (!d) return { sim, came: null, cash: 0, meals: 0 }
  const deed = deedOf(d.deed)
  // half of a thing is not the thing
  const whole = d.until !== null && at >= d.until - (d.until - d.since) * 0.35
  const came = whole ? (sim.wants.find((w) => w.deed === d.deed) ?? null) : null
  const hours = d.until === null ? 0 : Math.max(0, Math.min(at, d.until) - d.since) / HOUR
  const cash = d.deed === 'work' ? Math.round(jobOf(m).pay * hours) : whole ? -(deed.costs ?? 0) : 0
  const line = d.until === null ? null : d.deed === 'work' ? (cash ? `Worked ${Math.round(hours)} hours, $${cash}` : 'Came home from school') : came ? came.text : `${deed.doing}${d.place ? `, ${d.place}` : ''}`
  return {
    sim: {
      ...sim, doing: null, joy: sim.joy + (came ? JOY : 0), wants: came ? sim.wants.filter((w) => w !== came) : sim.wants,
      lately: d.deed === 'work' ? sim.lately : [...sim.lately, d.deed].slice(-6), diary: line ? [{ at, text: line }, ...sim.diary].slice(0, 24) : sim.diary,
    },
    came, cash, meals: whole ? (deed.meals ?? 0) : 0,
  }
}
