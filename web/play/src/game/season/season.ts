/**
 * The season on the earth, while somebody plays: what the landmarks and lamps wear, the lights along one's own roof, what lies about for
 * whoever finds it, and what goes off in the sky. What a season is, is data: see rules/season/calendar.ts. It is nobody's to choose: the
 * date is the server's, and the hour that of the place one is at.
 */
import * as T from 'three'
import { A_DAY, FOUND_AT, PAYS, type Season, seasonAt, SEASONS, skyGoesOff } from '@/rules/season/calendar'
import { foundOf, giftAfter } from '@/rules/season/found'
import { serverNow } from '@/rules/base/clock'
import { HOME } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { support } from '@/rules/play/walk'
import { dayOf } from '@/rules/story/money'
import { BOUTIQUE } from '@/rules/things/boutiques'
import { lift, stands } from '@/scene/earth/land'
import type { Monuments } from '@/scene/earth/monuments'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { LAMP } from '@/scene/earth/sketch'
import { aheadHere, daylight } from '@/scene/light/daylight'
import { atPosts, hatFor, roofLights } from '@/scene/season/dress'
import { drawFind, type Lying } from '@/scene/season/finds'
import { buildFireworks } from '@/scene/season/fireworks'
import type { Sound } from '@/engine/sound/sound'
import { staged, wishes } from '@/engine/base/wishes'
import { pen } from '@/engine/paint/solid'
import { kerbs } from '@/game/kerbs'
import { me } from '@/state/me'
import { note } from '@/state/game'
import { clock, deed, story } from '@/state/story'

/** How many there are in a square of the world on one day, from how far on they are there, and from how close one gets at them. */
const [EACH, NEAR, REACH] = [3, 900, 5.5]
const [DRESSED, AGAIN] = [900, 260] // feet: how far off lamps wear something, and after how many it is worked out anew
const PRESENTS = ['Socks. It is always socks, and somebody will be so happy', 'A smaller present. It says "not yet"', 'A scarf, one sleeve and a note: "I ran out of time"', 'The batteries for something that comes separately', 'A candle that smells of a place you have never been to', 'Your own mug. How', 'A jigsaw puzzle with one piece too many', 'A voucher for a hug, valid until Tuesday']
const SEATS = ['Nobody saw that. Everybody heard it', 'It has been waiting for you since midnight', 'The street is very quiet now', 'A dog far away agrees', 'You could say it was the chair. There is no chair']
type Found = Lying & { id: string; at: Point; n: number }
type About = { x: number; y: number; z: number; afoot: boolean }

