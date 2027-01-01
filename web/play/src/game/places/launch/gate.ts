/** Between the white room and whoever draws the ride: the stop says that somebody climbed in, and play.ts knows what comes then. */
export type Boarding = { short: boolean; /** Where the site stands on the earth. */ spot: { lat: number; lon: number; turn: number } }
let go: ((b: Boarding) => void) | null = null
let near: ((b: Boarding | null) => void) | null = null
export const onBoard = (f: typeof go, soon: typeof near = null) => void ([go, near] = [f, soon])
export const board = (b: Boarding) => go?.(b)
/** Somebody is on their way up to it, and it is got ready meanwhile: said in every picture. Or nobody is any more. */
export const soon = (b: Boarding | null) => near?.(b)
