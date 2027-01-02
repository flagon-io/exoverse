import { expect, it } from 'vitest'
import { meant } from './attention'

const [cook, menu] = [{ x: -3, z: -10, name: 'cook' }, { x: 3, z: -5, r: 8 }]
const yes = () => true
/** Facing something from the front of the counter. */
const at = (o: { x: number; z: number }, x = 0, z = 0) => ({ x, z, yaw: Math.atan2(-(o.x - x), -(o.z - z)) })
it('talks across a counter to whoever one looks at, and buys from what one looks at', () => {
  expect(meant(at(cook), [menu], [cook], yes)).toEqual({ folk: cook })
  expect(meant(at(menu), [menu], [cook], yes)).toEqual({ act: menu })
})
it('does not talk through a wall, or from across the hall', () => {
  expect(meant(at(cook), [menu], [cook], () => false)).toEqual({ act: menu })
  expect(meant(at(cook, 0, 20), [], [cook], yes)).toEqual({})
})
it('still finds somebody close by without a look at them', () => {
  expect(meant({ x: -3, z: -5, yaw: Math.PI }, [], [cook], yes)).toEqual({ folk: cook })
})
it('takes the thing one looks at over one that is closer by, and never small talk over something useful', () => {
  const [bench, shelf] = [{ x: 0, z: -5, r: 6 }, { x: 3, z: 1, r: 6 }]
  expect(meant(at(bench), [bench, shelf], [], yes)).toEqual({ act: bench })
  expect(meant(at(shelf), [bench, shelf], [], yes)).toEqual({ act: shelf })
  const robot = { x: 0, z: -2.5, r: 5, idle: true as const }
  expect(meant(at(bench), [robot, bench], [], yes)).toEqual({ act: bench })
  expect(meant(at(robot), [robot], [], yes)).toEqual({ act: robot })
})
it('does what the story waits for before it talks to whoever sits there, but not from out of reach', () => {
  const due = { x: -3, z: -9, r: 5, due: true as const }
  expect(meant(at(cook, 0, -7), [menu, due], [cook], yes)).toEqual({ act: due })
  expect(meant(at(cook), [due], [cook], yes)).toEqual({ folk: cook })
})
