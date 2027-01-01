/**
 * The comics as they lie in content/comics, which the game reads as well. What this site shows of them: every scene that
 * says `public`, which the game gives to everybody as well. The rest is earned in the game. A scene comes out on its date, and before that nothing here says that it exists.
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { cache } from 'react'
import type { Leaf } from '@exoverse/comic'
import { connection } from 'next/server'

type Scene = { pages: number; public?: boolean; from?: string; leaves?: Leaf[] }
type Issue = { no: number; name: string; scenes: Scene[] }
export type Shown = { id: IssueId; no: number; name: string; leaves: Leaf[]; /** Which of its pages are out, but only in the game. */ inGame: number }

/** In the order in which they are read. The other issues are told in the game, and nothing here says what they are called. */
const IDS = ['hello-next-door', 'a-quick-way-home', 'half-a-scarf'] as const
export type IssueId = (typeof IDS)[number]
/** Next to the site, both here and in its image. */
const FOLDER = join(/* turbopackIgnore: true */ process.cwd(), '../../content/comics')
const isOut = (s: Scene) => !!s.leaves && !!s.from && s.from <= new Date().toISOString().slice(0, 10)

export const issue = cache(async (id: IssueId): Promise<Shown> => {
  await connection()
  const { no, name, scenes } = JSON.parse(await readFile(join(/* turbopackIgnore: true */ FOLDER, id, 'issue.json'), 'utf8')) as Issue
  const out = scenes.filter(isOut)
  const here = out.filter((s) => s.public)
  return { id, no, name, leaves: here.flatMap((s) => s.leaves!), inGame: out.filter((s) => !s.public).reduce((sum, s) => sum + s.pages, 0) }
})

/** The shelf: every issue that something is out of, the first one first. */
export const shelf = cache(async () => (await Promise.all(IDS.map(issue))).filter((i) => i.leaves.length))

/** Whether this is somebody's own computer: `next dev`, and never what is built. */
export const DESK = process.env.NODE_ENV === 'development'
/** Every issue whole, out or not, for whoever works on them. There is none anywhere but at the desk. */
export const proofs = cache(async (): Promise<Shown[]> => {
  if (!DESK) return []
  const ids = (await readdir(FOLDER, { withFileTypes: true })).filter((f) => f.isDirectory()).map((f) => f.name)
  // One that is still being drawn has pictures, but no words yet.
  const all = (await Promise.all(ids.map(async (id) => {
    const it = await readFile(join(FOLDER, id, 'issue.json'), 'utf8').catch(() => null)
    return it === null ? [] : [{ id, ...(JSON.parse(it) as Issue & { series: string }) }]
  }))).flat()
  return all.sort((a, b) => a.series.localeCompare(b.series) || a.no - b.no).map(({ id, no, name, scenes }) => ({ id: id as IssueId, no, name, leaves: scenes.flatMap((s) => s.leaves ?? []), inGame: 0 }))
})

const KINDS = { avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm' } as const
/** One picture of an issue, if this site shows the page that it is on. */
export async function picture(id: string, file: string) {
  const [, name, end] = /^([a-z0-9-]+)\.(avif|mp4|webm)$/.exec(file) ?? []
  const proof = DESK && (await proofs()).find((i) => i.id === id)
  const of = proof ? proof.id : IDS.find((i) => i === id)
  if (!of || !name || !(proof || (await issue(of))).leaves.some((l) => l.panels.some((p) => p.pic === name || (p.out && `${p.pic}-out` === name)))) return null
  const path = join(/* turbopackIgnore: true */ FOLDER, of, file)
  const found = await stat(path).catch(() => null)
  return found && { path, size: found.size, type: KINDS[end as keyof typeof KINDS] }
}
