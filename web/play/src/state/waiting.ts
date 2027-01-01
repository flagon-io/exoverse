/** What is said while a place is made ready: always what is really being done, and never the same line for long. */
const LINES: Record<string, string[]> = {
  'Reading the map': ['Unfolding the map', 'Asking the streets for their names', 'Counting the lots, twice', 'Looking up who lives where. Not telling'],
  'Shaping the hills': ['Putting the hills back', 'Checking which way is down', 'Ironing the flat parts'],
  'Raising the houses': ['Putting the roofs on', 'Planting the trees where they were', 'Painting the curbs', 'Parking everybody’s car'],
  'Looking at the sky': ['Looking out of the window', 'Asking the weather what it is doing'],
  'Drawing the land around it': ['Drawing as far as one can see', 'Adding a horizon'],
}
const LONG = 3200 // milliseconds for a line
const SLOW = 14_000 // from when on somebody deserves to know why

/** Picks the lines for one wait. say: what is being done now. */
export function waiting(roll = Math.random) {
  let begun = 0
  let doing = ''
  let since = 0
  let at = 0
  let line = ''
  return (say: string, now: number) => {
    begun ||= now
    const all = LINES[say]
    if (say !== doing) {
      // a new thing is done, but nobody can read a line that is gone at once
      if (line && now - since < 900) return line
      ;[doing, since, at] = [say, now, Math.floor(roll() * (all?.length ?? 1))]
    } else if (now - since > LONG) [since, at] = [now, at + 1]
    line = now - begun > SLOW && at % 2 ? 'This part of the earth is new to us. It is only slow once' : (all?.[at % all.length] ?? say)
    return line
  }
}
