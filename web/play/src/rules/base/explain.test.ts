import { expect, it } from 'vitest'
import { NO_HOME, readHome } from './explain'
import { open } from '../home/opening'
import { starter } from '../home/starters'

const wrong = (change: (p: Record<string, any>) => void) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const p = JSON.parse(JSON.stringify(open(starter('family')).form)) as unknown as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  change(p)
  const r = readHome(JSON.stringify(p))
  return 'wrong' in r ? r.wrong : []
}
it('takes a home as the Editor saves it, and says what is wrong with it', () => {
  const { form } = open(starter('town'))
  const r = readHome(JSON.stringify(form))
  expect('form' in r && r.form.buildings[0].walls.length).toBe(form.buildings[0].walls.length)
  const w = readHome(JSON.stringify({ ...form, buildings: [{ ...form.buildings[0], walls: [{ ...form.buildings[0].walls[0], path: ['nowhere', 'main 1'] }] }] }))
  expect('wrong' in w && w.wrong.length).toBeGreaterThan(0)
})
it('says where a file is wrong', () => {
  expect(wrong((p) => (p.site.house = [[0, 0]]))[0]).toMatch(/^The outline of the house has too few entries.*3.*site\.house/)
  expect(wrong((p) => (p.buildings[0].walls[2].thick = 'thin'))[0]).toMatch(/^Building 1, wall 3, .* should be a number/)
  expect(wrong((p) => delete p.start)[0]).toMatch(/^Something is missing: the spot where a walk begins \(start\)/)
  expect(wrong((p) => (p.pool = 1))[0]).toMatch(/doesn’t know: “pool”/)
  expect(wrong((p) => (p.things[0].size[0] = 9000))[0]).toMatch(/^Piece of furniture 1, .* has a number that is too large/)
})
it('takes nothing but a form', () => {
  for (const o of [starter('town'), {}, [], null]) expect(readHome(JSON.stringify(o))).toEqual({ wrong: [NO_HOME] })
  expect(wrong((p) => delete p.format)).toEqual([NO_HOME])
})
it('says so when it is no home at all', () => {
  expect(readHome('hello')).toEqual({ wrong: ['This is not a home. It should be a file that ends in .home.json.'] })
  const r = readHome('{\n"a": 1,\n"b" 2}')
  expect('wrong' in r && r.wrong[0]).toMatch(/line 3/)
})
