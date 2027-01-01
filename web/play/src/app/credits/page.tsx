import Link from 'next/link'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Metadata } from 'next'
import type { Work } from '@/rules/earth/modeled'

export const metadata: Metadata = { title: 'Credits' }

const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'] as const
type Row = { what: string; at: string; who?: string; under?: readonly [string, string?]; note?: string }
const LICENSES: Record<string, string> = Object.fromEntries([['CC0', 'publicdomain/zero/1.0'], ...['3.0', '4.0'].map((v) => [`CC BY ${v}`, `licenses/by/${v}`]), ...['2.0', '3.0', '4.0'].map((v) => [`CC BY-SA ${v}`, `licenses/by-sa/${v}`])].map(([k, v]) => [k, `https://creativecommons.org/${v}/`]))
const LANDMARKS = join(process.cwd(), '../../content/landmarks')
/** Whatever has a file there says itself who made it. */
const MODELS = readdirSync(LANDMARKS).filter((id) => existsSync(join(LANDMARKS, id, 'landmark.json'))).map((id): Row => {
  const { credit: c } = JSON.parse(readFileSync(join(LANDMARKS, id, 'landmark.json'), 'utf8')) as { credit: Work }
  if (!LICENSES[c.license]) throw new Error(`${id}: the credits page doesn't know ${c.license} yet`)
  return { what: c.what, at: c.at, who: c.by, under: [c.license, LICENSES[c.license]], note: `Changed: ${c.changed[0].toLowerCase()}${c.changed.slice(1)}` }
})
/** The photos that real buildings are drawn after. */
const BUILDINGS = join(process.cwd(), '../../content/buildings')
const PHOTOS = readdirSync(BUILDINGS).flatMap((state) => readdirSync(join(BUILDINGS, state)).flatMap((file): Row[] => {
  const { name, credit } = JSON.parse(readFileSync(join(BUILDINGS, state, file), 'utf8')) as { name: string; credit: { what: string; by: string; at: string; license: string }[] }
  return credit.map((c) => ({ what: c.what, at: c.at, who: c.by, under: [c.license, LICENSES[c.license]], note: `Our ${name} is drawn after it` }))
}))
/** Everything here that somebody else made. Whatever is added to the game is added here in the same piece of work. */
const ALL: [string, Row[]][] = [
  ['Models', MODELS],
  ['Buildings', PHOTOS],
  ['The world', [
    { what: 'OpenStreetMap', at: 'https://www.openstreetmap.org/copyright', who: '© OpenStreetMap contributors', under: ['ODbL', 'https://opendatacommons.org/licenses/odbl/'], note: 'Streets, houses, water, and New York behind the title' },
    { what: 'Overture Maps', at: 'https://docs.overturemaps.org/attribution/', who: '© OpenStreetMap contributors, Overture Maps Foundation', under: ['ODbL', 'https://opendatacommons.org/licenses/odbl/'], note: 'The same map with more houses: walls, fences, parks and the parts of great buildings' },
    { what: 'Overture Maps, places', at: 'https://docs.overturemaps.org/attribution/', who: 'Overture Maps Foundation, Meta, Microsoft and others named there', under: ['CDLA-Permissive 2.0', 'https://cdla.dev/permissive-2-0/'], note: 'Where there is a shop, and of what kind. Changed: only the place and the trade are used, never a name' },
    { what: 'Foursquare Open Source Places', at: 'https://opensource.foursquare.com/os-places/', who: 'Copyright 2024 Foursquare Labs, Inc. All rights reserved.', under: ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'], note: 'Some of those shops, by way of Overture Maps, changed in the same way' },
    { what: 'AllThePlaces', at: 'https://www.alltheplaces.xyz', under: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'], note: 'Some of those shops, by way of Overture Maps' },
    { what: 'Global ML Building Footprints', at: 'https://github.com/microsoft/GlobalMLBuildingFootprints', who: 'Microsoft', under: ['ODbL', 'https://opendatacommons.org/licenses/odbl/'], note: 'Houses seen from the air' },
    { what: 'Open Buildings', at: 'https://sites.research.google/open-buildings/', who: 'Google', under: BY, note: 'Houses seen from the air' },
    { what: 'Community Maps', at: 'https://communitymaps.arcgis.com', who: 'Esri and those who take part', under: BY, note: 'Some of the houses' },
    { what: 'OpenFreeMap', at: 'https://openfreemap.org', who: '© OpenMapTiles', note: 'The same map in tiles' },
    { what: 'Canopy Height Maps', at: 'https://registry.opendata.aws/dataforgood-fb-forests/', who: 'Meta and World Resources Institute', under: BY, note: 'Trees' },
    { what: '3D Elevation Program', at: 'https://www.usgs.gov/3d-elevation-program', who: 'U.S. Geological Survey', note: 'Hills in the United States, and from its laser scans how high its houses are and where they step back' },
    { what: 'The National Map', at: 'https://www.usgs.gov/programs/national-geospatial-program/national-map', who: 'U.S. Geological Survey, with pictures of the U.S. Department of Agriculture', note: 'The color of roofs in the United States. Only the color is kept, never a picture' },
    { what: 'Terrain Tiles', at: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md', who: 'Mapzen and the sources named there', note: 'Hills elsewhere' },
    { what: 'Open-Meteo', at: 'https://open-meteo.com', under: BY, note: 'Weather' },
    { what: 'CelesTrak', at: 'https://celestrak.org', note: 'Where the satellites are' },
    { what: 'ESA/Webb', at: 'https://esawebb.org/copyright/', who: 'ESA/Webb, NASA and CSA', under: BY, note: 'Pictures of deep space' },
  ]],
  ['Letters', [
    { what: 'Hanken Grotesk', at: 'https://github.com/marcologous/hanken-grotesk', who: 'The Hanken Grotesk Project Authors', under: ['OFL 1.1', 'https://openfontlicense.org'] },
    { what: 'Barlow', at: 'https://github.com/jpt/barlow', who: 'The Barlow Project Authors', under: ['OFL 1.1', 'https://openfontlicense.org'] },
  ]],
  ['Software', [
    { what: 'three.js', at: 'https://threejs.org', under: ['MIT'] },
    { what: 'React', at: 'https://react.dev', under: ['MIT'] },
    { what: 'Next.js', at: 'https://nextjs.org', under: ['MIT'] },
    { what: 'Zod', at: 'https://zod.dev', under: ['MIT'] },
    { what: 'meshoptimizer', at: 'https://meshoptimizer.org', under: ['MIT'], note: 'Cuts models down' },
    { what: 'Go', at: 'https://go.dev', under: ['BSD'], note: 'And the libraries named in go.mod, in the source' },
    { what: 'PostgreSQL', at: 'https://www.postgresql.org', under: ['PostgreSQL License'] },
  ]],
]

/** Everybody gets to see it, also who isn't signed in. */
export default function Page() {
  return (
    <main className="sheet credits">
      <Link href="/">Back</Link>
      <h1>Credits</h1>
      <p>Exoverse is © 2026 Flagon, Inc., and <a href="https://github.com/flagon-io/exoverse">open source</a> under the MIT License. This is what others made, and let us use.</p>
      {ALL.map(([title, rows]) => (
        <section key={title}>
          <h2>{title}</h2>
          <ul>
            {rows.map((r) => (
              <li key={r.at + r.what}>
                <a href={r.at}>{r.what}</a>{r.who && <> · {r.who}</>}{r.under && <> · {r.under[1] ? <a href={r.under[1]}>{r.under[0]}</a> : r.under[0]}</>}
                {r.note && <small>{r.note}</small>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
