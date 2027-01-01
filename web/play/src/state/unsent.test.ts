import { beforeEach, expect, it, vi } from 'vitest'

// a server with one draft, which counts as the real one does, and a browser that is left and opened again
const box: Record<string, string> = {}
const store = new Proxy(box, { get: (o, k: string) => ({ getItem: (n: string) => o[n] ?? null, setItem: (n: string, v: string) => void (o[n] = v), removeItem: (n: string) => void delete o[n] })[k] ?? o[k] })
let draft: { revision: number; form: unknown } | null
let layouts: { id: string; revision: number; data: unknown }[]
let who = 'a'
let down = false
let puts = 0
let before: (() => void) | null = null
const no = (status: number) => Object.assign(new Error(`no ${status}`), { status })
const on: Record<string, () => void> = {}
vi.mock('./me', () => ({ me: () => ({ id: who }) }))
vi.mock('./live', () => ({
  call: async (how: string, url: string, what?: { revision: number; form?: unknown; data?: unknown }) => {
    if (down) throw new TypeError('Failed to fetch')
    if (how === 'GET') { if (url.startsWith('/api/layouts')) return structuredClone(layouts); if (!draft) throw no(404); return structuredClone(draft) }
    before?.()
    before = null
    const it = url.startsWith('/api/layouts') ? layouts[0] : draft
    if (!it) throw no(404)
    if (what!.form === 'bad') throw no(422)
    if (what!.revision !== it.revision) throw no(409)
    puts++
    return structuredClone(Object.assign(it, JSON.parse(JSON.stringify(what)), { revision: it.revision + 1 }))
  },
}))
const URL_ = '/api/drafts/d'
const open = async () => (vi.resetModules(), await import('./unsent'))
const back = async () => (await open()).settle(() => true)
const big = (n: number) => ({ plants: Array.from({ length: 1700 }, (_, i) => ({ kind: 'shrub', at: [i, n], radius: 0.5 })) })
beforeEach(() => {
  for (const k of Object.keys(box)) delete box[k]
  vi.stubGlobal('localStorage', store)
  vi.stubGlobal('sessionStorage', store)
  vi.stubGlobal('addEventListener', (k: string, l: () => void) => void (on[k] = l))
  draft = { revision: 5, form: big(0) }
  layouts = [{ id: 'l', revision: 2, data: { added: [] } }]
  ;[who, down, puts, before] = ['a', false, 0, null]
})

it('keeps a big change and sends it the next time', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: big(1) })
  expect(Object.keys(box)).toEqual([])
  on.pagehide()
  expect(box['house:unsent:' + URL_].length).toBeGreaterThan(65_536)
  expect(await back()).toBe('')
  expect(draft).toEqual({ revision: 6, form: big(1) })
  expect(Object.keys(box)).toEqual([])
})
it('writes down what is held while the page goes, also behind one that is on its way', async () => {
  const u = await open()
  const first = u.hold(URL_, 5, { form: big(1) })
  on.pagehide()
  u.hold(URL_, 5, { form: big(2) })
  u.release(URL_, first) // broken off
  await back()
  expect(draft).toEqual({ revision: 7, form: big(2) })
})
it('knows what came through after all, and sends only the rest', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: big(1) })
  u.hold(URL_, 5, { form: big(2) })
  on.pagehide()
  draft = { revision: 6, form: big(1) }
  expect(await back()).toBe('')
  expect([draft, puts]).toEqual([{ revision: 7, form: big(2) }, 1])
})
it('has nothing to do when all of it came through', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: big(1) })
  on.pagehide()
  before = () => void (draft = { revision: 6, form: big(1) }) // while it is being sent again
  expect(await back()).toBe('')
  expect([draft!.revision, puts, Object.keys(box)]).toEqual([6, 0, []])
})
it('is quiet when somebody went on from it elsewhere', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: big(1) })
  on.pagehide()
  draft = { revision: 8, form: big(1) }
  expect(await back()).toBe('')
  expect([draft.revision, puts, Object.keys(box)]).toEqual([8, 0, []])
})
it('never writes over something newer, and says so to whoever opens it', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: big(1) })
  on.pagehide()
  draft = { revision: 6, form: big(9) }
  const v = await open()
  await v.resend()
  expect(Object.keys(box)).toHaveLength(1)
  expect(await v.settle(() => true)).toBe(v.MOVED)
  expect([draft, puts, Object.keys(box)]).toEqual([{ revision: 6, form: big(9) }, 0, []])
})
it('waits for a server that is down, and for nothing that was refused', async () => {
  const u = await open()
  u.hold(URL_, 5, { form: 'bad' })
  on.pagehide()
  down = true
  await expect(back()).rejects.toThrow()
  expect(Object.keys(box)).toHaveLength(1)
  down = false
  expect(await back()).toContain('no 422')
  expect(Object.keys(box)).toEqual([])
})
it('leaves nothing behind that was confirmed, gone, or somebody else’s', async () => {
  const u = await open()
  u.release(URL_, u.hold(URL_, 5, { form: 1 }), 6)
  on.pagehide()
  expect(Object.keys(box)).toEqual([])
  u.hold(URL_, 6, { form: 2 })
  who = 'b'
  expect(await back()).toBe('')
  expect([puts, Object.keys(box)]).toEqual([0, []])
  who = 'a'
  const w = await open()
  w.hold(URL_, 5, { form: 3 })
  on.pagehide()
  draft = null
  expect(await back()).toBe('')
  expect(Object.keys(box)).toEqual([])
})
it('does the same for furniture', async () => {
  const u = await open()
  const data = { added: [{ key: 'x', at: [1, 2] }] }
  expect(u.hold('/api/layouts/l?home=h', 2, { data })).toBe(u.hold('/api/layouts/l?home=h', 2, { data }))
  on.pagehide()
  await back()
  expect(layouts[0]).toMatchObject({ revision: 3, data })
})
it('takes what the server leaves out for the same', async () => {
  const { alike } = await open()
  expect(alike({ a: 1, shut: false, list: [] }, { a: 1 })).toBe(true)
  expect(alike({ b: [1, 2], a: 1 }, { a: 1, b: [1, 2] })).toBe(true)
  expect(alike({ b: [1, 2] }, { b: [2, 1] })).toBe(false)
  expect(alike({ a: 1 }, { a: 1, c: 'x' })).toBe(false)
})
