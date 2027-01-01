/**
 * What the ship runs on, one after the other (docs/progression.md, "How far the ship goes, and on what"; the game has the same in
 * web/play/src/rules/space/range.ts). fire: what comes out at the back, stage by stage; sunlight has only one. rim: the edge of a dark flame.
 */
export type Fuel = { name: string; far: string; burns: string; /** Why it goes no farther. */ end: string; /** Where one gets it: a nudge, and then all of it. */ hints: [string, string]; fire: string[]; rim?: string[]; /** Its flight, in public/film: web/play/tools/film/journeys.ts. */ film: string; /** What goes by in it, and from which second on. */ passes: [from: number, name: string][] }
export const FUELS: Fuel[] = [
  { name: 'Sunlight', far: 'The moon, Venus, Mars. After that the sun gets small, and so do you.', burns: 'Gold, and short, like a stove', end: 'There isn’t enough sun out here to push a pigeon.', fire: ['#ffd76a'],
    hints: ['You have it as soon as the ship flies.', 'It is the old solar panel that is taped to the back. There is nothing to fill up, ever.'], film: 'fuel-sunlight',
    passes: [[0, 'Earth'], [1.1, 'The moon'], [3.7, 'Venus'], [6.5, 'Mars'], [10.4, 'There isn’t enough sun out here to push a pigeon.']] },
  { name: 'Moon metal', far: 'Everything around our own sun, all the way out to Pluto.', burns: 'Blue, and then nearly white', end: 'It goes around one sun, and this was the last of it.', fire: ['#2f7dff', '#7fc0ff', '#eef7ff'],
    hints: ['There is a mine on the moon that gave up. Follow the rails from the skid mark, and talk it out of that.', 'Once the mine runs, and you have been to Venus, build a second burner at the workbench in your lab: 28 metal and 6 crystal. The mine does the rest.'], film: 'fuel-metal',
    passes: [[0, 'Jupiter'], [2.8, 'Saturn'], [5.9, 'Neptune'], [8.7, 'Pluto'], [11.6, 'It goes around one sun, and this was the last of it.']] },
  { name: 'Frostfire', far: 'Every star in our galaxy, all 120 billion of them, and whoever lives there.', burns: 'Orange and ice blue, around each other', end: 'It folds the way from star to star, and there are no more stars.', fire: ['#ff8a2e', '#8fe6ff', '#ffffff'],
    hints: ['Two things that can’t stand each other. One is from the coldest place you have been, and one from the hottest.', 'Ice from Pluto and embers from Mercury, 14 of each. With 40 metal and 16 crystal they make an ironing press. The next star doesn’t come closer by itself.'], film: 'fuel-frost',
    passes: [[0, 'Seven worlds, one sun'], [2.4, 'The Pillars of Creation'], [5.4, 'Twin Dunes'], [8.4, 'The Ring Nebula'], [11.4, 'The middle of our galaxy'], [13.3, 'It folds the way from star to star, and there are no more stars.']] },
  { name: 'Oddium', far: 'A trillion more galaxies, and out past the last of them. Every universe has black holes. Outside of all of them is THE black hole. They named it Phillip.', burns: 'Black, with a rim in every color', end: 'This is as far as anything goes. As far as anybody knows.', fire: ['#17142a', '#17142a', '#17142a'], rim: ['#ff4a8d', '#ffc02e', '#6dfa4a'],
    hints: ['It lies where something isn’t as it should be, and you will hear it before you see it.', 'Look in the largest stones, on worlds around other stars. Three lumps are enough, and they become a bottomless funnel, with 30 crystal and 24 embers.'], film: 'fuel-oddium',
    passes: [[0, 'The Phantom Galaxy'], [2.4, 'The Cartwheel'], [5.4, 'All the other universes'], [8.4, 'Sugarfall'], [11.4, 'Phillip'], [13.3, 'This is as far as anything goes. As far as anybody knows.']] },
]
