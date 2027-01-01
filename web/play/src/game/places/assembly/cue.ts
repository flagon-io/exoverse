/**
 * The one moment of the evening that plays by itself: channel twelve. Whoever films it (moments.ts) sets `cue.twelve`, and says whether it
 * plays. Then it also has to tell the story `concern:twelve`. Until somebody does, or if it can't play, set.ts goes on without it.
 */
import type { V3 } from '@/rules/space/planets'

/** All of it in the scene, in feet: where the glove is on the glass, where Gus stands in the door, and the middle of the table. */
export type Twelve = { glove: V3; gus: V3; table: V3 }
export const cue = { twelve: null as ((at: Twelve) => boolean) | null }
