/** A book taken from a shelf: carried under the arm, and open in front of whoever sits down with it. */
import * as T from 'three'
import { type Book, spread, spreads } from '@/rules/home/books'
import { feat } from '@/state/purse'
import type { startSound } from '@/engine/sound/sound'

const [W, H] = [1.62, 1.1] // feet, open
export function startReading(b: Book, sound: ReturnType<typeof startSound>) {
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = Math.round((1200 * H) / W)
  const c = canvas.getContext('2d')!
  const font = getComputedStyle(document.body).fontFamily
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const flat = (color: string) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
  const made: { dispose: () => void }[] = [map]
  const mesh = (g: T.BufferGeometry, m: T.Material, to: T.Object3D) => { const o = new T.Mesh(g, m); made.push(g, m); to.add(o); return o }
  const open = new T.Group()
  mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map }), open)
  mesh(new T.BoxGeometry(W + 0.09, H + 0.09, 0.04), flat(b.color), open).position.z = -0.035
  // the page that is on its way over, on a hinge in the middle
  const leaf = new T.Group()
  mesh(new T.PlaneGeometry(W / 2, H), flat('#efe5cd'), leaf).position.x = W / 4
  leaf.position.z = 0.01
  open.add(leaf)
  const shut = new T.Group()
  mesh(new T.BoxGeometry(W / 2, H, 0.16), flat(b.color), shut)
  mesh(new T.BoxGeometry(W / 2 - 0.03, H - 0.05, 0.12), flat('#efe5cd'), shut).position.x = 0.035
  shut.scale.setScalar(0.72)
  root.add(open, shut)
  let [at, turning] = [0, 0] // the spread, and how far a leaf still has to go: from the right when above 0, from the left below
  let read = false

  function draw() {
    const [w, h] = [canvas.width, canvas.height]
    c.fillStyle = '#f7efda'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#1d1b22'
    c.lineWidth = 7
    c.strokeRect(3, 3, w - 6, h - 6)
    c.fillStyle = '#e3d7ba'
    c.fillRect(w / 2 - 22, 6, 44, h - 12)
    c.fillRect(w / 2 - 2, 0, 4, h)
    c.fillStyle = '#1d1b22'
    c.fillRect(w / 2 - 2, 0, 4, h)
    spread(b, at).forEach((page, side) => {
      const x = side * (w / 2) + 62
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      c.fillStyle = b.color
      c.font = `700 24px ${font}`
      c.fillText(side ? b.by : b.title, x, 74)
      c.fillStyle = '#1d1b22'
      c.font = `500 37px ${font}`
      let [line, y] = ['', 160]
      for (const word of [...page.split(' '), '']) {
        if (word && c.measureText(`${line} ${word}`).width < w / 2 - 124) { line = line ? `${line} ${word}` : word; continue }
        c.fillText(line, x, y)
        y += 54
        line = word
      }
      c.font = `600 22px ${font}`
      c.fillStyle = '#8a7f69'
      if (page) c.fillText(`${at * 2 + side + 1}`, side ? w - 88 : x, h - 48)
    })
    map.needsUpdate = true
  }
  draw()
  return {
    book: b,
    root,
    /** by: 1 for the next page, -1 for the one before. Answers false after the last one. */
    turn(by: number): boolean {
      if (at + by < 0) return true
      if (at + by >= spreads(b)) {
        if (!read) feat('books', 1)
        read = true
        return false
      }
      at += by
      turning = by
      sound.step(true, false)
      draw()
      return true
    },
    last: () => at === spreads(b) - 1,
    /** Where one's eyes are, and whether one sits and reads. */
    tick(seconds: number, eyes: { x: number; y: number; z: number; yaw: number; pitch: number }, reading: boolean, /** The way the body faces, which may look elsewhere. */ body: number) {
      open.visible = reading
      shut.visible = !reading
      const way = reading ? eyes.yaw : body
      const [fx, fz] = [-Math.sin(way), -Math.cos(way)]
      if (reading) {
        const far = 1.32
        root.position.set(eyes.x + fx * Math.cos(eyes.pitch) * far, eyes.y + Math.sin(eyes.pitch) * far, eyes.z + fz * Math.cos(eyes.pitch) * far)
        root.rotation.set(eyes.pitch, eyes.yaw, 0)
      } else {
        root.position.set(eyes.x - fz * 0.8 + fx * 0.12, eyes.y - 3.05, eyes.z + fx * 0.8 + fz * 0.12)
        root.rotation.set(0, way + Math.PI / 2, 0.1)
      }
      const gone = Math.sign(turning) * Math.max(0, Math.abs(turning) - seconds * 2.8)
      turning = gone
      leaf.visible = !!gone
      leaf.rotation.y = (gone > 0 ? gone - 1 : gone) * Math.PI
    },
    dispose: () => { root.removeFromParent(); made.forEach((m) => m.dispose()) },
  }
}
