import { expect, test } from 'vitest'
import fs from 'node:fs'
import { capitolNamed, stateOf } from './states'

test('every state with a capitol has the name its file gives it', () => {
  const dir = '../../content/capitals'
  const all = fs.readdirSync(dir).filter((f) => f.startsWith('us-')).map((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')) as { region: string; name: string })
  expect(all.length).toBeGreaterThan(50)
  for (const { region, name } of all) if (region !== 'US-DC') expect(stateOf(region)).toBe(name)
  expect(capitolNamed('US-DC')).toBe('Washington DC capitol')
  expect(capitolNamed('FR')).toBe('The capitol')
})
