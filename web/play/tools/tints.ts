/**
 * What a picture of a comic looks like from very far away: one color, which stands in its panel until the picture is there. `node tools/tints.ts` writes it next to
 * the name of each picture in content/comics/<issue>/issue.json, as `tint`, and nothing else in there changes. The film studio does it by itself for whatever it takes.
 */
import { existsSync } from 'node:fs'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const COMICS = join(import.meta.dirname, '../../../content/comics')
const tintOf = async (file: string) => `#${(await sharp(file).resize(1, 1, { kernel: 'cubic' }).removeAlpha().raw().toBuffer()).subarray(0, 3).toString('hex')}`

/** only: these pictures and no others. */
export async function tint(issue: string, only?: string[]) {
  const file = join(COMICS, issue, 'issue.json')
  let text = await readFile(file, 'utf8')
  const was = text
  for (const [, pic] of [...text.matchAll(/"pic": "([a-z0-9-]+)"/g)]) {
    const from = join(COMICS, issue, `${pic}.avif`)
    if ((only && !only.includes(pic)) || !existsSync(from)) continue
    const color = await tintOf(from)
    text = text.replace(new RegExp(`"pic": "${pic}"(,\\s*"tint": "[^"]*")?`, 'g'), `"pic": "${pic}", "tint": "${color}"`)
  }
  if (text !== was) await writeFile(file, text)
}
if (import.meta.main) for (const d of await readdir(COMICS, { withFileTypes: true })) if (d.isDirectory() && existsSync(join(COMICS, d.name, 'issue.json'))) await tint(d.name)
