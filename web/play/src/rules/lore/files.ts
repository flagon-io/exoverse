/** The files of the lore from the disk, for the tests and for `make lore`. The game never loads this. */
import { readdirSync, readFileSync } from 'node:fs'
import { type Entry, read } from './format'
import { whole } from './whole'

const HERE = new URL('../../../../../content/lore/', import.meta.url)
export function load() {
  const [written, wrong] = [[] as Entry[], [] as string[]]
  for (const kind of readdirSync(HERE, { withFileTypes: true }).filter((d) => d.isDirectory())) for (const f of readdirSync(new URL(`${kind.name}/`, HERE)).sort()) {
    const r = read(`${kind.name}/${f}`, readFileSync(new URL(`${kind.name}/${f}`, HERE), 'utf8'))
    wrong.push(...r.wrong)
    if (r.entry) written.push(r.entry)
  }
  return { written, wrong, all: whole(written) }
}
