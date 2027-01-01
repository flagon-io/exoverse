import { beforeEach, expect, it, vi } from 'vitest'
import type { Lives } from '@/rules/base/answers'
import { CARRIED, LOCAL, TOLD } from '@/rules/story/carried'

const box = () => {
  const m = new Map<string, string>()
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}
const [here, tab, asked, reload] = [box(), box(), [] as [string, string, unknown][], vi.fn()]
let household: Lives | null = null
let kept: Record<string, { value: unknown; at: number }> = {}
vi.mock('./live', () => ({
  onChanged: () => {},
  onShownOut: () => {},
  call: async (how: string, where: string, what?: unknown) => {
    asked.push([how, where, what])
    return where === '/api/me' ? { id: 'a', name: 'A', home: { plot: 'house' }, household, kept } : undefined
  },
}))
beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('localStorage', here)
  vi.stubGlobal('sessionStorage', tab)
  vi.stubGlobal('location', { reload, replace: reload })
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('document', { documentElement: { dataset: {} } })
  kept = {}
  household = null
  asked.length = 0
  here.m.clear()
  tab.m.clear()
  reload.mockClear()
  for (const k of [...CARRIED, 'house:unlocked', 'house:desks', 'house:wishes']) here.m.set(k, '{"old":1}')
  for (const k of ['house:cars', 'house:mode']) tab.m.set(k, '{"old":1}')
})
const old = () => [...here.m, ...tab.m].filter(([, v]) => v.includes('"old"')).map(([k]) => k).sort()

it('puts everything back and takes nothing away', async () => {
  await (await import('./me')).bringMe()
  await (await import('./reset')).putBack()
  expect(old()).toEqual(['house:garden', 'house:mode', 'house:places', 'house:purse', 'house:things', 'house:unlocked', 'house:wishes'])
  expect(reload).toHaveBeenCalledOnce()
})
it('starts over, here and on the server, and nothing that still runs brings it back', async () => {
  await (await import('./me')).bringMe()
  await (await import('./reset')).startOver()
  expect(old()).toEqual(['house:wishes'])
  expect(asked.map(([how, where]) => `${how} ${where}`)).toContain('DELETE /api/finds')
  const sent = asked.findLast(([how, where]) => how === 'PUT' && where === '/api/me/kept')![2] as Record<string, { value: unknown }>
  // the server counts the story itself, and is told to forget it
  expect(Object.keys(sent).sort()).toEqual(CARRIED.filter((k) => k !== TOLD).sort())
  expect(asked.find(([, where]) => where === '/api/me/story')?.[2]).toMatchObject({ deeds: [{ do: 'over' }] })
  expect(JSON.stringify(sent)).not.toContain('old')
  ;(await import('@/engine/base/storage')).save('house:cars', { old: 1 })
  expect(old()).toEqual(['house:wishes'])
})

it('begins anew here as well when that happened somewhere else, and not in god mode', async () => {
  here.m.set('house:wishes', '{"old":1,"god":true}')
  here.m.set('house:deeds', '[{"old":1}]')
  // the page before this one still said where it stood, after the game was over
  kept = { 'house:purse': { value: {}, at: 9 }, 'house:walker': { value: { old: 1 }, at: 10 } }
  await (await import('./me')).bringMe()
  expect(old()).toEqual(['house:wishes'])
  expect(JSON.parse(here.m.get('house:wishes')!).god).toBe(false)
})
it('leaves whoever has an empty purse and a story alone', async () => {
  kept = { 'house:purse': { value: {}, at: 9 }, 'house:story': { value: { begun: true }, at: 9 } }
  await (await import('./me')).bringMe()
  expect(old()).toContain('house:garden')
})

const at = (stands: string, more: Partial<Lives> = {}): Lives => ({ owner: 'a', name: 'A', mine: true, stands, place: 0, ...more })
it('forgets what was told from another front door, and takes what the server has around this one', async () => {
  here.m.set('house:me', JSON.stringify({ id: 'a', household: at('before') }))
  here.m.set('house:times', JSON.stringify({ 'house:places': 99 }))
  household = at('now')
  kept = { 'house:places': { value: ['new'], at: 5 } }
  await (await import('./me')).bringMe()
  expect(old().filter((k) => (LOCAL as readonly string[]).includes(k) && here.m.get(k)?.includes('"old"'))).toEqual([])
  expect(here.m.get('house:places')).toBe('["new"]')
  expect(old()).toContain('house:things')
})
it('forgets nothing while the home stays where it is, or was not known about', async () => {
  household = at('now')
  for (const before of [{ id: 'a', household: at('now') }, { id: 'a' }]) {
    vi.resetModules()
    here.m.set('house:me', JSON.stringify(before))
    await (await import('./me')).bringMe()
    expect(old()).toContain('house:garden')
  }
})
it('moves in with somebody and sends nothing from the old house after that', async () => {
  household = at('now')
  await (await import('./me')).bringMe()
  const { moveInWith } = await import('./reset')
  await moveInWith({ with: 'b' })
  const then = asked.findIndex(([, where]) => where === '/api/household')
  expect(asked.findIndex(([, where]) => where === '/api/me/kept')).toBeLessThan(then)
  expect(then).toBe(asked.length - 1)
  expect(LOCAL.filter((k) => here.m.has(k))).toEqual([])
  expect(reload).toHaveBeenCalledOnce()
})
it('says what became of the home of whoever lives with somebody', async () => {
  const { newsOf } = await import('./me')
  const with_ = at('x', { owner: 'b', name: 'Ada', mine: false })
  expect(newsOf(with_, { ...with_, stands: 'y' })).toBe('Ada has moved house, and you came along')
  expect(newsOf(with_, at('own'))).toBe('You don’t live with Ada any more')
  expect(newsOf(with_, null)).toBe('You don’t live with Ada any more')
  expect(newsOf(at('x'), at('y'))).toBe('')
  expect(newsOf(at('x', { barred: 1 }), at('y', { barred: 1 }))).toBe('')
  expect(newsOf(at('x'), at('y', { barred: 1 }))).toMatch(/^An admin took your home off the street/)
})
