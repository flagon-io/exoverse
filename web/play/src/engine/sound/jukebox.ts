/** What a jukebox has. The songs make themselves up as they go, like those of the car radio, whose player they use. */
import type { Bar } from '@/rules/earth/brands'
import type { Station } from './radio'

export const TUNES: Station[] = [
  { name: 'My Truck Has Feelings', bpm: 92, chords: [[55, 59, 62, 67], [60, 64, 67, 72], [55, 59, 62, 67], [62, 66, 69, 74]], bass: 'triangle', lead: 'triangle', swing: 0.28, kick: [0, 8], snare: [4, 12], hat: 2, busy: 0.5, cutoff: 2600 },
  { name: 'Slow Dance with a Chair', bpm: 66, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], bass: 'sine', lead: 'triangle', swing: 0.3, kick: [0, 10], snare: [8], hat: 4, busy: 0.35, cutoff: 1800 },
  { name: 'Blues in Whatever', bpm: 84, chords: [[52, 56, 59, 62], [57, 61, 64, 67], [52, 56, 59, 62], [59, 63, 66, 69]], bass: 'sawtooth', lead: 'square', swing: 0.32, kick: [0, 6, 8], snare: [4, 12], hat: 2, busy: 0.55, cutoff: 2000 },
  { name: 'Reel of the Lost Coat', bpm: 126, chords: [[62, 66, 69, 74], [55, 59, 62, 67], [62, 66, 69, 74], [57, 61, 64, 69]], bass: 'triangle', lead: 'triangle', swing: 0.12, kick: [0, 4, 8, 12], snare: [], hat: 4, busy: 0.95, cutoff: 3000 },
  { name: 'Oompah, Allegedly', bpm: 112, chords: [[58, 62, 65, 70], [53, 57, 60, 65], [58, 62, 65, 70], [51, 55, 58, 63]], bass: 'square', lead: 'square', swing: 0, kick: [0, 8], snare: [4, 12], hat: 4, busy: 0.6, cutoff: 1700 },
  { name: 'Same Song', bpm: 126, chords: [[57, 60, 64, 67], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], bass: 'sawtooth', lead: 'square', swing: 0, kick: [0, 4, 8, 12], snare: [4, 12], hat: 2, busy: 0.4, cutoff: 3600 },
  { name: 'Same Song (Longer)', bpm: 130, chords: [[50, 53, 57, 60], [50, 53, 57, 60], [46, 50, 53, 58], [48, 52, 55, 60]], bass: 'square', lead: 'sawtooth', swing: 0, kick: [0, 4, 8, 12, 14], snare: [12], hat: 1, busy: 0.3, cutoff: 2800 },
]
/** Which of them go with which bar. The first ones come on by themselves. */
export const SHELF: Record<Bar, number[]> = { bar: [2, 1, 0], pub: [3, 0, 2, 1], club: [5, 6], garden: [4, 0] }
