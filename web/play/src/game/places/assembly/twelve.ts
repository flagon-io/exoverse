/** Plays channel twelve (rules/story/channeltwelve.ts) once somebody has turned their headset to it, and tells the story so when it is over. */
import { channelTwelve, roomFor, SPEAKS } from '@/rules/story/channeltwelve'
import { DECK, TABLE } from '@/rules/places/hall'
import { readFor } from '@/rules/story/moments'
import type { V3 } from '@/rules/space/planets'
import { QUESTS } from '@/rules/story/story'
import { note } from '@/state/game'
import { lift } from '@/scene/earth/land'
import { play, stood } from '@/game/moments'
import type { startSound } from '@/engine/sound/sound'
import { did, keep } from '@/state/story'
import { cue } from './cue'

export const TOLD = QUESTS.find((q) => q.id === 'concern')?.steps.find((s) => s.on.includes('concern:twelve'))?.then ?? ''

/** The hall says how high things are in the scene, and the camera how high it is above the land. */
const above = ([x, y, z]: V3): V3 => [x, y - lift(x, z), z]

export function filmTwelve(sound: Pick<ReturnType<typeof startSound>, 'thump' | 'step' | 'mumble'>) {
  cue.twelve = (at) => {
    const me = stood()
    if (!me || !roomFor(me, at)) return false
    const room = { glove: above(at.glove), gus: above(at.gus), table: above(at.table) }
    const began = performance.now()
    return play(channelTwelve({ ...room, floor: room.table[1] - (TABLE.high - DECK) }, TOLD, {
      knocks: () => sound.thump(3),
      stamps: () => { sound.thump(4); sound.step(true, true) },
      speaks: () => sound.mumble(false),
      ends() {
        // whoever has read it isn't told again, and whoever skipped it is told all of it
        const heard = performance.now() - began > (SPEAKS + 0.9 + readFor('') / 2) * 1000
        keep(TOLD)
        did('concern:twelve')
        if (!heard) note(TOLD, 'story')
      },
    }))
  }
  return () => void (cue.twelve = null)
}
