import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, normalize, relative } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// rules/home/plan.ts looks for the home once, when it is loaded. Whatever loads it before bringHome() is done gives everybody the starter instead
const SRC = join(__dirname, '..')
const PLAN = join(SRC, 'rules/home/plan.ts')
const short = (f: string) => relative(SRC, f).replaceAll('\\', '/')
const file = (from: string, name: string) => {
  const to = name.startsWith('@/') ? join(SRC, name.slice(2)) : name.startsWith('.') ? normalize(join(dirname(from), name)) : null
  return to && ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => to + end).find((f) => existsSync(f) && statSync(f).isFile())
}
/** What a file loads right away: not its types, and not what it asks for later with import(). */
function loads(from: string): string[] {
  const text = readFileSync(from, 'utf8')
  return [...text.matchAll(/^(?:import|export)\s+(?!type\b)(?:([^'";]*?)\s*from\s+)?'([^']+)'/gm)].flatMap(([, names, to]) => {
    const only = names?.match(/^\{([^}]*)\}$/)?.[1].split(',').filter((n) => n.trim())
    if (only?.length && only.every((n) => n.trim().startsWith('type '))) return []
    return file(from, to) ?? []
  })
}
/** From one file to another, over all that is loaded in between. */
function way(from: string, to: string): string[] {
  const before = new Map([[from, '']])
  for (const f of before.keys()) if (/\.tsx?$/.test(f)) for (const next of loads(f)) if (!before.has(next)) before.set(next, f)
  const out: string[] = []
  for (let f = before.has(to) ? to : ''; f; f = before.get(f)!) out.unshift(short(f))
  return out
}
const all = readdirSync(SRC, { recursive: true }).map((f) => join(SRC, String(f)))
const starts = all.filter((f) => /[\\/]app[\\/].*\.tsx$/.test(f) || (/\.worker\.ts$/.test(f) && readFileSync(f, 'utf8').includes('bringHome')))

it('knows what is loaded', () => {
  expect(starts.map(short)).toContain('app/layout.tsx')
  expect(way(join(SRC, 'ui/App.tsx'), PLAN).length).toBeGreaterThan(1)
})
it.each(starts.map(short))('%s does not load the plan before the home is there', (f) => expect(way(join(SRC, f), PLAN)).toEqual([]))

describe('the plan in a browser', () => {
  const plan = async () => (await import('@/rules/home/plan')).HOME_PLAN
  const mine = { ...JSON.parse(readFileSync(join(SRC, '../../../content/homes/starters/narrow.json'), 'utf8')), id: 'mine' }
  const yes = { ok: true, status: 200, json: async () => mine }
  const reload = vi.fn()
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('exoverse_', undefined)
    vi.stubGlobal('home', undefined)
    vi.stubGlobal('document', {})
    vi.stubGlobal('location', { reload })
    vi.stubGlobal('fetch', async () => yes)
    reload.mockClear()
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.resetModules() })
  it('is the home, once that was brought', async () => {
    await (await import('./home')).bringHome()
    expect(await plan()).toMatchObject({ id: 'mine' })
    expect(reload).not.toHaveBeenCalled()
  })
  it('is never read earlier without a word', async () => {
    await expect(plan()).rejects.toThrow('before the home was there')
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    const said = vi.spyOn(console, 'error').mockImplementation(() => {})
    await plan()
    expect(said).toHaveBeenCalledOnce()
  })
  it('is asked for again when the first try fails', async () => {
    vi.useFakeTimers()
    const asked = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({ ok: false, status: 502 }).mockResolvedValue(yes)
    vi.stubGlobal('fetch', asked)
    const done = (await import('./home')).bringHome()
    await vi.runAllTimersAsync()
    await done
    expect(asked).toHaveBeenCalledTimes(3)
    expect(await plan()).toMatchObject({ id: 'mine' })
  })
  it('is never another one when it can’t be fetched', async () => {
    vi.useFakeTimers()
    for (const no of [{ ok: false, status: 500 }, { ok: true, status: 200, json: async () => ({ hello: 'from some portal' }) }]) {
      const asked = vi.fn().mockResolvedValue(no)
      vi.stubGlobal('fetch', asked)
      const { bringHome, PAUSES, Unfetched } = await import('./home')
      const done = expect(bringHome()).rejects.toBeInstanceOf(Unfetched)
      await vi.runAllTimersAsync()
      await done
      expect(asked).toHaveBeenCalledTimes(PAUSES.length + 1)
      // nor for whoever reads the plan all the same
      await expect(plan()).rejects.toThrow('before the home was there')
      vi.resetModules()
    }
  })
  it('is waited for by a worker as long as it takes', async () => {
    vi.useFakeTimers()
    const asked = vi.fn()
    for (let i = 0; i < 9; i++) asked.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', asked.mockResolvedValue(yes))
    const done = (await import('./home')).bringHome(true)
    await vi.runAllTimersAsync()
    await done
    expect(await plan()).toMatchObject({ id: 'mine' })
  })
  it('is the starter for whoever has none', async () => {
    const asked = vi.fn().mockResolvedValue({ ok: true, status: 204 })
    vi.stubGlobal('fetch', asked)
    await (await import('./home')).bringHome()
    expect(asked).toHaveBeenCalledOnce()
    expect(await plan()).toEqual(JSON.parse(readFileSync(join(SRC, '../../../content/homes/starters/family.json'), 'utf8')))
  })
  it('makes way for a new page after one that is nobody’s home', async () => {
    ;(await import('@/rules/base/early')).nobodys()
    await plan()
    void (await import('./home')).bringHome()
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
  })
})
