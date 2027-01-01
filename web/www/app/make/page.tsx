import Link from 'next/link'
import type { ReactNode } from 'react'
import { shared } from '@/lib/share'
import { CONNECT, settings, SOURCE } from '@/lib/site'
import { More, Slant, Soon } from '@/ui/bits'
import Copy from '@/ui/Copy'
import Top from '@/ui/Top'

export const metadata = shared('/make', 'card-make', 'The Statue of Liberty in front of New York', 'Make', 'Bring your own house, add the capital of your country, send in a landmark, write a piece of the story, or change the game itself. It is open source.')

const DOCS = `${SOURCE}/blob/main`
const Code = ({ name, children }: { name: string; children: string }) => (
  <figure className="min-w-0 border-4 border-ink bg-ink"><figcaption className="border-b-4 border-ink bg-deep px-5 py-2 font-mono text-[14px] text-dim">{name}</figcaption><pre className="overflow-x-auto p-5 font-mono text-[clamp(12px,0.85*var(--vw),17px)] leading-relaxed text-pale">{children}</pre></figure>
)
const Way = ({ name, still, color, flip, side, children }: { name: string; still?: string; color: string; flip?: boolean; side: ReactNode; children: ReactNode }) => (
  <section className="relative pt-[calc(6*var(--vw))] pb-[calc(11*var(--vw))]" style={{ background: color }}>
    <Slant color={color} flip={flip} />
    <div className={`pad grid items-center gap-x-[calc(5*var(--vw))] gap-y-10 lg:grid-cols-2 ${flip ? 'lg:[&>*:first-child]:order-2' : ''}`}>
      <div className="grid gap-5"><h2 className="h-huge">{name}</h2>{children}</div>
      <div className="grid min-w-0 gap-4">{still && <div className="leant aspect-video bg-ink [--lean:44px]"><img src={`/film/${still}.webp`} alt="" loading="lazy" className="size-full object-cover" /></div>}{side}</div>
    </div>
  </section>
)
/** Word for word what the game says itself (`paste` in content/connect.json, which the image of this site doesn’t have): test/spoilers.test.mts compares the two. */
const PASTE = `Read ${CONNECT}/llms.txt and follow it.
Stop when I need to sign in.
Then ask me where my house is, and find out what is public about it: the lot, the size, plans, old listings, and how it looks from above and from the street. Use my browser if you can.
Find photos of the front yourself, close enough to see the trim, the stone and the porch, and build a first version without asking me more. Then show me what you found and what you guessed, and I tell you what looks wrong.`
const CAPITAL = `{
  "region": "US-CO",
  "name": "Colorado",
  "city": "Denver",
  "at": [39.73924, -104.98487],
  "building": { "name": "Colorado State Capitol",
    "wide": 383, "deep": 315, "turn": 90,
    "style": "dome", "dome": "#d9a93a" },
  "lines": ["The step out front is exactly one mile up.
    They measured three times, and got three steps."],
  "by": "Your name"
}`
const LANDMARK = `# landmark.json says who made it, under which license,
# and what our tool does with it
node tools/landmark.ts liberty ~/Downloads/statue.glb`
const LORE = `---
name: Teapot of Lee
line: Two neighbors on the planet Lee share one teapot.
state: rumor
ties:
  place/lee: It stands on the fence between them.
  people/bones: (friend) They bring the milk.
---

They fell out four hundred years ago, over a hedge,
and haven't spoken since. Whoever finds the pot empty
fills it, and puts it back on the fence.`
const CODE = `git clone ${SOURCE}
make setup
make dev`
export default async function Make() {
  const { play, open } = await settings()
  return (
    <>
      <Top film="harbor" title="Something missing? Put it there"><p>The game is open source, and most of what is in it is a file that needs no code. Yours can be the next one.</p></Top>

      <Way name="Your home" color="#12101f" still="home" side={<ul className="grid grid-cols-3 gap-3">{['bungalow', 'town', 'narrow'].map((id) => <li key={id} className="leant aspect-video bg-ink [--lean:16px]"><img src={`/film/${id}.webp`} alt="" loading="lazy" className="size-full object-cover" /></li>)}</ul>}>
        <p className="text-[1.1em]">Every home is one file in an open format: walls, floors, doors, furniture. Draw it in the game, write it by hand, or let your own AI build it.</p>
        <ul className="grid list-disc gap-2 pl-5 text-dim marker:text-goo"><li>Upload it in the game, and see it standing on your lot before you say yes. If it doesn’t fit, the game says by how much.</li><li>It is yours. Only you see the file, and nothing in it says where you live.</li><li>It stands in the United States, for now. We are working on everywhere else.</li><li>A house, a cabin, a castle. Not an apartment, sorry: there has to be something underneath.</li></ul>
        <p className="mt-2 flex flex-wrap gap-x-9 gap-y-3"><More href="/docs/home-file">The format</More>{play && open && <More href={new URL('/signup', play).href}>Bring yours</More>}</p>
      </Way>

      <div id="ai"><Way name="Your AI can build it" color="#241a3e" flip side={<><Copy text={PASTE} wrap /><p className="text-dim">Paste this into Claude, ChatGPT, Codex, Cursor or whatever you use. It connects itself, and you only sign in.</p>{!open && <Soon>Once the game is open</Soon>}</>}>
        <p className="text-[1.1em]">It looks up what is public about your house: the records, the lot, old listings, and how it looks from above and from the street. From that it builds a first version while you play. Then you say what looks wrong, best with a photo.</p>
        <ul className="grid list-disc gap-2 pl-5 text-dim marker:text-goo"><li>Walls, floors, doors, paint and the yard cost nothing. Furniture it buys with money you made in the game, and only if you allow that.</li><li>It works on a draft. The game asks before your house changes, and the old one is kept.</li><li>We never tell it where you live. If you do, that stays between you and your AI.</li><li>It builds, and nothing else. Playing is up to you.</li></ul>
        <p className="mt-2 flex flex-wrap gap-x-9 gap-y-3"><More href="/docs/connect-an-ai">How it works</More><More href="/docs/connect-an-ai#connect-it-yourself">Connect it yourself</More></p>
      </Way></div>

      <Way name="Your capital" color="#1c1838" side={<Code name="content/capitals/us-co.json">{CAPITAL}</Code>}>
        <p className="text-[1.1em]">Every state and nearly every country has its capital in the game, and every capital is one short file: the building, the city, and what the clerk at the counter says.</p>
        <p className="text-dim">Improve the one where you live. Facts have to be true, and the words your own and kind to the people there.</p>
        <p className="mt-2"><More href={`${DOCS}/content/README.md#add-or-improve-a-capital`}>How to write one</More></p>
      </Way>

      <Way name="A landmark" color="#0d0a1c" flip still="chrysler" side={<Code name="web/play">{LANDMARK}</Code>}>
        <p className="text-[1.1em]">Have you built a model of something famous? If it is under CC BY or freer, it can stand where the real one does. Our tool cuts it down to flat faces, gives it our colors, and leaves the ink to the game.</p>
        <p className="text-dim">Your name goes into the credits, in the game and here. Scans taken from somebody’s map service stay out, whatever license they claim.</p>
        <p className="mt-2"><More href={`${DOCS}/content/README.md#add-a-model-of-a-landmark`}>How to send one in</More></p>
      </Way>

      <div id="lore"><Way name="A piece of the story" color="#241a3e" side={<Code name="content/lore/thing/teapot.md">{LORE}</Code>}>
        <p className="text-[1.1em]">Every place and every old story in the game is one short file in plain words. It shows up in <Link href="/lore" className="font-semibold underline underline-offset-4 hover:text-goo">the lore</Link>, and in the Field Guide of whoever finds it.</p>
        <ul className="grid list-disc gap-2 pl-5 text-dim marker:text-goo"><li>Names turn into links by themselves. Say whom it has to do with, and why.</li><li>Not sure? Mark it as a rumor. Two people rarely agree about anything.</li><li>One command checks all of it, says what contradicts what, and lists who still needs a friend.</li><li>Your own ideas only. Nobody from somebody else’s universe.</li></ul>
        <p className="mt-2 flex flex-wrap gap-x-9 gap-y-3"><More href={`${DOCS}/content/lore/README.md`}>How to write one</More><More href="/lore">Read the story</More></p>
      </Way></div>

      <Way name="The game itself" color="#12101f" flip side={<Code name="terminal">{CODE}</Code>}>
        <p className="text-[1.1em]">A server in Go, a client in TypeScript and three.js, and one command that starts all of it. The MIT License means that you can run your own, for your own friends, with your own rules.</p>
        <p className="text-dim">What comes next is written down, and so is what we know to be rough. There is plenty of both.</p>
        <p className="mt-2 flex flex-wrap gap-x-9 gap-y-3"><More href={SOURCE}>Source on GitHub</More><More href="/docs">Docs</More><More href="/host">Run your own server</More><More href={`${DOCS}/ROADMAP.md`}>What comes next</More></p>
      </Way>
    </>
  )
}
