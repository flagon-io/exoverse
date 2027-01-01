import { expect, it } from 'vitest'
import { roofName } from './roofs'

type Near = Parameters<typeof roofName>[1]
const square = (half: number): [number, number][] => [[-half, -half], [half, -half], [half, half], [-half, half]]
const roof = (half: number) => ({ outline: square(half) }) as Parameters<typeof roofName>[0]
const on = (kind: string) => ({ areas: [{ kind, outline: square(400) }], ways: [] }) as unknown as Near
const nothing: Near = { areas: [], ways: [] }

it('names a roof on posts after what is around it', () => {
  expect(roofName({ ...roof(20), trade: 'fuel' } as never, nothing)).toBe('A gas station')
  expect(roofName(roof(12), on('parking'))).toBe('A carport')
  expect(roofName(roof(5), on('parking'))).toBe('A shelter')
  expect(roofName(roof(12), on('lawn'))).toBe('A picnic shelter')
  expect(roofName(roof(60), nothing)).toBe('An open hall')
  expect(roofName(roof(12), nothing)).toBe('A shelter')
})
it('knows a bus shelter by the street beside it', () => {
  const street = { areas: [], ways: [{ kind: 'street', width: 30, line: [[-200, 25], [200, 25]] }] } as unknown as Near
  expect(roofName(roof(5), street)).toBe('A bus shelter')
  expect(roofName(roof(12), street)).toBe('A shelter')
})
