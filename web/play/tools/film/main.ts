import * as T from 'three'
import { logo } from '../../../www/art/logo'
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, WebMOutputFormat } from 'mediabunny'
import { gone } from './gone'
import { kin } from './kin'
import { GEAR, gear } from './gear'
import { ease, type Shot, studio } from './stage'
import { startGoo } from '@/scene/things/goo'
import { CAST, portrait, SHOTS } from './shots'
import { JOURNEY_STILLS, JOURNEYS } from './journeys'
import { PANELS as SCARF } from './scarf'
import { TABLE } from './table'
import { FOUR } from './four'
import { SHEET } from './handsheet'
import { FAIRWAY } from './fairway'
import { CAR } from './car'
import { AFTER } from './after'
import { DIRECTIONS } from './directions'
import { LAMPS } from './lamps'
import { WALK } from './walk'
import { LIT } from './lit'
import { HELLO } from './hello'
import { SIXTY_ONE } from './names'
import { SCENERY } from './scenery'
import { AGES } from './ages'
import { FIRST } from './first'
import { HERO } from './hero'
import { faults } from './sound'
import { QUICK } from './quick'
import { TILDA_ALONE } from './tilda'
import { NIM } from './nim'
import { press } from './print'

const FPS = 30
/** How many pixels of a comic share a thousand bits a second. Little moves in them, so it is a lot. */
const LIGHT = Number(new URLSearchParams(location.search).get('light') ?? 2400)
const PANELS = { ...SCARF, ...NIM, ...TABLE, ...FOUR, ...SHEET, ...FAIRWAY, ...AGES, ...QUICK, ...CAR, ...SCENERY, ...AFTER, ...LAMPS, ...DIRECTIONS, ...WALK, ...LIT, ...SIXTY_ONE, ...HELLO, ...FIRST, ...HERO, ...TILDA_ALONE }
/** Where the pictures are that were taken already: tools/film.ts knows. */
declare const FILM: string, COMICS: string
/** What the site shows: the places behind its title, those that move, and at what second each of them stands still. */
const REEL = ['street', 'harbor', 'plaza', 'umbra', 'saturn', 'draft', 'laststop']
const CLIPS = ['street', 'harbor', 'umbra', 'saturn', 'laststop', 'lostfound', 'layover', 'apollo', 'trappiste', 'earth', 'plaza', 'dunes', 'sugarfall', 'draft', 'downstairs', 'thursday']
const STILLS: Record<string, number> = { street: 3, harbor: 3, umbra: 4, saturn: 2.5, neptune: 3, jupiter: 3, earth: 3, laststop: 3.5, lostfound: 3, layover: 3, apollo: 3, trappiste: 3, tycho: 3, lab: 3, yard: 3, capitol: 3, chrysler: 3, home: 0.5, bungalow: 0.5, town: 0.5, narrow: 0.5, plaza: 3, dunes: 3, sugarfall: 3, draft: 3, downstairs: 3, thursday: 3,
  // a second and a third look at the places that have a page of their own
  'umbra-above': 3, 'umbra-moat': 3, 'umbra-wreck': 3, 'layover-hall': 3, 'layover-food': 3, 'plaza-court': 3, 'plaza-above': 3, 'draft-street': 3, 'draft-square': 3, 'sugarfall-street': 3, 'sugarfall-above': 3, 'dunes-market': 3, 'dunes-tea': 3, 'laststop-in': 3, 'laststop-edge': 3, 'lostfound-lake': 3, 'lostfound-wood': 3, 'downstairs-queue': 3, 'downstairs-wood': 3, 'thursday-table': 3, 'thursday-above': 3 }
