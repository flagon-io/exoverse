import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'

const src = resolve(import.meta.dirname, '../..')
const files = [src, resolve(src, '../../comic/src')].flatMap((root) => readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f)).map((f) => ({ name: f.replaceAll('\\', '/'), text: readFileSync(join(root, f), 'utf8') })))
const having = (what: RegExp) => files.filter((f) => what.test(f.text)).map((f) => f.name)

// the server sends a policy that blocks all of these (internal/server/client.go)
test('nothing in the source needs what the policy of our pages forbids', () => {
  expect(files.length).toBeGreaterThan(200)
  expect(having(/<script\b/), 'inline scripts go through Early').toEqual(['ui/Early.tsx'])
  expect(having(/<style\b|createElement\(\s*['"]style['"]|insertRule|adoptedStyleSheets/)).toEqual([])
  expect(having(/setAttribute\(\s*['"`]on[a-z]+['"`]|['"`]javascript:/)).toEqual([])
  expect(having(/\beval\(|\bnew Function\b|WebAssembly\b/)).toEqual([])
  expect(having(/from ['"]zod['"]/), 'Zod comes from rules/base/zod, which stops it from writing functions').toEqual(['rules/base/zod.ts'])
})
