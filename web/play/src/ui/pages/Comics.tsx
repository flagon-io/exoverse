'use client'
/**
 * The comics, issue by issue: the pages one has, and how to get the others. What is out, and what of it is one's own, the server says
 * (internal/comics); it never mentions anything else. Whatever the public site shows is there for everybody from the start.
 */
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Comic, Front, type Leaf, Script, type Sheet } from '@exoverse/comic'
import { onStepBack } from '@/state/game'
import { useServer } from '@/state/live'
import { load, save } from '@/engine/base/storage'
import { settled, useStory } from '@/state/story'

type Series = { id: string; name: string; universe?: string; /** Of another universe: the color of its paper, and of what is told. */ paper?: string; box?: string }
type Issue = { no: number; series: Series; id?: string; name?: string; cover?: Leaf; /** How to come by one that isn't known yet. */ say?: string; scenes?: { pages: number; have: boolean; free?: boolean; say?: string }[]; next?: string; more?: boolean }
const SEEN = 'house:comics'
/** Which scenes were opened, in this browser. */
const seen = () => load<Record<string, number[]>>(SEEN, localStorage) ?? {}
/** Whether one has come by some of it and not opened that yet. What everybody has from the start is no news. */
const fresh = (i: Issue) => !!i.id && !!i.scenes?.some((s, n) => s.have && !s.free && !seen()[i.id!]?.includes(n))
const pagesOf = (scenes: { pages: number }[]) => scenes.reduce((sum, s) => sum + s.pages, 0)
const look = ({ paper, box }: Series) => ({ ...(paper && { '--comic-paper': paper }), ...(box && { '--comic-box': box }) }) as CSSProperties
const pics = (id: string) => `/api/comics/${id}/`
const day = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

/** Stands on the way in for as long as there is something that one hasn't opened yet. */
export const NewComics = () => useShelf().data?.some(fresh) && <em className="new">New</em>
/** It is asked for again when one has done something, since that may have brought a few pages. */
export function useShelf() {
  const s = useStory()
  const { load, ...shelf } = useServer<Issue[]>('/api/comics')
  useEffect(() => void settled().then(load), [s, load])
  return shelf
}

export function Comics() {
  const { data: shelf, error } = useShelf()
  const [open, setOpen] = useState<string | null>(null)
  const last = useRef<string | null>(null)
  useEffect(() => (open ? onStepBack(() => (setOpen(null), true)) : undefined), [open])
  // back on the shelf, one stands in front of the issue that one has read
  useEffect(() => { if (open) last.current = open; else if (last.current) document.getElementById(`issue-${last.current}`)?.focus() }, [open])
  if (error && !shelf) return <p className="wrong" role="alert">{error}</p>
  if (!shelf) return null
  const reading = shelf.find((i) => i.id && i.id === open)
  if (reading) return <Reader key={reading.id} issue={reading} onBack={() => setOpen(null)} />
  return (
    <div className="issues">
      {[...new Map(shelf.map((i) => [i.series.id, i.series])).values()].map((of) => (
        <section key={of.id} aria-label={of.name} style={look(of)}>
          <h2>{of.name}</h2>
          <ul>{shelf.filter((i) => i.series.id === of.id).map((i) => <li key={i.no}><OnShelf issue={i} onOpen={setOpen} /></li>)}</ul>
        </section>
      ))}
    </div>
  )
}
function OnShelf({ issue: i, onOpen }: { issue: Issue; onOpen: (id: string) => void }) {
  if (!i.id || !i.scenes) return <><Front no={i.no} /><h3>Number {i.no}</h3><p>{i.say}</p></>
  const all = pagesOf(i.scenes)
  return (
    <>
      <button id={`issue-${i.id}`} aria-label={`Read ${i.name}`} onClick={() => onOpen(i.id!)}><Front no={i.no} name={i.name} leaf={i.cover} pics={pics(i.id)} />{fresh(i) && <em>New</em>}</button>
      <h3>{i.name}</h3>
      <p><b>{pagesOf(i.scenes.filter((s) => s.have))} of {all}</b> pages</p>
      {i.scenes.some((s) => !s.have) && <ul>{i.scenes.map((s, n) => { const from = pagesOf(i.scenes!.slice(0, n)) + 1; return !s.have && <li key={n}><b>{s.pages > 1 ? `Pages ${from} to ${from + s.pages - 1}` : `Page ${from}`}</b> {s.say}</li> })}</ul>}
      {(i.next || i.more) && <p>{i.next ? `Next pages: ${day(i.next)}` : 'The next pages are being drawn.'}</p>}
    </>
  )
}
function Reader({ issue, onBack }: { issue: Issue; onBack: () => void }) {
  const { data, error } = useServer<Leaf[][]>(`/api/comics/${issue.id}`)
  const own = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!data) return
    save(SEEN, { ...seen(), [issue.id!]: issue.scenes!.flatMap((s, n) => (s.have ? [n] : [])) }, localStorage)
    // Enter, or the same button of a controller, goes on reading
    own.current?.querySelector<HTMLElement>('[data-go]')?.focus({ preventScroll: true })
  }, [data, issue])
  const leaves = data?.flatMap((leaves, n): Sheet[] => (leaves.length ? leaves : [{ gap: issue.scenes![n]?.pages ?? 1, say: issue.scenes![n]?.say ?? '' }])) ?? []
  // whoever got a later part first has the cover all the same
  if (data && !data[0]?.length && issue.cover?.cover) leaves.unshift(issue.cover)
  return (
    <div className="reading" ref={own} style={look(issue.series)}>
      <button className="shelved" onClick={onBack}>← All comics</button>
      {error && !data && <p className="wrong" role="alert">{error}</p>}
      {data && <>
        <Comic pad={false} name={issue.name!} leaves={leaves} pics={pics(issue.id!)} end={<>
          <p className="ends">{issue.next || issue.more ? 'To be continued' : 'The end'}</p>
          {issue.next && <p>The next pages come out on {day(issue.next)}.</p>}
          {!issue.next && issue.more && <p>The next pages are being drawn.</p>}
          <button onClick={onBack}>All comics</button>
        </>} />
        <Script leaves={leaves} />
      </>}
    </div>
  )
}
