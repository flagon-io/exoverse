/** The family one looks after: who they are, how old, what they are like, and what they do for a living. */
import { z } from '../base/zod'
import { fresh } from '../base/fresh'
import { LOOKS, type Looks, someone } from '../people/looks'
import { dice } from '../base/rough'
import type { Trade } from '../earth/shops'

export const AGES = { child: 'Child', teen: 'Teen', adult: 'Adult', elder: 'Elder' } as const
export type Age = keyof typeof AGES
export const grown = (age: Age) => age === 'adult' || age === 'elder'

/** What somebody is like. likes: the deeds they would rather do than others, and by how much. */
export const TRAITS = {
  active: { name: 'Active', likes: { gym: 14, park: 12, stroll: 12, yoga: 8 } },
  bookish: { name: 'Bookish', likes: { read: 16, library: 14 } },
  foodie: { name: 'Foodie', likes: { cook: 14, eatout: 12, coffee: 6 } },
  neat: { name: 'Neat', likes: { shower: 8, laundry: 14, dishes: 12, wash: 4 } },
  outgoing: { name: 'Outgoing', likes: { chat: 16, eatout: 8, coffee: 8, cinema: 6 } },
  homebody: { name: 'Homebody', likes: { watch: 10, read: 6, soak: 8, plants: 8 } },
  handy: { name: 'Handy', likes: { tinker: 16, hardware: 14, plants: 6 } },
  playful: { name: 'Playful', likes: { play: 16, billiards: 14, cinema: 8 } },
} as const satisfies Record<string, { name: string; likes: Record<string, number> }>
export type Trait = keyof typeof TRAITS

export type Job = {
  name: string
  /** Where it is done: at a desk at home, in some trade's building, or in an office somewhere out of sight. */
  place: 'home' | 'office' | Trade
  /** Hours from midnight, and days from Sunday, 0. */
  from: number
  to: number
  days: number[]
  /** Dollars an hour. */
  pay: number
  /** What a day of it leaves one wanting. */
  wants: { deed: string; text: string }[]
  /** What it takes out of one, in points of a need for every hour. */
  takes: Partial<Record<'food' | 'sleep' | 'fun' | 'clean' | 'company', number>>
}
const WEEK = [1, 2, 3, 4, 5]
export const JOBS = {
  none: { name: 'No job', place: 'home', from: 0, to: 0, days: [], pay: 0, wants: [{ deed: 'plants', text: 'Do something with these plants' }, { deed: 'cook', text: 'Cook something from scratch' }], takes: {} },
  developer: { name: 'Software developer', place: 'home', from: 9, to: 17, days: WEEK, pay: 62, wants: [{ deed: 'coffee', text: 'Get a real coffee' }, { deed: 'stroll', text: 'Look at something further than a screen' }, { deed: 'play', text: 'Play something with no tickets in it' }], takes: { fun: 3, company: 4 } },
  designer: { name: 'Designer', place: 'office', from: 9, to: 17, days: WEEK, pay: 48, wants: [{ deed: 'library', text: 'Leaf through old picture books' }, { deed: 'coffee', text: 'Sit in a café with nice lamps' }, { deed: 'cinema', text: 'See a film for the title cards' }], takes: { fun: 1.5 } },
  nurse: { name: 'Nurse', place: 'doctor', from: 7, to: 19, days: [1, 3, 5], pay: 46, wants: [{ deed: 'soak', text: 'Get off these feet' }, { deed: 'sleep', text: 'Sleep until it is over' }, { deed: 'eatout', text: 'Let somebody else cook' }], takes: { sleep: 3, clean: 3 } },
  teacher: { name: 'Teacher', place: 'school', from: 7.5, to: 15.5, days: WEEK, pay: 36, wants: [{ deed: 'read', text: 'Read a book nobody has to report on' }, { deed: 'soak', text: 'An hour without a question' }, { deed: 'coffee', text: 'A coffee while it is hot' }], takes: { company: -4, sleep: 1.5 } },
  builder: { name: 'Builder', place: 'hardware', from: 7, to: 15.5, days: WEEK, pay: 38, wants: [{ deed: 'shower', text: 'Wash the day off' }, { deed: 'tinker', text: 'Finally fix that thing at home' }, { deed: 'eatout', text: 'A burger the size of a hat' }], takes: { clean: 7, food: 4, sleep: 2 } },
  cook: { name: 'Cook', place: 'food', from: 14, to: 22, days: [2, 3, 4, 5, 6], pay: 27, wants: [{ deed: 'eatout', text: 'Eat what somebody else made' }, { deed: 'groceries', text: 'Pick the good tomatoes personally' }, { deed: 'watch', text: 'Shout at a cooking show' }], takes: { clean: 5, sleep: 2, food: -5 } },
  clerk: { name: 'Shop clerk', place: 'groceries', from: 10, to: 18, days: [0, 1, 2, 5, 6], pay: 19, wants: [{ deed: 'read', text: 'Hear no beeping for an hour' }, { deed: 'park', text: 'See the actual sky' }, { deed: 'play', text: 'Win at something' }], takes: { fun: 3, company: -2 } },
  mechanic: { name: 'Mechanic', place: 'garage', from: 8, to: 17, days: WEEK, pay: 34, wants: [{ deed: 'shower', text: 'Get the grease off' }, { deed: 'hardware', text: 'Buy a wrench for the wrench' }, { deed: 'billiards', text: 'Run a table' }], takes: { clean: 7, sleep: 1.5 } },
  librarian: { name: 'Librarian', place: 'library', from: 9, to: 17, days: [2, 3, 4, 5, 6], pay: 29, wants: [{ deed: 'chat', text: 'Talk in a normal voice' }, { deed: 'cinema', text: 'See something with explosions' }, { deed: 'read', text: 'Read the one that just came in' }], takes: { company: 1 } },
} as const satisfies Record<string, Job>
export type JobId = keyof typeof JOBS
/** School, which isn't chosen. */
export const SCHOOL: Job = { name: 'School', place: 'school', from: 8.25, to: 15, days: WEEK, pay: 0, wants: [{ deed: 'play', text: 'Play until dinner' }, { deed: 'snack', text: 'Whatever is in the fridge' }, { deed: 'park', text: 'Run around outside' }], takes: { fun: 2, company: -4 } }

