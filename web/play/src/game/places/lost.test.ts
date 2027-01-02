import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { QUESTS } from '@/rules/story/story'

it('the Lost and Found does something for every step that is asked for in there', () => {
  const code = readFileSync(join(import.meta.dirname, 'lost.ts'), 'utf8')
  const [, ...inside] = QUESTS.find((q) => q.id === 'lost')!.steps
  for (const s of inside) { expect(code, s.say).toContain(`on === '${s.on[0]}'`); expect(code, s.say).toContain(`did('${s.on[0]}')`) }
})
