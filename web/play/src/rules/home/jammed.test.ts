import { expect, it } from 'vitest'
import { CROOKED } from './crooked'
import { addDoors, isDoor, jammed, openDoors, rattle, swing } from './doors'
import { raise } from './house'

it('a jammed door rattles and stays shut, and the others open', () => {
  const plan = structuredClone(CROOKED)
  const [one, other] = plan.floors.main.doors
  one[7] = false
  one[8] = true
  addDoors(raise(plan, 'in test '))
  const [id, free] = [`in test door.${one[0]}`, `in test door.${other[0]}`]
  expect([isDoor(id), jammed(id), jammed(free)]).toEqual([true, true, false])
  swing(id)
  expect(openDoors()[id]).toBe(false)
  expect(Math.abs(rattle(id, performance.now() + 40))).toBeGreaterThan(0)
  expect(rattle(id, performance.now() + 1000)).toBe(0)
  const before = openDoors()[free]
  swing(free)
  expect(openDoors()[free]).toBe(!before)
})
