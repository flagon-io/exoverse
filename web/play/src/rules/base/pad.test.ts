import { expect, test } from 'vitest'
import { ACTS } from './binds'
import { again, type Bit, buttonsFor, crossed, does, eased, EAST, FIRST, forPad, kindOf, LB, LEFT, moved, NORTH, type Raw, RB, readPad, RT, SOUTH, THEN, towards, UP, WEST, wired } from './pad'

const pad = (over: Partial<Raw> = {}, down: Record<number, number> = {}): Raw => ({ id: 'Something', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (down[i] ?? 0) > 0.5, value: down[i] ?? 0 })), ...over })

test('a stick rests, starts softly, and goes all the way', () => {
  expect(eased(0.1, 0.1)).toEqual([0, 0])
  expect(eased(NaN, 0)).toEqual([0, 0])
  const half = eased(0.5, 0)[0]
  expect(half).toBeGreaterThan(0.1)
  expect(half).toBeLessThan(0.45)
  expect(eased(1, 0)[0]).toBe(1)
  expect(Math.hypot(...eased(1, 1))).toBeCloseTo(1)
})
test('everything that a key does is on a button as well', () => {
  // a browser opens no new tab for a controller, so the key for that has no button
  const walked = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyI']
  const lost = ACTS.flatMap((g) => g.acts).map((a) => a.key).filter((k) => !walked.includes(k) && !(['foot', 'car', 'ship'] as const).some((m) => buttonsFor(k, m)))
  expect(lost).toEqual([])
  // nothing sits on two buttons, or a hint would have to choose
  for (const m of ['foot', 'car', 'ship'] as const) for (const second of [false, true]) {
    const all = Array.from({ length: 16 }, (_, b) => does(m, b, second)).filter(Boolean)
    expect(new Set(all).size).toBe(all.length)
  }
})
test('buttons and sticks can swap places, and nothing gets lost', () => {
  const w = wired({}, 'b0', 'b1')
  expect(w).toEqual({ b0: 'b1', b1: 'b0' })
  expect(readPad(pad({}, { 1: 1 }), w).buttons.slice(0, 2)).toEqual([1, 0])
  expect(wired(w, 'b0', 'b0')).toEqual({})
  const s = wired({}, 'ry', 'a4!')
  expect(readPad(pad({ axes: [0, 0, 0, 0, 1] }), s).right[1]).toBe(-1)
})
test('triggers may be axes that rest at their end', () => {
  const rest = [0, 0, -1, 0]
  expect(moved(pad({ axes: [0, 0, 0.4, 0] }), rest, false)).toBe('a2~')
  expect(moved(pad({ axes: [0, 0, -1, -0.9] }), rest, true)).toBe('a3!')
  expect(moved(pad({}, { 5: 1 }), [0, 0, 0, 0], false)).toBe('b5')
  expect(moved(pad({ axes: [0.2, 0, -1, 0] }), rest, false)).toBe(null)
  const w = wired({}, `b${RT}`, 'a2~')
  expect(readPad(pad({ axes: rest }), w).buttons[RT]).toBe(0)
  expect(readPad(pad({ axes: [0, 0, 1, 0] }), w).buttons[RT]).toBe(1)
})
test('a cross on one axis', () => {
  expect(crossed(-1)).toEqual([true, false, false, false])
  expect(crossed(1.29)).toEqual([false, false, false, false])
  expect(crossed(-0.714)).toEqual([true, true, false, false])
  expect(crossed(-0.43)).toEqual([false, true, false, false])
  expect(readPad(pad({ mapping: '', axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -1] })).buttons[UP]).toBe(1)
})
test('fewer buttons and axes than there should be do no harm', () => {
  const r = readPad({ id: '', mapping: '', axes: [], buttons: [] })
  expect(r.buttons.every((b) => b === 0)).toBe(true)
  expect([...r.left, ...r.right]).toEqual([0, 0, 0, 0])
})
test('held, it goes off once, waits, and goes on', () => {
  const h = { down: false, next: 0 }
  expect(again(h, true, 0.016)).toBe(true)
  expect(again(h, true, FIRST - 0.05)).toBe(false)
  expect(again(h, true, 0.06)).toBe(true)
  expect(again(h, true, THEN / 2)).toBe(false)
  expect(again(h, false, 0.016)).toBe(false)
  expect(again(h, true, 0.016)).toBe(true)
})
test('what is printed on it', () => {
  expect(kindOf('Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)')).toBe('letters')
  expect(kindOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe('shapes')
  expect(kindOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe('swapped')
  expect(kindOf('8BitDo SN30')).toBe('letters')
})
test('hints name buttons instead of keys', () => {
  const b = (...buttons: number[]): Bit => ({ buttons })
  expect(forPad('E to talk', 'foot')).toEqual([b(WEST), ' to talk'])
  expect(forPad('E: get out. Space: take off', 'ship')).toEqual([b(WEST), ': get out. ', b(SOUTH), ': take off'])
  expect(forPad('X: get out', 'car')).toEqual([b(NORTH), ': get out'])
  expect(forPad('Shift: down to the ground', 'ship')).toEqual([b(EAST), ': down to the ground'])
  expect(forPad('U again to send it back', 'foot')).toEqual([b(LB, SOUTH), ' again to send it back'])
  expect(forPad('Click again to shoot, right click to turn it', 'ship')).toEqual([b(RB), ' again to shoot, ', b(LB, RB), ' to turn it'])
  expect(forPad('Old saw: hold the mouse button to cut it', 'foot')).toEqual(['Old saw: ', 'hold ', b(RT), ' to cut it'])
  expect(forPad('1 to 4. E to hear it again', 'foot')[0]).toEqual(b(LEFT, UP, 15, 13))
  expect(forPad('A blue door, on the house', 'foot')).toEqual(['A blue door, on the house'])
  expect(forPad('Fly down to land. H takes you home', 'ship')).toEqual(['Fly down to land. ', b(13), ' takes you home'])
  expect(forPad('A works that never stops', 'foot')).toEqual(['A works that never stops'])
  expect(forPad('Jetpack on: hold the space bar', 'foot')).toEqual(['Jetpack on: hold ', b(SOUTH)])
  expect(forPad('Clicking noises', 'foot')).toEqual(['Clicking noises'])
})
test('the focus goes to what lies that way', () => {
  const box = (x: number, y: number, w = 100, h = 30) => ({ x, y, w, h })
  const list = [box(0, 0), box(0, 40), box(0, 80), box(300, 45)]
  expect(towards(list[0], list, 'down')).toBe(1)
  expect(towards(list[1], list, 'down')).toBe(2)
  expect(towards(list[1], list, 'right')).toBe(3)
  expect(towards(list[3], list, 'left')).toBe(1)
  expect(towards(list[0], list, 'up')).toBe(-1)
  // a wide one under a row of small ones
  expect(towards(box(400, 0, 40), [box(0, 60, 900)], 'down')).toBe(0)
})
