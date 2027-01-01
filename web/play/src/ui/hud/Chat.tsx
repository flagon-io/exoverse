/** The chat, in a corner of the game: what was said a moment ago, and with Enter a line to write on. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { guesses, nextChannel, type Shown, silent, whisperTo } from '@/rules/base/chat'
import { cameAt, send, shut, speakTo, useChat, write } from '@/state/speech'
import { hud } from '@/state/game'
import { useMe } from '@/state/me'
import { names, people } from '@/state/people'
import { useParty } from '@/state/party'
import type { Again } from '@/game/visiting'
import { useTill } from '@/state/till'

/** Seconds that a line stays when nobody writes. */
const STAYS = 14

/** Text and nothing else, whatever somebody has written: React puts it there as it is. */
function Line({ l, me }: { l: Shown; me?: string }) {
  if (l.to === 'told') return <p className={l.bad ? 'reads bad' : 'reads'}>{l.text}</p>
  if (l.to === 'news') return <p className="news">{l.text}</p>
  const to = l.to === 'whisper' && l.who === me
  // gold is for admins alone, and it comes from the server: nothing that somebody writes or calls themselves looks like it
  const name = l.admin && !to ? <span className="admin"><i>Admin</i>{l.name}</span> : to ? whisperTo(l) : l.name
  return <p className={l.to}><b>{name}{to ? '' : l.to === 'whisper' ? ' whispers' : l.to === 'friends' ? ' to friends' : l.to === 'party' ? ' to the party' : ''}</b> {l.text}</p>
}

/** Whom one talks to: what stands on the button, and what it says to whoever can't see it. */
const TO = {
  near: { name: 'Near', who: 'Whoever is near hears it', say: 'Say something to whoever is near', hint: 'Say something, or / for commands' },
  friends: { name: 'Friends', who: 'Friends hear it', say: 'Say something to your friends', hint: 'To your friends, or / for commands' },
  party: { name: 'Party', who: 'Your party hears it', say: 'Say something to your party', hint: 'To your party, or / for commands' },
}

export function Chat({ again }: { again: Again }) {
  const { lines, commands, most, open, channel } = useChat()
  const me = useMe()
  const till = useTill().open
  const together = useParty().people.length > 1
  // whoever is out of it talks to whoever is near again
  useEffect(() => { if (channel === 'party' && !together) speakTo('near') }, [channel, together])
  const turn = () => speakTo(nextChannel(channel, together))
  const [text, setText] = useState('')
  const [pick, setPick] = useState(0)
  /** What just didn't work. The guesses would lie right over the line that says why. */
  const [failed, setFailed] = useState<string | null>(null)
  const [, tick] = useState(0)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  /** What one has sent before, for the arrow that goes up. */
  const [before, back] = [useRef<string[]>([]), useRef(0)]
  const writes = open !== null

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const on = e.target instanceof HTMLElement ? e.target : null
      const now = hud()
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || now.typing || now.over || now.talk || now.letter || now.film !== null || till) return
      if (on?.closest('input, textarea, select, [role=dialog]')) return
      const slash = e.key === '/'
      if (!slash && (!/^(Enter|NumpadEnter)$/.test(e.code) || on?.closest('button, a'))) return
      e.preventDefault()
      e.stopImmediatePropagation()
      write(slash ? '/' : '')
    }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  }, [till])
  // Escape gives the mouse back without saying so to anybody
  useEffect(() => {
    if (!writes) return
    let had = !!document.pointerLockElement
    const freed = () => { if (had && !document.pointerLockElement) shut(); had = !!document.pointerLockElement }
    document.addEventListener('pointerlockchange', freed)
    return () => document.removeEventListener('pointerlockchange', freed)
  }, [writes])
  useLayoutEffect(() => {
    if (open === null) return
    setText(open)
    setPick(0)
    setFailed(null)
    back.current = 0
    input.current?.focus()
  }, [open])
  useLayoutEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight }, [lines, writes])
  // what was said goes away by itself
  const last = lines[lines.length - 1]?.at ?? 0
  useEffect(() => {
    if (writes) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [writes, last])
  const now = Date.now()
  const seen = writes ? lines : lines.filter((l) => now - cameAt(l.id) < STAYS * 1000).slice(-7)

  const whom = () => {
    const known = people()
    const near = (o: { id: string }) => { const p = known.find((k) => k.id === o.id); return +!!p?.at * 2 + +(p?.tie === 'friend') }
    return names().filter((o) => o.id !== me?.id && !known.some((p) => p.id === o.id && p.tie === 'blocked')).sort((a, b) => near(b) - near(a) || a.name.localeCompare(b.name)).map((p) => p.name)
  }
  const all = writes && text !== failed ? guesses(text, commands, text.startsWith('/unblock') ? people().filter((p) => p.tie === 'blocked').map((p) => p.name) : whom()) : []
  const at = Math.min(pick, all.length - 1)
  const change = (next: string) => (setText(next), setPick(0), setFailed(null))
  const go = async () => {
    const line = text.trim()
    if (!line) return shut()
    if (busy) return
    before.current = [line, ...before.current.filter((b) => b !== line)].slice(0, 30)
    setBusy(true)
    const ok = await send(line, again)
    setBusy(false)
    // what didn't go through can be put right, and what a command has to say can be read
    if (ok) return line.startsWith('/') && !silent(line) ? change('') : shut()
    setFailed(text)
    input.current?.focus()
  }
  return (
    <div className="chat" data-open={writes || undefined}>
      {seen.length > 0 && <div className="said" ref={list} role="log" aria-label="Chat" tabIndex={writes ? 0 : undefined}>{seen.map((l) => <Line key={l.id} l={l} me={me?.id} />)}</div>}
      {writes ? (
        <form onSubmit={(e) => (e.preventDefault(), void go())} onKeyDown={(e) => { if (e.key !== 'Escape' || e.nativeEvent.isComposing) return; e.preventDefault(); e.stopPropagation(); shut() }}>
          {all.length > 0 && (
            <ul className="guesses">
              {all.map((g, i) => <li key={g.name} data-on={(i === at && all.length > 1) || undefined}><button type="button" tabIndex={-1} onPointerDown={(e) => e.preventDefault()} onClick={() => (change(g.line), input.current?.focus())}><b>{g.name}</b><span>{g.say}</span></button></li>)}
            </ul>
          )}
          <button type="button" className="to" data-to={channel} aria-label={`${TO[channel].who}. Change`} onPointerDown={(e) => e.preventDefault()} onClick={turn}>{TO[channel].name}</button>
          <input
            ref={input} type="text" aria-label={TO[channel].say} maxLength={most} autoComplete="off" autoCapitalize="sentences" enterKeyHint="send" value={text}
            placeholder={TO[channel].hint}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Tab') {
                e.preventDefault()
                if (all[at]) change(all[at].line)
                else if (!text.startsWith('/')) turn()
              } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault()
                const up = e.key === 'ArrowUp'
                if (all.length > 1) return setPick((at + (up ? all.length - 1 : 1)) % all.length)
                back.current = Math.max(0, Math.min(before.current.length, back.current + (up ? 1 : -1)))
                setText(before.current[back.current - 1] ?? '')
              }
            }}
          />
          <button type="submit" disabled={busy}>Send</button>
          <button type="button" className="shut" aria-label="Close the chat" onClick={shut}>×</button>
        </form>
      ) : (
        <button type="button" className="speak" onClick={() => write()}>Chat</button>
      )}
    </div>
  )
}
