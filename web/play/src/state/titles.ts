/** The name of a place, large and for a moment, for whoever just got there. */
import type { Called } from '@/rules/base/answers'
import { setHud } from './game'
import { call } from './live'
import type { Neighborhood } from '@/scene/earth/neighborhood'

const STAYS = 5200 // milliseconds
const REST = 14 // seconds between two of them
const AGAIN = 8 * 60 // and before the same one is worth saying again

/** own: something better than the map's name for the spot. more: what else there is to say, like the hour and the weather. */
export function startTitles(hood: Neighborhood, own: (x: number, z: number) => Called | null, more: () => string) {
  let [asked, wait, since, held, last] = ['', 0, REST, 0, '']
  let known: Called | null = null
  let over: ReturnType<typeof setTimeout> | undefined
  const said = new Map<string, number>()
  const hide = () => setHud({ place: null })
  return {
    /** quiet: that nobody could read it now. */
    tick(x: number, z: number, seconds: number, quiet: boolean) {
      since += seconds
      if ((wait -= seconds) > 0) return
      wait = 0.5
      const at = hood.where(x, z)
      const cell = [at.e, at.s].map((n) => Math.round(n / 2) * 2).join('&s=')
      if (cell !== asked) {
        asked = cell
        call<Called | null>('GET', `/api/world/names?e=${cell}`).then((c) => asked === cell && (known = c), () => asked === cell && (known = null))
      }
      const now = own(x, z) ?? known
      if (!now) return
      // along a border it would go back and forth
      held = now.name === last ? held + 0.5 : 0
      last = now.name
      const t = performance.now() / 1000
      if (quiet || held < 1 || since < REST || t - (said.get(now.name) ?? -Infinity) < AGAIN) return
      for (const [name, when] of said) if (t - when > AGAIN) said.delete(name)
      said.set(now.name, t)
      since = 0
      setHud({ place: { name: now.name, say: [now.of, more()].filter(Boolean).join('  ·  ') } })
      clearTimeout(over)
      over = setTimeout(hide, STAYS)
    },
    /** The part of town and the town one is in, for as far as the map knows. */
    town: () => known && [known.name, known.of].filter(Boolean).join(', '),
    /** One is somewhere else at once, so it may be said right away. */
    arrived: () => void ([since, held] = [REST, 1]),
    dispose() {
      clearTimeout(over)
      hide()
    },
  }
}
