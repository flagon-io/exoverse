'use client'
import { useEffect, useState } from 'react'
import { Logo } from '@/ui/Logo'
import { Harbor } from '@/ui/Vista'

const draws = () => { try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl } catch { return false } }
/** What to say about it. A part that can't be fetched mostly means that there is a newer game, or no way to the server. */
function why(error: unknown): [title: string, words: string] {
  if (!draws()) return ['No picture', 'This browser can’t draw in 3D right now. Close some tabs, look whether graphics acceleration is on in its settings, or try another browser.']
  if (!navigator.onLine) return ['No connection', 'You’re offline. Come back in once the internet does.']
  if (/chunk|dynamically imported|module script|failed to fetch/i.test(String(error))) return ['Part of it is missing', 'Some of the game didn’t arrive. Loading it again usually fixes that.']
  return ['Well, that broke', 'Something in the game stopped working. That’s our fault and not yours. What you own is kept on the server.']
}

/** In place of the game when it falls over. The harbor is only a picture here: what broke may well be the drawing. */
export default function Broken({ error }: { error: unknown }) {
  // both are only known in a browser, and this is never drawn anywhere else first
  const [[title, words]] = useState(() => why(error))
  useEffect(() => console.error(error), [error])
  return (
    <div className="app">
      <main className="full">
        <Harbor />
        <div className="title door lost">
          <Logo />
          <div className="panel gate" role="alert">
            <h1>{title}</h1>
            <p>{words}</p>
            {/* a whole new page and not only another try: half of a world may still be in memory */}
            <button className="primary" onClick={() => location.reload()}>Load it again</button>
            {/* whoever broke it in the middle of a game would come back right to where it breaks */}
            <button onClick={() => { try { sessionStorage.removeItem('house:mode') } catch { /* then there is nothing in it */ } location.assign('/') }}>To the title</button>
            <details><summary>What it said</summary><code>{String(error).slice(0, 400)}</code></details>
          </div>
        </div>
      </main>
    </div>
  )
}
