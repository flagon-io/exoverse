/** The last evening is a secret (evening.ts). Nothing that anybody can read before it happens may say that it exists, or that anything is counted. */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { due, ENOUGH, HOURS, kept, OVERLEAF, places, TONIGHT } from '../story/evening'
import { through } from '../story/evening.fixture'
import { LEARN } from '../lore/learnt'
import { LETTERS } from '../story/mail'
import { QUESTS } from '../story/story'

const ROOT = join(__dirname, '../../../../..')
const SKIP = /^(node_modules|\.next|out|dist|public|art|\.turbo|next-env\.d\.ts)$/
const files = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (SKIP.test(e.name) ? [] : e.isDirectory() ? files(`${dir}/${e.name}`) : /\.(tsx?|json|md)$/.test(e.name) ? [`${dir}/${e.name}`] : []))
const read = (f: string) => readFileSync(join(ROOT, f), 'utf8')
/** Where it happens, and what it is made with. */
const MADE = ['game/places/late.ts', 'scene/people/caller.ts', 'game/places/relieved.ts', 'ui/hud/Kept.tsx'].map((f) => `web/play/src/${f}`)
const RULE = ['story/evening.ts', 'story/evening.test.ts', 'story/evening.fixture.ts', 'base/content.test.ts', 'tests/secret.test.ts'].map((f) => `web/play/src/rules/${f}`)
const others = ['web/play/src', 'web/www', 'web/comic', 'content'].flatMap(files).filter((f) => !MADE.includes(f) && !RULE.includes(f))
const shown = (f: string) => read(f).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')

const was = TONIGHT.on
beforeEach(() => void (TONIGHT.on = true))
afterEach(() => void (TONIGHT.on = was))

it('has its words nowhere else: not on the site, not in the guide, not in a quest, a letter or a shop', () => {
  const said = MADE.flatMap((f) => [...shown(f).matchAll(/“([^”$]{9,})”|'([^'\n]*\w [^'\n]*)'/g)].map((m) => (m[1] ?? m[2]).trim()).filter((l) => l.length > 15 && !/[={}]|cursive|^void|^M\d/.test(l)))
  expect(said.length).toBeGreaterThan(50)
  const words = [...OVERLEAF.filter((l) => l.length > 9), ...said, 'Somebody has drawn it on the backs of receipts', 'whose evening it is']
  const found = others.filter((f) => !f.endsWith('i-like-the-walk/issue.json')).flatMap((f) => { const text = shown(f); return words.filter((w) => text.includes(w)).map((w) => `${relative('.', f)}: ${w}`) })
  // the line of the one who practiced it has been in the guide all along, as something that nobody ever came to say
  expect(found.filter((l) => !/Good day\. We are from next door/.test(l))).toEqual([])
})
it('never names the last comic, outside of its own folder', () => {
  const at = others.filter((f) => !f.startsWith('content/comics/i-like-the-walk/') && /I Like the Walk|i-like-the-walk/.test(shown(f)))
  expect(at).toEqual([])
})
it('lets nobody see that anything is counted', () => {
  expect(others.filter((f) => /\b(ENOUGH|places)\b[^'"]*from '[^']*\/evening'/.test(read(f)))).toEqual(['web/play/src/rules/base/content.ts'])
  for (const f of MADE) expect(read(f)).not.toMatch(/\bENOUGH\b|\bplaces\(/)
  const told = JSON.stringify([QUESTS, LETTERS])
  expect(told).not.toMatch(/you have (seen|been to) \d|different places/i)
})
it('is no quest, no letter and nothing to be learned', () => {
  for (const h of HOURS) expect([QUESTS.some((q) => q.steps.some((s) => s.on.includes(`home:${h}`))), `evening/${h}` in LEARN]).toEqual([false, false])
})
it('leaves the slip as it is for whoever isn’t there yet', () => {
  // who has been everywhere, and has not sung
  const all = { ...through, lore: LEARN }
  expect(places(all).size).toBeGreaterThan(ENOUGH)
  for (const s of [through, all]) {
    expect(HOURS.filter((h) => due(s, h))).toEqual(['song'])
    expect(kept(s).map((k) => [k.id, k.turn])).toEqual([['slip', undefined], ['sock', undefined]])
  }
  // who has sung, and has not been around: not even then
  const sung = { ...through, evening: ['song'] }
  expect(HOURS.filter((h) => due(sung, h))).toEqual([])
  expect(kept(sung)).toEqual(kept(through))
})
