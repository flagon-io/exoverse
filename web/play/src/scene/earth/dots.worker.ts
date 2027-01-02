/** Draws the earth, away from the page. */
import { dotsOf } from '@/rules/earth/dots'

self.onmessage = ({ data }: MessageEvent<Int16Array>) => {
  const dots = dotsOf(data)
  self.postMessage(dots, { transfer: [dots.buffer] })
}
