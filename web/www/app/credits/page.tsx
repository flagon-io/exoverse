import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { More } from '@/ui/bits'

export const metadata = shared('/credits', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Credits', 'What others made, and let us use.')

const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'] as const
const OFL = ['OFL 1.1', 'https://openfontlicense.org'] as const
/** What is to be seen on this site and was made by somebody else. The game has a list of its own, with everything in it. */
const ALL: [what: string, at: string, who: string, under: readonly [string, string], note: string][] = [
  ['Statue Of Liberty Bronze Model', 'https://sketchfab.com/3d-models/statue-of-liberty-bronze-model-5b9aa58d51624f01b9009b52379bf18a', 'jerryfisher', BY, 'Cut down to 6,000 flat faces, in our colors, on a pedestal of our own'],
  ['Chrysler Building', 'https://sketchfab.com/3d-models/chrysler-building-26be9287b12d4234af009e4162135897', 'NanoRay', BY, 'A fifth wider, in our colors and with our ink'],
  ['OpenStreetMap', 'https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors', ['ODbL', 'https://opendatacommons.org/licenses/odbl/'], 'Streets, and the skyline of New York'],
  ['Hanken Grotesk', 'https://github.com/marcologous/hanken-grotesk', 'The Hanken Grotesk Project Authors', OFL, 'Letters'],
  ['Barlow', 'https://github.com/jpt/barlow', 'The Barlow Project Authors', OFL, 'Bigger letters'],
  ['Shantell Sans', 'https://github.com/arrowtype/shantell-sans', 'The Shantell Sans Project Authors', OFL, 'Letters in the comics'],
]
export default async function Credits() {
  const { play } = await settings()
  const link = 'underline underline-offset-4 hover:text-goo'
  return (
    <section className="pad min-h-svh pt-44 pb-[calc(9*var(--vw))]">
      <h1 className="h-huge">Credits</h1>
      <p className="mt-5 max-w-[34em] text-[1.1em] text-dim">What you see on this site that others made, and let us use.</p>
      <ul className="mt-12 grid max-w-[60em]">
        {ALL.map(([what, at, who, under, note]) => <li key={what} className="border-t-3 border-pale/15 py-5"><a className={`font-bold ${link}`} href={at}>{what}</a> · {who} · <a className={link} href={under[1]}>{under[0]}</a><small className="block text-dim">{note}</small></li>)}
      </ul>
      {play && <p className="mt-6"><More href={new URL('/credits', play).href}>Everything in the game</More></p>}
    </section>
  )
}
