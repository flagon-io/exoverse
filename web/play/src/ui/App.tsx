'use client'
import { usePathname } from 'next/navigation'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Controls } from '@/ui/pages/Controls'
import { live, useLine } from '@/state/live'
import { useLayouts } from '@/state/layouts'
import { Toasts } from './Toasts'
import { EMPTY, furnish } from '@/rules/home/layout'
import { connect } from '@/rules/home/devices'
import { useStored } from '@/engine/base/hooks'
import type { Mode, Stage } from './Stack'
import { type Coming, Dawn } from './Dawn'
import { resume } from '@/engine/base/start'
import { travel, travelling } from '@/game/portal'
import { HudView } from './Playing'
import { Options } from '@/ui/pages/Options'
import { playing, setHud, voyaging } from '@/state/game'
import { DEVICES } from '@/rules/home/plan'
import { signOut, useMe } from '@/state/me'
import { Asked } from '@/ui/pages/Household'
import { Offer } from './Offer'
import { Icon, Sticker } from './icons'
import { Logo } from './Logo'
import { Moving } from '@/ui/door/Moving'
import { usePurse } from '@/state/purse'
import { Social } from '@/ui/pages/Social'
import { Players } from '@/ui/pages/Players'
import { Vista } from './Vista'
import { Wardrobe } from '@/ui/pages/Wardrobe'
import { going } from '@/state/lots'
import { Window } from './Window'
import { Comics } from '@/ui/pages/Comics'
import { Explore } from '@/ui/pages/Explore'
import { Achievements } from '@/ui/pages/Achievements'
import { SHARED } from './menu'
import { openPanel, type Panel, panelOf, TABS } from './panels'
import { Shared } from './Shared'
import { Edition } from './Edition'

const Stack = lazy(() => import('./Stack').then((m) => ({ default: m.Stack })))
const Yours = lazy(() => import('@/ui/pages/settings/Yours').then((m) => ({ default: m.Yours })))
const Editor = lazy(() => import('@/ui/editor/Editor').then((m) => ({ default: m.Editor })))

connect(live)

