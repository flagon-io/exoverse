/** Lets each through so many times in so many seconds, and then no more until those are over. In memory: a machine that sleeps forgets, and so may this. */
export function pace(most: number, seconds: number) {
  let [since, seen] = [0, new Map<string, number>()]
  return (who: string) => {
    const now = Date.now()
    if (now - since > seconds * 1000) [since, seen] = [now, new Map()]
    const n = (seen.get(who) ?? 0) + 1
    if (n > 1 || seen.size < 50_000) seen.set(who, n)
    return n <= most
  }
}
