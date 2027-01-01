import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { CHAOS, GROWN, NATURAL, NEAR, PEOPLES, THINGS } from '@/rules/people/peoples'
import { type Shape, stranger } from './aliens'
import { SPECIES } from '@/scene/people/species'

const seeds = (many: number) => Array.from({ length: many }, (_, i) => i)
/** Enough to say whether two are the same: kind, color, height and every corner. */
const mark = (o: ReturnType<typeof stranger>) => { let sum = 0; o.root.traverse((m) => { if (m instanceof T.Mesh) { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i += 7) sum += p.getX(i) * 3 + p.getY(i) * 5 + p.getZ(i) * 7 } }); return [o.shape, o.kind, o.skin, o.high.toFixed(3), sum.toFixed(2)].join() }
const drop = <V>(o: ReturnType<typeof stranger>, take: (o: ReturnType<typeof stranger>) => V) => { const v = take(o); o.dispose(); return v }

describe('the peoples', () => {
  it('are the same ones in the book and on the street', () => expect(PEOPLES.map((p) => p.id).toSorted()).toEqual(Object.keys(SPECIES).toSorted()))
  it('have a name of their own, and never “The” something', () => {
    for (const p of PEOPLES) for (const n of [p.one, p.name, SPECIES[p.id as Shape].name]) expect(n, p.id).not.toMatch(/^(the|an?)\s/i)
    for (const p of PEOPLES) expect(SPECIES[p.id as Shape].name, p.id).toBe(p.one)
    expect(new Set(PEOPLES.map((p) => p.one)).size).toBe(PEOPLES.length)
  })
  it('have something to say, each their own', () => {
    for (const p of PEOPLES) {
      for (const text of [p.one, p.name, p.from, p.life, p.says, p.varies]) expect(text.length, p.id).toBeGreaterThan(2)
      expect(p.kinds.length).toBeGreaterThan(0)
      for (const k of p.kinds) expect(k.often > 0 && k.size[0] <= k.size[1], `${p.id} ${k.id}`).toBe(true)
      expect(new Set(p.kinds.map((k) => k.id)).size).toBe(p.kinds.length)
    }
    for (const of of ['name', 'says', 'life'] as const) expect(new Set(PEOPLES.map((p) => p[of])).size).toBe(PEOPLES.length)
  })
  it('are plain data', () => expect(readFileSync(fileURLToPath(new URL('../../rules/people/peoples.ts', import.meta.url)), 'utf8')).not.toMatch(/from '(three|.*components)/))
})

describe('stranger', () => {
  it('is nearly a person more often than a thing', () => {
    const of = seeds(200).map((i) => drop(stranger(i), (o) => o.shape))
    expect([NEAR, GROWN, CHAOS, THINGS].map((all) => of.filter((s) => all.some((p) => p.id === s)).length)).toEqual([90, 60, 30, 20])
  })
  it('is the same one for the same seed', () => { for (const i of [0, 7, 42, 991]) expect(drop(stranger(i), mark)).toBe(drop(stranger(i), mark)) })
  it('comes from where one asks', () => {
    for (const i of seeds(30)) {
      expect(drop(stranger(i, { species: 'natural' }), (o) => NATURAL.some((p) => p.id === o.shape))).toBe(true)
      expect(drop(stranger(i, { species: 'chaos' }), (o) => CHAOS.some((p) => p.id === o.shape))).toBe(true)
      expect(drop(stranger(i, { species: 'things' }), (o) => THINGS.some((p) => p.id === o.shape))).toBe(true)
      expect(['moth', 'toad']).toContain(drop(stranger(i, { species: ['moth', 'toad'] }), (o) => o.shape))
    }
  })
  it('comes in every kind there is, and differs', () => {
    for (const p of PEOPLES) {
      for (const k of p.kinds) expect(drop(stranger(3, { species: p.id as Shape, kind: k.id }), (o) => [o.shape, o.kind])).toEqual([p.id, k.id])
      const some = seeds(6).map((i) => drop(stranger(i, { species: p.id as Shape }), mark))
      expect(new Set(some).size, p.id).toBe(6)
    }
  })
  it('stands on the ground or over it, never in it', () => {
    for (const p of PEOPLES) drop(stranger(5, { species: p.id as Shape }), (o) => { for (let i = 0; i < 30; i++) o.tick(0.05, 0, false); o.root.updateMatrixWorld(true); expect(new T.Box3().setFromObject(o.root).min.y, p.id).toBeGreaterThan(-0.3) })
  })
})
