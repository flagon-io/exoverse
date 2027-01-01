/** What kind of computer this is, for whatever is done by several hands at once or kept in memory. How fast its graphics are is for pace.ts to find out. */
const { hardwareConcurrency: threads = 4, deviceMemory: memory = 8 } = (globalThis.navigator ?? {}) as { hardwareConcurrency?: number; deviceMemory?: number }
/** 4 GB or less, or four threads or fewer. Not every browser says how much memory there is, and none does over plain http. */
export const SMALL = memory <= 4 || threads <= 4
/** How many workers to hire for something. spare: threads that are left to everybody else. Each worker has the whole of its program in memory, so a small computer gets one. */
export const hands = (most: number, spare: number) => (SMALL ? 1 : Math.max(1, Math.min(most, threads - spare)))
