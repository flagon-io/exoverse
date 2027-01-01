import { NEW, QUESTS, type Story } from './story'

/** Whoever has gone from quest to quest, and looked at nothing on the way. */
export const through: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: QUESTS.filter((q) => !q.soon).map((q) => q.id), stamps: ['0123456789ab'], taps: { loud: { spot: 'a', level: 1, at: 0 }, wet: { spot: 'b', level: 1, at: 0 }, hot: { spot: 'c', level: 1, at: 0 } } }
