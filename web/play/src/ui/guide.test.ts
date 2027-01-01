import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const top = join(import.meta.dirname, '../../../..')
it('links to pages of the guide that the site has', () => {
  const src = join(top, 'web/play/src')
  const asked = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).flatMap((f) => [...readFileSync(join(src, f), 'utf8').matchAll(/\$\{SITE\}\/docs\/([a-z-]+)/g)].map((m) => m[1]))
  const pages = [...readFileSync(join(top, 'web/www/lib/docs.ts'), 'utf8').matchAll(/\{ slug: '([a-z-]+)'/g)].map((m) => m[1])
  expect(asked).toContain('bring-a-home')
  expect(asked.filter((s) => !pages.includes(s))).toEqual([])
  for (const s of pages) expect(readFileSync(join(top, `docs/guide/${s}.md`), 'utf8')).toMatch(/^# /)
})
