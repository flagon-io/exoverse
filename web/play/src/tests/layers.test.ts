import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { expect, test } from 'vitest'

/**
 * How the game is put together (docs/engine.md). Each layer may use what is under it, and nothing over it. So the rules run without a screen,
 * the engine could draw another game, and a universe can be taken out without anything else falling over.
 */
const LAYERS = ['rules', 'engine', 'state', 'scene', 'game', 'universes', 'ui', 'app']
/** What still points the wrong way. Take a line out once it is put right; none is ever added. */
const OWED: Record<string, string[]> = JSON.parse(readFileSync(join(import.meta.dirname, 'layers.owed.json'), 'utf8'))

const SRC = join(import.meta.dirname, '..')
const all = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f) && !/\.(test|fixture)\.tsx?$/.test(f) && f.includes('/') && !f.startsWith('tests/'))
/** What a file needs when it runs. Types cost nothing, and are left out. */
function needs(file: string) {
  const text = readFileSync(join(SRC, file), 'utf8')
  return [...text.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)([^;'"`]*?)\s*from\s*'([^']+)'|import\(\s*'([^']+)'\s*\)|(?:^|\n)import '([^']+)'/g)].flatMap(([, names, from, later, only]) => {
    if (names && /^\{[^}]*\}$/.test(names) && names.slice(1, -1).split(',').every((n) => !n.trim() || n.trim().startsWith('type '))) return []
    const name = (from ?? later ?? only)!
    const to = name.startsWith('@/') ? name.slice(2) : name.startsWith('.') ? normalize(join(dirname(file), name)).replaceAll('\\', '/') : null
    const found = to && ['', '.ts', '.tsx', '/index.ts'].map((e) => to + e).find((f) => /\.tsx?$/.test(f) && existsSync(join(SRC, f)))
    return found ? [found] : []
  })
}
const layer = (f: string) => LAYERS.indexOf(f.split('/')[0])
const edges = all.flatMap((f) => needs(f).map((to) => [f, to] as const))

test('every file is in a layer', () => {
  expect(all.length).toBeGreaterThan(700)
  expect(all.filter((f) => layer(f) < 0)).toEqual([])
})
test('nobody uses what is over them', () => {
  const wrong: Record<string, string[]> = {}
  for (const [f, to] of edges) if (layer(to) > layer(f)) (wrong[f] ??= []).push(to)
  for (const k in wrong) wrong[k] = [...new Set(wrong[k])].sort()
  if (process.env.SAY) console.log(JSON.stringify(Object.fromEntries(Object.entries(wrong).sort()), null, 1))
  expect(wrong).toEqual(OWED)
})
test('no universe knows another one', () => {
  const of = (f: string) => /^universes\/(\w+)\//.exec(f)?.[1]
  expect(edges.filter(([f, to]) => of(f) && of(to) && of(f) !== of(to) && of(to) !== 'outside').map((e) => e.join(' > '))).toEqual([])
})
test('the rules know no screen', () => {
  // tile.ts and carve.ts take one function out of three.js that cuts a shape into triangles, and devices.ts the hook that its views read it with
  const with_ = all.filter((f) => f.startsWith('rules/') && f !== 'rules/earth/tile.ts' && f !== 'rules/home/outer/carve.ts' && f !== 'rules/home/devices.ts' && /from '(three|react|next)[/']/.test(readFileSync(join(SRC, f), 'utf8')))
  expect(with_).toEqual([])
})
test('what is made with React is in ui or app', () => {
  expect(all.filter((f) => f.endsWith('.tsx') && !/^(ui|app)\//.test(f))).toEqual([])
})
