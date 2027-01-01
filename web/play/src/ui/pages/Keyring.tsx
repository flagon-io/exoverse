/** One's own keys, to the home one has and to whatever one drives, and those to the homes of friends. One is to a home and not to a house: it goes along when they move. */
import type { Keyring } from '@/rules/base/answers'
import { call, useServer } from '@/state/live'
import { useWork } from '@/ui/door/Parts'
import { useMe } from '@/state/me'
import { usePurse } from '@/state/purse'
import { FIRST_CAR, type Ride, RIDES } from '@/rules/things/vehicles'

export const useKeys = () => useServer<Keyring>('/api/keys', 'people')

/** The ring itself, on the page of the bag. */
export function KeyRing() {
  const { data, load } = useKeys()
  const { run, busy, said } = useWork()
  const [me, { rides }] = [useMe(), usePurse()]
  const drives: Ride[] = [...new Set<Ride>([FIRST_CAR, ...rides])]
  const drop = (path: string) => void run(async () => { await call('DELETE', path); await load() })
  return (
    <section className="heap things ring">
      <header><h2>Keyring</h2></header>
      <ul>
        {me?.home && <li><Key /><div><b>Your home</b><p>Every door of it. You never lock them.</p></div></li>}
        {drives.map((r) => <li key={r}><CarKey /><div><b>{RIDES[r].name}</b><p>{RIDES[r].say}</p></div></li>)}
      </ul>
      <h3>From friends</h3>
      {!data?.mine.length ? <p>None yet. A friend can give you a key to their home. Then you know where it is, and can walk in.</p> : (
        <ul>
          {data.mine.map((k) => <li key={k.id}><Key /><div><b>{k.name}’s home</b><p>Opens it as long as you are friends.</p></div><button disabled={busy} onClick={() => drop(`/api/keyring/${k.id}`)}>Give it back</button></li>)}
        </ul>
      )}
      {!!data?.given.length && (
        <>
          <h3>Keys to your home</h3>
          <p>One that you take back stops working at once. What they have seen by then they have seen.</p>
          <ul>{data.given.map((k) => <li key={k.id}><Key /><div><b>{k.name}</b><p>Sees where you live and where you are, and can walk in.</p></div><button disabled={busy} onClick={() => drop(`/api/keys/${k.id}`)}>Take it back</button></li>)}</ul>
        </>
      )}
      {said}
    </section>
  )
}
const Key = () => (
  <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden stroke="#12101f" strokeWidth={3} strokeLinejoin="round">
    <path d="M22 21 41 40V44H34V39H29V34H25L18 27Z" fill="#ffd16b" />
    <circle cx={15} cy={15} r={11} fill="#ffd16b" />
    <circle cx={13} cy={13} r={4} fill="#fff6dc" />
  </svg>
)
/** With a head of black plastic, and one button that does something. */
const CarKey = () => (
  <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden stroke="#12101f" strokeWidth={3} strokeLinejoin="round">
    <path d="M23 20 42 39V44H36L18 26Z" fill="#c3cddb" />
    <rect x={3} y={5} width={24} height={19} rx={6} transform="rotate(45 15 14.5)" fill="#4a5570" />
    <circle cx={12} cy={12} r={3.2} fill="#ff6b52" strokeWidth={2} />
    <circle cx={19} cy={19} r={2.6} fill="#fff6dc" strokeWidth={2} />
  </svg>
)
