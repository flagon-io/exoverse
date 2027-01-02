/**
 * Famous things that the map only knows the outline of. Where they stand and which way they face is public knowledge; what they look
 * like is drawn by hand in scene/earth/landmarks.ts.
 */
import { SPOT } from '../story/assembly'
import { AROUND_CLEAR } from '../places/colosseum'
import { LINE } from '../places/mall'
import type { Point } from '../home/plan'

export type Mark =
  | 'obelisk' | 'lincoln' | 'pool' | 'opera' | 'harbour' | 'eiffel' | 'tokyo' | 'colosseum' | 'bigben' | 'wheel' | 'towerbridge' | 'empire' | 'chrysler' | 'liberty' | 'goldengate' | 'transamerica' | 'coit' | 'christ' | 'pyramids' | 'henge' | 'temple' | 'capitol' | 'statehouse' | 'shuttle' | 'archives' | 'rushmore' | 'maros' | 'pharos' | 'independence' | 'library' | 'launchpad' | 'peters' | 'angelo' | 'milan' | 'florence' | 'concern' | 'chair' | 'castle'
export type Landmark = {
  id: Mark
  name: string
  lat: number
  lon: number
  /** How far it is turned from the way it is drawn, whose back is to the north; in degrees clockwise. */
  turn: number
  /** Where buildings of the map make room for it: circles, in feet to the right and down its own plan. */
  clear: [x: number, z: number, r: number][]
  /** The land is level this far around it, to the sides and to the front. None for what stands in the water. */
  pad?: [half: number, deep: number]
  /** Where else it is as level as that, and as high, on its own plan: what belongs to it and stands further off. */
  also?: { at: Point; half: number; deep: number }[]
  /** How many meters over the sea its foot is, where the lay of the land misses a summit, or takes the building itself for a hill. */
  peak?: number
  /** It is open at the top, and the map leaves room for it: an oval that lies within its walls, half as wide and half as deep as it is, in feet. Without it one would look at a lawn from far away. */
  hollow?: [number, number]
  /** A bridge carries the road itself: how wide it is, and from where to where along its own plan the map's road goes. */
  span?: [half: number, from: number, to: number]
  /** Whether the trees of the map make room as well: it brings its own, or its shadow is needed. */
  bare?: true
}
/** The road to the river has its own lamps, on obelisks, and the map's stand right beside them. */
const ALONG = Array.from({ length: 28 }, (_, i): [number, number, number] => [(i % 2 ? 1 : -1) * (47 - (i >> 1) * 1.4), 1722 + (i >> 1) * 93, 9])
export const LANDMARKS: Landmark[] = [
  { id: 'opera', name: 'Sydney Opera House', lat: -33.8571, lon: 151.2152, turn: 9, clear: [[0, -120, 230], [0, 130, 230]], pad: [230, 370], peak: 1.8 },
  { id: 'harbour', name: 'Sydney Harbour Bridge', lat: -33.85225, lon: 151.2107, turn: 25, clear: [], span: [90, -830, 830] },
  { id: 'eiffel', name: 'Eiffel Tower', lat: 48.85837, lon: 2.29448, turn: 45, clear: [[0, 0, 260]], pad: [230, 230], peak: 33 },
  { id: 'tokyo', name: 'Tokyo Tower', lat: 35.65858, lon: 139.74543, turn: 20, clear: [[0, 0, 190]], pad: [170, 170] },
  { id: 'colosseum', name: 'Colosseum', lat: 41.89021, lon: 12.49223, turn: 20, clear: [[0, 0, 330], ...AROUND_CLEAR], pad: [330, 280], hollow: [264, 212] },
  // its front looks east, over the square and down the road to the river
  { id: 'peters', name: 'Saint Peter\'s Basilica', lat: 41.902155, lon: 12.453373, turn: -91.7, clear: [[0, -60, 250], [0, 200, 215], [0, 400, 200], [190, 580, 130], [-195, 560, 130], [0, 1056, 335], [470, 700, 260], [300, 300, 130], [640, 350, 300], [1000, 350, 290], [1340, 350, 300], ...ALONG] },
  { id: 'angelo', name: 'Castel Sant\'Angelo', lat: 41.903035, lon: 12.466362, turn: -2.5, clear: [[0, 0, 225]], span: [30, 196, 652] },
  // its front looks west, over the square; the Galleria is to the north of that
  { id: 'milan', name: 'Milan Cathedral and the Galleria', lat: 45.464187, lon: 9.1919, turn: 90, clear: [[0, 0, 140], [0, 275, 99], [-381, 514, 169], [-123, 585, 156], [-610, 486, 153], [0, 430, 150], [0, 650, 120], [-205, 415, 8], [87, 708, 150], [-192, 762, 150], [-740, 528, 150], [-284, 378, 148], [117, 450, 150], [-37, 158, 150], [-524, 327, 112], [-587, 591, 144], [-19, -70, 150], [45, 822, 148], [-785, 363, 63], [3, 320, 93]], bare: true },
  // its front looks west, at the baptistery
  { id: 'florence', name: 'Florence Cathedral', lat: 43.773121, lon: 11.256947, turn: 91.9, clear: [[0, 0, 155], [6, 500, 75], [0, 270, 120], [109, 325, 45], [-18, 78, 148]], bare: true },
  { id: 'bigben', name: 'Big Ben and the Palace of Westminster', lat: 51.50072, lon: -0.12463, turn: 7, clear: [[0, 0, 60], [60, 130, 170], [40, 330, 220], [30, 520, 220], [30, 700, 220], [-20, 860, 200]], pad: [210, 940] },
  { id: 'wheel', name: 'London Eye', lat: 51.50332, lon: -0.11955, turn: 7, clear: [[0, 0, 60]] },
  { id: 'towerbridge', name: 'Tower Bridge', lat: 51.50548, lon: -0.07536, turn: -22, clear: [[0, 0, 220]], span: [40, -470, 470] },
  { id: 'empire', name: 'Empire State Building', lat: 40.74844, lon: -73.98566, turn: 29, clear: [[-130, 0, 110], [0, 0, 110], [130, 0, 110]], pad: [230, 110] },
  { id: 'chrysler', name: 'Chrysler Building', lat: 40.75162, lon: -73.97538, turn: 29, clear: [[0, 0, 120]], pad: [110, 110] },
  { id: 'liberty', name: 'Statue of Liberty', lat: 40.68925, lon: -74.04451, turn: -37, clear: [[0, 0, 200]], pad: [170, 170] },
  { id: 'goldengate', name: 'Golden Gate Bridge', lat: 37.81985, lon: -122.47855, turn: -6.4, clear: [], span: [70, -4400, 4400] },
  { id: 'transamerica', name: 'Transamerica Pyramid', lat: 37.79516, lon: -122.40279, turn: -10, clear: [[0, 0, 130]], pad: [100, 100] },
  { id: 'coit', name: 'Coit Tower', lat: 37.80239, lon: -122.40582, turn: 0, clear: [[0, 0, 60]], pad: [50, 50] },
  { id: 'christ', name: 'Christ the Redeemer', lat: -22.95192, lon: -43.21049, turn: -95, clear: [[0, 0, 330]], pad: [40, 40], peak: 704 },
  { id: 'pyramids', name: 'Pyramids of Giza', lat: 29.97605, lon: 31.13095, turn: 0, clear: [[1080, -1140, 560], [0, 0, 520], [-830, 1360, 300], [2140, 290, 160]] },
  { id: 'henge', name: 'Stonehenge', lat: 51.17889, lon: -1.82617, turn: 49, clear: [[0, 0, 90]], pad: [70, 70] },
  { id: 'shuttle', name: 'Space Shuttle', lat: 28.5247154, lon: -80.6804878, turn: 0, clear: [[0, 0, 75], [0, 110, 120], [0, -150, 170]], pad: [60, 60] },
  { id: 'archives', name: 'National Archives', lat: 38.8929, lon: -77.023, turn: 0, clear: [[-90, 0, 125], [90, 0, 125], [0, 170, 150]], pad: [175, 215] },
  // these three are on one line, and look along it, to the east
  { id: 'obelisk', name: 'Washington Monument', lat: 38.889475, lon: -77.0352425, turn: LINE, clear: [[0, 0, 165]], bare: true, pad: [165, 165] },
  { id: 'lincoln', name: 'Lincoln Memorial', lat: 38.889271, lon: -77.0501715, turn: LINE, clear: [[-70, 0, 110], [70, 0, 110], [0, 90, 130], [0, 200, 80], [0, 300, 80], [0, 400, 80]], bare: true, pad: [165, 430] },
  { id: 'pool', name: 'The Reflecting Pool', lat: 38.889358, lon: -77.044665, turn: LINE, clear: Array.from({ length: 13 }, (_, i) => [0, -960 + i * 160, 205]), bare: true, pad: [200, 1040] },
  // the front of it looks at the Mall, which is to the north. Its name is ours: what is under it is made up
  { id: 'castle', name: 'The red castle on the Mall', lat: 38.8888, lon: -77.026, turn: 180, clear: [[-150, 0, 100], [-50, 0, 95], [0, 0, 100], [50, 0, 95], [150, 0, 95], [-5, 110, 60]], pad: [245, 130] },
  // its front looks at the lawn, which is to the north
  { id: 'independence', name: 'Independence Hall', lat: 39.94889, lon: -75.15003, turn: 189.5, clear: [[-90, 0, 70], [0, 0, 80], [90, 0, 70], [-60, 120, 110], [60, 120, 110]], bare: true, pad: [150, 225] },
  // that one looks west, at the Capitol
  { id: 'library', name: 'Library of Congress', lat: 38.88869, lon: -77.0047, turn: 90, clear: [[-120, 0, 170], [0, 0, 190], [120, 0, 170], [0, 200, 150]], pad: [240, 275] },
  // where the Altitude Administration flies from: made up, on a piece of coast where nobody else does. Its front looks across the water
  { id: 'launchpad', name: 'Altitude Administration, the pad', lat: 28.5965, lon: -80.5885, turn: 73, clear: [[0, 0, 460], [0, 470, 340], [900, 300, 420], [-2300, -260, 260], [0, 6860, 240]], bare: true, pad: [330, 660], also: [{ at: [0, 3700], half: 70, deep: 3140 }, { at: [0, 6860], half: 200, deep: 150 }] },
  // the foot of it and the terrace stand closer together here than they do
  { id: 'rushmore', name: 'Mount Rushmore', lat: 43.8791, lon: -103.4591, turn: -45, clear: [[0, 0, 440], [0, 440, 170], [0, 600, 110]], bare: true, pad: [440, 700], peak: 1640 },
  // a cave that is made up, in a real field at the foot of a real wall of limestone, where the map has no house for a quarter of a mile. Its front looks west
  { id: 'maros', name: 'A cave near Maros, on Sulawesi', lat: -4.992, lon: 119.6385, turn: 90, clear: [[0, 0, 420], [0, -330, 190], [-236, -300, 130], [250, -300, 140]], bare: true, pad: [330, 300] },
  // the fort, and the water next to it, where the stones of the lighthouse lie
  { id: 'pharos', name: 'The fort of Qaitbay, where the lighthouse stood', lat: 31.214, lon: 29.8856, turn: 0, clear: [[-40, 90, 250], [60, -60, 130], [200, 180, 75]], bare: true, pad: [470, 400], peak: 0.3 },
  // where the nine meet: nobody's land, at the edge of the ice. Its back is to the sea, which is to the north
  { id: 'concern', name: 'A room in Antarctica', lat: SPOT.at[0], lon: SPOT.at[1], turn: 0, clear: [[0, 0, 400]], pad: [150, 150] },
  // it looks at the sea, and so does whoever sits on it. Ours: there is a chair there, but it is somebody's
  { id: 'chair', name: 'A chair, in Nice', lat: 43.69497, lon: 7.2656, turn: -20, clear: [[0, 0, 60]], pad: [50, 90] },
  { id: 'temple', name: 'Salt Lake Temple', lat: 40.77043, lon: -111.89189, turn: 0, clear: [[-55, 0, 75], [55, 0, 75]], pad: [130, 95] },
  // its neighbors to the west stand closer than its wings are long
  { id: 'statehouse', name: 'Massachusetts State House', lat: 42.358653, lon: -71.063813, turn: -11.2, clear: [[0, -170, 95], [0, -60, 95], [0, 60, 95], [0, 180, 105], [-200, 180, 62], [200, 180, 62]], pad: [240, 266] },
  { id: 'capitol', name: 'Utah State Capitol', lat: 40.777397, lon: -111.888219, turn: 0, clear: [[-130, 0, 110], [0, 0, 130], [130, 0, 110]], pad: [240, 190] },
]
/** Those that stay as they are, whoever runs the world: the story goes inside of them, or the road itself goes over them. */
const INSIDE = new Set<Mark>(['colosseum', 'peters', 'angelo', 'milan', 'florence', 'rushmore', 'archives', 'independence', 'library', 'launchpad', 'maros', 'pharos', 'concern', 'chair', 'castle'])
export const stays = (l: Landmark): boolean => INSIDE.has(l.id) || !!l.span
/** Where one of them takes another room than here, or none, and where one is that was added to them. The server knows: internal/world/works.go. */
export type Room = Pick<Landmark, 'lat' | 'lon' | 'turn' | 'clear'> & { id: string }
/** Whether what the map has at a spot makes room for one of them. The server does the same for what one walks up to; this is for whoever flies. */
export function cleared(lat: number, lon: number, rooms: Room[] = []): boolean {
  return [...rooms, ...(rooms.length ? LANDMARKS.filter((l) => !rooms.some((r) => r.id === l.id)) : LANDMARKS)].some((l) => {
    const [s, e] = [(l.lat - lat) * FEET, (((lon - l.lon + 540) % 360) - 180) * FEET * Math.cos((l.lat * Math.PI) / 180)]
    if (Math.abs(s) > 9000 || Math.abs(e) > 9000) return false
    const [c, n] = [Math.cos((l.turn * Math.PI) / 180), Math.sin((l.turn * Math.PI) / 180)]
    const [x, z] = [e * c + s * n, s * c - e * n]
    return l.clear.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)
  })
}
/** In a degree of latitude. */
const FEET = 364_567
/** The country it is in, and the town or whatever else says where. A list of all of them goes by this. */
export const LANDS: Record<Mark, [country: string, near: string]> = {
  opera: ['Australia', 'Sydney'], harbour: ['Australia', 'Sydney'],
  christ: ['Brazil', 'Rio de Janeiro'],
  pharos: ['Egypt', 'Alexandria'], pyramids: ['Egypt', 'Giza'],
  chair: ['France', 'Nice'], eiffel: ['France', 'Paris'],
  maros: ['Indonesia', 'Sulawesi'],
  angelo: ['Italy', 'Rome'], colosseum: ['Italy', 'Rome'], florence: ['Italy', 'Florence'], milan: ['Italy', 'Milan'],
  tokyo: ['Japan', 'Tokyo'],
  concern: ['Nobody’s land', 'Antarctica'],
  bigben: ['United Kingdom', 'London'], henge: ['United Kingdom', 'Wiltshire'], towerbridge: ['United Kingdom', 'London'], wheel: ['United Kingdom', 'London'],
  obelisk: ['United States', 'Washington, D.C.'], lincoln: ['United States', 'Washington, D.C.'], pool: ['United States', 'Washington, D.C.'],
  archives: ['United States', 'Washington, D.C.'], capitol: ['United States', 'Salt Lake City'], castle: ['United States', 'Washington, D.C.'], chrysler: ['United States', 'New York'], coit: ['United States', 'San Francisco'], empire: ['United States', 'New York'], goldengate: ['United States', 'San Francisco'], independence: ['United States', 'Philadelphia'], launchpad: ['United States', 'Florida'], liberty: ['United States', 'New York'], library: ['United States', 'Washington, D.C.'], rushmore: ['United States', 'South Dakota'], shuttle: ['United States', 'Florida'], statehouse: ['United States', 'Boston'], temple: ['United States', 'Salt Lake City'], transamerica: ['United States', 'San Francisco'],
  peters: ['Vatican City', 'Rome'],
}
export const landmark = (id: Mark) => LANDMARKS.find((l) => l.id === id)!
/** Leaves out the parts of a line that lie in a strip along a bridge. at: a spot as the bridge's own plan has it. */
export function without(line: Point[], [half, from, to]: [number, number, number], at: (p: Point) => Point): Point[][] {
  const out: Point[][] = []
  const over = (p: Point) => { const [x, z] = at(p); return Math.abs(x) < half && z > from && z < to }
  let run: Point[] = over(line[0]) ? [] : [line[0]]
  const end = () => {
    if (run.length > 1) out.push(run)
    run = []
  }
  line.slice(1).forEach((b, i) => {
    const a = line[i]
    // looked at every few steps, so that one long piece over the whole bridge is noticed too
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20))
    let last = a
    for (let k = 1; k <= n; k++) {
      const q: Point = k === n ? b : [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      if (over(q)) {
        if (run.length && last !== a) run.push(last)
        end()
      } else if (!run.length) run = [q]
      else if (k === n) run.push(q)
      last = q
    }
  })
  end()
  return out
}
