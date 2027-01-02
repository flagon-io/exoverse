'use client'
/**
 * The pages for coming in: /login, /signup, /password_reset and what letters lead to. All of each is in the page as the server sends it, so
 * it stands there whole before a single script has run, and nothing in it moves or turns into something else by itself. Behind them, in
 * app/(door)/layout.tsx, is some of the world, and nothing of anybody's home.
 */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { call } from '@/state/live'
import { BirthDate } from './BirthDate'
import { dateOf, MONTHS, monthOf } from './months'

type No = Error & { status?: number; field?: string }
type Fields = Record<string, string>

const never = () => () => {}
/** Whether the scripts are there. Until then no form can be sent: the browser would do it by itself, its own way. */
export const useAwake = () => useSyncExternalStore(never, () => true, () => false)
/** What a link has behind its #, which no browser sends along: the code of a letter or of an invitation. */
const behind = (what: string) => new URLSearchParams(location.hash.slice(1)).get(what)

/** On to the game, or to the page that somebody was sent here from: one of ours, whatever the address says. The server makes sure as well. An invitation that wasn't used here goes along, and the game asks about it. */
function enter(invite?: string | null) {
  const to = new URL(new URLSearchParams(location.search).get('return_to') ?? '/', location.origin)
  location.replace(invite ? `/#invite=${encodeURIComponent(invite)}` : to.origin === location.origin ? to.pathname + to.search : '/')
}

/** One line of a form, and what is the matter with it. */
export function Field({ label, hint, wrong, aside, ...input }: { label: string; hint?: string; wrong?: string; aside?: ReactNode } & ComponentProps<'input'>) {
  const id = useId()
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const secret = input.type === 'password'
  const says = wrong ?? (caps ? 'Caps Lock is on' : hint)
  return (
    <div className="line-in">
      <label htmlFor={id}>{label}</label>
      <span className="slot">
        <input {...input} id={id} type={secret && shown ? 'text' : input.type} aria-invalid={wrong ? true : undefined} aria-describedby={says ? `${id}-says` : undefined} autoCapitalize="none" spellCheck={false}
          {...(secret && { onKeyUp: (e) => setCaps(e.getModifierState('CapsLock')), onBlur: () => setCaps(false) })} />
        {secret && <button type="button" className="eye" aria-label="Show the password" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>}
      </span>
      {aside}
      {says && <small id={`${id}-says`} className={wrong ? 'wrong' : undefined}>{says}</small>}
    </div>
  )
}

/** The same rule as in internal/accounts: one word that anybody can type. */
export const USERNAME = { minLength: 2, maxLength: 24, pattern: '[A-Za-z0-9][A-Za-z0-9_\\-]*', autoCapitalize: 'none', spellCheck: false } as const

/** What is missing, in words of our own, in the same place as what the server says. */
const lacking = (i: HTMLInputElement) => {
  const v = i.validity
  if (i.name in BORN) return 'It takes a month, a day and a year'
  if (v.valueMissing) return { who: 'Your username or email goes here', name: 'What should everybody call you?', email: 'Your email goes here', password: 'A password goes here' }[i.name] ?? 'This one is needed'
  if (v.patternMismatch) return 'Letters, digits, - and _, and a letter or digit first'
  if (v.typeMismatch) return 'That is not an email address'
  if (v.tooShort) return `At least ${i.minLength} characters, and there are ${i.value.length}`
  return i.validationMessage
}

