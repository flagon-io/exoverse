/** The places of the hunt, by themselves: a mountain, and three buildings that people come from far away to look at. */
import * as T from 'three'
import type { Mark } from '@/rules/earth/landmarks'
import { daylight, lightAt, frameAt } from '@/scene/light/daylight'
import { still } from '@/scene/earth/land'
import { startAlive } from '@/scene/earth/famous/alive'
import { castleIn } from '@/scene/earth/famous/castle-in'
import { archivesIn } from '@/scene/earth/famous/archives-in'
import { startColosseum, lit } from '@/scene/earth/famous/colosseum-live'
import { libraryIn } from '@/scene/earth/famous/library-in'
import { recordsIn } from '@/scene/earth/famous/records-in'
import { DEEP, HALL } from '@/rules/places/sites'
import { drawLandmark, drawPlain } from '@/scene/earth/landmarks'
import { meshOf, pen } from '@/engine/paint/solid'
import type { buildSky } from '@/scene/earth/sky'
import { dolly, lens, type Shot, type V } from './stage'

type Outside = (hour: number, ground: string, shade: number, cover?: number) => { scene: T.Scene; sky: ReturnType<typeof buildSky>; flat: T.Mesh }
type Look = { from: V; to: V; look: V; onto?: V; fov?: number; shade?: number; ground?: string; hour?: number; turn?: number; focus?: [number, number]; far?: boolean }
/** hour: by the sun, on a day in June. turn: which way the front of it looks, since the sun doesn't come from everywhere. */
const place = (outside: Outside, id: Mark, o: Look) => async (): Promise<Shot> => {
  const shade = o.shade ?? 420
  const [lat, lon, hour] = [40, -98, o.hour ?? 10]
  const light = () => lightAt(Date.UTC(2026, 5, 20, 0, 0) + (hour - lon / 15) * 3.6e6, lat, lon, frameAt(lat, lon, o.turn ?? 0))
  light()
  const { scene, sky } = outside(hour, o.ground ?? '#7f9a5a', shade, 0.35)
  const mesh = o.far ? drawPlain(id)! : (await drawLandmark(id)).mesh
  const both = meshOf(mesh, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), still(pen(0.8)))
  scene.add(...both)
  const camera = lens(o.fov ?? 40, 1, 90_000)
  return { scene, camera, dark: daylight().dark, reach: shade * 3, tick(t, s) { dolly(camera, t / 6, o.from, o.to, o.look, o.onto); camera.updateMatrixWorld(); sky.tick(camera.position, s) } }
}
/** The mountain, while all four have something to say. */
const speaking = (outside: Outside, o: Look) => async (): Promise<Shot> => {
  const shot = await place(outside, 'rushmore', o)()
  const live = startAlive((await drawLandmark('rushmore')).alive!, [shot.scene.children.find((c) => (c as T.Mesh).geometry?.getAttribute('grain')) as T.Mesh])
  return { ...shot, tick(t, s) { shot.tick(t, s); for (let i = 0; i < 4; i++) live.talk(i, 1); live.tick(s) } }
}
/** The same from the inside, where it is always the hour that it should be. */
const within = (outside: Outside, id: Mark, set: () => { stage: { built(): T.Object3D } }, o: Look) => async (): Promise<Shot> => {
  const shot = await place(outside, id, { ...o, hour: 20.6 })()
  shot.scene.add(set().stage.built())
  return { ...shot, dark: 0, reach: 260 }
}
/** The one that is dark inside because it is dark inside. torch: with the flashlight on. */
const pit = (outside: Outside, o: Look & { torch?: boolean }) => async (): Promise<Shot> => {
  const shot = await place(outside, 'colosseum', { shade: 230, ground: '#c9b98a', turn: 20, ...o })()
  const body = shot.scene.children.find((c) => (c as T.Mesh).geometry?.getAttribute('grain')) as T.Mesh
  const ink = shot.scene.children.find((c) => (c as T.LineSegments).isLineSegments) as T.LineSegments
  const { mesh } = await drawLandmark('colosseum')
  const root = new T.Group()
  shot.scene.remove(body, ink); shot.scene.add(root)
  const paints = { faces: body.material as T.MeshLambertMaterial, lines: ink.material as T.Material, shadow: new T.MeshDepthMaterial({ side: T.DoubleSide }) }
  const live = startColosseum(root, paints, { x: 0, z: 0, turn: 0 })
  root.add(...lit(mesh, paints, live.faces))
  live.tick(0, 0, 0, 0, true)
  // the lawn of the studio has no hole in it
  shot.scene.traverse((c) => { const m = c as T.Mesh; if (m.isMesh && m.geometry.type === 'PlaneGeometry' || m.geometry?.type === 'CircleGeometry') m.position.y = -40 })
  if (o.torch) { const l = new T.SpotLight('#fff3dc', 2.2, 150, 0.5, 0.12, 0); shot.camera.add(l, l.target); l.target.position.set(0, 0, -10); shot.scene.add(shot.camera) }
  return shot
}
const hall = () => ({ stage: { built: () => new T.Group().add(...recordsIn().parts.map((p) => p.built())) } })
export const caperShots = (outside: Outside): Record<string, { seconds: number; make: () => Promise<Shot> }> => ({
  'colosseum-arch': { seconds: 6, make: pit(outside, { from: [-300, 6, 440], to: [-320, 6, 410], look: [-340, 40, 280], hour: 11, fov: 62, shade: 420 }) },
  'colosseum-temple': { seconds: 6, make: pit(outside, { from: [-400, 12, -60], to: [-420, 12, -50], look: [-600, 36, 20], hour: 9, fov: 62, shade: 600, focus: [-600, 0] }) },
  'colosseum-around': { seconds: 6, make: pit(outside, { from: [-700, 300, 760], to: [-700, 300, 700], look: [-330, 0, 40], hour: 11, fov: 58, shade: 900 }) },
  'colosseum-street': { seconds: 6, make: pit(outside, { from: [60, 5.6, -350], to: [30, 5.6, -300], look: [0, 60, -200], hour: 15, fov: 62, shade: 330 }) },
  'colosseum-end': { seconds: 6, make: pit(outside, { from: [-420, 30, -90], to: [-400, 30, -60], look: [-120, 50, -40], hour: 15, fov: 58, shade: 420 }) },
  'colosseum-south': { seconds: 6, make: pit(outside, { from: [70, 5.6, 330], to: [30, 5.6, 300], look: [0, 30, 100], hour: 11, fov: 62, shade: 330 }) },
  'colosseum-above': { seconds: 6, make: pit(outside, { from: [180, 260, 420], to: [120, 240, 400], look: [0, 0, 0], hour: 11, fov: 50, shade: 420 }) },
  'colosseum-far': { seconds: 6, make: place(outside, 'colosseum', { from: [180, 260, 420], to: [120, 240, 400], look: [0, 0, 0], hour: 11, fov: 50, shade: 420, far: true }) },
  'colosseum-ring': { seconds: 6, make: pit(outside, { from: [40, 5.6, -238], to: [30, 5.6, -239], look: [-60, 9, -228], hour: 11, fov: 66 }) },
  'colosseum-view': { seconds: 6, make: pit(outside, { from: [150, 40.6, -95], to: [140, 40.6, -92], look: [-40, 8, 30], hour: 11, fov: 70 }) },
  'colosseum-deck': { seconds: 6, make: pit(outside, { from: [100, 5.8, 26], to: [80, 5.8, 20], look: [-60, 14, -20], hour: 11, fov: 70 }) },
  'colosseum-low': { seconds: 6, make: pit(outside, { from: [36, -16.4, 22], to: [26, -16.4, 22], look: [-60, -14, 23], hour: 11, fov: 70 }) },
  'colosseum-under': { seconds: 6, make: pit(outside, { from: [50, -16.4, 22], to: [54, -16.4, 22], look: [90, -14, 20], hour: 11, fov: 70, torch: true }) },
  'colosseum-gallery': { seconds: 6, make: pit(outside, { from: [19, -5.4, 56], to: [19, -5.4, 50], look: [16, -12, 0], hour: 11, fov: 70 }) },
  'colosseum-walk': { seconds: 6, make: pit(outside, { from: [-37, -5.4, 20], to: [-37, -5.4, 8], look: [6, -7, -30], hour: 13, fov: 70, shade: 200 }) },
  'colosseum-air': { seconds: 6, make: pit(outside, { from: [40, 230, 150], to: [-40, 210, 130], look: [-20, 0, 0], hour: 13, fov: 50, shade: 420 }) },
  'colosseum-tunnel': { seconds: 6, make: pit(outside, { from: [150, -16.4, 0], to: [180, -16.4, 0], look: [226, -18, 0], hour: 11, fov: 70, torch: true }) },
  'colosseum-store': { seconds: 6, make: pit(outside, { from: [-142, -16.4, 3], to: [-146, -16.4, 3], look: [-168, -19, -2], hour: 11, fov: 74, torch: true }) },
  rushmore: { seconds: 6, make: place(outside, 'rushmore', { from: [-150, 60, 560], to: [-90, 70, 470], look: [10, 190, 20], hour: 9, turn: 0 }) },
  'rushmore-terrace': { seconds: 6, make: place(outside, 'rushmore', { from: [0, 6, 690], to: [0, 6, 600], look: [6, 130, 0], hour: 9, fov: 50 }) },
  'rushmore-faces': { seconds: 6, make: place(outside, 'rushmore', { from: [-40, 190, 260], to: [40, 190, 240], look: [2, 215, 20], hour: 9, fov: 46, shade: 260 }) },
  'rushmore-far': { seconds: 6, make: place(outside, 'rushmore', { from: [-150, 60, 560], to: [-90, 70, 470], look: [10, 190, 20], hour: 9, far: true }) },
  'rushmore-talk': { seconds: 6, make: speaking(outside, { from: [-30, 190, 250], to: [10, 190, 230], look: [2, 210, 20], hour: 9, fov: 46, shade: 260 }) },
  'rushmore-side': { seconds: 6, make: place(outside, 'rushmore', { from: [-190, 40, 330], to: [-170, 50, 300], look: [0, 195, 20], hour: 9, fov: 46, shade: 260 }) },
  'rushmore-night': { seconds: 6, make: place(outside, 'rushmore', { from: [-40, 60, 430], to: [0, 60, 420], look: [8, 190, 20], hour: 21, fov: 50 }) },
  castle: { seconds: 6, make: place(outside, 'castle', { from: [-210, 9, 330], to: [-120, 9, 270], look: [-5, 52, 20], hour: 18.6, turn: 180, fov: 56 }) },
  'castle-air': { seconds: 6, make: place(outside, 'castle', { from: [230, 190, 330], to: [150, 180, 340], look: [-10, 30, 0], hour: 18, turn: 180, fov: 56 }) },
  'castle-door': { seconds: 6, make: place(outside, 'castle', { from: [14, 6, 128], to: [-4, 6, 116], look: [-8, 32, 40], hour: 18.6, turn: 180, fov: 70, shade: 200 }) },
  'castle-back': { seconds: 6, make: place(outside, 'castle', { from: [-160, 30, -280], to: [-120, 30, -260], look: [0, 40, 0], hour: 11, turn: 180, fov: 60 }) },
  'castle-night': { seconds: 6, make: place(outside, 'castle', { from: [110, 9, 250], to: [60, 9, 230], look: [-5, 56, 30], hour: 21.2, turn: 180, fov: 58 }) },
  'castle-hall': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [-50, 6.4, -6], to: [-44, 6.4, -8], look: [10, 9, -12], fov: 76 }) },
  'castle-corridor': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [58, DEEP + 5.8, -9], to: [50, DEEP + 5.8, -9], look: [10, DEEP + 5, -9], fov: 76 }) },
  'castle-closet': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [12, DEEP + 5.6, -2.4], to: [12.4, DEEP + 5.6, -2.2], look: [12, DEEP + 4.2, 6], fov: 84 }) },
  'castle-floor': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [-4, DEEP + 5.8, -9], to: [-10, DEEP + 5.8, -9], look: [-40, DEEP + 4, -12], fov: 78 }) },
  'castle-gate': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [-65, DEEP + 5.8, -8], to: [-70, DEEP + 5.8, -8], look: [-93, DEEP + 6, -8], fov: 76 }) },
  'castle-desk': { seconds: 6, make: within(outside, 'castle', castleIn, { from: [-79, DEEP + 5.8, 2], to: [-77, DEEP + 5.8, 3], look: [-74, DEEP + 3, 9], fov: 64 }) },
  archives: { seconds: 6, make: place(outside, 'archives', { from: [-150, 9, 300], to: [-96, 9, 262], look: [6, 56, 90], hour: 10, ground: '#8fae62' }) },
  rotunda: { seconds: 6, make: within(outside, 'archives', archivesIn, { from: [13, 27.6, 62], to: [5, 27.6, 48], look: [-2, 41, -8], fov: 72 }) },
  'archives-party': { seconds: 6, make: within(outside, 'archives', archivesIn, { from: [48, 27.4, 62], to: [54, 27.4, 60], look: [84, 29, 38], fov: 72 }) },
  'archives-lab': { seconds: 6, make: within(outside, 'archives', archivesIn, { from: [10, 6, 2], to: [6, 6, 1], look: [-6, 6, -24], fov: 78 }) },
  'archives-kitchen': { seconds: 6, make: within(outside, 'archives', archivesIn, { from: [60, 6, 25], to: [62, 6, 26], look: [70, 4, 46], fov: 78 }) },
  'archives-shop': { seconds: 6, make: within(outside, 'archives', archivesIn, { from: [-100, 6, 40], to: [-102, 6, 44], look: [-118, 5, 78], fov: 74 }) },
  independence: { seconds: 6, make: place(outside, 'independence', { from: [-76, 6, 134], to: [-64, 7, 126], look: [2, 62, -20], fov: 60 }) },
  library: { seconds: 6, make: place(outside, 'library', { from: [-120, 8, 300], to: [-100, 9, 290], look: [6, 70, 60], fov: 60 }) },
  'reading-room': { seconds: 6, make: within(outside, 'library', libraryIn, { from: [13, 6.6, 42], to: [9, 6.6, 36], look: [-3, 26, -30], fov: 78 }) },
  'hall-of-records': { seconds: 6, make: within(outside, 'rushmore', hall, { from: [HALL.x + 2, 6, -96], to: [HALL.x + 1, 6, -106], look: [HALL.x - 1, 9, -170], fov: 66 }) },
  vault: { seconds: 6, make: within(outside, 'rushmore', hall, { from: [HALL.x + 6, 6.4, -168], to: [HALL.x + 4, 6.4, -174], look: [HALL.x - 6, 22, -240], fov: 80 }) },
  'archives-night': { seconds: 6, make: place(outside, 'archives', { from: [70, 7, 250], to: [40, 7, 215], look: [0, 52, 110], hour: 20.6, ground: '#8fae62', fov: 52 }) },
})
