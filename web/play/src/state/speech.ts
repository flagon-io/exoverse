/** What is said around here, and what one says oneself. The server decides who hears it, and what a command does. */
import { useSyncExternalStore } from 'react'
import type { Answer, Chat, Command } from '@/rules/base/answers'
import { add, type Channel, sent, type Shown } from '@/rules/base/chat'
import { fresh } from '@/rules/base/fresh'
import { beGod, god } from './god'
import { setHud } from './game'
import { call, onChanged, onSaid } from './live'
import { people } from './people'
import { type Again, visit } from '@/game/visiting'

type State = { lines: Shown[]; commands: Command[]; most: number; /** What one begins to write with, while one writes. */ open: string | null; channel: Channel }
let state: State = { lines: [], commands: [], most: 240, open: null, channel: 'near' }
const listeners = new Set<() => void>()
const set = (change: Partial<State>) => {
  state = { ...state, ...change }
  listeners.forEach((l) => l())
}
/** When a line came, by the clock of this browser, which may be off from that of the server. Nothing for what was said before one came. */
const came = new Map<string, number>()
export const cameAt = (id: string) => came.get(id) ?? 0
const put = (more: Shown[]) => {
  for (const l of more) if (!came.has(l.id)) came.set(l.id, Date.now())
  set({ lines: add(state.lines, more) })
}
const load = () => call<Chat>('GET', '/api/chat').then(({ commands, said, most }) => set({ commands, most, lines: add(state.lines, said) }), () => {})
let stop: (() => void) | null = null
/** Listens for as long as somebody looks at it, and catches up on what was said while the line was down. One function for good: with a new one for every picture, React would begin to listen again each time, load it all again, and so draw another. */
const listen = (l: () => void) => {
  listeners.add(l)
  if (!stop) {
    const off = [onSaid((line) => put([line])), onChanged('people', () => void load())]
    stop = () => off.forEach((f) => f())
    void load()
  }
  return () => {
    listeners.delete(l)
    if (listeners.size) return
    stop?.()
    stop = null
  }
}
const now = () => state
export const useChat = () => useSyncExternalStore(listen, now, now)

/** Opens the line one writes on, with something on it already. */
export function write(begin = '') {
  set({ open: begin })
  setHud({ typing: true, over: null })
}
export function shut() {
  if (state.open === null) return
  set({ open: null })
  setHud({ typing: false })
}
export const speakTo = (channel: Channel) => set({ channel })

/** Something that only one oneself gets to read. */
const tell = (texts: string[], bad = false) => {
  // after everything that is there, also if the clock of the server is ahead
  const at = Math.max(Date.now(), (state.lines[state.lines.length - 1]?.at ?? 0) + 1)
  put(texts.map((text, i) => ({ id: fresh(), to: 'told' as const, text, at: at + i / 100, bad })))
}
/** Sends a line off, whether somebody is to hear it or it is a command. Says whether that went well. */
export async function send(line: string, again: Again): Promise<boolean> {
  const text = sent(line, god())
  if (!text) return true
  try {
    const { said, say, do: what, who, on } = await call<Answer>('POST', '/api/chat', { to: state.channel, text })
    if (said) put([said])
    if (say) tell(say)
    if (what === 'god') beGod(!!on)
    if (what === 'visit') {
      const no = visit(people().find((p) => p.id === who), again)
      if (no) tell([no], true)
    }
    return true
  } catch (e) {
    tell([(e as Error).message], true)
    return false
  }
}
/** A command from a page: throws with why it didn't work. */
export const order = (text: string) => call<Answer>('POST', '/api/chat', { to: 'near', text })
