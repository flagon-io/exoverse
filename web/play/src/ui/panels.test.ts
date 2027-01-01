import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { ADDRESSES, panelOf } from './panels'
import { SHARED } from './menu'
import { TABS } from './panels'

describe('addresses of what opens over the title', () => {
  test('each leads to itself', () => {
    for (const [panel = null, part = null] of ADDRESSES) expect(panelOf(`/${[panel, part].filter(Boolean).join('/')}`)).toEqual({ panel, part })
  })
  test('anything else is the title, and an unknown part is the panel', () => {
    expect(panelOf('/toString')).toEqual({ panel: null, part: null })
    expect(panelOf('/account/nonsense')).toEqual({ panel: 'account', part: null })
  })
  test('players have one each', () => {
    expect(panelOf('/players')).toEqual({ panel: 'players', part: null })
    expect(panelOf('/players/Some_body-1')).toEqual({ panel: 'players', part: 'Some_body-1' })
    expect(panelOf('/players/by/quests')).toEqual({ panel: 'players', part: 'by/quests' })
    expect(panelOf('/players/a/b')).toEqual({ panel: 'players', part: null })
  })
  test('every page of the menu has one', () => expect(Object.values(TABS).sort()).toEqual(SHARED.map(([p]) => p).sort()))
  test('the guides only link to those that exist', () => {
    const guide = join(import.meta.dirname, '../../../../docs/guide')
    const links = readdirSync(guide).filter((f) => f.endsWith('.md')).flatMap((f) => [...readFileSync(join(guide, f), 'utf8').matchAll(/https:\/\/play\.exoverse\.io(\/[a-z/-]*)?/g)].map((m) => m[1] ?? '/'))
    const real = new Set([...ADDRESSES.map((a) => `/${a.join('/')}`), '/login', '/signup', '/credits', '/mcp'])
    expect(links.filter((l) => !real.has(l))).toEqual([])
    expect(links).toContain('/account/apps')
  })
})
