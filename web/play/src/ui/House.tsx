'use client'
import { Edition } from './Edition'
import { Early } from './Early'
import dynamic from 'next/dynamic'
import { bringHome, Unfetched } from '@/state/home'
import { Logo } from './Logo'
import { HomeLoading } from './HomeLoading'
import { Postcard, usePostcard } from './Postcard'
import { Harbor } from './Vista'
import { SHARED } from './menu'

/** The title before anything of the game is there. It is in the page itself, and looks like the one that takes its place. */
function Opening() {
  const card = usePostcard()
  return (
    <main className="full opening">
      {/* whoever loads the page again in the middle of a game goes right on with it, behind a curtain */}
      <Early run={"try{var m=sessionStorage.getItem('house:mode');if(m&&m!='\"look\"')document.documentElement.dataset.within='';var i=localStorage.getItem('house:me');if(i?!JSON.parse(i).home:sessionStorage.getItem('house:new'))document.documentElement.dataset.homeless=''}catch(e){}"} />
      {/* somebody with a home sees the sky over it, and somebody without one New York: a script says which before anything is drawn */}
      <Harbor />
      <div className="dawn">{card ? <Postcard of={card} /> : <HomeLoading />}</div>
      <div className="title">
        <Logo href="/site" />
        <p className="line">Get out of the house.<br />Experiment irresponsibly.</p>
        {/* as many as there will be, in their places */}
        <span className="bone first" /><span className="bone" /><span className="bone" />
        <hr />
        {SHARED.map(([page]) => <span key={page} className="bone" />)}
        <div className="pair"><span className="bone" /><span className="bone" /></div>
        <Edition />
      </div>
    </main>
  )
}

/** In place of the game when the home could not be fetched. Nothing else is loaded by then, so another try is a new page. */
function Nowhere() {
  return (
    <main className="full">
      <Harbor />
      <div className="title door lost">
        <Logo />
        <div className="panel gate" role="alert">
          <h1>Your house didn’t arrive</h1>
          <p>It could not be fetched from the server. Nothing is lost: your house and your things are still there.</p>
          <button className="primary" autoFocus onClick={() => location.reload()}>Try again</button>
        </div>
      </div>
    </main>
  )
}

/** Only in the browser: all of it is drawn from what the browser remembers and can do. And only once it is known who plays. */
export const House = dynamic(() => import('@/state/me').then((m) => m.bringMe()).then(() => bringHome()).then(() => import('./App').then((m) => m.App), (e) => { if (e instanceof Unfetched) return Nowhere; throw e }), { ssr: false, loading: Opening })
