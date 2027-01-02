import { expect, it } from 'vitest'
import { inTurn } from './turns'

it('shares one picture among all who wait, and nobody is left out', async () => {
  const pictures: (() => void)[] = []
  const pause = inTurn(() => 5, (go) => pictures.push(go))
  const done: string[] = []
  const busy = (ms: number) => { const t = performance.now(); while (performance.now() - t < ms); }
  const work = async (name: string, ms: number) => { for (let i = 0; i < 2; i++) { await pause(); busy(ms); done.push(name + i) } }
  const all = Promise.all([work('a', 8), work('b', 8), work('c', 0)])
  const seen: number[] = []
  for (let n = 0; n < 20 && pictures.length; n++) { pictures.shift()!(); await new Promise((r) => setTimeout(r, 30)); seen.push(done.length) }
  await all
  // each of the long ones fills a picture by itself, and the short ones go along
  expect(done).toEqual(['a0', 'b0', 'c0', 'a1', 'b1', 'c1'])
  expect(seen[0]).toBe(1)
  expect(pictures).toHaveLength(0)
})

it('goes on after the line was empty, with one round at a time', async () => {
  const pictures: (() => void)[] = []
  const pause = inTurn(() => 5, (go) => pictures.push(go))
  let n = 0
  const work = async () => { for (let i = 0; i < 50; i++) { await pause(); n++ } }
  const all = work()
  let most = 0
  while (pictures.length) { most = Math.max(most, pictures.length); pictures.shift()!(); await new Promise((r) => setTimeout(r, 1)) }
  await all
  expect([n, most]).toEqual([50, 1])
  void work()
  expect(pictures).toHaveLength(1)
})