const keys = <T extends object>(o: T) => z.enum(Object.keys(o) as [keyof T & string, ...(keyof T & string)[]])
export const MEMBER = z.strictObject({ id: z.string().max(24), name: z.string().trim().min(1).max(24), age: keys(AGES), looks: LOOKS, traits: z.array(keys(TRAITS)).max(2), job: keys(JOBS) })
export const HOUSEHOLD = z.strictObject({ name: z.string().trim().max(32), members: z.array(MEMBER).max(8) })
export type Member = z.infer<typeof MEMBER>
export type Household = z.infer<typeof HOUSEHOLD>
export const MOST = 8

export const jobOf = (m: Pick<Member, 'age' | 'job'>): Job => (grown(m.age) ? JOBS[m.job] : SCHOOL)
/** How tall somebody of an age may be, in feet. */
export const TALL: Record<Age, [number, number]> = { child: [3.2, 4.9], teen: [4.6, 6.4], adult: [4.5, 7], elder: [4.5, 7] }
const FIRST = ['Robin', 'Sasha', 'Alex', 'Noor', 'Kim', 'Jules', 'Max', 'Remy', 'Ari', 'Sam', 'Toni', 'Charlie']
/** Somebody new, who still needs a name of their own. */
export function newMember(age: Age = 'adult', taken: string[] = [], seed = Math.random() * 1e6): Member {
  const roll = dice(Math.round(seed) + 7)
  const one = <V>(all: readonly V[]) => all[Math.floor(roll() * all.length)]
  const looks = someone(seed)
  return {
    id: fresh().slice(0, 12), age, name: one(FIRST.filter((n) => !taken.includes(n))) ?? 'Somebody',
    looks: aged(looks, age), traits: [one(Object.keys(TRAITS) as Trait[])], job: 'none',
  }
}
/** The same looks at another age. */
export function aged(looks: Looks, age: Age): Looks {
  const [low, high] = TALL[age]
  const usual = { child: 4.2, teen: 5.3, adult: 5.7, elder: 5.5 }[age]
  return { ...looks, tall: looks.tall >= low && looks.tall <= high ? looks.tall : usual, ...(age === 'child' && { beard: 'none' as const }) }
}