const said = document.getElementById('said')!
const sheet = document.getElementById('sheet')!
const [wide, high] = (new URLSearchParams(location.search).get('size') ?? '1920x1080').split('x').map(Number)
const cam = studio(wide, high)
const made = new Map<string, ReturnType<(typeof SHOTS)[string]['make']>>()
const shot = (name: string) => { if (!made.has(name)) made.set(name, SHOTS[name].make()); return made.get(name)! }
/** Gives the browser a moment, also in a tab that nobody looks at. */
const breathe = () => new Promise<void>((go) => { const c = new MessageChannel(); c.port1.onmessage = () => go(); c.port2.postMessage(0) })
const send = (name: string, what: Blob | ArrayBuffer) => fetch(`/taken/${name}`, { method: 'POST', body: what }).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`) })

const picture = async (src: string) => { const i = Object.assign(new Image(), { src }); await i.decode(); return i }
const taken = (name: string) => picture(`${FILM}${name}.webp?${Date.now()}`)
/** One out of a comic. */
const drawn = (name: string) => picture(`${COMICS}${name}.avif?${Date.now()}`)
/** The narrowest of the game's letters are the loud ones. */
async function loud() {
  const all = [...new Set([...document.fonts].map((f) => `"${f.family.replaceAll('"', '')}"`))]
  const p = new OffscreenCanvas(1, 1).getContext('2d')!
  const width: [number, string][] = []
  for (const name of all) { await document.fonts.load(`italic 800 100px ${name}`); p.font = `italic 800 100px ${name}`; width.push([p.measureText('EXOVERSE').width, name]) }
  return width.sort((a, b) => a[0] - b[0])[0]?.[1] ?? 'sans-serif'
}
type Back = (p: CanvasRenderingContext2D) => Promise<void>
/** A picture that fills all of the card. up: how much of what is too high is cut off above, from 0 to 1. */
const place = (name: string, up = 0.5): Back => async (p) => void p.drawImage(await taken(name), 0, (630 - 675) * up, 1200, 675)
const dots = (p: CanvasRenderingContext2D, color: string, dot: string) => {
  p.fillStyle = color
  p.fillRect(0, 0, 1200, 630)
  p.fillStyle = dot
  for (let x = 8; x < 1200; x += 24) for (let y = 8; y < 630; y += 24) { p.beginPath(); p.arc(x, y, 3.2, 0, 7); p.fill() }
}
const CARDS: Record<string, { title?: string; back: Back }> = {
  card: { back: place('saturn') },
  'card-places': { title: 'There is\nmore of it', back: place('laststop', 0.2) },
  ...Object.fromEntries(Object.entries({ umbra: 'Umbra', layover: 'The Layover', dunes: 'Twin Dunes', thursday: 'Next\nThursday', laststop: 'The Last Stop', plaza: 'Zorbo Plaza', draft: 'The First\nDraft', sugarfall: 'Sugarfall', lostfound: 'The Lost\nand Found', downstairs: 'Downstairs' }).map(([id, title]) => [`card-${id}`, { title, back: place(id) }])),
  'card-doors': { title: 'The color\nis the rule', back: async (p) => {
    dots(p, '#1c1838', '#2b2652')
    for (const [tint, x, y] of [['#2f8dff', 610, -30], ['#ffb52e', 830, 190], ['#7bff4a', 730, 60]] as const) {
      const c = document.createElement('canvas')
      startGoo(c, tint)!.draw({ time: 20 + x, open: 0.36, hole: 0, sign: 0, done: 0, splash: 1 }, [900, 900])
      p.drawImage(c, x - 160, y - 120, 640, 640)
    }
  } },
  'card-cast': { title: 'Whom\nyou meet', back: async (p) => {
    dots(p, '#ffb52e', '#e9a01c')
    for (const [name, x, y, wide_] of [['kin-wader', 330, -10, 760], ['kin-moth', 700, 60, 700], ['kin-beetle', 400, 210, 640]] as const) { const i = await taken(name); p.drawImage(i, x, y, wide_, (wide_ * i.height) / i.width) }
    const t = await taken('who-tilda')
    p.drawImage(t, 760, 90, (720 * t.width) / t.height, 720)
  } },
  'card-lore': { title: 'Half\na scarf', back: async (p) => p.drawImage(await drawn('half-a-scarf/scarf-1'), 0, -90, 1404, 790) },
  'card-dolores': { title: 'Table\nfour', back: async (p) => { dots(p, '#2fb8a8', '#299e91'); const d = await taken('who-dolores'); p.drawImage(d, 560, -70, (840 * d.width) / d.height, 840) } },
  'card-hello': { title: 'Hello,\nnext door', back: async (p) => p.drawImage(await drawn('hello-next-door/hello-6f'), 0, -5, 1200, 635) },
  'card-quick': { title: 'A quick\nway home', back: async (p) => p.drawImage(await drawn('a-quick-way-home/quick-2d'), 0, -150, 1200, 923) },
  'card-story': { title: 'It begins\nwith the dishes', back: place('street') },
  'card-make': { title: 'Something missing?\nPut it there', back: place('harbor', 0.3) },
}

