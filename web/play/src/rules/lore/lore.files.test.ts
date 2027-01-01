/** What is written in content/lore: whether it is right, what the game and the site make of it, and where there is room. `make lore` runs this. */
import { describe, expect, it } from 'vitest'
import { gapsIn, wrongIn } from './check'
import { forGuide, forSite, forWorld } from './compile'
import { load } from './files'
import { read } from './format'
import { whole } from './whole'

const { written, wrong, all } = load()
const problems = [...wrong, ...wrongIn(written, all)]
/** A line for each entry, so that a change can be read in a pull request. */
const kept = (o: Record<string, unknown>) => `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${Array.isArray(v) ? `[\n${v.map((x) => JSON.stringify(x)).join(',\n')}\n]` : `{\n${Object.entries(v as object).map(([a, b]) => `${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n')}\n}`}`).join(',\n')}\n}\n`
const file = (name: string, text: string) => { const r = read(name, text); return r.entry ? [...r.wrong, ...wrongIn([...written, r.entry], whole([...written, r.entry]))] : r.wrong }

describe('what is written in content/lore', () => {
  it('has nothing wrong with it', () => expect(['', ...problems].join('\n')).toBe(''))
  // nothing is written down while something is wrong
  it.skipIf(problems.length)('is what the game has', async () => {
    await expect(kept(forWorld(all))).toMatchFileSnapshot('./written.json')
    await expect(kept({ pages: forGuide(all) })).toMatchFileSnapshot('./guide.json')
  })
  it.skipIf(problems.length)('is what the site has, but for what is not open', async () => {
    const site = kept(forSite(all))
    for (const e of all.filter((o) => o.shown !== 'open' || o.state === 'draft')) { expect(Object.keys(forSite(all).pages)).not.toContain(e.ref); expect(site).not.toContain(JSON.stringify(`${e.text.slice(0, 60)}`).slice(1, -1).padEnd(30, '…')) }
    await expect(site).toMatchFileSnapshot('../../../../www/lib/lore.json')
  })
  it('says where there is room', () => {
    if (process.env.GAPS) for (const g of gapsIn(all)) console.log(`\n${g.name}: ${g.are.length}${g.are.length ? `\n  ${g.are.join(', ')}` : ''}`)
    expect(gapsIn(all).length).toBeGreaterThan(5)
  })
})
describe('the check', () => {
  const event = (more: string, text = 'Something happened.') => `---\nname: Test Day\nline: A day.\nage: chalk\nyear: -8900000\nfound: people/moth\n${more}---\n\n${text}\n`
  it('lets a good one through', () => expect(file('event/test-day.md', event(''))).toEqual([]))
  it.each([
    ['a link to nothing', event('ties:\n  who/nobody-at-all: They were there.\n'), /names who\/nobody-at-all, and there is no such thing/],
    ['a year in the wrong age', event('').replace('-8900000', '-9900000'), /in The First Portals, but 9900000 before the war ended is in Suns Going Out/],
    ['a year to come', event('').replace('-8900000', '300500'), /has not happened yet/],
    ['somebody who was not born', event('ties:\n  who/pim: She cooked.\n'), /was born in/],
    ['a people before it existed', event('ties:\n  people/lift: It went up.\n'), /none of them before/],
    ['a spoiler', event('', 'They found a sock.'), /says “sock”/],
    ['a name that is taken', event('').replace('Test Day', 'Vesper'), /“Vesper” is taken/],
    ['somebody else’s universe', event('', 'A hobbit came by, and other hobbits.'), /somebody else’s universe/],
    ['two that contradict each other', event('facts:\n  nethering people: 300\n', 'There were 300.'), /nethering people is 300, and .* says/],
    ['a word that means nothing', event('colour: red\n'), /“colour” means nothing in an event/],
    ['no way to find it', event('').replace('found: people/moth\n', ''), /nobody can find it/],
  ])('finds %s', (_, text, says) => expect(file('event/test-day.md', text).join('\n')).toMatch(says as RegExp))
  it('keeps a draft at home', () => {
    const e = read('event/test-day.md', event('state: draft\n')).entry!
    expect(Object.keys(forGuide(whole([...written, e])))).not.toContain('event/test-day')
  })
})
