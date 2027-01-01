import { expect, it } from 'vitest'
import { aboutFrom, addressOf, askable, crowd, knownFrom, remembered } from './servers'

it('makes an address of what people type', () => {
  for (const [typed, at] of [
    ['play.example.com', 'https://play.example.com'], ['  PLAY.Example.com/ ', 'https://play.example.com'], ['https://play.example.com/login?return_to=%2F', 'https://play.example.com'],
    ['http://play.example.com', 'http://play.example.com'], ['play.example.com:3000', 'http://play.example.com:3000'], ['https://play.example.com:8443', 'https://play.example.com:8443'],
    ['192.168.1.20:3000', 'http://192.168.1.20:3000'], ['192.168.1.20', 'http://192.168.1.20'], ['localhost:3000', 'http://localhost:3000'], ['basement', 'http://basement'], ['nas.local:3000/', 'http://nas.local:3000'],
    ['[::1]:3000', 'http://[::1]:3000'], ['HTTP://example.com:80', 'http://example.com'], ['bücher.example', 'https://xn--bcher-kva.example'],
  ]) expect(addressOf(typed), typed).toEqual({ at })
})
it('takes nothing else', () => {
  for (const typed of ['', '   ', 'javascript:alert(1)', 'JavaScript:alert(1)', 'javascript://example.com/%0aalert(1)', ' java\nscript:alert(1)', 'data:text/html,x', 'data://x', 'file:///etc/passwd', 'ftp://example.com', 'blob:https://example.com/x', 'mailto:ada@example.com', 'ada:word@example.com', 'https://ada:word@example.com', 'https://', 'http:///', 'two words', 'example.com:99999', 'https:\\\\example.com', '::1', '//', `${'a'.repeat(400)}.com`])
    expect(addressOf(typed), typed).toHaveProperty('wrong')
})
it('sends whoever has an invitation the right way, and keeps nothing of it', () => {
  for (const typed of ['http://192.168.1.20:3000/pair/abc', 'https://play.example.com/signup#invite=abc']) {
    const read = addressOf(typed)
    expect(read).toHaveProperty('wrong', expect.stringContaining('invitation'))
    expect(JSON.stringify(read)).not.toContain('abc')
  }
})
it('knows what a page over https may not ask', () => {
  expect(askable('https:', 'http://192.168.1.20:3000')).toBe(false)
  expect(askable('https:', 'http://example.com')).toBe(false)
  for (const at of ['https://example.com', 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000']) expect(askable('https:', at), at).toBe(true)
  expect(askable('http:', 'http://192.168.1.20:3000')).toBe(true)
})
it('believes a server only as far as it makes sense', () => {
  const said = { game: 'exoverse', name: 'Sea Street', version: '0.1.0', players: 3, room: 20, open: true }
  expect(aboutFrom(said)).toEqual({ name: 'Sea Street', version: '0.1.0', players: 3, room: 20, open: true })
  expect(aboutFrom({ ...said, room: null, more: 1 })).toMatchObject({ room: null })
  expect(aboutFrom({ game: 'exoverse', name: ` a\u202e\n${'b'.repeat(99)}`, version: {}, players: -1, room: 1e99, open: 'yes' })).toEqual({ name: `a ${'b'.repeat(38)}`, version: '', players: 0, room: null, open: false })
  for (const no of [null, 'exoverse', 3, [], {}, { ...said, game: 'chess' }]) expect(aboutFrom(no)).toBeNull()
})
it('remembers each server once, the last one first, and drops what is broken', () => {
  const [a, b] = [{ at: 'https://a.example', name: 'A' }, { at: 'http://b.example:3000', name: 'B' }]
  expect(remembered([a, b], { at: b.at, name: '' })).toEqual([b, a])
  expect(remembered([a], { at: a.at, name: 'New' })).toEqual([{ at: a.at, name: 'New' }])
  expect(knownFrom([a, { at: 'javascript:alert(1)', name: 'x' }, { at: 'https://a.example/path' }, null, 3, a, { at: b.at }])).toEqual([a, { at: b.at, name: '' }])
  expect(knownFrom({ at: a.at })).toEqual([])
  expect(remembered(Array.from({ length: 40 }, (_, i) => ({ at: `https://s${i}.example`, name: '' })), a)).toHaveLength(30)
})
it('says how many are there', () => {
  expect([crowd({ players: 0, room: null }), crowd({ players: 3, room: null }), crowd({ players: 3, room: 20 }), crowd({ players: 20, room: 20 })]).toEqual(['Nobody playing right now', '3 playing', '3 of 20 playing', '20 of 20 playing, so it is full'])
})
