/**
 * The moon site of the Altitude Administration, and the way from there to a ship that nobody there knows of: where everything stands, where the
 * crew's rover is at each point of the story, and what is said on the way. Rules only, in feet, in the frame of the landing site called `wreck`
 * (planets.ts): both lie on the same ground, about a mile and a half apart. What it looks like is in game/places/moonbase.ts.
 */
import type { Point } from '../home/plan'
import { LAUNCH } from '../story/journey'
import { LANDING, TENTS } from '../space/launch'
import { open, past, rode, type Story, stepOf, wants } from '../story/story'

const { hypot, atan2, max, min } = Math
/** The middle of the landing pad, and how far around it the ground is level. */
export const BASE = { x: LANDING.x, z: LANDING.z, level: 96 }
export const BASE_NAME = { title: 'Site B', say: 'It belongs to the Altitude Administration, and it is flat. They are proud of both' }
/** Where somebody stands who has come there without a rocket, and what they look at. */
export const ARRIVE = { x: BASE.x + 4, z: BASE.z - 30, yaw: atan2(BASE.x + 4 - TENTS.x, BASE.z - 30 - TENTS.z) }
/** Everything on the site, from the middle of the pad. r: how far one is kept from its middle. */
export const STANDS = {
  tents: [{ x: -44, z: -68, turn: 0.5, r: 9.5 }, { x: -12, z: -82, turn: -0.1, r: 9.5 }],
  coffee: { x: 7, z: -62, turn: -0.35, r: 2.6 },
  flag: { x: -24, z: -46, r: 0 },
  sign: { x: 32, z: -30, turn: -0.5, r: 1 },
  rover: { x: 26, z: -56 },
  crew: [{ x: -28.4, z: -44.6 }, { x: -20.4, z: -43 }, { x: -25.4, z: -50.4 }, { x: 10.6, z: -58.6 }],
} as const
/** Where the ship lies, and where the rover waits for whoever has got there in it. */
export const SHIP = { x: 8, z: -46 }
export const WAITS = { x: 18, z: 20, yaw: 0.5 }
/** How close to the ship one has found it, and how close to the pad a rover is back. */
export const [FOUND, HOME] = [210, 84]
export const FAR = hypot(BASE.x - SHIP.x, BASE.z - SHIP.z)
/** Which way it is from the one to the other, as one drives. */
export const HEADING = atan2(BASE.x - SHIP.x, BASE.z - SHIP.z)
/** A spot on the way: how much of it is done, and how far to the right of it. */
export const along = (k: number, right = 0): Point => [BASE.x + (SHIP.x - BASE.x) * k + Math.cos(HEADING) * right, BASE.z + (SHIP.z - BASE.z) * k - Math.sin(HEADING) * right]
/** The big rock. It is the moon, so there are a few of them. */
export const ROCKS: { x: number; z: number; r: number }[] = ([[0.1, 54, 21], [0.115, -96, 15], [0.13, 150, 26], [0.15, -210, 24], [0.17, 74, 14], [0.19, -52, 17], [0.215, 230, 30], [0.52, -120, 22], [0.7, 96, 25]] as const).map(([k, right, r]) => { const [x, z] = along(k, right); return { x, z, r } })

// ---------- where one is in the story ----------
const at = (on: string) => LAUNCH.steps.findIndex((t) => t.on.includes(on))
/** How far they are between the window and the ship: about to land, about to take the rover, on the way, or none of it. */
export function leg(s: Story): 'land' | 'take' | 'drive' | null {
  const q = open(s).find((o) => o.id === 'launch')
  if (!q || !rode(s)) return null
  const { i } = stepOf(s, q)
  return i === at('land:base') ? 'land' : i === at('rover:take') ? 'take' : i === at('land:wreck') ? 'drive' : null
}
/** Whether the rover still has to go back. */
export const owes = (s: Story) => wants(s, 'valet')
/** Where it is for whoever comes to that ground: with the crew, next to the ship, or next to whoever is on the way. */
export const roverAt = (s: Story): 'base' | 'ship' | 'here' => (leg(s) === 'drive' ? 'here' : !past(s, 'valet') && (past(s, 'launch') || (rode(s) && !leg(s))) ? 'ship' : 'base')
/** What there is to tell the story about somebody who stands at that spot. Whoever has walked has got there as well. */
export function arrives(s: Story, x: number, z: number): string[] {
  const now = leg(s)
  if (!now) return []
  if (hypot(x - SHIP.x, z - SHIP.z) < FOUND) return ['land:base', 'rover:take', 'land:wreck'].slice(['land', 'take', 'drive'].indexOf(now))
  return now === 'land' && hypot(x - BASE.x, z - BASE.z) < HOME * 1.5 ? ['land:base'] : []
}

