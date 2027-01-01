import { expect, test } from 'vitest'
import { drawerAt, drawerBeside, inFace } from './labware'

test('a drawer never comes out in front of whoever asks for one, and isn’t far away', () => {
  const [w, h] = [24, 12.4]
  for (let x = -14; x <= 14; x += 0.25) {
    const [i, j] = drawerBeside(w, h, x)
    const o = drawerAt(w, h, i, j)
    expect(inFace([x, 3], o.x, o.y), `at ${x}`).toBe(false)
    expect(Math.abs(o.x - x)).toBeLessThan(6)
  }
})
