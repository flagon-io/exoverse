import { expect, test } from 'vitest'
import { KNOWN, known, parts, SIZES } from '../home/furniture'
import { ODD, OFFLINE, ONLINE } from '../home/needs'

test('everything with a screen is on the internet, or is not on purpose', () => {
  const glass = KNOWN.filter((kind) => JSON.stringify(parts(kind, ...(SIZES[kind] ?? ([3, 3, 1] as const)))).includes('"screen"'))
  expect(glass).toContain('television')
  expect(glass.filter((kind) => !(kind in ONLINE) && !OFFLINE.includes(kind))).toEqual([])
})
test('nothing is in there that does not exist', () => {
  expect([...Object.keys(ONLINE), ...Object.keys(ODD), ...OFFLINE].filter((kind) => !known(kind))).toEqual([])
})