export function App() {
  const [kept, setMode] = useStored<Mode>('house:mode', 'look', sessionStorage)
  const { panel, part } = panelOf(usePathname()) // what is open over the title, and which part of it
  const mode = kept === 'walk' && !panel ? kept : 'look' // a tab may still remember one that is gone
  const [trip, setTrip] = useState(0) // counts the jumps to another place: each starts the walk anew
  const [picked, setPicked] = useState<string | null>(null) // the device whose controls are open
  const page = panel && panel !== 'character' ? TABS[panel] : undefined
  const shut = () => openPanel(null)
  const [failed, setFailed] = useState(false)
  const [moving, setMoving] = useState(false)
  const [first, setFirst] = useState<string>() // the home that the Editor opens with
  const editing = panel === 'editor'
  const exploring = panel === 'explore'
  const [stage, setStage] = useState<Stage | null>(null)
  const store = useLayouts()
  const line = useLine()
  const { cash } = usePurse()
  const me = useMe()
  const [there, setThere] = useState(false) // whether one's own lot is to be seen yet
  const coming = useRef<Coming>({ share: 0, say: 'Opening the door' })
  const [leaving, setLeaving] = useState(false)
  const out = () => (setLeaving(true), void signOut().catch(() => setLeaving(false)))
  const veiled = mode === 'look' && !!me?.home && !there
  const [bare, setBare] = useState(!!me && !me.looks && mode === 'look') // the first time, before anything else
  const dressing = bare || panel === 'character'
  const dressed = () => (setBare(false), panel === 'character' && shut())
  const layout = store.all.find((l) => l.id === store.active)
  const items = useMemo(() => furnish(layout?.data ?? EMPTY), [layout?.data])
  const afoot = mode === 'walk'
  /** One curtain from the moment somebody wants in to the moment there is something to walk into: over whatever is drawn, half drawn or not there yet. */
  const unfold = () => {
    if (travelling()) return
    resume()
    travel({ kind: 'jar', name: 'Unfolding the world', under: true, go: () => {}, arrival: () => voyaging()?.arrival() ?? playing()?.arrival() ?? { share: 0, say: 'Opening the house', safe: false }, land: () => playing()?.land() })
  }
  const go = (to: Mode) => {
    if (to === 'walk') unfold()
    ;(document.activeElement as HTMLElement | null)?.blur()
    setHud({ over: null })
    setPicked(null)
    shut()
    setMode(to)
  }
  // whoever loads the page again in the middle of a game goes right on with it: one curtain from the first moment to the last, and no house that goes up as it does behind the menu
  useLayoutEffect(() => {
    if (panel) setMode('look') // whoever opens an address wants to see that, and not the game that this tab was in
    if (mode === 'walk' && !playing() && !voyaging()) unfold()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // whoever walks off is done with it
  useEffect(() => {
    if (!picked || !afoot) return
    const d = DEVICES.find((o) => o.id === picked)
    const t = setInterval(() => {
      const [game, h] = [playing(), playing()?.hood.home()]
      if (voyaging() || (game && h && d && Math.hypot(game.me().x - h.x - d.at[0], game.me().z - h.z - d.at[1]) > 22)) setPicked(null)
    }, 400)
    return () => clearInterval(t)
  }, [picked, afoot])

  const wardrobe = dressing && <Window name={me?.looks ? 'Your character' : 'Who are you?'} kind="you" onClose={me?.looks ? dressed : undefined}><Wardrobe onDone={dressed} /></Window>
  const own = panel === 'account' && <Window name="Your account" kind="account" onClose={shut}><Suspense><Yours part={part} /></Suspense></Window>
  // somebody new: first who they are, then where they live. There is nothing to walk around in yet
  if (me && !me.home)
    return (
      <main className="full">
        <Vista />
        {wardrobe || <Moving onYou={() => setBare(true)} onOut={out} />}
        {!wardrobe && <Asked />}
        {own}
      </main>
    )
  if (failed)
    return (
      <main className="full">
        <div className="title">
          <h1>Exoverse</h1>
          <p>This browser can’t draw in 3D, or its graphics are switched off. Turn on hardware acceleration in its settings, or try another browser.</p>
          <button className="primary" onClick={() => location.reload()}>Try again</button>
        </div>
      </main>
    )
  return (
    <>
      <main className={afoot ? 'full afoot' : mode === 'look' ? 'full' : undefined}>
        <Suspense>
          <Stack {...{ mode, items, trip }} veiled={veiled || (mode === 'look' && (moving || !!editing))} coming={coming} onThere={() => setThere(true)} onPick={setPicked} onStop={() => (picked ? setPicked(null) : setHud({ over: 'menu' }))} onTrip={() => setTrip((n) => n + 1)} onFail={() => setFailed(true)} exploring={exploring} onStage={setStage} />
        </Suspense>
        {mode === 'look' && me?.home && !exploring && <Dawn coming={coming} leaving={!veiled} />}
        {mode === 'look' && moving && <Moving onClose={() => setMoving(false)} />}
        {mode === 'look' && editing && !dressing && <Suspense><Editor first={first} onClose={() => (setFirst(undefined), shut())} /></Suspense>}
        {mode === 'look' && exploring && <Explore stage={stage} onClose={shut} onMove={me?.household?.mine === false ? undefined : (at) => (shut(), (going.to = at), setMoving(true))} />}
        {mode === 'look' && !moving && !editing && !exploring && (
          <div className="title">
            <Logo href="/site" />
            <p className="line">Get out of the house.<br />Experiment irresponsibly.</p>
            <button className="primary" autoFocus onClick={() => go('walk')}>Play</button>
            <button onClick={() => openPanel('explore')}><Icon of="map" />Explore</button>
            <button onClick={() => openPanel('editor')}><Icon of="build" />Editor</button>
            <hr />
            <Shared onOpen={(to) => openPanel((Object.keys(TABS) as Panel[]).find((p) => TABS[p] === to)!)} />
            <div className="pair">
              <button aria-haspopup="dialog" onClick={() => openPanel('account')}><Icon of="lock" />Account</button>
              <button disabled={leaving} onClick={out}><Icon of="door" />Sign out</button>
            </div>
            <Edition />
          </div>
        )}
        {mode === 'look' && !moving && !editing && !exploring && !wardrobe && !page && !own && panel !== 'players' && (
          <aside className="self" aria-label="You">
            <p><b>{me?.name}</b><span className="chip cash"><Sticker of="coin" size={28} color="#ffd16b" />${cash.toLocaleString('en-US')}</span></p>
          </aside>
        )}
        {mode === 'look' && wardrobe}
        {mode === 'look' && own}
        {mode === 'look' && panel === 'players' && !wardrobe && <Window name="Players" kind="players" onClose={shut}><Players whom={part ?? ''} /></Window>}
        {mode === 'look' && page && !editing && (
          <Window name={SHARED.find(([p]) => p === page)![1]} kind={page} onClose={shut}>
            {page === 'social' && <Social part={part} onPart={(p) => openPanel('social', p)} />}
            {page === 'feats' && <Achievements />}
            {page === 'comics' && <Comics />}
            {page === 'settings' && <Options part={part} onPart={(p) => openPanel('settings', p)} onMove={me?.household?.mine === false ? undefined : () => (shut(), setMoving(true))} />}
          </Window>
        )}
        {picked && <Controls key={picked} id={picked} onClose={() => setPicked(null)} />}
        {!wardrobe && !moving && !editing && !exploring && (afoot || mode === 'look') && <Asked afoot={afoot} />}
        {!wardrobe && !moving && !editing && !exploring && (afoot || mode === 'look') && <Offer afoot={afoot} onLook={(id) => (go('look'), setFirst(id), openPanel('editor'))} />}
        {line === 'lost' && <p className="note" role="status">No connection to the server. Trying again…</p>}
        <Toasts />
        {afoot && (
          <HudView onLeave={() => (go('look'), setMoving(!!going.to))} again={() => setTrip((n) => n + 1)} />
        )}
      </main>
    </>
  )
}
