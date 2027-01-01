/** Somebody to show: who they are, and what stands behind them (tone). */
export type People = { id: string; name: string; from: string; life: string; says: string; varies: string; kinds: string[]; tone: string }

/** Everybody one meets before the story leaves the earth. Their picture is film.kin('human'). */
export const HUMANS: People = {
  id: 'human', name: 'Humans', from: 'Earth, mostly the dry parts',
  life: 'They own more mugs than they have hands and wash them one at a time. They live in boxes, drive to other boxes in smaller boxes, and think that theirs is the normal one.',
  says: 'Can’t complain. Well.', varies: 'Any height, any hair, glasses or none. Lab coats, hoodies, stripes. You are one of them, and you choose which one.', kinds: ['Neighbor', 'Mail carrier', 'Kid', 'You'], tone: '#ffcf4a',
}
