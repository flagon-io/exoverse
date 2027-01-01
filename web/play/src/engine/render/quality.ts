/**
 * How much of a picture the graphics are asked for. One of these for the whole game: whoever draws reads it, pace.ts moves it, and nobody else writes it.
 *
 * What is given up first is what one sees least. Ink, paint, people and doors are on every step: a slow machine gets the same picture, only a little less crisp.
 * What each step saves was measured on a laptop's graphics: docs/engine.md.
 */
import { load, save } from '@/engine/base/storage'

export type Quality = {
  /** Dots of the picture for one of the screen, times what the screen or the player asks for. */
  ratio: number
  /** How often each dot is looked at, so that edges are smooth. The last pass (SMOOTH in pen.ts) smooths what is left. */
  samples: number
  /** From how many feet on a piece of a town is drawn with less in it: RANK in solid.ts. */
  sparse: number
  /** Up to how many feet it has ink. */
  inked: number
  /** How many times as rarely the shadows are drawn again. */
  shade: number
  /** How much of a crowd is drawn, of 1. Friends are never among those left out: rules/play/crowd.ts. */
  crowd: number
}
export const LADDER: readonly (Quality & { /** What is worth going down here for, in milliseconds from one picture to the next. */ worth: number })[] = [
  { ratio: 1, samples: 4, sparse: 420, inked: 1000, shade: 1, crowd: 1, worth: 0 },
  { ratio: 1, samples: 0, sparse: 420, inked: 1000, shade: 1, crowd: 1, worth: 18 },
  { ratio: 1, samples: 0, sparse: 260, inked: 800, shade: 2, crowd: 1, worth: 18 },
  { ratio: 0.85, samples: 0, sparse: 260, inked: 800, shade: 2, crowd: 0.8, worth: 21 },
  { ratio: 0.72, samples: 0, sparse: 180, inked: 600, shade: 2, crowd: 0.55, worth: 25 },
  { ratio: 0.6, samples: 0, sparse: 130, inked: 500, shade: 3, crowd: 0.35, worth: 34 },
]
export const quality: Quality = { ...LADDER[0] }

const KEPT = 'house:step'
const heard = new Set<() => void>()
/** Calls back when it has changed. Returns how to stop. */
export const onQuality = (f: () => void) => { heard.add(f); return () => void heard.delete(f) }
/** keep: whether the next visit begins with it. */
export function setStep(n: number, keep = true) {
  const { ratio, samples, sparse, inked, shade, crowd } = LADDER[Math.max(0, Math.min(LADDER.length - 1, n))]
  if (keep && typeof localStorage !== 'undefined') save(KEPT, n, localStorage)
  Object.assign(quality, { ratio, samples, sparse, inked, shade, crowd })
  for (const f of heard) f()
}
/** Where this machine was the last time, so that nobody sits through the same search twice. It begins one better than that: whatever was slow may be gone. */
export function lastStep(keep = true) {
  const n = Math.max(0, Math.min(LADDER.length - 1, (load<number>(KEPT, localStorage) ?? 0) - 1))
  if (n !== LADDER.findIndex((l) => l.ratio === quality.ratio && l.samples === quality.samples && l.sparse === quality.sparse)) setStep(n, keep)
  return n
}
