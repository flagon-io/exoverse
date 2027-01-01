/** The big things for the house, one by one, to judge them by. In the page of the film studio: `const g = await import('/treats.ts'); await g.shelf()`. Nothing of it is ever saved. */
import * as T from 'three'
import { parts } from '@/rules/home/furniture'
import { CATALOGUE, type Model } from '@/rules/home/layout'
import { pricedAs } from '@/rules/home/priced'
import { pen, Solid } from '@/engine/paint/solid'
import { fabric } from '@/engine/paint/tints'
import { lens, studio } from './stage'
import type { V } from './studio'

const cost = (m: Model) => pricedAs({ kind: m.kind, w: m.size[0] })
/** turn: degrees, from the front. only: names of the catalogue. */
export async function shelf({ turn = 32, high = 0.42, size = [420, 380], columns = 4, only }: { turn?: number; high?: number; size?: [number, number]; columns?: number; only?: string[] } = {}) {
  const cam = studio(size[0], size[1])
  const sheet = document.getElementById('sheet')!
  sheet.replaceChildren()
  sheet.style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const m of CATALOGUE.filter((o) => (only ? only.includes(o.name) : cost(o)))) {
    const [w, d, h] = m.size
    const s = new Solid()
    const plain = (k: unknown) => (k === 'glow' ? new T.Color('#ffe9a8') : k === 'screen' ? new T.Color('#22303c') : new T.Color('#f3ecdc').lerp(new T.Color('#2c2740'), typeof k === 'number' ? k : 0))
    for (const p of parts(m.kind, w, h, d)) if (p.tone !== 'none') s.part(p, 0, 0, 0, 0, fabric('light', m.kind, p.tone, plain))
    const lines = pen(1)
    const scene = new T.Scene()
    scene.background = new T.Color('#b9d3a0')
    const mesh = new T.Group().add(...s.build(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), lines))
    for (const o of mesh.children) o.castShadow = o.receiveShadow = true
    const ground = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#8dbb6a' }))
    ground.receiveShadow = true
    const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95)
    sun.position.set(-30, 60, 45)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 160 })
    sun.shadow.normalBias = 0.04
    scene.add(mesh, ground, sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55))
    const far = Math.max(h * 2.3, Math.hypot(w, d) * 1.75, 3)
    const a = (turn * Math.PI) / 180
    const camera = lens(36)
    camera.position.set(...([Math.sin(a) * far, h * 0.5 + far * high, Math.cos(a) * far] as V))
    camera.lookAt(0, h * 0.46, 0)
    cam.draw({ scene, camera, tick: () => {} }, 0, 0)
    await new Promise((r) => setTimeout(r, 30))
    cam.draw({ scene, camera, tick: () => {} }, 0, 0)
    const f = document.createElement('figure')
    const i = Object.assign(new Image(), { src: cam.canvas.toDataURL('image/webp', 0.9) })
    const c = cost(m)
    f.append(i, Object.assign(document.createElement('figcaption'), { textContent: `${m.name} ${c ?? ''}` }))
    sheet.append(f)
    await i.decode()
  }
  cam.renderer.dispose()
}
/** The catalogue with its prices, and the bar that pays, over a server that is only here: `await g.till({ cash: 3000 })`. */
export async function till({ cash = 3000 } = {}) {
  await import('@/app/globals.css')
  const [{ createElement: h, useMemo }, { createRoot }, { GoodsBar, Price, useGoods }, { layoutsIn }, { story }, { EMPTY, rulesOf }, { raise }, { starter }] = await Promise.all([
    import('react'), import('react-dom/client'), import('@/ui/editor/Goods'), import('@/state/layouts'), import('@/state/story'), import('@/rules/home/layout'), import('@/rules/home/house'), import('@/rules/home/starters')])
  let purse = cash
  let owned: Record<string, number> = { firepit: 1 }
  let on = { id: 'l', name: 'Idea 1', revision: 1, on: true, data: EMPTY }
  const sent: string[][] = []
  globalThis.fetch = async (where, how) => {
    const url = String(where)
    const said = how?.body ? JSON.parse(how.body as string) : null
    const is = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status })
    if (url.startsWith('/api/goods')) {
      if (!said) return is({ owned, came: { deckchair: 1 }, mine: true, lived: true, bare: false })
      if (said.pay > purse) return is({ error: 'That is too much' }, 402)
      purse -= said.pay
      owned = { ...owned, ...said.own }
      return is({ owned })
    }
    if (url.startsWith('/api/layouts')) {
      if (said?.data) { on = { ...on, data: said.data, revision: on.revision + 1 }; sent.push(on.data.added.map((i) => i.kind)) }
      return is(how?.method === 'GET' ? [on] : on)
    }
    return is({ story: { ...story(), cash: purse }, now: Date.now() / 1000 })
  }
  Object.assign(story(), { cash })
  const keeper = layoutsIn('h')
  const rules = rulesOf(raise(starter('family')))
  const Page = () => {
    const store = keeper.use()
    const goods = useGoods('h')
    const layout = store.all[0]?.data ?? EMPTY
    const items = useMemo(() => rules.furnish(layout).filter((i) => !rules.fromPlan(i.key)), [layout])
    return h('aside', { style: { width: 380, padding: 20 } },
      h('p', { id: 'state' }, `Here: ${items.map((i) => i.kind).join(', ')}. Saved: ${sent.at(-1)?.join(', ') ?? 'nothing'}`),
      h(GoodsBar, { goods, items, keeper, rules }),
      h('div', { className: 'tools' }, CATALOGUE.filter((m) => m.group === 'Backyard' || m.name === 'Queen bed').map((m) => h('button', { key: m.name, onClick: () => keeper.edit((l) => rules.put(l, rules.create(m, 'main', 0, 0))) }, m.name, h(Price, { of: m, goods })))))
  }
  const at = document.createElement('div')
  at.style.cssText = 'position:fixed;inset:0;z-index:20;overflow:auto;background:#17141f'
  document.body.append(at)
  createRoot(at).render(h(Page))
}