export function startSeason(scene: T.Object3D, hood: Neighborhood, monuments: Monuments, sound: Sound, home: T.Object3D) {
  let is: { season: Season; of: string } | null = null
  let [looked, time, wait] = [0, 0, 1]
  const lines = pen(0.8)
  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const works = buildFireworks(scene, (what, at) => {
    const far = Math.hypot(at.x - last[0], at.z - last[1])
    // light is there at once, and the bang takes its time
    if (what === 'rise') { if (far < 200) sound.toy('fuse') } else if (far < 3000) setTimeout(() => sound.toy(far < 500 ? 'burst' : 'faraway'), far / 1.1)
  })
  let last: Point = [0, 0]
  let lying: Found[] = []
  /** What has yet to be drawn. */
  let due: Pick<Found, 'id' | 'at' | 'n'>[] = []
  let lamps: { root: T.Group; at: Point; tiles: string } | null = null
  let roof: ReturnType<typeof roofLights> | null = null
  let day = 0
  const noLamps = () => { lamps?.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() }); lamps?.root.removeFromParent(); lamps = null }
  const clear = () => { for (const f of lying) f.dispose(); lying = []; due = [] }
  function change(next: typeof is) {
    is = next
    clear()
    noLamps()
    roof?.dispose()
    roof = null
    monuments.wear(is && ((id, points) => hatFor(is!.season.worn, id, points)))
    if (is?.season.lights) { roof = roofLights(HOME, is.season.lights, (color) => stands(new T.MeshBasicMaterial({ color }), { on: 'foot' })); home.add(roof.root) }
  }
  /** Beside a street that everybody has on their map, and so in the same place for everybody. */
  function spread(x: number, z: number) {
    if (!is) return
    const { spots } = foundOf(story(), is.of, clock())
    const done = spots.length >= A_DAY
    const want = done ? new Map<string, { at: Point; n: number }>() : kerbs(hood, x, z, dayOf(clock()), { each: EACH, near: NEAR, off: 7 }, (id) => spots.includes(id) || !FOUND_AT.test(id))
    lying = lying.filter((f) => want.has(f.id) || (f.dispose(), false))
    due = [...want].filter(([id]) => !lying.some((f) => f.id === id)).map(([id, { at, n }]) => ({ id, at, n }))
    lying.forEach(lay)
  }
  const lay = (f: Found) => f.root.position.set(f.at[0], lift(...f.at) + Math.max(0, support(f.at[0], f.at[1], 2)), f.at[1])
  /** One at a time, as drawing all of a street's takes longer than a picture has. */
  function come() {
    const next = due.shift()
    if (!next || !is) return
    const f: Found = { ...drawFind(is.season.find, next.n, is.season.lights?.[0] ?? '#ff7fa6'), ...next }
    scene.add(f.root)
    lying.push(f)
    lay(f)
  }
  function hang(x: number, z: number) {
    if (!is) return
    const tiles = hood.charts().map((c) => `${c.name} ${c.at}`).join()
    if (lamps && lamps.tiles === tiles && Math.hypot(lamps.at[0] - x, lamps.at[1] - z) < AGAIN) return
    noLamps()
    const posts = hood.charts().flatMap((c) => c.posts.map(([a, b]): Point => [a + c.at[0], b + c.at[1]])).filter(([a, b]) => Math.hypot(a - x, b - z) < DRESSED).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)).slice(0, 70)
    lamps = { root: posts.length ? atPosts(is.season.hung, posts, LAMP, faces, lines) : new T.Group(), at: [x, z], tiles }
    scene.add(lamps.root)
  }
  const nearest = () => (is && here.afoot ? lying.map((f) => ({ f, d: Math.hypot(f.at[0] - here.x, f.at[1] - here.z) })).filter(({ d }) => d < REACH).sort((a, b) => a.d - b.d)[0]?.f : undefined) ?? null
  let here: About = { x: 0, y: 0, z: 0, afoot: false }
  function take(f: Found) {
    if (!is) return
    const { season, of } = is
    const had = story().bought.length
    if (!deed({ do: 'find', season: season.id, spot: f.id })) return note('That is not yours to have today', 'season')
    const from = new T.Vector3(f.at[0], f.root.position.y + 2, f.at[1])
    lying = lying.filter((o) => o !== f)
    f.dispose()
    if (season.find === 'rocket') works.send(from, 230 + Math.random() * 110, 95 + Math.random() * 50)
    else if (season.find === 'present') { sound.toy('page'); works.burst(from.setY(from.y + 4), 7, undefined, 0.1) } else sound.toy('rude')
    const { all, spots } = foundOf(story(), of, clock())
    const next = giftAfter(season.id, all)
    const got = story().bought.length > had ? BOUTIQUE[story().bought.at(-1)!].name : null
    const quip = season.find === 'present' ? `${PRESENTS[f.n % PRESENTS.length]}. ` : season.find === 'cushion' ? `${SEATS[f.n % SEATS.length]}. ` : ''
    note(`${quip}$${PAYS}${got ? `, and to keep: ${got}` : next ? `. ${next.left} more, and there is something to keep` : ''}${spots.length >= A_DAY ? '. That was all of them for today' : ''}`, 'season')
  }
  /** Somewhere off, all around. */
  function show(x: number, z: number) {
    const [a, far] = [Math.random() * Math.PI * 2, 420 + Math.random() * 700]
    const from = new T.Vector3(x + Math.sin(a) * far, 0, z + Math.cos(a) * far)
    from.y = lift(from.x, from.z)
    works.send(from, 300 + far * 0.22 + Math.random() * 160, 120 + Math.random() * 110)
  }
  return {
    /** For looking at it: what lies about, and a rocket somewhere off. */
    lying: () => lying.map((f) => ({ id: f.id, at: f.at })),
    show: () => show(...last),
    tick(about: About, seconds: number, streets: boolean) {
      here = about
      last = [about.x, about.z]
      time += seconds
      if (time > looked) {
        looked = time + 2
        const asked = staged(me()?.dev).season
        const one = asked !== undefined ? SEASONS.find((s) => s.id === asked) : null
        const now = asked !== undefined ? one ? { season: one, of: `${one.id} staged` } : null : seasonAt(serverNow(), aheadHere())
        if (now?.of !== is?.of) change(now)
        if (day !== dayOf(clock())) day = dayOf(clock()), clear()
        if (is && streets && story().begun) spread(about.x, about.z), hang(about.x, about.z)
      } else come()
      for (const f of lying) f.tick(time, Math.hypot(f.at[0] - about.x, f.at[1] - about.z) < 7)
      roof?.tick(time, daylight().dark)
      if (is && about.y < 3000 && skyGoesOff(is.season, serverNow(), aheadHere()) && (wait -= seconds) < 0) wait = 0.25 + Math.random() * 0.9, show(about.x, about.z)
      if (works.busy || seconds) works.tick(seconds)
    },
    hint: () => { const f = nearest(); return f && is ? { say: is.season.one[0].toUpperCase() + is.season.one.slice(1), hint: is.season.hint } : null },
    key(code: string) { const f = code === 'KeyE' ? nearest() : null; if (f) take(f); return !!f },
    /** For the strip at the top, and only for whoever follows the quest of the season: what is close enough to go and have a look. */
    marks: () => (is && wishes().finds ? lying.filter((f) => Math.hypot(f.at[0] - here.x, f.at[1] - here.z) < 420).map((f) => ({ at: f.at, name: is!.season.one.replace(/^an? /, '').replace(/^./, (c) => c.toUpperCase()), color: is!.season.lights?.[0] ?? '#ff7fa6', least: 6 })) : []),
    shift([x, z]: readonly [number, number]) {
      for (const f of lying) f.at = [f.at[0] - x, f.at[1] - z], f.root.position.x -= x, f.root.position.z -= z
      if (lamps) lamps.root.position.x -= x, lamps.root.position.z -= z, lamps.at = [NaN, NaN], lamps.tiles = ''
      works.shift([x, z])
      due = []
      looked = 0
    },
    dispose() { change(null); works.dispose(); faces.dispose(); lines.dispose() },
  }
}
