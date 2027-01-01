import { expect, test } from 'vitest'
import { BREAKERS, HOLD, type Hot, HURRY, type Loud, type Puzzle, puzzleOf, settled, solved, STRANDS, touch, TURNS, wait, type Wet } from './puzzles'

const SPOTS = ['000000000000', ...Array.from({ length: 200 }, (_, i) => (i * 7919 + 13).toString(16).padStart(12, '0'))]
const after = (p: Puzzle, seconds: number) => { const all: string[] = []; for (let t = 0; t < seconds; t += 0.1) { const r = wait(p, 0.1); p = r.p; if (r.said) all.push(r.said) } return { p, all } }

test('everybody finds the same puzzle at a spot', () => {
  for (const kind of ['loud', 'wet', 'hot'] as const) expect(puzzleOf(kind, SPOTS[3])).toEqual(puzzleOf(kind, SPOTS[3]))
})
test('whoever is through with it finds it that way', () => {
  for (const spot of SPOTS) for (const kind of ['loud', 'wet', 'hot'] as const) {
    const p = solved(kind, spot)
    expect(p.open).toBe(true)
    if (p.kind === 'wet') expect(settled(p)).toBe(true)
  }
})
test('strands go into the socket of their color, and the one on the phone goes last', () => {
  for (const spot of SPOTS) {
    let p = puzzleOf('loud', spot) as Loud
    const plug = (c: number) => { p = touch(p, p.left.indexOf(c)).p as Loud; const r = touch(p, STRANDS + p.right.indexOf(c)); p = r.p as Loud; return r.said }
    expect(touch(p, p.left.indexOf(p.talks)).said).toBe('wait')
    const others = p.left.filter((c) => c !== p.talks)
    // into the wrong one it goes only with a spark, and is let go of
    p = touch(p, p.left.indexOf(others[0])).p as Loud
    const wrong = touch(p, STRANDS + p.right.indexOf(others[1]))
    expect([wrong.said, (wrong.p as Loud).held]).toEqual(['wrong', null])
    p = wrong.p as Loud
    for (const c of others) expect(plug(c)).toBe('right')
    expect(plug(p.talks)).toBe('open')
    expect(p.open).toBe(true)
  }
})
test('the needle can be brought into the green twice, whatever swims by', () => {
  const all = Array.from({ length: TURNS ** 3 }, (_, n) => [n % TURNS, Math.floor(n / TURNS) % TURNS, Math.floor(n / TURNS ** 2)])
  for (const spot of SPOTS) {
    let p = puzzleOf('wet', spot) as Wet
    expect(settled(p)).toBe(false)
    for (let round = 0; round < 2; round++) {
      const set = all.find((s) => settled(p, s))
      expect(set, spot).toBeDefined()
      set!.forEach((n, i) => { while (p.set[i] !== n) p = touch(p, i).p as Wet })
      const r = after(p, HOLD + 6)
      p = r.p as Wet
      expect(r.all).toEqual([round ? 'open' : 'swim'])
      // and what was right before is not any more
      if (!round) expect(settled(p)).toBe(false)
    }
  }
})
test('the quietest breaker goes first, and there is a hurry once one is down', () => {
  for (const spot of SPOTS) {
    let p = puzzleOf('hot', spot) as Hot
    // the answer is never just from one side to the other
    expect([[1, 2, 3, 4, 5], [5, 4, 3, 2, 1]]).not.toContainEqual(p.hum)
    const quiet = () => p.hum.indexOf(Math.min(...p.hum.filter((_, i) => !p.down[i])))
    // nobody is in a hurry while they are still looking
    expect((after(p, HURRY * 2).p as Hot).left).toBe(HURRY)
    p = touch(p, quiet()).p as Hot
    const late = after(p, HURRY + 1)
    expect(late.all).toEqual(['late'])
    p = late.p as Hot
    const wrong = touch(p, p.hum.indexOf(5))
    expect([wrong.said, (wrong.p as Hot).down.some(Boolean)]).toEqual(['wrong', false])
    p = wrong.p as Hot
    for (let i = 0; i < BREAKERS; i++) { const r = touch(p, quiet()); expect(r.said).toBe(i < BREAKERS - 1 ? 'right' : 'open'); p = r.p as Hot }
  }
})
