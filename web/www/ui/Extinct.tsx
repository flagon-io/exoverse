import type { File } from '@/lib/register'
import { BRIDGE, FLUIDS } from '@/lib/doors'
import { Slant } from './bits'
import Drawer from './Drawer'
import Skulk, { Found, Unless } from './Skulk'
import { Either, Says, Spoil } from './spoil'

const PAPER = 'repeating-linear-gradient(transparent 0 33px, rgb(70 90 150 / 0.16) 33px 35px), #f7efd9'
/** The stones that they ate, in the order of the bridge. What else there is to it is told in the game, and not here. */
const Stones = () => (
  <div className="relative border-t-4 border-ink bg-ink px-4 py-3 text-pale">
    <p className="loud text-center text-[clamp(17px,1.45*var(--vw),27px)] leading-tight text-gold">One stone made them red, yellow or blue. Two made the rest</p>
    <ul className="mt-2 grid grid-cols-6 border-3 border-ink shadow-[0_0_22px_4px_rgb(255_181_33/0.6)]">
      {BRIDGE.map((id) => { const c = FLUIDS[id]; return <li key={id} className="loud py-1 text-center text-[clamp(12px,1.05*var(--vw),20px)] text-ink" style={{ background: c[2] }}><svg viewBox="0 0 60 44" aria-hidden className="mx-auto h-[clamp(20px,1.9*var(--vw),36px)]"><path d="M6 30 14 11 32 4l17 9 6 17-12 10H16Z" fill={c[2]} stroke="#0d0a1c" strokeWidth="3.5" strokeLinejoin="round" /><path d="M14 11 27 20l22-7M27 20l-3 20" fill="none" stroke="#0d0a1c" strokeWidth="2" /><path d="M16 13 31 7l12 5-15 5Z" fill={c[3]} /></svg>{id === 'purple' ? 'Violet' : id}</li> })}
    </ul>
  </div>
)
/** Of the Skulks it only stands until somebody has seen all five of them. */
const Stamp = ({ id, children }: { id: string; children: React.ReactNode }) => id !== 'skulk' ? children : <><Unless>{children}</Unless><Found><p className="loud enter absolute top-[9%] left-[5%] -rotate-6 border-[6px] border-[#1c7a3a] bg-[#f7efd9] px-4 py-1 text-[clamp(24px,2.8*var(--vw),56px)] text-[#1c7a3a]">Around. Rather busy</p></Found></>
/** The drawer while it is shut. */
const Closed = () => <div className="drawer" aria-hidden><div className="face relative! inset-auto! mx-[-14px]"><span className="plate loud mx-auto">Not now</span></div></div>
/** The files of those whom the Registry believes to be gone. It has stamped every one of them, and somebody has been at them with a pen. */
export default function Extinct({ all }: { all: File[] }) {
  return (
    <section id="extinct" className="relative bg-ink pt-[calc(6*var(--vw))] pb-[calc(9*var(--vw))]">
      <Slant color="var(--color-ink)" flip />
      {/* a link to one of them brings the whole drawer into view, and Drawer.tsx opens it there */}
      {all.map((f) => <span key={f.id} id={f.id} aria-hidden className="absolute top-[calc(4*var(--vw))]" />)}
      <Either id="extinct" real={<Skulk n={1} className="right-[calc(9*var(--vw))] bottom-full z-20 w-[clamp(120px,13*var(--vw),240px)]" />} />
      <div className="pad flex flex-wrap items-end justify-between gap-x-16 gap-y-5">
        <div className="grid gap-5"><Says as="h2" id="extinct" safe="There is a drawer" real="Presumed extinct" className="h-huge text-gold" /><Spoil id="extinct" at="the end" about="what is in the drawer" /></div>
        <div className="max-w-[30em] pb-2 text-[1.08em]"><Either id="extinct" safe={<p>Somebody out there keeps a file on everybody, and there is one drawer that they would rather not talk about. It isn’t locked. It was never properly closed, either.</p>} real={<p>The Registry of Everybody keeps a drawer for them. <Unless>These four were here, and then they weren’t, and nobody can say where they went.</Unless><Found>Three of these were here, and then they weren’t. The fourth has been here all along.</Found> Proof that any of them is really extinct: <b className="text-goo">none.</b></p>} /></div>
      </div>
      <div className="pad mt-[clamp(28px,2.5*var(--vw),52px)]"><Either id="extinct" safe={<Closed />} real={<Drawer label={<>Presumed <br className="sm:hidden" />extinct</>} all={all.map((f, i) => ({ id: f.id, name: f.name, over: i === all.length - 1 && <Skulk n={2} className="right-[5%] max-sm:bottom-full sm:bottom-[calc(100%-var(--tab)-2px)] w-[clamp(70px,10*var(--vw),190px)]" />, sheet: (
        <article className="grid h-full text-ink lg:grid-cols-[1fr_1.2fr]" style={{ background: PAPER }}>
          <div className="relative flex min-w-0 flex-col border-ink max-lg:border-b-4 lg:border-r-4">
            <div className="relative grid min-h-[clamp(200px,52*var(--vw),330px)] flex-1 items-end overflow-hidden" style={{ background: f.tone }}>
              <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.15)' } as React.CSSProperties} />
              <img src={f.pic} alt={`${f.name}. ${f.facts.find(([w]) => w.startsWith('Why'))?.[1] ?? ''}`} loading="lazy" width={i ? 1800 : 2200} height={i ? 1100 : 1000} className="relative mx-auto w-[94%] self-end pt-10" />
              <Stamp id={f.id}><p aria-hidden className="loud absolute top-[7%] left-[5%] border-[5px] border-[#c8202c] px-3 py-1 text-[clamp(26px,2.9*var(--vw),58px)] text-[#c8202c] mix-blend-multiply outline-2 outline-offset-4 outline-[#c8202c]" style={{ rotate: `${f.tilt}deg` }}>Extinct</p></Stamp>
            </div>
            {f.id === 'ollum' && <Stones />}
          </div>
          <div className="grid content-start gap-[clamp(9px,0.75*var(--vw),16px)] p-[clamp(18px,1.9*var(--vw),40px)] text-[clamp(15px,1.12*var(--vw),20px)] leading-[1.42]">
            <h3 className="text-[clamp(40px,3.9*var(--vw),84px)]">{f.name}</h3>
            <p className="font-semibold"><span className="loud mr-2">On the form:</span><s className="decoration-[#2446b8] decoration-3">{f.cause}</s></p>
            <p className="-mt-1.5 font-hand text-[1.55em] leading-tight font-bold text-[#2446b8]" style={{ rotate: `${f.tilt / -5}deg` }}>{f.note}</p>
            <p className="border-l-8 border-goo bg-ink px-4 py-2.5 font-semibold text-pale"><span className="loud mr-2 text-goo">What we know:</span>{f.id === 'skulk' ? <><Unless>{f.truth}</Unless><Found>They are around, everywhere. They’re just not interested in hanging out.</Found></> : f.truth}</p>
            <p className="font-bold">{f.line}</p>
            {f.text.slice(0, 2).map((t, k) => <p key={k}>{t}</p>)}
            <blockquote className="w-fit border-3 border-ink bg-white px-4 py-1.5 font-semibold">{f.says === '…' ? '…' : `“${f.says}”`}</blockquote>
          </div>
        </article>
      ) }))} />} /></div>
    </section>
  )
}
