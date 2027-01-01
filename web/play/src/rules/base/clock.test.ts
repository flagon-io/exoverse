import { expect, it } from 'vitest'
import { heardAt, serverNow } from './clock'

it('goes by the server, however wrong the clock here is', () => {
  const now = Date.now()
  expect(Math.abs(serverNow() - now)).toBeLessThan(50)
  heardAt(null, now)
  heardAt('nonsense', now)
  heardAt(new Date(now + 400).toUTCString(), now, now)
  expect(Math.abs(serverNow() - Date.now())).toBeLessThan(50)
  heardAt(new Date(now + 5 * 3_600_000).toUTCString(), now, now)
  expect(Math.abs(serverNow() - Date.now() - 5 * 3_600_000)).toBeLessThan(1100)
  // a slow answer doesn't move it any more
  heardAt(new Date(now).toUTCString(), now - 9000, now)
  expect(serverNow() - Date.now()).toBeGreaterThan(4 * 3_600_000)
  heardAt(new Date(now).toUTCString(), now, now)
  expect(Math.abs(serverNow() - Date.now())).toBeLessThan(1100)
})
