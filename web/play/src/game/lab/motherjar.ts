/** Mother, in her jar on the shelf in the lab: what she looks like, how her bubbles rise, and what one can give her. The rules are in rules/lab/mother.ts. */
import * as T from 'three'
import { countdown, cropOf } from '@/rules/things/garden'
import { hungry, MEAL, WANTS } from '@/rules/lab/mother'
import { wants } from '@/rules/story/story'
import { note } from '@/state/game'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { clock, deed, story } from '@/state/story'

const paint = (c: string) => new T.Color(c)
/** A large jar on a small stove, with a funnel in its lid. She is yellow, which goes into every true green, and whatever she ate last floats on her as a band. */
export const jar = (ate: string) => (s: Solid) => {
  const crop = cropOf(ate)
  const tube = (r0: number, r1: number, low: number, high: number, c: string, crease = 40) => s.add(new T.CylinderGeometry(r1, r0, high - low, 20).translate(0, (low + high) / 2, 0), paint(c), crease)
  tube(1.25, 1.15, 0, 0.7, '#39406a')
  tube(1.05, 1.05, 0.7, 0.8, '#ff8a3d')
  tube(1.1, 1.1, 0.8, ate ? 3.5 : 1.3, crop ? '#ffd23f' : '#8fdcf2')
  if (crop) tube(1.11, 1.11, 2.9, 3.3, crop.fruit ?? crop.leaf)
  tube(1.1, 0.95, ate ? 3.5 : 1.3, 4.1, '#d3f1f7')
  for (const y of [1.6, 2.4, 3.2]) s.add(new T.BoxGeometry(0.4, 0.05, 0.05).translate(0.1, y, 1.1), paint('#f4f5ff'), 40)
  tube(1.05, 1.05, 4.1, 4.45, '#c98d5a')
  tube(0.15, 0.55, 4.45, 5.15, '#d5dade')
}
export const bubble = (s: Solid) => s.add(new T.SphereGeometry(0.13, 10, 8), paint('#f4ffe9'), 80)
/** Where the bubble with this number is in the jar, and how large. Livelier for a while after a meal. */
export function rises(i: number, time: number): { at: [number, number, number]; size: number } {
  const k = (time * (clock() - story().mother.at < 60 ? 0.6 : 0.16) + i * 0.23) % 1
  const a = i * 1.9 - 1.6
  return { at: [Math.sin(a) * 1.08, 0.95 + k * 2.5, Math.cos(a) * 1.08], size: 0.5 + k * 0.7 }
}
/** For whoever stands at her shelf: what there is to say, and what a key does. */
export function atShelf(sound: ReturnType<typeof startSound>) {
  let chosen = ''
  /** Leaves to begin with, and later whatever there is. */
  const food = () => { const { basket, mother } = story(); return Object.keys(basket).filter((c) => basket[c] > 0 && (mother.given.includes(WANTS[0]) || cropOf(c)?.herb)) }
  const next = () => { const all = food(); return all.includes(chosen) ? chosen : (all[0] ?? '') }
  const full = () => story().mother.given.includes(WANTS[0]) && !hungry(story(), clock())
  function feed() {
    if (full()) return note('She has eaten. She will say when she is hungry, in her way', 'lab')
    const crop = next()
    if (!crop || !deed({ do: 'feed', crop })) return note(food().length ? 'Not now' : 'You have nothing for her. Pick something in the greenhouse, or in your garden', 'lab')
    sound.click()
    note(`A handful of ${cropOf(crop)!.name.toLowerCase()} goes in`, 'lab')
  }
  return {
    hint(): { say: string; hint: string } | null {
      const { mother, basket } = story()
      if (!mother.here) return wants(story(), 'mother:shelf') ? { say: 'A shelf with a lamp', hint: 'E to set the jar down' } : null
      const crop = next()
      return { say: mother.at ? 'The mother, in her jar' : 'A jar, still empty', hint: full() ? `one bubble after the other. Hungry again in ${countdown(story().mother.at + MEAL - clock())}` : crop ? `E to give her a handful of ${cropOf(crop)!.name.toLowerCase()} (${basket[crop]})${food().length > 1 ? ', Z for something else' : ''}` : mother.at ? 'she is hungry. Anything that you have grown will do' : 'it begins with something with leaves, that you have grown yourself' }
    },
    key(code: string): boolean {
      if (code === 'KeyZ' && food().length > 1) { const all = food(); chosen = all[(all.indexOf(next()) + 1) % all.length]; return true }
      if (code !== 'KeyE') return false
      if (story().mother.here) return feed(), true
      if (!deed({ do: 'shelf' })) return false
      sound.thump(3)
      return true
    },
  }
}
