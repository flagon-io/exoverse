/** What was handed over the counter in the Layover, and stays in one's bag until somebody asks for it, which is on the last evening: see sameroom.ts. */
import { QUESTS, past, type Story } from './story'

/** Whether a step of the last evening is behind somebody. */
const had = (s: Story, on: string) => past(s, 'lamp') || (s.at.lamp?.[QUESTS.find((q) => q.id === 'lamp')!.steps.findIndex((t) => t.on.includes(on))] ?? 0) > 0
export function kept(s: Story): { id: 'slip' | 'sock'; name: string; say: string; /** Whether somebody has thought of turning it over. */ back?: boolean }[] {
  if (!past(s, 'claim')) return []
  return [
    { id: 'slip', name: 'Slip, in ten pieces', say: 'Not picked up, it says. And on the half from the counter: owner still out.', ...(had(s, 'lamp:song') && { back: true }) },
    ...(had(s, 'lamp:sock') ? [] : [{ id: 'sock' as const, name: 'One sock', say: 'Three heels, and very small. Somebody ought to ask around.' }]),
  ]
}
