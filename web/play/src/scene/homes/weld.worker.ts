import { type Lump, weld } from '@/rules/base/weld'

self.onmessage = ({ data }: MessageEvent<Lump<number>[]>) => self.postMessage(weld(data))
