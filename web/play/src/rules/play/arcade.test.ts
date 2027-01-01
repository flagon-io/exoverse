import { describe, expect, it } from 'vitest'
import { type Blow, brickAt, bricks, FIELD, launch, play, wide } from './arcade'

/** Stays under the ball, but takes it now on one end of the bat and now on the other. */
const follow = (g: ReturnType<typeof bricks>, i: number) => Math.max(-1, Math.min(1, (g.ball.x + Math.sin(i / 170) * 9 - g.bat) / 4))

describe('the brick game', () => {
  it('keeps the ball on the bat until it is sent off', () => {
    const g = bricks()
    play(g, 0.5, 1)
    expect(g.held).toBe(true)
    expect(g.ball.x).toBe(g.bat)
    expect(g.bat).toBeGreaterThan(FIELD.w / 2)
  })
  it('keeps the bat in the field', () => {
    const g = bricks()
    play(g, 5, -1)
    expect(g.bat).toBe(wide(g) / 2)
  })
  it('loses the ball without a bat under it, three times and no more', () => {
    const g = bricks()
    const blows: Blow[] = []
    for (let i = 0; i < 4000 && g.left; i++) { launch(g, 1); blows.push(...play(g, 1 / 60, g.bat < 120 && g.ball.x < 60 ? 1 : g.ball.x > 100 ? -1 : 0)) }
    expect(blows.filter((b) => b === 'lost').length).toBe(3 - g.left)
    if (!g.left) expect(play(g, 1, 0)).toEqual([])
  })
  it('can be won: whoever stays under the ball clears the wall, and the ball never leaves the field', () => {
    const g = bricks()
    for (let i = 0; i < 60 * 240 && g.level < 2; i++) {
      launch(g, 1)
      play(g, 1 / 60, follow(g, i))
      expect(g.ball.x).toBeGreaterThan(-3); expect(g.ball.x).toBeLessThan(FIELD.w + 3); expect(g.ball.y).toBeLessThan(FIELD.h + 3)
    }
    expect(g.left).toBeGreaterThan(0)
    expect(g.level).toBe(2)
    expect(g.wall.every(Boolean)).toBe(true)
  })
  it('has its bricks side by side inside the field', () => {
    const last = brickAt(FIELD.cols * FIELD.rows - 1)
    expect(last.x + last.w).toBeCloseTo(FIELD.w)
    expect(last.y).toBeGreaterThan(FIELD.h / 2)
  })
})
