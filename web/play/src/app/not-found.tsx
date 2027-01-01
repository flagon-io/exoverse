import type { Metadata } from 'next'
import { Logo } from '@/ui/Logo'
import { Vista } from '@/ui/Vista'

export const metadata: Metadata = { title: 'Wrong door' }

/** An address that leads nowhere. The server sends this along with a 404 (internal/server/client.go). */
export default function NotFound() {
  return (
    <div className="app">
      <main className="full">
        <Vista />
        <div className="title door lost">
          <Logo href="/" />
          <div className="panel gate">
            <h1>Wrong door</h1>
            <p>There’s no page at this address. Your house, your things and your game are fine: they’re where you left them.</p>
            {/* a whole new page: whatever this one was, nothing of it should stay */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="button primary" href="/">Back to the game</a>
            <p className="aside"><a href="/site">To the website</a></p>
          </div>
        </div>
      </main>
    </div>
  )
}
