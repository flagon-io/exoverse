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
