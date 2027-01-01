import * as T from 'three'
import { expect, it } from 'vitest'
import { FAMILIES, familyOf, FINISHES, finishOf } from '@/engine/paint/finishes'
import { stands } from '@/scene/earth/land'
import { kinOf, MOST, programsOf } from './programs'

/** The source as three.js hands it on, with what it brings itself. */
function sourceOf(more: object) {
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert
  const s = { vertexShader, fragmentShader, uniforms: T.UniformsUtils.clone(T.ShaderLib.lambert.uniforms), defines: {}, ...more } as unknown as T.WebGLProgramParametersWithUniforms
  new T.MeshLambertMaterial({ vertexColors: true }).onBeforeCompile(s, null as never)
  const whole = (text: string): string => text.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, name) => whole((T.ShaderChunk as Record<string, string>)[name]))
  return whole(s.fragmentShader)
}
const codeOf = (name: string) => finishOf(name as keyof typeof FINISHES, {}).code

it('has every finish in one family, and no family too large', () => {
  const all = Object.keys(FINISHES)
  expect(FAMILIES.flat().length).toBe(new Set(FAMILIES.flat()).size)
  for (const name of all) expect(familyOf(codeOf(name)), name).toBeGreaterThanOrEqual(0)
  for (const f of FAMILIES) expect(f.length).toBeLessThanOrEqual(5) // what one costs grows with the square of what is in it
})
it('keeps the shaders of walls short', () => {
  const plain = sourceOf({})
  for (const [i] of FAMILIES.entries()) {
    const text = sourceOf({ vertexAlphas: true, family: i })
    expect(text.length, `family ${i}`).toBeGreaterThan(plain.length)
    expect(text.length, `family ${i}`).toBeLessThan(MOST.letters)
  }
})
it('draws walls, snow, feet and bridges with the same program', () => {
  const key = (m: T.Material) => m.customProgramCacheKey() + JSON.stringify(m.defines ?? {})
  const wall = () => new T.MeshLambertMaterial({ vertexColors: true })
  const keys = [wall(), stands(wall(), { on: 'foot' }), stands(wall(), { on: 'span' }), stands(wall(), { stays: true }), stands(wall(), { clear: 1 })].map(key)
  expect(new Set(keys).size).toBe(1)
})
it('sorts a mesh by family, and loses no corner', () => {
  const [a, b] = [FAMILIES[0], FAMILIES[1]].map((f) => Object.keys(FINISHES).map(codeOf).find((c) => familyOf(c) === FAMILIES.indexOf(f))!)
  const { index, runs } = kinOf([a, b, 0, a, b, a])
  expect([...index!.array].sort((x, y) => x - y)).toEqual(Array.from({ length: 18 }, (_, i) => i))
  expect(runs.reduce((n, r) => n + r.count, 0)).toBe(18)
  for (const r of runs) for (let i = r.start; i < r.start + r.count; i += 3) { const c = [a, b, 0, a, b, a][index!.array[i] / 3]; if (c) expect(familyOf(c)).toBe(r.family) }
  expect(kinOf([a, a, 0]).index).toBeNull()
})

/** As much of a renderer as programs.ts looks at, and what three.js does for a mesh: ask its program for its uniforms. */
function pretend() {
  const programs: { usedTimes: number; getUniforms: () => unknown }[] = []
  const renderer = { info: { programs }, shadowMap: { needsUpdate: false }, getContext: () => ({ shaderSource() {}, isContextLost: () => false }), renderBufferDirect: (_c: unknown, _s: unknown, _g: unknown, m: { program: { getUniforms: () => unknown } }) => void m.program.getUniforms() } as unknown as T.WebGLRenderer
  const all = programsOf(renderer)
  const known = new Map<string, unknown>()
  const make = (is = { ready: true }) => { const p = { cacheKey: `${known.size}`, usedTimes: 1, gone: false, seen: 0, is, isReady: () => is.ready, getUniforms(this: unknown) { if (this !== p) throw new Error('called without itself'); p.seen++; return p }, destroy() { p.gone = true } }; programs.push(p); known.set(p.cacheKey, p); return p }
  const draw = (p: unknown) => all.draw(() => renderer.renderBufferDirect(null as never, {} as never, undefined as never, { program: p } as never, { userData: {} } as never, null as never))
  return { all, renderer, programs, known, make, draw }
}
it('leaves out what is not ready, and asks a program as three.js does', () => {
  const { all, make, draw } = pretend()
  const is = { ready: false }
  const p = make(is)
  expect([draw(p), all.waiting(), p.seen]).toEqual([false, 1, 0])
  is.ready = true
  expect([all.waiting(), draw(p), p.seen]).toEqual([0, true, 1]) // with a warning in it, three.js writes into the program itself
})
it('draws shadows without a color, also of what is hidden, and nothing else that is', () => {
  const { all, renderer, make } = pretend()
  const [p, hidden] = [make(), { userData: { hidden: true } } as never]
  const [seen, shade] = [{ program: p, colorWrite: true }, { program: p, colorWrite: true }]
  all.draw(() => renderer.renderBufferDirect(null as never, {} as never, undefined as never, seen as never, hidden, null as never))
  expect([p.seen, seen.colorWrite]).toEqual([0, true])
  all.draw(() => renderer.renderBufferDirect(null as never, null as never, undefined as never, shade as never, hidden, null as never))
  expect([p.seen, shade.colorWrite]).toEqual([1, false])
})
it('leaves nothing out for who takes a single picture', () => {
  const { all, make, draw } = pretend()
  const p = make({ ready: false })
  all.wait()
  expect([draw(p), p.seen]).toEqual([true, 1])
})
it('lets go of what nothing is made of any more, and only when there are too many', () => {
  const { programs, known, make } = pretend()
  const all = Array.from({ length: MOST.kept }, () => make())
  all[0].usedTimes--; all[7].usedTimes--
  make()
  expect([all[0].gone, all[7].gone, programs.length]).toEqual([true, false, MOST.kept])
  // or three.js would hand it out again
  expect([known.get(all[0].cacheKey), known.get(all[7].cacheKey)]).toEqual([undefined, all[7]])
})
it('has what is only for far away at the start of each family, and what is only for close by at its end', () => {
  const code = codeOf(Object.keys(FINISHES)[0])
  const index = Uint16Array.from({ length: 12 }, (_, i) => 11 - i)
  const { index: all, runs } = kinOf([code, 0, code, 0], { ranks: [1, 0, 2, 0], index })
  expect(runs).toEqual([{ family: familyOf(code), start: 0, count: 12, far: 3, near: 3 }])
  expect([...all!.array]).toEqual([5, 4, 3, 8, 7, 6, 2, 1, 0, 11, 10, 9])
})
