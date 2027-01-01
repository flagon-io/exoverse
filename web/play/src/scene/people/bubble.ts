/** What people say, in balloons over their heads. */
import * as T from 'three'

const TALK = [
  'I had a whole plan for today. Then I went outside.',
  'Do my lines look wobbly to you?',
  'I walked past the edge of the map once. There was more map.',
  'Someone parked a monster truck on my begonias.',
  'My house has no inside. I checked.',
  'I keep going around this block. It feels meaningful.',
  'You ever notice nobody here has fingers?',
  'Is it me, or are the clouds hand-drawn?',
  'I blinked, and it was night.',
  'I only own the one shirt.',
  'They say there’s a rack in that basement that hums at night.',
  'Do not ask me where the portal goes.',
  'I’m late for something. I forget what.',
  'That mailbox had it coming.',
  'I’m told I am mostly triangles.',
  'My cousin went to Zermatt. Just like that. Green light, gone.',
  'The dog down there has a very full schedule.',
  'I found my own keys behind a house once. Best day of my life.',
  'I’m not lost. I’m walking around with confidence.',
  'Somebody left the ink running.',
  'If you see my car, a stranger is driving it.',
  'I live over there. Or in the one that looks like it.',
  'Nice day. Statistically.',
  'I’d wave, but it’s a whole procedure.',
]
const YELL = ['HEY!', 'WHOA!', 'I’m walking here!', 'Not again!', 'My shoes!', 'BRAKES!', 'Seriously?!']
const COLD = ['Snow. In this ink?', 'My eyeballs are cold. They’re very large.', 'I can see my own breath. Someone drew it.']
const WET = ['I’m going to smudge.', 'Rain is murder on a line drawing.', 'I should have been drawn with an umbrella.']

let last = ''
export function aLine(kind: 'talk' | 'yell', outside: string) {
  const all = kind === 'yell' ? YELL : outside === 'snow' && Math.random() < 0.5 ? COLD : outside === 'rain' && Math.random() < 0.5 ? WET : TALK
  let say = last
  while (say === last) say = all[Math.floor(Math.random() * all.length)]
  return (last = say)
}

/** How fine something is drawn that is always seen at about the same size: any finer, and the ink of its letters turns gray as it is made smaller. */
export const asSeen = () => 0.5 * Math.min(2, Math.max(1, devicePixelRatio || 1))

/** One balloon, to be put over whoever speaks. fine: how many dots to each of its own, less for one that grows with the distance. */
export function balloon(text: string, loud: boolean, paper: string, ink: string, fine = 1) {
  const font = `800 ${loud ? 64 : 42}px ${getComputedStyle(document.body).fontFamily}`
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!
  c.font = font
  const rows: string[] = []
  for (const word of text.split(' ')) {
    const longer = rows.length ? `${rows[rows.length - 1]} ${word}` : word
    if (rows.length && c.measureText(longer).width <= 430) rows[rows.length - 1] = longer
    else rows.push(word)
  }
  const line = loud ? 70 : 50
  const [w, h] = [Math.max(...rows.map((r) => c.measureText(r).width)) + 72, rows.length * line + 44]
  const [wide, high] = [w + 16, h + 62]
  canvas.width = Math.ceil(wide * fine)
  canvas.height = Math.ceil(high * fine)
  c.scale(fine, fine)
  c.translate(8, 8)
  c.beginPath()
  if (loud) {
    // all points, the way shouting is drawn
    const n = 26
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const k = i % 2 ? 0.86 : 1
      c.lineTo(w / 2 + (Math.cos(a) * w * k) / 2, h / 2 + (Math.sin(a) * h * k) / 2)
    }
    c.closePath()
  } else {
    c.roundRect(0, 0, w, h, 40)
  }
  c.lineWidth = 14
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.fillStyle = paper
  const tail = () => {
    c.beginPath()
    c.moveTo(w / 2 - 26, h - (loud ? 22 : 5))
    c.lineTo(w / 2 - 6, h + 44)
    c.lineTo(w / 2 + 22, h - (loud ? 22 : 5))
  }
  c.stroke()
  c.fill()
  tail()
  c.stroke()
  c.fill()
  c.fillStyle = ink
  c.font = font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.strokeStyle = ink
  c.lineWidth = 1.6
  rows.forEach((r, i) => { c.fillText(r, w / 2, 24 + line * (i + 0.5)); c.strokeText(r, w / 2, 24 + line * (i + 0.5)) })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.SpriteMaterial({ map, alphaTest: 0.4, transparent: false, fog: false })
  const o = new T.Sprite(material)
  o.center.set(0.5, 0)
  const size = [wide / 130, high / 130]
  return {
    o,
    /** Pops up, and is gone as quickly. */
    grow(k: number) {
      const s = k < 1 ? k * (2.2 - 1.2 * k) : 1
      o.scale.set(size[0] * s, size[1] * s, 1)
    },
    dispose() {
      o.removeFromParent()
      map.dispose()
      material.dispose()
    },
  }
}
export type Balloon = ReturnType<typeof balloon>

/** A name over a player's head, which stays readable from across the street. */
export function nameTag(text: string, paper: string, ink: string) {
  const font = `800 48px ${getComputedStyle(document.body).fontFamily}`
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!
  c.font = font
  const [wide, high, fine] = [Math.ceil(c.measureText(text).width) + 48, 76, asSeen()]
  canvas.width = Math.ceil(wide * fine)
  canvas.height = Math.ceil(high * fine)
  c.scale(fine, fine)
  c.beginPath()
  c.roundRect(5, 5, wide - 10, 66, 14)
  c.lineWidth = 10
  c.strokeStyle = ink
  c.fillStyle = paper
  c.stroke()
  c.fill()
  c.fillStyle = ink
  c.font = font
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 1.6
  c.fillText(text, wide / 2, 40)
  c.strokeText(text, wide / 2, 40)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.SpriteMaterial({ map, alphaTest: 0.4, transparent: false, fog: false })
  const o = new T.Sprite(material)
  o.center.set(0.5, 0)
  return {
    o,
    /** far: how many feet from the eyes. */
    fit(far: number) {
      const k = (Math.max(14, Math.min(far, 160)) * 0.056) / high
      o.scale.set(wide * k, high * k, 1)
      o.visible = far < 900
    },
    dispose() {
      o.removeFromParent()
      map.dispose()
      material.dispose()
    },
  }
}
