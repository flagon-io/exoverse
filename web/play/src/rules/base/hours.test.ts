import { expect, it } from 'vitest'
import { HOURS, moment, sunHour, windowsLit } from './hours'
import { daysAt, heightOf } from '../space/planets'

const NOW = Date.parse('2026-12-27T08:00:00Z')
it('finds the hour someone asks for, wherever they are', () => {
  for (const [lat, lon] of [[10, -30], [-33.9, 151.2], [48.9, 2.3], [35, 179]]) {
    const up = (h: (typeof HOURS)[number]) => heightOf('sun', daysAt(moment(h, NOW, lat, lon)), lat, lon)
    expect(up('dawn')).toBeCloseTo(3, -0.5)
    expect(up('dusk')).toBeCloseTo(2.5, -0.5)
    expect(up('day')).toBeGreaterThan(9)
    expect(up('night')).toBeLessThan(-20)
    expect(sunHour(moment('dawn', NOW, lat, lon), lon)).toBeLessThan(9)
    expect(sunHour(moment('dusk', NOW, lat, lon), lon)).toBeGreaterThan(15)
    for (const h of HOURS) expect(Math.abs(moment(h, NOW, lat, lon) - NOW)).toBeLessThan(86_400_000 * 1.1)
  }
  expect(moment('real', NOW, 0, 0)).toBe(NOW)
})
it('does what it can where the sun stays down', () => {
  expect(Number.isFinite(moment('dawn', NOW, 80, 20))).toBe(true)
})
it('lights windows in the evening, and few of them late at night', () => {
  expect(windowsLit(30, 12)).toBe(0)
  expect(windowsLit(-12, 19)).toBeGreaterThan(0.5)
  expect(windowsLit(-40, 2)).toBeLessThan(0.1)
  expect(windowsLit(-8, 6.8)).toBeGreaterThan(0.2)
})
