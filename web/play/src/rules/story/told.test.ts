import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { EARNED } from './deeds'
import { QUESTS } from './story'
import { useOf } from '../home/uses'

// A step waits for a word, and something in the game has to say it. For a while nobody said "plant", so nobody could water it.
const root = fileURLToPath(new URL('../..', import.meta.url))
const code = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/^rules[\\/]/.test(f) && !/\.test\./.test(f)).map((f) => readFileSync(join(root, f), 'utf8')).join('\n')
/** At home each chore speaks for itself. Out in the world stops.ts and voyage.ts say whatever the step at that spot asks for. */
const HOME = ['An ordinary day', 'Unstable connection', 'The leaf blower', 'Tourist information', 'Lost and Found', 'Two of a kind', 'Thin spots']
const quoted = (what: string) => ["'", '"', '`'].some((q) => code.includes(q + what + q))

test('whatever a quest at home waits for is said somewhere', () => {
  const deaf = QUESTS.filter((q) => HOME.includes(q.chapter)).flatMap((q) => q.steps.flatMap(({ on }) => {
    const heard = on.some((what) => {
      if (what.startsWith('use:')) return !!useOf(what.slice(4))
      // these the rules say by themselves, and deeds.test.ts plays them
      if (EARNED.test(what)) return true
      // the second half is often filled in: visit:${id}
      const [first, ...rest] = what.split(':')
      if (rest.length) return quoted(what) || ["'", '`'].some((q) => code.includes(q + first + ':'))
      return new RegExp(`\\b(did|act|tell)\\([^()\\n]*['"\`]${what}['"\`]`).test(code)
    })
    return heard ? [] : [`${q.id}: ${on.join()}`]
  }))
  expect(deaf).toEqual([])
})
