/**
 * Stands a folder of homes in the world of a server on this computer, the way a player and an admin would: home.json is where the first
 * DEV_ACCOUNT lives, and each of the others stands on the lot of its address, for nobody, as built by Exoverse. It can be run again after
 * every change of a file: the new one takes the place of the old one. Each file has to have its address in it.
 * -p says on which port. --over: and their game begins anew, with the places they kept on the map. Another folder may be named.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import type { Credit } from '../src/rules/home/credit.ts'
import { NOWHERE, TOLD } from '../src/rules/story/carried.ts'

type Draft = { id: string; revision: number; plan: object }
type Found = { name: string; exact: boolean; at: { lat: number; lon: number } }
type Mine = { id: string; home?: boolean; placed: boolean }

const root = resolve(import.meta.dirname, '../../..')
const env = join(root, '.env.local')
if (existsSync(env)) process.loadEnvFile(env)
const { values: { port, over }, positionals: [folder = join(root, '.private/seeds')] } = parseArgs({ allowPositionals: true, options: { port: { type: 'string', short: 'p', default: '3000' }, over: { type: 'boolean' } } })
const [name, , password] = process.env.DEV_ACCOUNT?.split(',')[0].split(':') ?? []
if (!name || !password) throw new Error('DEV_ACCOUNT is not set: see .env.example')
if (!existsSync(folder)) throw new Error(`There is no folder ${folder}`)

let cookie = ''
async function ask<T = void>(method: string, url: string, body?: unknown): Promise<T> {
  const r = await fetch(`http://localhost:${port}${url}`, { method, headers: { 'Content-Type': 'application/json', Origin: `http://localhost:${port}`, ...(cookie && { Cookie: cookie }) }, ...(body !== undefined && { body: JSON.stringify(body) }) })
  cookie ||= r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  const text = await r.text()
  if (!r.ok) throw new Error((text && (JSON.parse(text) as { error?: string }).error) || `${method} ${url}: ${r.status}`)
  return (text ? JSON.parse(text) : undefined) as T
}
/** A plan without what it is called where it stands. */
const bare = ({ id: _, ...plan }: Record<string, unknown>) => plan
const same = (a: object, b: object) => isDeepStrictEqual(bare(a as Record<string, unknown>), bare(b as Record<string, unknown>))

await ask('POST', '/api/signin', { who: name, password })
let wrong = false
// one's own first: nobody else's may stand where it belongs
const files = readdirSync(folder).filter((f) => f.endsWith('.json')).sort((a, b) => +(b === 'home.json') - +(a === 'home.json'))
for (const file of files) {
  let draft: Draft | null = null
  let moved = false
  try {
    const form = JSON.parse(readFileSync(join(folder, file), 'utf8')) as { address?: string; credit?: Credit }
    if (!form.address) throw new Error('it has no address in it')
    // what doesn't say who made it is their own work
    draft = await ask<Draft>('POST', '/api/drafts', { form: { ...form, credit: form.credit?.by ? form.credit : { ...form.credit, by: name, license: 'Not for others' as const } } })
    const at = async () => {
      const [found] = await ask<Found[]>('POST', '/api/settle/search', { text: form.address })
      if (!found?.exact) throw new Error('the map doesn’t have that address')
      return found.at
    }
    if (file === 'home.json') {
      const lives = (await ask<Mine[]>('GET', '/api/blueprints')).find((b) => b.home)
      if (lives && same((await ask<Draft>('GET', `/api/drafts/${lives.id}`)).plan, draft.plan)) console.log(`${file}: you live in it already`)
      else if (lives) {
        // on the same land, in the place of the one that stands there
        await ask('POST', `/api/drafts/${draft.id}/home`, { revision: draft.revision })
        moved = true
        await ask('DELETE', `/api/blueprints/${lives.id}`)
        console.log(`${file}: changed`)
      } else {
        await ask('POST', '/api/settle', { at: await at(), plan: draft.id, quarters: 0 })
        moved = true
        console.log(`${file}: moved in`)
      }
    } else {
      // another one takes the place of the one that is there, and stands the way it did
      await ask('POST', '/api/unclaimed', { at: await at(), draft: draft.id, quarters: 0 })
      console.log(`${file}: stands`)
    }
  } catch (e) {
    wrong = true
    console.error(`${file}: ${(e as Error).message}`)
  } finally {
    // a copy of it stands there, so the draft was only on its way
    if (draft && !moved) await ask('DELETE', `/api/blueprints/${draft.id}`)
  }
}
if (over) {
  // the places they kept on the map are no progress, and stay
  const at = Date.now()
  await ask('DELETE', '/api/finds')
  await ask('POST', '/api/me/story', { id: crypto.randomUUID(), deeds: [{ do: 'over' }] })
  await ask('PUT', '/api/me/kept', Object.fromEntries(Object.entries(NOWHERE).filter(([k]) => k !== TOLD && k !== 'house:places').map(([k, value]) => [k, { value, at }])))
  console.log(`${name} begins anew`)
}
process.exitCode = wrong ? 1 : 0
