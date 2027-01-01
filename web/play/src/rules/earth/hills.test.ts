import { expect, it } from 'vitest'
import { unpacked } from './hills'

// the same land and the same bytes as in internal/world/packed_test.go
it('reads the land as the server packs it', () => {
  expect([...unpacked(Uint8Array.from([0x80, 0x04, 0x3f, 0xc0, 0x80, 0x02, 0xdf, 0x07, 0x40, 0xdf, 0xfc, 0x01, 0x00, 0xe0, 0x07, 0x1f]), 3)]).toEqual([8, 7, 520, -7.5, -7.5, 0, -7.5, 8, 15])
})
it('does not take half of it for all of it', () => {
  expect(() => unpacked(Uint8Array.from([0x80]), 1)).toThrow()
  expect(() => unpacked(Uint8Array.from([0, 0, 0]), 2)).toThrow()
})
