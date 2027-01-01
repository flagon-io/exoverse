import type { Metadata } from 'next'
import { Copy } from '@/ui/door/connect/Copy'
import { Question } from '@/ui/door/connect/Question'
import { Raising } from '@/ui/door/connect/Raising'
import { Paste, Steps } from '@/ui/door/connect/Steps'
import { MAY, NEVER, SAY, TROUBLE } from '@/ui/door/connect/words'
import { Logo } from '@/ui/Logo'
import '@/app/connect.css'

const ABOUT = 'Your AI builds your home in Exoverse while you play, and compares it with your photos.'
export const metadata: Metadata = { title: 'Let your AI build your house', description: ABOUT, openGraph: { title: 'Let your AI build your house', description: ABOUT, images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630 }] } }

/** Nobody knows while building where this will run: the server writes its own address over this one (internal/server/client.go). */
const ADDRESS = 'http://exoverse.invalid/mcp'

/** What a browser gets at the address that AIs use. Everybody may see it, and all of it is there without a script. */
export default function Page() {
  return (
    <main className="connect">
      <header>
        <div>
          <Logo href="/site" />
          <h2>Let your AI build your house</h2>
          <p>Connect the AI you already use and give it a few photos. It builds while you play, and the game asks when there is something new to walk around in.</p>
        </div>
        <Raising />
      </header>
      <section>
        <h2>Connect</h2>
        <p>Paste this into your AI. It connects itself, and you only sign in.</p>
        <Paste address={ADDRESS} />
        <p className="or">Or do it yourself. Whatever you use, it wants this address:</p>
        <Copy text={ADDRESS} what="the address" />
        <Steps address={ADDRESS} />
      </section>
      <section className="halves">
        <div>
          <h2>Sign in</h2>
          <p>Your browser opens this game. You sign in as always, and are asked once. There is no key to copy.</p>
          <dl>{MAY.map((m) => <div key={m.id}><dt>{m.name}</dt><dd>{m.text}.</dd></div>)}</dl>
          <p>No player yet? <a href="/signup?return_to=/mcp">Start a game</a>, and you come back here.</p>
        </div>
        <figure aria-label="What the game asks you">
          <div className="panel gate question" inert>
            <Question q={{ as: 'You', app: 'Your AI', from: 'its.example', to: { kind: 'site', host: 'its.example' }, may: MAY.map((m) => m.id) }}>
              <div className="answers"><span className="button primary">Allow</span><span className="button">Not now</span></div>
            </Question>
          </div>
        </figure>
      </section>
      <section>
        <h2>Say this</h2>
        <ul className="say">{SAY.map((s) => <li key={s}><Copy text={s} what="this" /></li>)}</ul>
      </section>
      <section className="halves">
        <div>
          <h2>What it can do</h2>
          <ul>{MAY.map((m) => <li key={m.id}>{m.text}. <span className="tools">{m.tools.map((t) => <code key={t}>{t}</code>)}</span></li>)}</ul>
        </div>
        <div>
          <h2>What it can never do</h2>
          <ul>{NEVER.map((n) => <li key={n}>{n}.</li>)}</ul>
        </div>
      </section>
      <section>
        <h2>When it doesn’t work</h2>
        <dl>{TROUBLE.map((t) => <div key={t.when}><dt>{t.when}</dt><dd>{t.then}</dd></div>)}</dl>
        <p>To end it, open <a href="/account/apps">Apps</a> under Account and disconnect it. It is out at once.</p>
        <p>You are an AI? <a href="/llms.txt">All of this as text</a>.</p>
      </section>
    </main>
  )
}
