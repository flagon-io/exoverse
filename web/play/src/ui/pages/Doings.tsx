/** What one can do about somebody: on the page Social, and on their own. What an admin can do is at the end. */
import { type ReactNode, useState } from 'react'
import type { Me, Somebody } from '@/rules/base/answers'
import { room } from '@/rules/play/party'
import { playing, setHud } from '@/state/game'
import { call } from '@/state/live'
import { useMe } from '@/state/me'
import { useParty, withParty } from '@/state/party'
import { order, write } from '@/state/speech'
import { type Again, visit } from '@/game/visiting'
import { useWork } from '@/ui/door/Parts'
import { openPlayers } from '@/ui/players'
import { useKeys } from './Keyring'

const BANS = [['1h', 'An hour'], ['1d', 'A day'], ['7d', 'A week'], ['30d', 'A month'], ['forever', 'For good']] as const
/** Whether somebody lives in the same home as oneself. */
export const livesWith = (me: Me | null | undefined) => (p: Somebody) => { const owner = me?.household?.owner; return !!owner && (p.id === owner || p.with === owner) }

/** again: there is a game to go on with. from: the page that these buttons are on, if it isn't that of the player. */
export function Doings({ p, again, from }: { p: Somebody; again?: Again; from?: 'social' }) {
  const me = useMe()
  const { run, busy, said } = useWork()
  const { data: keys, load } = useKeys()
  const party = useParty()
  /** What is asked before it is done, and the words for it. */
  const [ask, setAsk] = useState('')
  const [why, setWhy] = useState('')
  const [long, setLong] = useState<string>('1d')
  const [done, setDone] = useState('')
  const near = livesWith(me)
  const act = (work: () => Promise<unknown>, then = '') => void run(async () => { await work(); await load(); setAsk(''); setWhy(''); setDone(then) })
  const button = (text: string, work: () => Promise<unknown>, then?: string) => <button key={text} disabled={busy} onClick={() => act(work, then)}>{text}</button>
  /** One that is asked about once more before it happens. */
  const sure = (text: string, really: string, work: () => Promise<unknown>, then?: string, grave = false) => <button key={text} disabled={busy} className={ask === text ? 'danger' : grave ? 'grave' : undefined} onClick={() => (ask === text ? act(work, then) : setAsk(text))}>{ask === text ? really : text}</button>
  const reason = (what: string, go: string, work: () => Promise<unknown>, then: string, needed = false, more?: ReactNode) => ask === what && (
    <form onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setAsk(''))} onSubmit={(e) => (e.preventDefault(), act(work, then))}>
      <label>{needed ? 'What did they do?' : 'Why, if you like. They get to read it'}<input type="text" maxLength={160} required={needed} autoFocus value={why} onChange={(e) => setWhy(e.target.value)} /></label>
      {more}
      <div className="row"><button className="danger" disabled={busy}>{go}</button><button type="button" onClick={() => setAsk('')}>Never mind</button></div>
    </form>
  )
  const friend = p.tie === 'friend'
  const game = again && playing()
  return (
    <div className="doings">
      <div className="row">
        {from && p.tie !== 'blocked' && <button onClick={() => openPlayers(p.name, from)}>Their page</button>}
        {!from && p.tie === 'asked' && button('Cancel the request', () => call('DELETE', `/api/friends/${p.id}`))}
        {p.tie !== 'blocked' && !party.people.some((m) => m.id === p.id) && !party.asked.some((m) => m.id === p.id) && room(party) && button('Invite to your party', () => withParty('PUT', `/people/${p.id}`), `${p.name} has ten minutes to say yes`)}
        {again && p.tie !== 'blocked' && <button onClick={() => write(`/whisper ${p.name} `)}>Whisper</button>}
        {!near(p) && p.home && game && <button disabled={busy} onClick={() => void run(async () => { const no = visit(p, again); if (no) throw new Error(no) })}>Visit</button>}
        {p.at?.spot && game && <button onClick={() => (game.setPin(p.at!.spot!), setHud({ over: 'map' }))}>Show on the map</button>}
        {friend && me?.home && me.household?.mine !== false && !near(p) && (keys?.given.some((k) => k.id === p.id)
          ? button('Take back the key', () => call('DELETE', `/api/keys/${p.id}`), `The key is gone. ${p.name} no longer sees where you live or where you are, but what they have seen they have seen`)
          : sure('Give a key', `Yes, show ${p.name} where I live`, () => call('PUT', `/api/keys/${p.id}`), `${p.name} has a key to your home`))}
        {friend && sure('Unfriend', 'Really?', () => call('DELETE', `/api/friends/${p.id}`))}
        {p.tie === 'blocked' ? button('Unblock', () => call('DELETE', `/api/blocks/${p.id}`)) : !near(p) && sure('Block', 'Really? Neither of you sees the other', () => call('PUT', `/api/blocks/${p.id}`))}
        <button disabled={busy} aria-pressed={ask === 'report'} onClick={() => setAsk(ask === 'report' ? '' : 'report')}>Report</button>
      </div>
      {ask === 'Give a key' && <p role="status">{p.name} will see where you live. They will also see where you are while you play, and can walk in. You can take the key back, but not what they have seen by then.</p>}
      {reason('report', 'Report', () => call('POST', '/api/reports', { whom: p.id, why }), 'The admins will read it', true, <p>The admins get this, and the last lines you heard from {p.name}.</p>)}
      {me?.admin && !p.host && (
        <div className="row">
          {p.admin ? sure('Take admin away', 'Really?', () => order(`/deop ${p.name}`)) : <>
            {sure('Make admin', 'Really? They can kick, ban and make admins too', () => order(`/op ${p.name}`))}
            {!p.banned && <button disabled={busy} aria-pressed={ask === 'kick'} onClick={() => setAsk(ask === 'kick' ? '' : 'kick')}>Kick</button>}
            {p.banned
              ? button('Unban', () => order(`/unban ${p.name}`), `${p.name} may come in again`)
              : <button disabled={busy} aria-pressed={ask === 'ban'} onClick={() => setAsk(ask === 'ban' ? '' : 'ban')}>Ban</button>}
          </>}
          {me.host && !p.admin && sure('Remove for good', p.heir ? 'Really? Their home goes to whoever lives with them' : 'Really? Their houses go too', () => call('DELETE', `/api/people/${p.id}`), undefined, true)}
        </div>
      )}
      {reason('kick', 'Sign them out', () => order(`/kick ${p.name} ${why}`), `${p.name} was signed out`)}
      {reason('ban', 'Ban them', () => order(`/ban ${p.name} ${long} ${why}`), `${p.name} is banned`, false, <label>For how long<select value={long} onChange={(e) => setLong(e.target.value)}>{BANS.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></label>)}
      {said}
      {done && <p role="status">{done}</p>}
    </div>
  )
}
