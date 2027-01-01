/** A house nobody lives in, made up for the tests: with all that is awkward about real ones. */
import { rect } from './house'
import type { Plan } from './plan'

const none = () => ({ walls: [], diag: [], stairs: [], solids: [], things: [], doors: [], devices: [], finishes: [] })
const color = { wall: '#c8d0c0', roof: '#554a44', trim: '#ffffff', door: '#335577' }
export const CROOKED: Plan = {
  format: 'house-blueprint', version: 1, id: 'crooked', name: 'Crooked house', window: [-30, -30, 110],
  site: {
    house: [[0, 0], [44, 0], [44, 24], [30, 24], [30, 30], [0, 30]], shed: rect(-18, -14, 8, 6), shed_door: [[-14, -8], [-11, -8]], planned: [], fences: [[[-20, -20], [50, -20], [50, 20]]], gates: [[[50, 20], [46, 20]], [[-20, 0], [-20, 3]]], swing: ['back', 'street'],
    solids: [['hedge', rect(2, 34, 10, 2), 0, 2.5]], trees: [[60, 10, 6]], street: [[10, 60, 4]], shrubs: [[4, 33, 1]], spruces: [], junipers: [[20, 34, 1.2]], lot: rect(-22, -22, 74, 70), grounds: [['road', rect(30, 24, 14, 40)], ['bed', rect(0, 31, 12, 5)]], mailbox: [28, 52],
  },
  house: {
    levels: { basement: -7.5, garage: 0.25, landing: -3.2, living: 1.4, upper: 10.6 }, basement: rect(0.5, 0.5, 29, 29), lowered: [[rect(0, 0, 6, 6), -1]], start: [12, 45, 0], infill: [], sill: 2.5, head: 6.7, door: 6.75,
    zones: {
      base: [[rect(0.5, 0.5, 29, 29), -7.5, 0.4]],
      // the living room is a step lower than the hall, with nothing but a step between, and open to the roof on one side
      main: [[[[0.3, 0.3], [17.9, 0.3], [17.9, 12], [12, 12], [12, 18], [0.3, 18]], 1.4, 9.5], [[[0.3, 18], [12, 18], [12, 12], [17.9, 12], [17.9, 29.7], [0.3, 29.7]], 0.8, 13, rect(0.3, 18, 9, 11.7)], [rect(18.1, 0.3, 11.6, 13.6), 1.4, 9.5], [rect(18.1, 14.1, 11.6, 15.6), 1.4, 9.5], [rect(30.3, 0.3, 13.4, 23.4), 0.25, 9]],
      up: [[rect(18.1, 0.3, 11.6, 29.4), 10.6, 18.6]],
    },
    // to the basement in two flights with a landing
    flights: [['base', rect(20, 2, 6, 3), 26, 'basement', 20, 'landing', 6], ['main', rect(20, 5.2, 7, 3), 20, 'landing', 27, 'living', 7]],
    outside: [[rect(4, 30, 8, 5), 0.6], [rect(4, -10, 14, 10), 1.3, 1.1]], steps: [[rect(6, 35, 4, 2), 'N', 2, 0, 0.6]],
    roofs: {
      house: [[[[-1, -1.2], [31, -1.2], [31, 15], [-1, 15]], [18.9, 0, 0.5]], [[[-1, 15], [31, 15], [31, 31.2], [-1, 31.2]], [33.9, 0, -0.5]]],
      garage: [[[[30.5, -1], [37, -1], [37, 25], [30.5, 25]], [-3.8, 0.45, 0]], [[[37, -1], [45, -1], [45, 25], [37, 25]], [29.5, -0.45, 0]]],
      shed: [[[[-18.5, -14.5], [-9.5, -14.5], [-9.5, -7.5], [-18.5, -7.5]], [9, 0.1, 0]]],
    },
    gables: [[[[0, 0, 18.6, 18.6], [0, 15, 18.6, 26.1], [0, 30, 18.6, 18.6]], [false, false]], [[[30, 0, 18.6, 18.6], [30, 15, 18.6, 26.1], [30, 30, 18.6, 18.6]], [false, false]], [[[30.5, 24, 9.8, 9.9], [37, 24, 9.8, 12.8], [44, 24, 9.8, 9.8]], [true, false]]],
    wells: [[rect(20, 5.2, 7, 3), [-10, 0.1, 0]]],
    // windows with a shape: upstairs before the others, in walls that run either way, lopsided, and begun at any corner
    shaped: [
      ['up', 30, 0.3, [[21, 11.6], [27, 11.6], [27, 14], [22, 17.6], [21, 16]], [[[21.2, 11.8], [26.8, 11.8], [26.8, 14], [22, 17.4], [21.2, 16]]]],
      ['main', 30, 0.3, [[3, 3.9], [9, 3.9], [9, 6], [8, 7.6], [6, 8.2], [4, 7.6], [3, 6]], [[[3.2, 4.1], [8.8, 4.1], [8.8, 6], [6, 8], [3.2, 6]]]],
      ['main', 0, 0.3, [[20, 6], [20, 3.4], [24, 3.4], [24, 5], [21, 6.4]], [[[20.2, 6], [20.2, 3.6], [22, 3.6], [22, 5.8]], [[22.2, 3.6], [23.8, 3.6], [23.8, 5], [22.2, 5.6]]], 'x'],
      ['main', 44, 0.25, [[6, 6.95], [3, 6.2], [3, 2.75], [6, 2.75]], [[[5.8, 6.7], [3.2, 6], [3.2, 2.95], [5.8, 2.95]]], 'x'],
    ],
    yard: [[rect(5, -1, 1, 1), 0, 9, 'main', 'chimney']], posts: [[[4.3, 34.7], 0.6, 8.5]], gutters: [['main', [0, 31.2], [30, 31.2], 18, [0, 1]]], newels: [['main', [19.8, 5], 1.4, 5]], sides: [['base', rect(20, 4.9, 6, 0.2), -7.5, -3]],
    rails: [['main', [20, 5], [27, 5], 1.4, 4.4, 0, 0.1]], cables: [], colors: color, paint: [['main', rect(18.1, 0.3, 11.6, 13.6), '#cfd8dc', '#ffffff'], ['up', rect(18.1, 0.3, 11.6, 29.4), '#e8d8c0', null]],
  },
  floors: {
    base: { ...none(), walls: [[0.25, 0.25, 29.75, 0.25, [], [], 8.5], [0.25, 29.75, 29.75, 29.75, [], [[4, 7, 5.5, 7]], 8.5], [0.25, 0.25, 0.25, 29.75, [], [], 8.5], [29.75, 0.25, 29.75, 29.75, [], [], 8.5]] },
    main: {
      ...none(),
      walls: [
        [0, 0, 30, 0, [[12, 18]], [[22, 26]], 9], [0, 30, 30, 30, [[12.5, 16, 7]], [[3, 9, 2.5, 6.8], [20, 27]], 9], [0, 0, 0, 30, [], [[4, 10, 0, 6.8], [20, 24, 2, 5]], 9], [30, 0, 30, 30, [[17, 20]], [], 9],
        [18, 0.27, 18, 11.8, [[3, 6]], [], 5.5], [18, 14, 18, 29.7, [], [], 5.5], [18.2, 14, 29.7, 14, [[20, 22.5]], [], 5.5],
        [30, 0, 44, 0, [], [], 7], [44, 0, 44, 24, [], [[3, 6]], 7], [30.3, 24, 44, 24, [[32, 42, 7.2]], [], 7],
      ],
      diag: [[18, 22, 23, 29.7, 2, 4.6]],
      solids: [[rect(10, 0.6, 5, 2), 1.4, 4.4, 'counter']],
      // two leaves in one opening, one that only opens so far, and one off the middle of its wall
      doors: [['Patio left', 12.1, 0, 2.9, 0, -90, 1.4, true], ['Patio right', 17.9, 0, 2.9, 180, 270, 1.4, true], ['Front door', 15.9, 30.1, 3.3, 180, 270, 0.8, true], ['Study', 18, 5.9, 2.8, -90, -15, 1.4, false], ['Garage', 30, 17.1, 2.8, 90, 180, 1.4, true], ['Closet', 20.1, 14, 2.3, 0, 95, 1.4, false], ['Loose', 8, 40, 3, 0, 90, 0, true]],
      things: [['sofa', 5, 24, 7, 3, 180, 0.8, 2.8, 'today'], ['sofa', 24, 24, 7, 3, 90, 1.4, 2.8, 'today'], ['car', 37, 12, 6, 15, 0, 0.25, 5, 'today'], ['table', 8, -5, 3, 3, 0, 1.3, 2, 'today']], gone: [['sofa', 2]],
      devices: [{ id: 'light.1', kind: 'light', name: 'Lamp', room: 'Living room', at: [6, 24], y: 8, turn: 0 }, { id: 'cover.1', kind: 'cover', name: 'Garage door', room: 'Garage', at: [37, 24], y: 0.25, turn: 180, span: [32, 24, 42, 24, 7] }],
      finishes: [['plank', rect(0, 0, 18, 30)], ['tile', rect(18, 0, 12, 14)], ['carpet', rect(18, 14, 12, 16)], ['plank', rect(4, 30, 8, 5)]],
    },
    up: { ...none(), walls: [[18, 0, 30, 0, [], [[22, 26]], 9], [18, 30, 30, 30, [], [[21, 27, 1, 7]], 9], [18, 0, 18, 30, [[8, 14, 7]], [], 6], [30, 0, 30, 30, [], [], 9]], finishes: [['carpet', rect(18, 0, 12, 30)]] },
  },
}
