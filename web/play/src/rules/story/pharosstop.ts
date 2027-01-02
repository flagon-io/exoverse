/** The stop in Alexandria: the fort at the end of the harbor, and what lies in the water next to it. Where everything is, is in pharos.ts. */
import { DEEP, FLOOR, JAR, POOL, SHELVES, SPHINX } from '../places/pharos'
import type { Prop, Stop } from './stops'

const jar = (id: string, x: number, z: number, name = 'A jar with a label'): Prop => ({ id, kind: 'spot', x, z, y: FLOOR, name })
const [NORTH, SOUTH] = [SHELVES.z0 + 3.8, SHELVES.z1 - 3.8]
export const PHAROS: Stop = {
  on: { mark: 'pharos' }, quest: 'borrowed', name: 'Alexandria: the fort at the end of the harbor', say: 'Under new management since 1477',
  land: [200, 122], look: [10, -60], door: [172, 109, -50],
  props: [
    jar('copy', JAR[0] + 1.6, JAR[1], 'The jar that the light is on'),
    jar('ships', -20, NORTH), jar('athens', -10, NORTH), jar('laundry', -20, SOUTH), jar('late', -10, SOUTH),
  ],
  folk: [{ id: 'librarian', name: 'The librarian from Alexandria', x: 186, z: 84, who: 38, lines: ['There is a new library, over there, and it is very beautiful. I look after what is still down here. It is quieter, and hardly anybody writes in the margins.', 'They made a copy of everything, and always kept the original. We still get letters about that.'] }],
  tasks: {
    'visit:pharos': { do: 'arrive' },
    'pharos:dive': { do: 'own', spot: [SPHINX.x, SPHINX.z + 9], y: DEEP },
    // at the edge of the water: which mirror comes next, the place knows by itself
    'pharos:light': { do: 'own', spot: [POOL.x0 - 4, -110], y: FLOOR },
    'pharos:read': { do: 'pick', of: ['copy', 'ships', 'athens', 'laundry', 'late'], right: 'copy', hint: 'E to read the label', wrong: 'Not this one', tell: {
      ships: '“From the ships.” All of them say that. The library had a lot of ships',
      athens: '“Athens, on loan. They have not asked lately.” It is a big jar',
      laundry: '“Not a book.” It is very well sealed. You leave it that way',
      late: '“Back in a week.” The lid has never been off',
    }, says: ['“From the ships. Three legs, two arms, no words. Author unknown. The owner has the copy.”', 'There is a sheet of lead in it, rolled up, and nothing else. You take that. The jar stays where it is.'] },
    'pharos:tell': { do: 'talk', to: 'librarian', lines: ['You are dripping on the catalog. Here is a towel. Is that … it is. It is in very good shape, for a tragedy.', 'It stood right behind what we were proudest of: three plays from Athens, the originals. We had promised to give those back.', 'And this is the original as well, of course. It says so in the file: “The owner has the copy.” You may make a tracing. Nobody has ever asked before. They only ever asked for it back.'], options: ['There are nine of these.', 'Mine says COPY NINE. Yours says COPY FOUR.', 'It looks just like mine.'], replies: ['“Nine originals,” they say. “How generous of somebody.” They write it down under G.', '“Then somebody has written on ours,” they say. “That happens. People are terrible with books.”', '“Just like it?” they say. “Nothing is ever just like it. Lay them on top of each other, and look again.”'] },
  },
}
