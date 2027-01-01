/** The small sounds of what was bought on Exo. They go through whatever is playing sound right now, or nowhere. */
import type { Noise, startSound } from './sound'

let ears: ReturnType<typeof startSound> | null = null
export const hearWith = (s: ReturnType<typeof startSound> | null) => void (ears = s)
export const play = (what: Noise) => ears?.toy(what)
