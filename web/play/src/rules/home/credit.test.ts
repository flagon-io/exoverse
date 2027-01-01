import { expect, test } from 'vitest'
import { credited, lacks, PERMITTED, programs } from './credit'

test('nothing comes in without credit, not even ones own work', () => {
  expect(lacks({})).toBe('Who made it?')
  expect(lacks({ by: 'Ada' })).toBe('Under which license is it?')
  expect(lacks({ by: 'Ada', license: 'Not for others' })).toBeNull()
  const castle = { what: 'A castle', by: 'Ben', license: 'CC BY 4.0' }
  expect(lacks(castle)).toMatch('Where is it from')
  expect(lacks({ ...castle, at: 'javascript:alert(1)' })).toMatch('not the address')
  expect(lacks({ ...castle, at: 'https://example.com/castle' })).toBeNull()
  expect(lacks({ ...castle, license: 'CC BY-NC 4.0', at: 'https://example.com/castle' })).toMatch('license')
  expect(lacks({ ...castle, license: PERMITTED })).toBeNull()
  expect(lacks({ ...castle, what: '' })).toBe('What is it called?')
})

test('it is said in two short lines', () => {
  expect(credited({})).toEqual({ who: 'Built in Exoverse', how: [] })
  expect(credited({ by: 'Ada' })).toEqual({ who: 'Built by Ada', how: ['in Exoverse'] })
  expect(credited({ by: 'Ada', credit: { with: ['Claude'] } })).toEqual({ who: 'Built by Ada', how: ['with Claude'] })
  expect(credited({ by: 'Ada', credit: { with: ['Claude', 'ChatGPT'] } }).how).toEqual(['with Claude and ChatGPT'])
  expect(credited({ by: 'Ada', credit: { with: ['Claude', 'ChatGPT', 'Blender'] } }).how).toEqual(['with Claude and 2 more'])
  expect(credited({ by: 'Ada', credit: { by: 'Ada L.', license: 'CC BY 4.0' } })).toEqual({ who: 'Built by Ada L.', how: [] })
  expect(credited({ credit: { with: ['Claude'] } })).toEqual({ who: 'Built by a neighbor', how: ['with Claude'] })
  expect(credited({ credit: { license: 'Not for others' } }).who).toBe('Built by a neighbor')
  const castle = { what: 'A castle', by: 'Ben', license: 'CC BY 4.0', at: 'https://example.com/castle' }
  expect(credited({ by: 'Ada', credit: castle })).toEqual({ who: 'Built by Ben', how: ['“A castle”', 'CC BY 4.0'], at: castle.at })
  expect(credited({ credit: { ...castle, what: 'A medieval castle with a moat and eleven towers', with: ['Claude'] } }).how).toEqual(['“A medieval castle with a moat an…”', 'CC BY 4.0', 'with Claude'])
  expect(credited({ credit: { ...castle, at: 'javascript:alert(1)' } }).at).toBeUndefined()
})

test('programs are read from a line', () => expect(programs(' Claude, , Blender,Claude ')).toEqual(['Claude', 'Blender']))
