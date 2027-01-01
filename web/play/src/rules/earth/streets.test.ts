import { expect, test } from 'vitest'
import { corners, crossingAt, signed, streetAt, tellSpot } from './streets'
import type { Road } from './tile'

const road = (name: string | undefined, line: Road['line'], width = 30): Road => ({ name, line, width, kind: 'street' })
test('names are short on a sign, and left off if there are no letters for them', () => {
  expect([signed('North Kelp Street'), signed('Harbor Boulevard'), signed('North'), signed('Rue de l’Écluse'), signed('10600 South'), signed('東通り')]).toEqual(['N KELP ST', 'HARBOR BLVD', 'NORTH', 'RUE DE LECLUSE', '10600 S', null])
})
test('one sign stands at each crossing, beside both streets', () => {
  const a = road('Kelp Street', [[-300, 0], [0, 0], [300, 0]])
  const b = road('Tide Avenue', [[0, -300], [0, 0], [0, 300]], 40)
  const [c, ...more] = corners([a, b], [a, b])
  expect(more).toEqual([])
  expect(Math.abs(c.at[0])).toBeGreaterThan(20)
  expect(Math.abs(c.at[1])).toBeGreaterThan(15)
  expect(c.names.map(([n]) => n).sort()).toEqual(['KELP ST', 'TIDE AVE'])
  // none in the middle of a street that goes on, at one without a name, or for a neighbor's crossing
  expect(corners([a], [a, road('Kelp Street', [[0, 0], [0, 200]]), road(undefined, [[300, 0], [300, 99]])])).toEqual([])
  expect(corners([road('Far Road', [[900, 0], [990, 0]])], [a, b])).toEqual([])
})
test('one is on a street or next to it', () => {
  const all = [road('Kelp Street', [[-300, 0], [300, 0]]), road(undefined, [[-300, 40], [300, 40]])]
  expect([streetAt(all, 10, 12), streetAt(all, 10, 60), streetAt(all, 10, 900)]).toEqual([{ name: 'Kelp Street', on: true }, { name: 'Kelp Street', on: false }, null])
  expect(tellSpot({ lat: -1.5, lon: 2.25 })).toBe('1.50000° S, 2.25000° E')
})
test('the next street that crosses it is told, and none that only runs beside it', () => {
  const all = [road('Kelp Street', [[-300, 0], [0, 0], [300, 0]]), road('Tide Avenue', [[0, -300], [0, 0]]), road('Foam Lane', [[300, 0], [300, 200]]), road('Gull Way', [[20, 40], [290, 40]])]
  expect([crossingAt(all, 'Kelp Street', 40, 0), crossingAt(all, 'Kelp Street', 260, 0), crossingAt(all, 'Gull Way', 40, 40)]).toEqual(['Tide Avenue', 'Foam Lane', null])
})
