import { expect, test } from 'vitest'
import { forThumb, FULL, pushed, rushes, STANDING, thumbOn } from './thumb'

const read = (text: string, way: 'foot' | 'car' | 'space' = 'foot') => forThumb(text, way).map((b) => (typeof b === 'string' ? b : `[${b.knobs.map((k) => k.name).join(' ')}]`)).join('')
test('a hint names the buttons on the screen', () => {
  expect(read('E to talk')).toBe('[Use] to talk')
  expect(read('E to drink, Q to put it down')).toBe('[Use] to drink, [Other] to put it down')
  expect(read('E', 'car')).toBe('[Garage]')
  expect(read('X to get out', 'car')).toBe('[Get out] to get out')
  expect(read('1 to 4. E to hear it again')).toBe('[1 2 3 4]. [Use] to hear it again')
  expect(read('W A S D to walk, E for everything else')).toBe('The left half of the screen to walk, [Use] for everything else')
  expect(read('Click again to shoot')).toBe('Tap again to shoot')
  expect(read('Old saw: hold the mouse button to cut it')).toBe('Old saw: hold a finger on it to cut it')
  expect(read('Shift: down to the ground', 'space')).toBe('[Down]: down to the ground')
  expect(read('W to fly, W twice to rush, Space up, Shift down', 'space')).toBe('Push the stick to fly, tap it first to rush, [Up] up, [Down] down')
  expect(read('A works that never stops')).toBe('A works that never stops')
})
test('a thumb that pushes about straight walks straight', () => {
  const at = (x: number, y: number) => { const t = thumbOn(1, 100, 100); pushed(t, 100 + x, 100 + y); return [t.right, t.forward].map((n) => +n.toFixed(2) + 0) }
  expect(at(0, -FULL)).toEqual([0, 1])
  expect(at(10, -FULL)).toEqual([0, 1])
  expect(at(-10, FULL)).toEqual([0, -1])
  expect(at(FULL, 8)).toEqual([1, 0])
  expect(at(FULL, -FULL)).toEqual([0.71, 0.71])
  expect(at(3, -3)).toEqual([0, 0])
  // slowly for a short push
  expect(at(0, -FULL / 2)[1]).toBeGreaterThan(0.3)
  expect(at(0, -FULL / 2)[1]).toBeLessThan(0.6)
})
test('a tap before the push is what pressing W twice is', () => {
  for (const [since, y, fast] of [[200, -FULL, true], [200, FULL, false], [2000, -FULL, false]] as const) {
    const t = thumbOn(1, 100, 100, since)
    expect(rushes(t)).toBe(false)
    pushed(t, 100, 100 + y)
    expect(rushes(t)).toBe(fast)
  }
})
test('the stick comes along with the thumb, so that turning back takes no longer than setting out', () => {
  const t = thumbOn(1, 100, 400)
  pushed(t, 100, 200)
  expect(t.y).toBeCloseTo(200 + FULL)
  pushed(t, 100, 200 + FULL * 2)
  expect(t.forward).toBeCloseTo(-1)
})
test('what a button on the screen says is short enough for it', () => {
  for (const all of Object.values(STANDING)) for (const k of all) expect(k.name.length).toBeLessThan(8)
})
