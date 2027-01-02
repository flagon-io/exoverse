'use client'
/** How far the story is, for everything that takes part in it, and what somebody says in it. It goes along with the player, like the wallet. */
import { useSyncExternalStore } from 'react'
import { TOLD } from '@/rules/story/carried'
import { after as outcome, type Deed, type Outcome } from '@/rules/story/deeds'
import { fresh } from '@/rules/base/fresh'
import { noPortal, type Reach } from '@/rules/things/fluids'
import { type Good, GOODS, type Load, tellLoad } from '@/rules/things/goods'
import { withAll } from '@/rules/things/boutiques'
import { SHELF } from '@/rules/things/shop'
import { built, GODLY, NEW, open, past, type Quest, flies, shut, stepOf, type Story } from '@/rules/story/story'
import { giver, news, saidBy, type Voice, voiceOf, waitsFor } from '@/rules/people/voices'
import { hud, note, setHud, unsay } from './game'
import { god } from './god'
import { call } from './live'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'

/** sent: it may have got there, also when no answer came back. From then on nothing is added to it, or the server would take that for something it knows. */
type Bundle = { id: string; deeds: Deed[]; sent?: true }
const DEEDS = 'house:deeds'
const own = once('story', () => ({
  state: null as Story | null,
  /** What the server has not heard of yet, in bundles that keep their name until they got there. It outlives a reload. */
  waiting: load<Bundle[]>(DEEDS, localStorage) ?? [],
  busy: false,
  timer: undefined as ReturnType<typeof setTimeout> | undefined,
  /** How far the clock of the server is from the one here, in seconds. What grows, and what a mine digs, goes by the server's. */
  apart: 0,
  asleep: false,
  listeners: new Set<() => void>(),
}))
const { listeners } = own
/** Read late, since the server hands it over first. For somebody new nothing is kept yet. */
export const story = (): Story => (own.state ??= god() ? withAll(GODLY) : { ...NEW, ...load<Partial<Story>>(TOLD, localStorage) })
function set(next: Story) {
  if (JSON.stringify(next) === JSON.stringify(own.state)) return
  own.state = next
  if (!god()) save(TOLD, next, localStorage)
  listeners.forEach((l) => l())
}
/** The time that counts, in whole seconds. It is never ahead of the server, so that nothing is ripe here that is not ripe there. */
export const clock = () => Math.floor(moment())
/** The same with its parts, for whatever is seen moving. */
export const moment = () => Date.now() / 1000 + own.apart
function setClock(there: number) {
  const by = there - Date.now() / 1000
  if (by < own.apart || by > own.apart + 2) own.apart = by
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
export const onStory = subscribe
export const useStory = () => useSyncExternalStore(subscribe, story, () => NEW)
/** Whether there is only home so far. */
export const closed = () => shut(story())
/** Whether one's own ship runs. */
export const running = () => flies(story())
/** What there is to do on the ship in the yard, and how much of that is done, or nothing if it is not its turn. */
export function fixing(): { what: 'part' | 'starter'; now: number } | null {
  const q = open(story()).find((o) => o.id === 'ship')
  const at = q && stepOf(story(), q)
  return at?.i === 0 ? { what: 'part', now: at.now } : at?.i === 3 ? { what: 'starter', now: at.now } : null
}
/** How much of one's ship there is, or null for as long as there is none. */
export const shipThere = () => built(story())
/** Why it doesn't fly. */
export const dead = () => (shipThere() === null ? 'You have no ship yet' : 'Your ship does not start. It is missing something')

// ---------- what one does, here and on the server ----------
const keepWaiting = () => save(DEEDS, own.waiting, localStorage)
async function tellServer() {
  clearTimeout(own.timer)
  own.timer = undefined
  if (own.busy) return
  own.busy = true
  try {
    while (own.waiting.length) {
      const next = own.waiting[0]
      next.sent = true
      keepWaiting()
      const now = await call<{ story: Story; now: number }>('POST', '/api/me/story', { id: next.id, deeds: next.deeds })
      setClock(now.now)
      own.waiting = own.waiting.slice(1)
      keepWaiting()
      // what is on its way still counts here; once all of it has arrived, things are the way the server has them
      if (!own.waiting.length && !god()) set(now.story)
    }
  } catch (e) {
    // one that the server can't read would block all the others for good
    if (/^(400|422)/.test(String((e as { status?: number }).status ?? ''))) (own.waiting = own.waiting.slice(1)), keepWaiting()
    own.timer ??= setTimeout(tellServer, 5000)
  }
  own.busy = false
}
if (own.waiting.length) own.timer = setTimeout(tellServer, 500)
/** Has the server know all of it by now. */
export const settled = tellServer
/** Puts one's story somewhere else: only an admin may, and what an episode gives comes and goes with it. */
export async function jump(to: 'start' | 'done' | 'undone', kind: 'episode' | 'chapter', which: number) {
  await tellServer()
  await call('POST', '/api/me/story/jump', { do: to, kind, which: `${which}` })
  await recount()
}
/** For when the server itself paid for something, or was paid: takes over how things are there. Where the story was moved, the world begins anew. */
export async function recount() {
  if (god()) return
  await tellServer()
  const was = JSON.stringify([...story().done].sort())
  const now = await call<{ story: Story; now: number }>('GET', '/api/me/story').catch(() => null)
  if (now) setClock(now.now)
  if (!now || own.waiting.length || own.busy) return
  set(now.story)
  if (JSON.stringify([...now.story.done].sort()) !== was) location.reload()
}
const kept = new Set<string>()
/** Somebody else is about to say this line of the story, so that it isn't said here as well. */
export const keep = (line: string) => void kept.add(line)
/** What is said about a step, and about how to do it: past it, nobody wants to hear that any more. */
const ABOUT = ['story', 'stop']
let turns = 0
export function deed(d: Deed): Outcome | null {
  const was = story()
  const next = outcome(was, d, clock())
  if (!next) return null
  if (open(was).some((q) => stepOf(next.story, q).step !== stepOf(was, q).step)) turns++, unsay(...ABOUT)
  const turn = turns
  if (!god()) {
    const last = own.waiting[own.waiting.length - 1]
    if (last && !last.sent && last.deeds.length < 100) last.deeds.push(d)
    else own.waiting.push({ id: fresh(), deeds: [d] })
    keepWaiting()
    own.timer ??= setTimeout(tellServer, 700)
  }
  set(next.story)
  if (next.finished.length || (d.do === 'tell' && !d.what.startsWith('hear:')) || next.said.length) cheer(next.finished.length > 0)
  // whatever comes next waits until one has read how this one ended
  if (next.finished.length) calmFor(next.said.join(' ').length / 18)
  for (const q of next.finished) {
    note(`${q.name}: done${paid(q) ? `  +${paid(q)}` : ''}`)
  }
  for (const s of next.said) setTimeout(() => kept.delete(s) || (turn === turns && note(s, 'story')), next.finished.length ? 1100 : 250)
  return next
}
/** Tells the story that something happened. Most of the time it doesn't care. */
export const did = (what: string, many = 1) => void deed({ do: 'tell', what, many })

/** Whether the day still has to begin where it should: in bed. */
export const sleeping = () => own.asleep
export const wakeUp = () => void (own.asleep = false)
/** Somebody has had too much, and comes to in bed, wherever that happened. */
export const faint = () => void (own.asleep = true)
/** Somebody comes into the game. Whoever has not had breakfast yet is in bed. */
export function dawn() {
  if (god()) return
  deed({ do: 'begin' })
  if (!past(story(), 'up')) own.asleep = true
}

let cheer: (big: boolean) => void = () => {}
/** Who makes the noise when something is done. */
export const cheeredBy = (f: typeof cheer) => void (cheer = f)
/** The same noise, for something else that is done. */
export const chime = (big: boolean) => cheer(big)
export const paid = (q: Quest) => [q.pays?.cash && `$${q.pays.cash}`, q.pays?.pack && 'a jetpack', q.pays?.goods && tellLoad(q.pays.goods), ...(q.pays?.things ?? []).map((t) => SHELF[t].name), q.pays?.tank?.charge && (q.pays.tank.charge > 1 ? `${q.pays.tank.charge} charges` : '1 charge')].filter(Boolean).join(', ')

// ---------- talk ----------
let lines: string[] = []
let after: (() => void) | null = null
/** What one is asked at the end of it, and what comes of the answer. */
let choice: { options: string[]; then: (n: number) => void } | null = null
/** Has somebody say something, one line after the other. */
export function speak(who: string, all: string[], then: (() => void) | null = null, by?: Voice) {
  after?.()
  ;[lines, after, choice] = [all.slice(1), then, null]
  setHud({ talk: { who, say: all[0], more: all.length > 1, ...(by && { by }) } })
}
let calm = 0
/** For so many seconds nothing speaks up by itself: there is something to look at. */
export const calmFor = (seconds: number) => void (calm = Math.max(calm, performance.now() + seconds * 1000))
export const calmed = () => performance.now() < calm
/** All of it at once: what somebody has to say about what comes next, and the story knows that one has heard it. */
function tellAbout(who: string, all: Quest[], by?: Voice) {
  speak(who, all.flatMap((q) => q.hello!), () => { for (const q of all) did(`hear:${q.id}`) }, by)
}
/** Somebody one stands in front of tells one what they have been waiting to say. False if there is nothing. */
export function hearFrom(who: string): boolean {
  const all = waitsFor(story(), who)
  if (all.length) tellAbout(who, all)
  return all.length > 0
}
/** Whatever one has along speaks up by itself, wherever one is: a page, a telegram, a phone. One after the other, as soon as nobody else is talking. */
export function speakUp() {
  const [first] = news(story(), 'here', 'ear', 'page', 'telegram', 'phone', 'radio')
  if (!first || god() || hud().talk || calmed()) return
  const by = voiceOf(first)
  tellAbout(saidBy(first), news(story(), by).filter((q) => giver(q) === giver(first)), by)
}
/** The same, but with a question at the end that wants an answer. */
export function ask(who: string, all: string[], options: string[], then: (n: number) => void, by?: Voice) {
  speak(who, all, null, by)
  choice = { options, then }
  if (all.length === 1) setHud({ talk: { who, say: all[0], more: false, options, ...(by && { by }) } })
}
/** Whether a key was meant for whoever is talking. */
export function answer(code: string): boolean {
  const { talk } = hud()
  if (!talk) return false
  if (talk.options) {
    const n = /^Digit[1-9]$/.test(code) ? +code.slice(5) - 1 : -1
    if (n < 0 || n >= talk.options.length) return code === 'KeyE'
    const { then } = choice!
    choice = null
    setHud({ talk: null })
    then(n)
    return true
  }
  if (code !== 'KeyE') return false
  const say = lines.shift()
  if (say !== undefined) return setHud({ talk: { ...talk, say, more: lines.length > 0, options: lines.length ? undefined : choice?.options } }), true
  setHud({ talk: null })
  const then = after
  after = null
  then?.()
  return true
}
/** Nobody is there to talk to any more. */
export function hush() {
  ;[lines, after, choice] = [[], null, null]
  setHud({ talk: null })
}

// ---------- goods ----------
/** Puts what was cut into the pockets. Returns false when there was no room for any of it. */
export function gather(what: Load): boolean {
  const done = deed({ do: 'cut', what })
  if (!done) return note('Your pockets are full. Take it home: the storage has room for the rest', 'goods'), false
  note(Object.entries(done.got).map(([g, n]) => `+${n} ${GOODS[g as Good].name.toLowerCase()}`).join('  '), 'goods')
  return true
}
/** Between the pockets and the bins at home. */
export const stow = (what: Load, to: 'stash' | 'goods') => void (deed({ do: 'move', what, to }) ?? note(to === 'stash' ? 'Your storage is full' : 'Your pockets are full', 'goods'))
/** Uses up what a portal to somewhere takes. Says why, if there is none. */
export function openTo(to: Reach): boolean {
  const no = noPortal(story(), to)
  if (no || !deed({ do: 'portal', to })) return note(no || 'Not now', 'goods'), false
  return true
}
export const doing = () => open(story())