const BORN = { month: 1, day: 1, year: 1 }
/** Says which part of a date can't be. */
const noDate = (f: Fields) => Object.assign(new Error(!monthOf(f.month) ? 'A month is a name, or a number from 1 to 12' : f.year.length < 4 ? 'The year takes all four digits' : 'There is no such day'), { status: 422, field: !monthOf(f.month) ? 'month' : f.year.length < 4 ? 'year' : 'day' })
const inWords = (born: string) => { const [y, m, d] = born.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}` }

/**
 * Asks when somebody was born, by itself and without a word about which answer leads where. They read it once more before it is sent: nobody can
 * change it later. What the server says then is for whoever asked.
 */
export function Born({ onSay, why, children }: { onSay: (born: string) => Promise<unknown>; why: string; children?: ReactNode }) {
  const [typed, setTyped] = useState<Fields>({})
  const [born, setBorn] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (born) title.current?.focus() }, [born])
  if (born)
    return (
      <>
        {/* Enter goes on from here, but not the one that is still held from before: it is there to be read */}
        <h1 ref={title} tabIndex={-1} onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) e.currentTarget.parentElement?.querySelector('form')?.requestSubmit() }}>{inWords(born)}</h1>
        <p>Is that when you were born? You can’t change it later.</p>
        <Form go="That’s right" busy="One moment…" onSend={() => onSay(born)}>{(wrong) => wrong.born && <p role="alert" className="refused">{wrong.born}</p>}</Form>
        <p className="aside"><button type="button" onClick={() => setBorn('')}>Change it</button></p>
      </>
    )
  return (
    <>
      {children}
      <Form go="Go on" busy="One moment…" onSend={async (f) => { setTyped(f); const is = dateOf(f.month, f.day, f.year); if (!is) throw noDate(f); setBorn(is) }}>
        {(all) => <BirthDate was={typed} wrong={all.born ?? all.month ?? all.day ?? all.year} hint={why} />}
      </Form>
    </>
  )
}

/** For whoever has an account from before this was asked: nothing else goes before they have said it. */
export function AskBorn() {
  const [gone, setGone] = useState(false)
  if (gone)
    return (
      <>
        <h1>We can’t keep your account</h1>
        <p role="status">It is closed, and nothing you typed just now was kept.</p>
        <p className="aside"><a href="/login">Back to the door</a></p>
      </>
    )
  return (
    <Born why="We look at the date once, and don’t keep it." onSay={(born) => call<{ gone: boolean }>('POST', '/api/me/born', { born }).then((r) => (r.gone ? setGone(true) : location.reload()))}>
      <p>One question before you go on. We ask everybody, and only once.</p>
    </Born>
  )
}

function Form({ go, busy: wait, onSend, children }: { go: string; busy: string; onSend: (f: Fields) => Promise<unknown>; children: (wrong: Fields) => ReactNode }) {
  const own = useRef<HTMLFormElement>(null)
  const awake = useAwake()
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState<Fields>({})
  const [say, setSay] = useState('')
  /** Shows what is wrong, and puts the cursor where it can be put right. */
  const refuse = (all: Fields, about = '') => {
    setWrong(all)
    setSay(about)
    const first = own.current!.querySelector<HTMLInputElement>(Object.keys(all).map((n) => `[name="${n}"]`).join() || '[type=password], [data-secret]')
    first?.focus()
    if (about) first?.select()
  }
  return (
    <form ref={own} method="post" noValidate aria-busy={busy} onInput={(e) => { const { name } = e.target as HTMLInputElement; if (wrong[name]) setWrong(({ [name]: _, ...rest }) => rest) }}
      onSubmit={(e) => {
        e.preventDefault()
        if (busy) return
        const inputs = [...e.currentTarget.elements].filter((i): i is HTMLInputElement => i instanceof HTMLInputElement)
        const missing = Object.fromEntries(inputs.filter((i) => !i.validity.valid).map((i) => [i.name, lacking(i)]))
        if (Object.keys(missing).length) return refuse(missing)
        setSay('')
        setWrong({})
        setBusy(true)
        // whoever is in goes on to another page, and the button stays as it is until that is there
        onSend(Object.fromEntries(new FormData(e.currentTarget)) as Fields).catch((no: No) => {
          setBusy(false)
          const text = no.status ? no.message : 'The server can’t be reached. Check the connection, and try again'
          if (no.field) refuse({ [no.field]: text })
          else refuse({}, text)
        })
      }}>
      {say && <p role="alert" className="refused">{say}</p>}
      {children(wrong)}
      <button className="primary" disabled={!awake} aria-disabled={busy}>{busy ? wait : go}</button>
    </form>
  )
}

/** The two ways in, side by side: where one of them leads after that goes along to the other. */
function Ways() {
  const at = usePathname()
  const search = useSyncExternalStore(never, () => location.search + (behind('invite') ? location.hash : ''), () => '')
  return (
    <nav className="ways" aria-label="Your account">
      {[['/login', 'Sign in'], ['/signup', 'Create account']].map(([to, name]) => <Link key={to} href={to + search} replace aria-current={at === to ? 'page' : undefined}>{name}</Link>)}
    </nav>
  )
}
/** Loads the page anew: the one with the two ways in may ask other servers how they are (ui/door/Servers.tsx), and the others may not. */
const Aside = ({ to, children }: { to: string; children: ReactNode }) => <p className="aside"><a href={to}>{children}</a></p>

/** Something to read before one goes on, in the place of a form that did what it was for. */
function Read({ title, say, on = enter }: { title: string; say: string; on?: () => void }) {
  const top = useRef<HTMLHeadingElement>(null)
  useEffect(() => top.current?.focus(), [])
  return (
    <>
      <h1 ref={top} tabIndex={-1}>{title}</h1>
      <p>{say}.</p>
      <button type="button" className="primary" onClick={() => on()}>On to the game</button>
    </>
  )
}
/** What it says to whoever has just deleted their account: until when they can take it back, or that it is gone. */
const goodbye = (search: string) => {
  const until = new URLSearchParams(search).get('leaves')
  if (until === null) return ''
  return Number(until) ? `Your account is deleted, and goes for good on ${new Date(Number(until)).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}. Sign in before then, and everything stays.` : 'Your account is gone, with everything in it.'
}
/** Whoever comes in is told that they had deleted their account, if they had. */
type Came = { say?: string; /** Their password doesn't count any more, and a letter is on its way to choose another with. */ letter?: true } | undefined

export function SignIn() {
  const out = useSyncExternalStore(never, () => new URLSearchParams(location.search).has('out'), () => false)
  const bye = useSyncExternalStore(never, () => goodbye(location.search), () => '')
  const [back, setBack] = useState('')
  const [letter, setLetter] = useState(false)
  if (back) return <Read title="Welcome back" say={back} on={() => enter(behind('invite'))} />
  if (letter)
    return (
      <>
        <h1>Look at your mail</h1>
        <p role="status">Your password doesn’t count any more. We’ve sent a link to the address of your account, to choose another. It works for an hour. Nothing there? Look in the spam.</p>
        <p className="aside"><button type="button" onClick={() => setLetter(false)}>Back to sign in</button></p>
      </>
    )
  return (
    <>
      <Ways />
      {out && <p role="status">You were signed out everywhere. If you may come back, sign in again. If not, it says why.</p>}
      {bye && <p role="status">{bye}</p>}
      <Form go="Sign in" busy="Signing in…" onSend={(f) => call<Came>('POST', '/api/signin', { who: f.who, password: f.password }).then((r) => (r?.letter ? setLetter(true) : r?.say ? setBack(r.say) : enter(behind('invite'))))}>
        {(wrong) => <>
          <Field label="Username or email" type="text" name="who" required autoFocus autoComplete="username" wrong={wrong.who} />
          <Field label="Password" type="password" name="password" data-secret="" required autoComplete="current-password" wrong={wrong.password} aside={<Link className="forgot" href="/password_reset">Forgot password?</Link>} />
        </>}
      </Form>
    </>
  )
}

/** For whoever the settings name as the host of a world that is closed. The answer is the same for everybody, so it gives nobody away. */
function Host() {
  const [sent, setSent] = useState(false)
  return (
    <details className="awaited">
      <summary>I run this world</summary>
      {sent ? <p role="status">If that is the address in the settings, a letter is on its way. Open it to choose a password. It works for an hour.</p> : (
        <Form go="Send the letter" busy="Sending…" onSend={(f) => call('POST', '/api/signup/host', { name: f.name, email: f.email }).then(() => setSent(true))}>
          {(wrong) => <>
            <Field label="Username" hint="Everybody gets to see it" {...USERNAME} type="text" name="name" required autoComplete="username" wrong={wrong.name} />
            <Field label="Email" hint="The one in the server’s settings" type="email" name="email" required autoComplete="email" wrong={wrong.email} />
          </>}
        </Form>
      )}
    </details>
  )
}

/** Whose home an invitation leads into, if it is one of those: before anybody makes an account with it. */
function Whose() {
  const [says, setSays] = useState<{ home: string } | { wrong: string } | null>(null)
  useEffect(() => {
    const code = behind('invite')
    if (code) call<{ home: string }>('POST', '/api/invitation', { code }).then(setSays, (e: No) => setSays({ wrong: e.message }))
  }, [])
  if (!says) return null
  if ('wrong' in says) return <p role="alert" className="refused">{says.wrong}</p>
  if (!says.home) return null
  return <p className="told"><b>{says.home} asks you to move in.</b> You wake up in {says.home}’s home, share the house and see where it stands. The story and the money are your own. You play here already? Sign in, and you’re asked there.</p>
}

export function SignUp() {
  // the account is there, but the home it was meant for had filled up at that very moment
  const [late, setLate] = useState('')
  const [born, setBorn] = useState('')
  const [no, setNo] = useState('')
  if (no) return <><h1>We can’t make an account for you</h1><p role="status">Nothing you typed was kept.</p></>
  if (late) return <Read title="You’re in, but not in that home" say={late} />
  return (
    <>
      <Ways />
      {/* the server knows which of the two it is, and says so in the page */}
      <div className="uninvited">
        <h1>Sign-ups are closed</h1>
        <p>We’re still building. Somebody who already plays can send you an invitation.</p>
        <Host />
      </div>
      <Whose />
      {!born ? <Born why="We look at the date once, and don’t keep it." onSay={(at) => call('POST', '/api/signup/age', { born: at }).then(() => setBorn(at), (e: No) => { if (e.status !== 403) throw e; setNo(e.message) })} /> :
      <Form go="Create account" busy="Creating…" onSend={(f) => { const invite = behind('invite'); return call<{ say?: string } | undefined>('POST', '/api/signup', { name: f.name, email: f.email, password: f.password, born, ...(invite && { invite }) }).then((r) => { try { sessionStorage.setItem('house:new', '1') } catch { /* then the sky comes up for a moment */ } if (r?.say) setLate(r.say); else enter() }) }}>
        {(wrong) => <>
          <Field label="Username" hint="Everybody gets to see it" {...USERNAME} type="text" name="name" required autoFocus autoComplete="username" wrong={wrong.name} />
          <Field label="Email" hint="Only for letters about your account" type="email" name="email" required autoComplete="email" wrong={wrong.email} />
          <Field label="Password" hint="At least 10 characters. A few words in a row make a good one" type="password" name="password" data-secret="" required minLength={10} autoComplete="new-password" wrong={wrong.password} />
        </>}
      </Form>}
    </>
  )
}

export function Forgot() {
  const [sent, setSent] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (sent) title.current?.focus() }, [sent])
  if (sent)
    return (
      <>
        <h1 ref={title} tabIndex={-1}>Look at your mail</h1>
        <p>If there is an account with <b>{sent}</b>, a link is on its way. It works for an hour. Nothing there? Look in the spam.</p>
        <p className="aside"><button type="button" onClick={() => setSent('')}>Use another email</button></p>
        <Aside to="/login">Back to sign in</Aside>
      </>
    )
  return (
    <>
      <h1>Forgot your password?</h1>
      <p>We’ll send you a link to choose a new one.</p>
      <Form go="Send the link" busy="Sending…" onSend={(f) => call('POST', '/api/password/forgot', { email: f.email }).then(() => setSent(f.email))}>
        {(wrong) => <Field label="Email" type="email" name="email" required autoFocus autoComplete="email" wrong={wrong.email} />}
      </Form>
      <Aside to="/login">Back to sign in</Aside>
    </>
  )
}

export function Reset() {
  const [back, setBack] = useState('')
  if (back) return <Read title="Welcome back" say={back} />
  return (
    <>
      <h1>Choose a new password</h1>
      <Form go="Save and come in" busy="Saving…" onSend={(f) => call<Came>('POST', '/api/password/reset', { code: behind('code') ?? '', password: f.password }).then((r) => (r?.say ? setBack(r.say) : enter()))}>
        {(wrong) => <Field label="New password" hint="At least 10 characters. Every other browser is signed out" type="password" name="password" data-secret="" required autoFocus minLength={10} autoComplete="new-password" wrong={wrong.password} />}
      </Form>
      <Aside to="/password_reset">Send me another link</Aside>
    </>
  )
}

/** For whoever is in with a password that doesn't count any more: nothing else goes before they have chosen another. */
export function Renew() {
  return (
    <>
      <h1>Choose a new password</h1>
      <p>The one you came in with was good for this, and for nothing else.</p>
      <Form go="Save and go on" busy="Saving…" onSend={(f) => call('POST', '/api/me/password', { password: f.password }).then(() => location.reload())}>
        {(wrong) => <Field label="New password" hint="At least 10 characters. A few words in a row make a good one" type="password" name="password" data-secret="" required autoFocus minLength={10} autoComplete="new-password" wrong={wrong.password} />}
      </Form>
      <p className="aside"><button type="button" onClick={() => void call('POST', '/api/signout').then(() => location.assign('/login'))}>Sign out</button></p>
    </>
  )
}

export function Confirm() {
  const [came, setCame] = useState('')
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current) return
    asked.current = true
    // it works once, and what came of it stays on the page
    const code = behind('code') ?? ''
    history.replaceState(null, '', location.pathname)
    void call('POST', '/api/email/confirm', { code }).then(() => setCame('well'), (e: No) => setCame(e.message))
  }, [])
  return (
    <>
      <h1 role="status">{came === 'well' ? 'Your email is confirmed' : came ? 'That didn’t work' : 'Confirming your email…'}</h1>
      {came && came !== 'well' && <p>{came}</p>}
      <button type="button" className="primary" disabled={!came} onClick={() => location.replace('/')}>On to the game</button>
    </>
  )
}
