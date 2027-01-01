/**
 * The guide as it lies in docs/guide, which is the only copy of it: whoever changes a file there changes the page. A file gets a page
 * once it is named here, so nothing of the other docs, which give the story away, can end up on the site by itself.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cache } from 'react'
import { connection } from 'next/server'
import { SOURCE } from './site'

export const PAGES = [
  { slug: 'hosting', name: 'Run your own server', line: 'From an empty computer to friends at the door: https, invitations, backups, and moving out.' },
  { slug: 'settings', name: 'Settings and commands', line: 'Everything a server can be told, and what admins type into the chat.' },
  { slug: 'bring-a-home', name: 'Bring a home', line: 'From another server, as a 3D model you made or found, or drawn by an AI.' },
  { slug: 'bring-a-building', name: 'Bring a building', line: 'A 3D model of a real one, for everybody: how it goes, and what has to be said about it.' },
  { slug: 'home-file', name: 'The home file', line: 'One house in one file, to write, share and check. With an example and a schema.' },
  { slug: 'connect-an-ai', name: 'Let an AI build your house', line: 'Paste three lines into Claude, ChatGPT, Codex or anything else that speaks MCP. What it may do, and what it never can.' },
] as const
export type Slug = (typeof PAGES)[number]['slug']
/** Next to the site, both here and in its image. */
const FOLDER = join(/* turbopackIgnore: true */ process.cwd(), '../../docs/guide')

export type Block =
  | { is: 'head'; deep: number; text: string; id: string }
  | { is: 'text'; text: string }
  | { is: 'code'; text: string; lang: string }
  | { is: 'list'; numbered: boolean; all: string[] }
  | { is: 'table'; head: string[]; rows: string[][] }

/** The same as GitHub makes, so that a link works in both places. */
const anchor = (s: string) => s.replace(/`|\*|\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-')
const cells = (s: string) => s.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim())

/** What the guide uses of Markdown, and no more: headings, text, code, lists of one level, and tables. */
export function read(md: string): Block[] {
  const lines = md.replace(/\r/g, '').split('\n')
  const out: Block[] = []
  for (let i = 0; i < lines.length;) {
    const l = lines[i]
    const head = /^(#{1,4}) (.+)$/.exec(l)
    if (!l.trim()) i++
    else if (head) { out.push({ is: 'head', deep: head[1].length, text: head[2], id: anchor(head[2]) }); i++ }
    else if (l.startsWith('```')) {
      const end = lines.indexOf('```', i + 1)
      if (end < 0) throw new Error(`docs/guide: a piece of code begins with "${l}" and never ends`)
      out.push({ is: 'code', lang: l.slice(3).trim(), text: lines.slice(i + 1, end).join('\n') }); i = end + 1
    } else if (l.startsWith('|')) {
      const from = i
      while (lines[i]?.startsWith('|')) i++
      const [names, , ...rows] = lines.slice(from, i).map(cells)
      out.push({ is: 'table', head: names.some(Boolean) ? names : [], rows })
    } else if (/^(-|\d+\.) /.test(l)) {
      const all: string[] = []
      const numbered = l[0] !== '-'
      for (; /^((-|\d+\.) |\s+\S)/.test(lines[i] ?? ''); i++) {
        if (/^\s/.test(lines[i])) all[all.length - 1] += ` ${lines[i].trim()}`
        else all.push(lines[i].replace(/^(-|\d+\.) /, ''))
      }
      out.push({ is: 'list', numbered, all })
    } else {
      const from = i
      while (lines[i]?.trim() && !/^(#|```|\||- )/.test(lines[i])) i++
      out.push({ is: 'text', text: lines.slice(from, i).join(' ') })
    }
  }
  return out
}

/** Where a link of the guide leads from here: to a page of ours if there is one, else to the file on GitHub. */
export function leads(to: string): string {
  if (/^(https?:|#|mailto:)/.test(to)) return to.replace(/^https:\/\/exoverse\.io(?=\/)/, '')
  const { pathname, hash } = new URL(to, 'file:///docs/guide/')
  const page = PAGES.find((p) => pathname === `/docs/guide/${p.slug}.md`)
  return page ? `/docs/${page.slug}${hash}` : `${SOURCE}/blob/main${pathname}${hash}`
}

/** The page as it was written, for an AI that was told to read it: a link to what has no page here goes to GitHub. */
export async function raw(slug: string) {
  const it = PAGES.find((p) => p.slug === slug)
  if (!it) return null
  await connection()
  const md = await readFile(join(/* turbopackIgnore: true */ FOLDER, `${it.slug}.md`), 'utf8')
  return md.replace(/\]\(([^)\s]+)\)/g, (all, to: string) => (leads(to).startsWith('/') || to.startsWith('#') ? all : `](${leads(to)})`))
}

export const page = cache(async (slug: string) => {
  const it = PAGES.find((p) => p.slug === slug)
  if (!it) return null
  await connection()
  const blocks = read(await readFile(join(/* turbopackIgnore: true */ FOLDER, `${it.slug}.md`), 'utf8'))
  // its name stands over the page by itself
  return { ...it, blocks: blocks.filter((b) => b.is !== 'head' || b.deep > 1) }
})
