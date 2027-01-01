'use client'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { call, type Lot as Taken, PAGE } from '~/lib/api'
import { author, called, day, land, spot } from '~/lib/say'
import { State, Work } from './Models'
import { Act, Facts, Trouble, useAsked, useList } from './parts'

const nobody = <i>Exoverse</i>
const whose = (l: Taken) => (l.who ? l.name ? <a href={`/players/${l.who}`}>{l.name}</a> : 'Somebody who is gone' : nobody)

const Board = dynamic(() => import('./Board'), { ssr: false, loading: () => <figure className="board"><div className="viewer" aria-busy /></figure> })

/** Land with nothing on it, seen from where the pictures of homes are taken (scene/homes/little.ts). */
function Land({ of: { lot, home } }: { of: Taken }) {
  const all = (lot ?? home?.outline ?? []).map(([x, z]) => [x * 0.894 - z * 0.447, x * 0.17 + z * 0.341])
  if (!all.length) return null
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // 600 by 380, like those
  const high = Math.max((x1 - x0) * (380 / 600), y1 - y0) * 1.3, wide = (high * 600) / 380
  const deep = high * 0.035
  const at = (down: number) => all.map(([x, y]) => `${x.toFixed(1)},${(y + down).toFixed(1)}`).join(' ')
  return (
    <svg className="land" viewBox={`${(x0 + x1 - wide) / 2} ${(y0 + y1 + deep - high) / 2} ${wide} ${high}`} aria-hidden>
      <polygon className="edge" points={at(deep)} /><polygon points={at(0)} />
    </svg>
  )
}

/** A home as the Editor shows it in its list. It is drawn once it comes into view: fifty at once would keep the page busy. */
function Shot({ of: l }: { of: Taken }) {
  const box = useRef<HTMLSpanElement>(null)
  const [got, setGot] = useState<string | null>()
  const home = l.home?.id
  useEffect(() => {
    if (!home) return
    let on = true
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      eye.disconnect()
      void import('~/lib/homes').then((m) => m.pictureOf(home)).catch((e: unknown) => (console.error(e), null)).then((url) => on && setGot(url))
    }, { rootMargin: '300px' })
    eye.observe(box.current!)
    return () => { on = false; eye.disconnect() }
  }, [home])
  return <span ref={box} className="shot" data-waits={(!!home && got === undefined) || undefined}>{got ? <img src={got} alt="" /> : (!home || got === null) && <Land of={l} />}</span>
}

export function LotCards({ all, mine }: { all: Taken[]; /** All of them are of the player that it stands below. */ mine?: boolean }) {
  return (
    <ul className="lots">{all.map((l) => (
      <li key={l.id}>
        <a className="to" href={`/lots/${l.id}`} aria-label={called(l)}><Shot of={l} /></a>
        <h3><a href={`/lots/${l.id}`}>{called(l)}</a></h3>
        {l.town && <p>{l.town}</p>}
        <p>{!mine && <>{whose(l)}, </>}{day(l.since)}</p>
        <p>{l.home ? l.home.name : 'No home yet'}{l.home?.state && <> <State of={l.home.state} model /></>}</p>
      </li>
    ))}</ul>
  )
}

export function Lots() {
  const { all, more, busy, error, next } = useList<Taken>((have) => call('GET', `/api/lots?skip=${have.length}`), 'lots')
  return (
    <>
      <h1>Lots{all && <small className="count">{all.length}{more && '+'}</small>}</h1>
      <p className="lead">Every lot that is taken, the newest first, and the homes that Exoverse put somewhere itself.</p>
      <Trouble say={error} />
      {all && (all.length ? <LotCards all={all} /> : <p className="empty">Nobody lives anywhere yet.</p>)}
      {more && <button disabled={busy} onClick={next}>{PAGE} more</button>}
    </>
  )
}

export function Lot({ id }: { id: string }) {
  const { data: l, error, load } = useAsked<Taken>(`/api/lots/${id}`)
  const [why, setWhy] = useState('')
  const [done, setDone] = useState('')
  const then = (say: string) => () => { setDone(say); setWhy(''); void load() }
  const back = <p className="back"><a href="/lots">All lots</a></p>
  if (!l) return <>{back}<Trouble say={error} /></>
  return (
    <>
      {back}
      <h1>{called(l)}</h1>
      <Facts of={[
        ['Whose', whose(l)],
        ['Since', day(l.since)],
        ['Town', l.town ?? 'Not known'],
        ['Where', spot(l)],
        ['Size', l.square_feet ? land(l.square_feet) : l.who ? 'No lot on the map' : 'Nobody claimed it'],
        ['Lot', l.id],
      ]} />
      {l.home ? <Board key={l.home.id} home={l.home.id} /> : <figure className="shot"><Land of={l} /></figure>}
      {l.home ? <>
        <h2>{l.home.name}</h2>
        <Work by={author(l.home.made.credit, l.home.made.by)} of={l.home.made.credit} />
        {l.home.model && l.home.state && <p>It has a 3D model around it. <State of={l.home.state} /> <a href={`/models/${l.home.model}`}>Look at the model</a></p>}
        {l.who && <div className="deeds">
          <Act grave name="Take it off the street" path={`/api/homes/${l.home.id}/bar`} body={{ why: why.trim() }} then={then('A starter home stands there now')}>
            <p>A starter home stands there instead. This one goes into their Editor, and they can’t live in it until you allow it again.</p>
            <label>What to tell them, if anything<input value={why} maxLength={200} autoComplete="off" onChange={(e) => setWhy(e.target.value)} /></label>
          </Act>
        </div>}
      </> : <p className="empty">No home stands here yet.</p>}
      <p className="done" role="status">{done}</p>
      {!!l.barred?.length && <>
        <h2>Taken off the street</h2>
        {l.barred.map((b) => <div key={b.id} className="deeds"><p><b>{b.name}</b>{b.why && `: ${b.why}`}</p><Act name="Allow it again" path={`/api/homes/${b.id}/unbar`} then={then('They can live in it again')} /></div>)}
      </>}
    </>
  )
}