/** Has a scene live up to some moment, and draws it there. */
async function upTo(name: string, at: number) {
  const s = await shot(name)
  for (let t = 0; t < at; t += 0.1) s.tick(t, 0.1)
  cam.draw(s, at, 1 / FPS)
  cam.draw(s, at, 0)
}
/** A picture with nothing behind it: drawn on black and on white, and whatever is the same on both is really there. */
async function cutout(as: string, s: Shot, size: [number, number], show: boolean) {
  const own = studio(size[0], size[1])
  const on = (color: string) => {
    s.scene.background = new T.Color(color)
    own.draw(s, 0, 0)
    const c = new OffscreenCanvas(size[0], size[1])
    const p = c.getContext('2d', { willReadFrequently: true })!
    p.drawImage(own.canvas, 0, 0)
    return { c, p, d: p.getImageData(0, 0, size[0], size[1]) }
  }
  const [dark, pale] = [on('#000000'), on('#ffffff')]
  const [a, b] = [dark.d.data, pale.d.data]
  const [low, top] = [a.slice(0, 3), b.slice(0, 3)]
  for (let i = 0; i < a.length; i += 4) {
    const through = Math.max(0, Math.min(1, [0, 1, 2].reduce((sum, k) => sum + (b[i + k] - a[i + k]) / Math.max(1, top[k] - low[k]), 0) / 3))
    const solid = 1 - through
    for (let k = 0; k < 3; k++) a[i + k] = solid > 0.01 ? Math.min(255, Math.max(0, (a[i + k] - low[k] * through) / solid)) : 0
    a[i + 3] = solid * 255
  }
  dark.p.putImageData(dark.d, 0, 0)
  if (show) { const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1], title: as }); c.getContext('2d')!.drawImage(dark.c, 0, 0); sheet.append(c) }
  else await send(`${as}.webp`, await dark.c.convertToBlob({ type: 'image/webp', quality: 0.86 }))
  own.renderer.dispose()
  own.renderer.forceContextLoss()
  return as
}
const film = {
  shots: Object.keys(SHOTS),
  panelNames: Object.keys(PANELS),
  /** Several moments of some scenes, to look at. */
  async look(names: string[], at = [0, 3, 6]) {
    sheet.replaceChildren()
    for (const name of names) for (const t of at) {
      try { await upTo(name, t) } catch (e) { console.error(name, e); said.textContent = `${name}: ${(e as Error).message}`; break }
      const c = Object.assign(document.createElement('canvas'), { width: 960, height: Math.round((960 * high) / wide), title: `${name} ${t}` })
      c.getContext('2d')!.drawImage(cam.canvas, 0, 0, c.width, c.height)
      sheet.append(c)
      await breathe()
    }
    return 'looked'
  },
  async still(name: string, at: number, as = name, quality = 0.8, size = [wide, high]) {
    await upTo(name, at)
    const c = new OffscreenCanvas(size[0], size[1])
    const p = c.getContext('2d')!
    p.imageSmoothingQuality = 'high'
    p.drawImage(cam.canvas, 0, 0, size[0], size[1])
    await send(`${as}.webp`, await c.convertToBlob({ type: 'image/webp', quality }))
    return as
  },
  /** draw: puts one frame on the page. */
  async record(as: string, seconds: number, draw: (p: OffscreenCanvasRenderingContext2D, at: number, step: number) => void, size: [number, number], bitrate: number) {
    const c = new OffscreenCanvas(...size)
    const p = c.getContext('2d')!
    p.imageSmoothingQuality = 'high'
    const kinds = [['webm', new WebMOutputFormat(), 'av1', bitrate], ['mp4', new Mp4OutputFormat({ fastStart: 'in-memory' }), 'avc', bitrate * 1.6]] as const
    const outs = await Promise.all(kinds.map(async ([end, format, codec, bits]) => {
      const out = new Output({ format, target: new BufferTarget() })
      const source = new CanvasSource(c, { codec, bitrate: bits, keyFrameInterval: 60, latencyMode: 'quality' })
      out.addVideoTrack(source, { frameRate: FPS })
      await out.start()
      return { end, out, source }
    }))
    const many = Math.round(seconds * FPS)
    for (let i = 0; i < many; i++) {
      draw(p, i / FPS, 1 / FPS)
      for (const o of outs) await o.source.add(i / FPS, 1 / FPS)
      if (i % 15 === 0) said.textContent = `${as}: ${i} of ${many}`
    }
    for (const { end, out } of outs) { await out.finalize(); await send(`${as}.${end}`, (out.target as BufferTarget).buffer!) }
    said.textContent = `${as}: taken`
    return as
  },
  /** Somebody by themselves, with nothing behind them: who-<name>.webp. */
  portrait: (name: string, size: [number, number] = [900, 1200], show = false) => cutout(`who-${name}`, portrait(name, size[0], size[1]), size, show),
  /** Those who are presumed extinct, for the cast page: gone.ts. */
  gone: (id: string, size: [number, number] = id === 'skulk-peek' ? [900, 560] : id === 'ollum' ? [2200, 1000] : [1800, 1100], show = false) => cutout(`kin-${id}`, gone(id, size[0], size[1]), size, show),
  /** What one gets on the way, by itself: gear-<id>.webp, or all of them. */
  gear: async (ids: string[] = GEAR, show = false) => { for (const id of ids) await cutout(`gear-${id}`, gear(id, 1200, 760), [1200, 760], show); return ids },
  /** Five or six of one people, standing together, with nothing behind them: kin-<id>.webp. The ids are in rules/people/peoples.ts, and who stands there is in kin.ts. show: only here, on the page. */
  kin: (id: string, size: [number, number] = [1800, 1100], show = false) => cutout(`kin-${id}`, kin(id, size[0], size[1]), size, show),
  /** One place after the other, through a portal each time. It ends where it begins, so that it can go on forever. tint: what the portals are made of. */
  async reel(as: string, names: string[], each: number, size: [number, number], bitrate: number, tint = '#7bff4a') {
    const canvas = document.createElement('canvas')
    const tear = startGoo(canvas, tint)!
    const [shut, open] = [0.75, 0.7]
    const all = await Promise.all(names.map(shot))
    // the first pictures of a place are its worst: things have yet to fall into place
    for (const s of all) for (let t = 0; t < 1; t += 0.1) s.tick(0, 0.1)
    const whole = names.length * each
    return film.record(as, whole, (p, at, step) => {
      const n = Math.floor(at / each) % names.length
      const t = at - n * each
      // every one of them starts while the last portal is still opening
      cam.draw(all[n], t, step)
      p.drawImage(cam.canvas, 0, 0, size[0], size[1])
      const left = each - t
      const look = left < shut ? { open: 2.1 * (1 - left / shut) ** 1.7, hole: 0 } : t < open ? { open: 2.1, hole: Math.max(0.001, 1.5 * (t / open) ** 1.6) } : null
      if (!look) return
      tear.draw({ time: at, sign: 0, done: 0, splash: t < open ? t : shut - left, ...look }, size)
      p.drawImage(canvas, 0, 0, size[0], size[1])
    }, size, bitrate)
  },
  /** A place that goes on forever: its end runs over into its own beginning. */
  async clip(name: string, size: [number, number] = [1280, 720], bitrate = 8e5, as = name) {
    const s = await shot(name)
    const over = 0.6
    const whole = SHOTS[name].seconds
    for (let t = 0; t < 1; t += 0.1) s.tick(0, 0.1)
    const first: ImageBitmap[] = []
    for (let i = 0; i < over * FPS; i++) { cam.draw(s, i / FPS, 1 / FPS); first.push(await createImageBitmap(cam.canvas, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' })) }
    await film.record(as, whole - over, (p, at, step) => {
      cam.draw(s, at + over, step)
      p.drawImage(cam.canvas, 0, 0, size[0], size[1])
      const i = Math.round((at - (whole - over * 2)) * FPS)
      if (i < 0) return
      p.globalAlpha = (i + 1) / first.length
      if (first[i]) p.drawImage(first[i], 0, 0)
      p.globalAlpha = 1
    }, size, bitrate)
    for (const b of first) b.close()
    return as
  },
  /** What comes along when somebody sends a link to a friend: one for each page of the site, put together from the pictures that are there already. */
  async card(as: keyof typeof CARDS, show = false) {
    const { title, back } = CARDS[as]
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630, title: as })
    const p = c.getContext('2d')!
    p.imageSmoothingQuality = 'high'
    await back(p)
    const dark = p.createLinearGradient(0, 230, 0, 630)
    dark.addColorStop(0, 'rgb(13 10 28 / 0)')
    dark.addColorStop(1, 'rgb(13 10 28 / 0.88)')
    p.fillStyle = dark
    p.fillRect(0, 0, 1200, 630)
    const sign = await picture(`data:image/svg+xml,${encodeURIComponent(logo.replace('<svg ', '<svg width="1248" height="336" '))}`)
    if (!title) p.drawImage(sign, 40, 418, 670, 180)
    else {
      p.drawImage(sign, 52, 44, 297, 80)
      p.font = `italic 800 118px ${await loud()}`
      p.lineJoin = 'round'
      p.lineWidth = 22
      p.strokeStyle = '#0d0a1c'
      p.fillStyle = '#f3f1ff'
      title.toUpperCase().split('\n').reverse().forEach((line, i) => { p.strokeText(line, 60, 570 - i * 108); p.fillText(line, 60, 570 - i * 108) })
    }
    if (show) sheet.append(c)
    else await send(`${as}.jpg`, await new Promise<Blob>((go) => c.toBlob((b) => go(b!), 'image/jpeg', 0.86)))
    return as
  },
  /** The pictures of the comics, each in its own shape: see scarf.ts and table.ts. show: only here, on the page, at half its size. clips: false leaves out what moves. */
  /** Whether something is wrong with one of them that a picture must never have: see sound.ts. Draws nothing. */
  faults: (names = Object.keys(PANELS)) => names.flatMap((n) => { const s = PANELS[n].make(); return faults(s.scene, s.camera).map((f) => `${n}: ${f}`) }),
  async panels(names = Object.keys(PANELS), show = false, clips = true) {
    for (const name of names) {
      const { size: [w, h], seconds, at = 1, share = 0.5, before, make } = PANELS[name]
      const own = studio(Math.round(w * 1.5), Math.round(h * 1.5))
      await before?.()
      const s = make()
      s.scene.updateMatrixWorld(true)
      for (let t = 0; t < at; t += 1 / FPS) s.tick(t, 1 / FPS)
      own.draw(s, at, 0)
      for (const f of faults(s.scene, s.camera)) console.warn(`${name}: ${f}`)
      const print = press(own, s, [w, h], share)
      if (show) {
        const c = Object.assign(document.createElement('canvas'), { width: w / 2, height: h / 2, title: name })
        const p = c.getContext('2d')!
        p.imageSmoothingQuality = 'high'
        p.drawImage(print.frame(at, 0), 0, 0, c.width, c.height)
        sheet.append(c)
      } else {
        await send(`${name}.png`, await print.frame(at, 0).convertToBlob())
        const out = print.out()
        if (out) await send(`${name}-out.png`, await out.convertToBlob())
        // it goes over into its own beginning, so that nobody sees where that is
        const over = 0.5
        const small = [w, h].map((n) => Math.round(n / 3) * 2) as [number, number]
        const first: ImageBitmap[] = []
        if (seconds && clips) {
          const cam = studio(w, h)
          const print = press(cam, s, small, share)
          for (let i = 0; i < over * FPS; i++) first.push(await createImageBitmap(print.frame(i / FPS, 1 / FPS), { resizeWidth: small[0], resizeHeight: small[1], resizeQuality: 'high' }))
          await film.record(name, seconds, (q, t, step) => {
            q.drawImage(print.frame(t + over, step), 0, 0)
            const i = Math.round((t - (seconds - over)) * FPS)
            if (!first[i]) return
            q.globalAlpha = (i + 1) / first.length
            q.drawImage(first[i], 0, 0)
            q.globalAlpha = 1
          }, small, Math.round(small[0] * small[1] / LIGHT) * 1000)
          cam.renderer.dispose()
          cam.renderer.forceContextLoss()
        }
        for (const b of first) b.close()
      }
      s.scene.traverse((o) => { if ('geometry' in o) (o as T.Mesh).geometry.dispose() })
      own.renderer.dispose()
      own.renderer.forceContextLoss()
      said.textContent = `${name}: ${show ? 'seen' : 'taken'}`
      await breathe()
    }
    return names.length
  },
  /** Everything that the site shows, as it stands today. only: some of it. */
  async site(only?: string[]) {
    const wanted = (name: string) => !only || only.includes(name)
    if (wanted('reel')) for (const [as, size, bitrate] of [['reel', [1600, 900], 2.2e6], ['reel-small', [854, 480], 7e5]] as const) await film.reel(as, REEL, 4, [...size], bitrate)
    for (const [name, at] of Object.entries(STILLS)) if (wanted(name)) await film.still(name, at, name, 0.8, [1600, 900])
    for (const name of CLIPS) if (wanted(name)) await film.clip(name)
    for (const name of Object.keys(JOURNEYS)) if (wanted(name)) { await film.clip(name, [1600, 900], 1.8e6); await film.still(name, JOURNEY_STILLS[name], name, 0.8, [1600, 900]) }
    for (const name of Object.keys(CAST)) if (wanted(name)) await film.portrait(name)
    for (const as of Object.keys(CARDS) as (keyof typeof CARDS)[]) if (wanted(as)) await film.card(as)
    return 'taken'
  },
}
Object.assign(window, { film, ease, cast: Object.keys(CAST), cam, shot, upTo })
document.getElementById('shots')!.append(...film.shots.map((name) => { const a = Object.assign(document.createElement('a'), { href: '#', textContent: name }); a.onclick = (e) => { e.preventDefault(); void film.look([name]) }; return a }))
