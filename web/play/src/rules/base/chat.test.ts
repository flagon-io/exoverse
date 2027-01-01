import { expect, it } from 'vitest'
import type { Command, Said } from './answers'
import { add, guesses, inBalloon, KEPT, nextChannel, reading, sent, silent, whisperTo } from './chat'

const line = (id: string, at: number, more: Partial<Said> = {}): Said => ({ id, who: 'a', name: 'Ann', to: 'near', text: id, at, ...more })
const commands: Command[] = [
  { name: 'help', args: '[command]', say: 'What there is' }, { name: 'friends', also: ['f'], args: 'text', say: 'To friends' }, { name: 'whisper', also: ['w', 'tell'], args: 'username text', say: 'To one', whom: true },
  { name: 'who', say: 'Who is there' }, { name: 'friend', args: 'username', say: 'Ask somebody', whom: true },
]
const names = ['Ben', 'Bea', 'Old Name']

it('has every line once, in the order they were said', () => {
  const a = add([], [line('2', 2), line('1', 1)])
  expect(a.map((l) => l.id)).toEqual(['1', '2'])
  expect(add(a, [line('2', 2)])).toBe(a)
  expect(add(a, [line('3', 3), line('3', 3)])).toHaveLength(3)
  expect(add([], Array.from({ length: 300 }, (_, i) => line(`${i}`, i)))).toHaveLength(KEPT)
})
it('knows what a command could become', () => {
  const of = (text: string) => guesses(text, commands, names).map((g) => g.line)
  expect(of('hello')).toEqual([])
  expect(of('/')).toHaveLength(commands.length)
  expect(of('/w')).toEqual(['/whisper ', '/who'])
  expect(of('/te')).toEqual(['/whisper '])
  expect(of('/nothing')).toEqual([])
  expect(of('/w b')).toEqual(['/whisper Ben ', '/whisper Bea '])
  expect(of('/w old')).toEqual(['/whisper Old Name '])
  // with somebody in it there is only the rest to say
  expect(of('/w ben hello')).toEqual(['/w ben hello'])
  expect(of('/w xyz')).toEqual(['/w xyz'])
  expect(of('/f hello ben')).toEqual(['/f hello ben'])
})
it('turns god mode around when nothing else is said', () => {
  expect(sent('/god', false)).toBe('/god on')
  expect(sent(' /God ', true)).toBe('/god off')
  expect(sent('/god off', false)).toBe('/god off')
  expect(sent(' hello ', true)).toBe('hello')
})
it('speaks to one after the other, and to a party only in one', () => {
  expect(nextChannel('near', false)).toBe('friends')
  expect(nextChannel('friends', false)).toBe('near')
  expect(nextChannel('friends', true)).toBe('party')
  expect(nextChannel('party', true)).toBe('near')
  expect(nextChannel('party', false)).toBe('near')
})
it('knows what leaves something to read', () => {
  expect(['/p hello', '/party hello', '/w ben hello', '/god'].every(silent)).toBe(true)
  expect(['/join', '/invite ben', '/leave', '/who', '/people'].some(silent)).toBe(false)
})
it('fits into a balloon', () => {
  expect(inBalloon('hello')).toBe('hello')
  expect([...inBalloon('ab '.repeat(200))].length).toBeLessThanOrEqual(110)
  expect(inBalloon('a'.repeat(60)).split(' ').every((w) => w.length <= 22)).toBe(true)
  expect(inBalloon('👩‍🚀 hi')).toBe('👩‍🚀 hi')
  expect(reading('x'.repeat(500))).toBe(12)
})
it('says who whispers to whom', () => {
  expect(whisperTo(line('1', 1, { to: 'whisper', whose: 'Ben' }))).toBe('To Ben')
})
