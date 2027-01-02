/** Work that can wait for the next picture. All who ask stand in one line, as each of them alone thinks that there is time enough. */

/** ms: how long all of it together may take in one picture. Whoever is first always gets on. */
export function inTurn(ms: () => number, next: (go: () => void) => void = requestAnimationFrame) {
  const line: (() => void)[] = []
  let on = false
  async function go() {
    const began = performance.now()
    do {
      line.shift()!()
      // what waited for that goes on right after this, until it has to wait again
      await Promise.resolve()
      await Promise.resolve()
    } while (line.length && performance.now() - began < ms())
    on = line.length > 0
    if (on) next(go)
  }
  return () => new Promise<void>((done) => { line.push(done); if (!on) { on = true; next(go) } })
}
