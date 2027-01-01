'use client'
/**
 * Which server of the game one is on, and all the others: only on the way in, as each has accounts of its own. No other page than /login and /signup may ask other
 * hosts anything (internal/server/client.go), and a browser goes by what the page allowed that it loaded last. So every way to them from any other page is a plain link, and never Next's.
 */
import { usePathname } from 'next/navigation'
import { createPortal } from 'react-dom'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { addressOf, COMPANY, crowd, type Known, OFFICIAL, SITE } from '@/rules/base/servers'
import { type Answer, ask, forgetServer, knownServers, rememberServer } from '@/state/servers'
import { Window } from '@/ui/Window'
import { Field, useAwake } from './Doorway'

const WORDS: Record<Exclude<Answer['is'], 'there'>, [short: string, why: string]> = {
  barred: ['Can’t tell from here', 'It has no https, and this page does, so your browser doesn’t let us ask how it is. You can go there all the same.'],
  silent: ['No answer', 'If it never did answer, look at the address again: one without https needs http:// in front.'],
  busy: ['Busy', 'It is there, and has a lot to do. Try again in a moment.'],
}

/** What a server says about itself, asked for once. */
function useAnswer(at: string) {
  const [answer, setAnswer] = useState<Answer>()
  useEffect(() => {
    let here = true
    void ask(at).then((a) => { if (here) setAnswer(a) })
    return () => void (here = false)
  }, [at])
  return answer
}
const aboutOf = (a?: Answer) => (a?.is === 'there' ? a.about : undefined)
/** A light that says how it is: on, off, or still being asked. The words for it stand next to it. */
const Light = ({ of }: { of?: Answer }) => <i className="light" data-is={of?.is ?? 'asking'} aria-hidden />
const Mark = () => <em className="official">Official</em>
/** Who is there, for one line. */
const tells = (a?: Answer) => { const about = aboutOf(a); return about ? `${crowd(about)}${about.open ? '' : ', by invitation'}` : a ? WORDS[a.is as keyof typeof WORDS][0] : 'Asking…' }

/** One of them, and the way there. Going there is what has it remembered. */
function Server({ at, name = '', official, here, onRemove }: Partial<Known> & { at: string; official?: boolean; here?: boolean; onRemove?: () => void }) {
  const answer = useAnswer(at)
  const about = aboutOf(answer)
  const { host } = new URL(at)
  const called = about?.name || name || host
  const why = answer && !about && !official ? WORDS[answer.is as keyof typeof WORDS][1] : ''
  return (
    <li aria-current={here || undefined}>
      <Light of={answer} />
      <div>
        <b>{called}{official && <Mark />}</b>
        <small>{host}{about?.version && `, version ${about.version}`}</small>
      </div>
      <span className="crowd" role="status">{tells(answer)}</span>
      {here ? <span className="youhere">You’re here</span> : <a className={about ? 'button go' : 'button'} href={`${at}/`} rel="noreferrer" aria-label={`Join ${called}`} onClick={() => rememberServer({ at, name: called === host ? '' : called })}>{about ? 'Join' : 'Try it'}</a>}
      {(why || onRemove) && <p>{why} {onRemove && <button type="button" className="plain" aria-label={`Take ${called} off the list`} onClick={onRemove}>Take it off the list</button>}</p>}
    </li>
  )
}

/** The one that somebody is on, ours, and those that this browser has been to or was given. */
function List() {
  const at = location.origin
  const [known, setKnown] = useState(knownServers)
  const [wrong, setWrong] = useState<string>()
  const form = useRef<HTMLFormElement>(null)
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const read = addressOf(String(new FormData(e.currentTarget).get('at')))
    const no = 'wrong' in read ? read.wrong : read.at === at ? 'That is the one you are on' : known.some((k) => k.at === read.at) || read.at === OFFICIAL.at ? 'It is in the list already' : undefined
    setWrong(no)
    if (no || !('at' in read)) return form.current?.querySelector('input')?.focus()
    setKnown(rememberServer({ at: read.at, name: '' }))
    form.current?.reset()
  }
  return (
    <>
      <ul className="servers">
        <Server at={at} here official={at === OFFICIAL.at} />
        {at !== OFFICIAL.at && <Server {...OFFICIAL} official />}
        {known.filter((k) => k.at !== at && k.at !== OFFICIAL.at).map((k) => <Server key={k.at} {...k} onRemove={() => setKnown(forgetServer(k.at))} />)}
      </ul>
      <form ref={form} className="another" noValidate onSubmit={add} onInput={() => setWrong(undefined)}>
        <Field label="Another server" hint="Whoever runs it can tell you the address" type="text" name="at" inputMode="url" autoComplete="off" placeholder="play.example.com" wrong={wrong} />
        <button>Add</button>
      </form>
      <footer>
        <p><b>Each server is a world of its own,</b> with its own accounts and stories. A home can come along: export it in the Editor, and bring the file there.</p>
        <p>Whoever runs a server sees what happens on it, so use a password there that you have nowhere else. <a href={`${SITE}/docs/hosting`} target="_blank" rel="noreferrer">Run your own</a></p>
      </footer>
    </>
  )
}

/** What one agrees to on ours. Whoever runs another server has rules of their own, and says so there. */
export function Agree() {
  const awake = useAwake()
  if (!awake || location.origin !== OFFICIAL.at) return null
  return <p className="small">With an account you agree to the <a href={`${COMPANY}/terms`} target="_blank" rel="noreferrer">terms</a> and the <a href={`${SITE}/rules`} target="_blank" rel="noreferrer">house rules</a>. What we know about you, and who sees it, stands under <a href={`${COMPANY}/privacy#exoverse`} target="_blank" rel="noreferrer">privacy</a>.</p>
}

/** Which server somebody is about to sign in to: a plate of its own over the box with the two ways in, and all the others behind it. */
export function Where() {
  const awake = useAwake()
  const [open, setOpen] = useState(false)
  const plate = useRef<HTMLButtonElement>(null)
  const page = usePathname()
  if (page !== '/login' && page !== '/signup') return null
  return (
    <>
      <button ref={plate} type="button" className="dock" aria-haspopup="dialog" disabled={!awake} onClick={() => setOpen(true)}>{awake ? <Here /> : <><Light /><span><b>&nbsp;</b><small>&nbsp;</small></span></>}<em>Servers</em></button>
      {open && createPortal(<Window name="Where to?" kind="servers" onClose={() => { setOpen(false); plate.current?.focus() }}><List /></Window>, document.querySelector('main')!)}
    </>
  )
}
/** Until it has said its name it is known by its address. */
function Here() {
  const answer = useAnswer(location.origin)
  return <><Light of={answer} /><span><b>{aboutOf(answer)?.name || location.host}{location.origin === OFFICIAL.at && <Mark />}</b><small>{tells(answer)}</small></span></>
}
