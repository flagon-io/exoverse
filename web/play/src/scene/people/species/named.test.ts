import { readdirSync, readFileSync, statSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Feeling } from '@/rules/people/faces'
import { MADE } from '@/scene/people/species'
import { type Build, build } from './kit'
import { NAMED } from './named'
import { HATS, THINGS } from './wardrobe'

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : /(?<!\.test)\.tsx?$/.test(p) ? [p] : [] })

test('whoever is given a hat or a thing by name has a place for it, whatever they are', () => {
  const pairs = new Set(['horn', 'cuttle', 'tower', 'toad'].map((s) => `The last band|${s}`))
  for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(/'([^'\n]{2,40})',\s*'([a-z]+)',\s*'#/g)) if (NAMED[m[1]] && m[2] in MADE) pairs.add(`${m[1]}|${m[2]}`)
  expect(pairs.size).toBeGreaterThan(25)
  const bare: string[] = []
  for (const pair of pairs) {
    const [name, shape] = pair.split('|') as [string, keyof typeof MADE]
    const kit = NAMED[name]
    let has: Build['spots'] = {}
    build(MADE[shape], { skin: '#aaaaaa', wear: '#5588aa', roll: () => 0.4, rest: 'neutral' as Feeling, kind: kit.kind, dress(b) { has = { ...b.spots.given, ...b.spots }; return undefined } })
    if (kit.hat && !(kit.hat in HATS && has.hat)) bare.push(`${pair}: ${kit.hat}`)
    // the horn of the band is one
    if (kit.thing && !(kit.thing in THINGS && has.hand) && shape !== 'horn') bare.push(`${pair}: ${kit.thing}`)
  }
  expect(bare).toEqual([])
})
