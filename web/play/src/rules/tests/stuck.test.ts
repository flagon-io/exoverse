/** The guide on the site has a hint for every episode that can be played, under the name that it has in here, and its answers are those of the game. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BOARD, read } from '../story/assembly'
import { ACTS, chapterName, EPISODES, questsOf } from '../story/episodes'
import { PARTS } from '../story/story'

const WWW = join(__dirname, '../../../../www/lib')
const [stuck, story, fuels] = ['stuck', 'story', 'fuels'].map((f) => readFileSync(join(WWW, `${f}.ts`), 'utf8'))
const NAMES = [...stuck.matchAll(/\{ name: '([^']+)', all: \[/g)].map((m) => m[1])
describe('the guide on the site', () => {
  it('has the names and the order of the game', () => {
    const all = EPISODES.map((e) => e.name)
    expect(NAMES.filter((n) => !all.includes(n))).toEqual([])
    expect(NAMES).toEqual(all.filter((n) => NAMES.includes(n)))
  })
  it('knows every chapter and every episode that the site says something about', () => {
    const said = [...story.matchAll(/^ {2}'?([^':\n]+)'?: \{(?: still| all)/gm)].map((m) => m[1])
    expect(said).toEqual(ACTS.map((a) => a.name))
    const gives = [...story.matchAll(/^ {2}'([^']+)': \[/gm)].map((m) => m[1])
    expect(gives.length).toBeGreaterThan(5)
    expect(gives.filter((n) => !EPISODES.some((e) => e.name === n))).toEqual([])
    expect(ACTS.filter((a) => a.ready && !a.time)).toEqual([])
    expect(ACTS.map((_, k) => chapterName(k)).join()).not.toContain('undefined')
  })
  it('helps with every episode that can be played, and says nothing of the others', () => {
    expect(NAMES).toEqual(EPISODES.filter((e) => !e.soon && questsOf(e).some((q) => !q.soon)).map((e) => e.name))
  })
  it('has the right answers', () => {
    expect(stuck).toContain(read(BOARD, [2, 2, 2]))
    const { burner, fold, throat } = PARTS
    for (const [n, what] of [[burner.cost.metal, 'metal'], [burner.cost.crystal, 'crystal'], [fold.cost.metal, 'metal'], [fold.cost.crystal, 'crystal'], [fold.cost.ice, 'of each'], [throat.cost.crystal, 'crystal'], [throat.cost.ember, 'embers']]) expect(fuels).toContain(`${n} ${what}`)
  })
  it('doesn’t tell the end', () => { expect(stuck + fuels).not.toMatch(/\bPells?\b|\bOllum|\bExo\b|Hark|watcher|asleep/) })
})
