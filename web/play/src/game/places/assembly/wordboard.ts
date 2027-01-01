/** The sentence with three gaps, on an easel. It stands in Antarctica, and again on Fallow. Its front is at +z. */
import * as T from 'three'
import { against, type Board, type No, type Pick3 } from '@/rules/story/assembly'
import { bar, thing } from '@/scene/space/surface'
import { box, paint, sheet } from './parts'
import { EDGE, PALE, PINE } from './site'

/** So high that the toolbar and the hint are below the words. */
const LIFT = 1.5
/** How far the middle of a card is to the side of the middle of the board. */
export const CARD = 2.05
/** What it says while one looks at a card. How many say yes is all that one has to go by, so it is told where nothing ever covers it. */
export const tally = (noes: No[], pick: Pick3, of: number) => `${of - new Set(against(noes, pick).map((n) => n.who)).size} of ${of} say yes. E for other words`
export function wordBoard() {
  const root = new T.Group()
  // the legs are behind it, all the way up
  root.add(thing((s) => { for (const e of [-1, 1]) bar(s, [e * 2.6, 0, -0.1], [e * 1.4, 7 + LIFT, -0.2], 0.2, paint(PINE)); bar(s, [0, 0, -2], [0, 6.8 + LIFT, -0.2], 0.2, paint(PINE)); box(s, 0, 2.3 + LIFT, 0.26, 6.7, 0.16, 0.5, PALE); box(s, 0, 2.46 + LIFT, 0.02, 6.7, 3.8, 0.1, PALE) }))
  const words = sheet(6.4, 3.5, 768)
  words.mesh.position.set(0, 4.36 + LIFT, 0.16)
  root.add(words.mesh)
  return {
    root, dispose: words.dispose,
    /** One sentence, as large as it gets, a line at a time. */
    write: (lines: string[]) => words.draw(lines.join('/'), (p, w, hh, font) => {
      p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, hh)
      p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#2a2438'; p.font = `800 ${hh * 0.15}px ${font}`
      lines.forEach((l, i) => p.fillText(l, w / 2, hh * (0.5 + (i - (lines.length - 1) / 2) * 0.2), w * 0.92))
    }),
    /** What is said goes over the top of the board, and what E does over its foot, so nothing is written there. */
    draw: (b: Board, pick: Pick3) => words.draw(`${pick}`, (p, w, hh, font) => {
      p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, hh)
      p.textAlign = 'center'; p.textBaseline = 'middle'
      p.fillStyle = '#2a2438'; p.font = `800 ${hh * 0.12}px ${font}`; p.fillText(b.lead, w / 2, hh * 0.275)
      b.gaps.forEach((g, i) => {
        const [x, wide] = [w * (0.18 + i * 0.32), w * 0.3]
        p.fillStyle = EDGE[i]; p.fillRect(x - wide / 2, hh * 0.36, wide, hh * 0.48)
        p.strokeStyle = '#2a2438'; p.lineWidth = 5; p.strokeRect(x - wide / 2, hh * 0.36, wide, hh * 0.48)
        p.fillStyle = i ? '#fffaf0' : '#2a2438'; p.font = `800 ${hh * 0.108}px ${font}`
        // broken into lines that fit
        const lines: string[] = []
        for (const word of g[pick[i]].split(' ')) { const t = lines.length ? `${lines.at(-1)} ${word}` : word; if (lines.length && p.measureText(t).width < wide * 0.88) lines[lines.length - 1] = t; else lines.push(word) }
        lines.forEach((l, n) => p.fillText(l, x, hh * (0.6 + (n - (lines.length - 1) / 2) * 0.125)))
      })
    }),
  }
}