// ---------- the radio ----------
export type Radio = { /** From how much of the way on. */ at: number; who: string; say: string }
const TILDA = 'Tilda, on the radio'
export const ON_THE_WAY: Radio[] = [
  { at: 0, who: 'The pilot', say: 'Is that our rover?' },
  { at: 0, who: 'The commander', say: 'No. Ours is parked right over there. Huh.' },
  { at: 0.015, who: TILDA, say: 'Hello? Is this on? Good. Oh, it still smells new. I can hear it.' },
  { at: 0.05, who: TILDA, say: 'I have never driven it, I went on foot. Go left at the big rock.' },
  { at: 0.13, who: TILDA, say: 'What do you mean, which one? The big one.' },
  { at: 0.21, who: TILDA, say: 'The Office once put a gate up there. Somebody had to go through it first, and I was the only one who had finished lunch.' },
  { at: 0.32, who: TILDA, say: 'So I went for a walk. And behind a ridge lay a ship. Not one of ours. Not one of anybody’s.' },
  { at: 0.43, who: TILDA, say: 'I thought about who comes through a gate second. It is always somebody with a helmet and a list.' },
  { at: 0.54, who: TILDA, say: 'So I pulled the plug, and told them that it had broken. They believed me. Things do.' },
  { at: 0.65, who: TILDA, say: 'That was in 1987. You are the first one I have told. You are very quiet. Are you still there?' },
  { at: 0.75, who: TILDA, say: 'Look up, if the road allows it. That is everybody you know. I think I left the oven on.' },
  { at: 0.87, who: TILDA, say: 'There has to be a long line in the dust. Go to where it ends. Whoever made it was in a hurry.' },
]
/** For whoever drives the other way, and for whoever goes back with it. */
export const WRONG = ['That is the other way. It is very nice there as well.', 'I can hear you getting farther away. It is in your voice, and you are not saying anything.', 'Turn around when you can. Nothing is coming.']
export const BACK: Radio[] = [
  { at: 0, who: TILDA, say: 'You are taking it back? They will not know what to do. Nobody has ever brought them anything back.' },
  { at: 0.3, who: TILDA, say: 'Right at the big rock, this time. That is how going back works.' },
  { at: 0.6, who: TILDA, say: 'Wipe the seats, at least. No, not with that. That is more dust.' },
]
/** How much of the way is behind somebody who is there. */
export const share = (x: number, z: number) => max(0, min(1, 1 - (hypot(x - SHIP.x, z - SHIP.z) - FOUND) / (FAR - FOUND)))
/** Says the lines one after the other: each once, at its place or later, and never two at a time. */
export function newRadio(lines: Radio[]) {
  let [next, left, on, best, wrong, off] = [0, 0, null as Radio | null, 0, 0, 0]
  return {
    /** k: how much of the way is done. Says whether something new is on. */
    tick(k: number, seconds: number): boolean {
      left -= seconds
      off -= seconds
      if (left <= 0) on = null
      best = max(best, k)
      if (left > -0.9) return false
      if (next < lines.length && k >= lines[next].at) on = lines[next++]
      else if (best - k > 0.09 && off <= 0 && wrong < WRONG.length) on = { at: 0, who: TILDA, say: WRONG[wrong++] }, (best = k), (off = 25)
      else return false
      left = 2 + on.say.length / 16
      return true
    },
    now: () => on,
  }
}

// ---------- the crew ----------
/** What they argue about, for as long as somebody is there to hear it. */
export const ARGUE: [who: number, say: string][] = [
  [0, 'Here. This is where it goes. It has a view.'], [1, 'It has the same view everywhere. It is the moon.'], [2, 'It says in the manual: not where anybody trips over it.'],
  [1, 'Then not here. I have tripped over it twice.'], [0, 'You trip over everything. We take off in the morning, and you trip.'], [2, 'It also says: with the arrow up.'], [1, 'Which way is up? No, I mean it. Think about it.'],
]
export const CREW: { name: string; lines: string[] }[] = [
  { name: 'The commander', lines: ['Site A? We don’t talk about site A. It had a slope.', 'You have the afternoon off. Have a coffee. Look at things. Don’t touch the rover, it is new.'] },
  { name: 'The pilot', lines: ['The rover? Nobody has driven it yet. We are waiting for a good reason, and for somebody to find the manual.', 'The key is in it. Where would one lose it up here? Well. Everywhere.'] },
  { name: 'The engineer', lines: ['Two tents. One is for sleeping, and the other one is for the coffee filters.', 'I have been told to find out what is behind that ridge. More ridge, I wrote. They were very happy with it.'] },
  { name: 'The doctor', lines: ['It is the best coffee on the moon. I have written that down, and nobody has said anything against it.', 'You look pale. Everybody does up here, it is the light. Go for a walk.'] },
]
/** Once it is back. */
export const RETURNED = ['There it is! We have filled in the form. “Stolen by”, it says, and we have put: nobody. It was only fair, nobody was here.', 'That is moon dust on the seats. It never comes out. And that is a parking ticket. How did you get a parking ticket?', 'We have looked into who gives them out up here. It isn’t us. Would you like a coffee?']
export const FLAGS = 'Three holes in the ground, and a flag in none of them for long'
export const TENT = 'It says PLEASE WIPE YOUR FEET. Everything around it for two thousand miles is dust'
export const COFFEES = ['It has come a quarter of a million miles, and it is lukewarm', 'It comes out sideways. One gets used to it', 'Decaf. Somebody has carried that all the way up here']
