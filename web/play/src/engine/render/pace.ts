/**
 * Whether the graphics keep up, and which step of the ladder (quality.ts) they are asked for. A plainer picture beats a choppy one, but only where the picture is
 * what is slow: when nothing on the ladder helps, it goes back up and leaves it alone.
 */
export type Pace = {
  /** For each step what is worth going down there for, in milliseconds. The first is the best there is. */
  worth: readonly number[]
  /** Where this machine was the last time. */
  at?: number
  go: (step: number) => void
}
/** How long it looks before it says anything, in milliseconds and in pictures. */
const [LOOK, FEW] = [1300, 24]
/** What comes right after a change says nothing: everything is made ready anew. */
const SETTLE = 500

export function startPace({ worth, at = 0, go }: Pace) {
  let step = Math.max(0, Math.min(worth.length - 1, at))
  const all: number[] = []
  let [sum, settling] = [0, SETTLE]
  /** The usual time between two pictures when nothing holds them up, which the screen decides. */
  let best = 99
  let [bad, good] = [0, 0]
  /** How slow it was when it began to go down, and from where. */
  let from: { step: number; ms: number } | null = null
  /** How many looks at a quick picture it takes to try a better one: each time that was a mistake it takes longer. */
  let patience = 7
  let climbed = false
  let left = false // to itself, as nothing helps
  const move = (to: number) => { step = to; bad = good = 0; settling = SETTLE; go(step) }
  return (ms: number) => {
    if (settling > 0) return void (settling -= ms)
    all.push(ms)
    sum += ms
    if (sum < LOOK || all.length < FEW) return
    all.sort((a, b) => a - b)
    // the usual picture counts: a few late ones while a city comes up are no reason to blur it for good, and a few early ones say nothing about the screen
    const [quick, usually] = [all[all.length >> 2], all[all.length >> 1]]
    all.length = sum = 0
    // it may rise again as well: a window can move over to a slower screen
    best = Math.max(4, Math.min(best * 1.02, quick))
    const next = worth[step + 1]
    // the first steps hardly show, so a quick screen gets its pictures in time. Further down it has to be slow for anybody
    const late = next !== undefined ? usually > next || (step < 2 && usually > Math.max(14.5, best * 1.2)) : usually > worth[step]
    if (!late) {
      bad = 0
      from = null
      // as quick as most screens are, or with a good bit to spare: else the next step up is only slow again
      if (left || step === 0 || usually > Math.max(17.5, worth[step] * 0.8) || ++good < patience) return
      climbed = true
      return move(step - 1)
    }
    good = 0
    if (left || ++bad < 2) return
    if (next === undefined) {
      // all the way down, and hardly any quicker: something else is slow, and a plain picture is no help
      if (from && usually > from.ms * 0.88) { left = true; move(from.step) }
      bad = 0
      return
    }
    if (climbed) { climbed = false; patience = Math.min(200, patience * 3) } else from ??= { step, ms: usually }
    // whoever is very slow doesn't want to wait for every step in between
    move(usually > next * 1.8 && step + 2 < worth.length ? step + 2 : step + 1)
  }
}
