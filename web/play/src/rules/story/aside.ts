/**
 * What lies beside the road: short episodes that nothing waits for. Each comes up once its part of the world has, stays for as long as one
 * likes, and is over in a few minutes. All of them but one are true. Where they happen is in asidestops.ts.
 */
import type { Quest } from './story'

export const ASIDE: Quest[] = [
  { id: 'spire', chapter: 'The pointy bit', name: 'Ninety minutes', after: ['capital'],
    say: 'In 1929 two buildings in New York were racing to be the tallest there is. One of them had something hidden in its roof.',
    steps: [
      { say: 'Take the tour to New York, to the Chrysler Building', on: ['visit:chrysler'], then: 'It has eagles at its corners, and hubcaps under its roof' },
      { say: 'Talk to the one who counts floors', on: ['spire:ask'], then: 'The other one, downtown, was two feet taller, and had already had its party' },
      { say: 'Turn the winch while the one from downtown looks the other way', on: ['spire:up'], then: 'Up it goes, out through the roof: 185 feet of steel point that nobody had been told about. It took them an hour and a half, and it was the tallest building in the world. For eleven months. Then somebody built the Empire State' },
    ], pays: { cash: 90, tank: { charge: 1 } } },
  { id: 'size', chapter: 'Size 879', name: 'A delivery', after: ['tower'],
    say: 'Somebody on Liberty Island has been trying to deliver a pair of shoes since 1886. Nobody comes to the door.',
    steps: [
      { say: 'Take the tour to the Statue of Liberty', on: ['visit:liberty'], then: 'The one with the tower in Paris built what holds her up. She is a very large coat on a very small tower' },
      { say: 'Three boxes stand around the shoe seller. Find the one that fits her', on: ['size:box'], then: 'Size 879. Her sandals are 25 feet long. And her heel is up, look: she isn’t standing there. She is walking' },
      { say: 'Tell the seller what color goes with her', on: ['size:color'], then: 'She was as brown as a new penny. It took her twenty years to go green, and then somebody wanted to paint her. People wrote in: leave her alone, it suits her. So they did' },
    ], pays: { cash: 90, tank: { charge: 1 } } },
  { id: 'gap', chapter: 'Bus number 78', name: 'Three feet of nothing', after: ['henge'],
    say: 'On a December evening in 1952 a London bus was halfway over Tower Bridge when the bridge began to open.',
    steps: [
      { say: 'Take the tour to London, to Tower Bridge', on: ['visit:towerbridge'], then: 'It opens about eight hundred times a year. It is supposed to say so first' },
      { say: 'Ask at the bus stop', on: ['gap:ask'], then: 'Twenty people on board. He looked at the road, and the road was going up. So he changed down, and put his foot on it' },
      { say: 'Do what the driver did. Go when the needle is up, and not before', on: ['gap:jump'], then: 'Clang. Three feet across, and a good deal further down. Everybody got home. He got ten pounds for it, and a day off' },
    ], pays: { cash: 90, tank: { charge: 1 } } },
  { id: 'paint', chapter: 'Still wet', name: 'Everybody has an opinion', after: ['orange'],
    say: 'The Golden Gate Bridge isn’t gold. There is somebody at one end of it with a brush, and five samples.',
    steps: [
      { say: 'Take the tour to San Francisco, to the Golden Gate Bridge', on: ['visit:goldengate'], then: 'A gate made of fog, mostly. The name is older than the bridge' },
      { say: 'Ask the painter how it is going', on: ['paint:ask'], then: 'They tell people that they start over as soon as they are done. It isn’t true. They have never been done' },
      { say: 'Find the sample that the bridge is painted in', on: ['paint:pick'], then: 'It was only the undercoat. The steel came that way, somebody looked at it against the hills, and that was that. The Navy had asked for black, with yellow stripes' },
    ], pays: { cash: 110, tank: { charge: 1 } } },
  { id: 'photo', chapter: 'The family photo', name: 'From planet Earth', after: ['tape'],
    say: 'Up in the lunar highlands somebody left a photo of their family, in a plastic bag. It has been lying in the sun since 1972.',
    steps: [
      { say: 'Fly to the Descartes Highlands, on the moon', on: ['land:apollo16'], then: 'Two people were here for three days. One of them had promised his boys that they could come along' },
      { say: 'Find what he left', on: ['photo:read'], then: 'Nobody is on it any more. The sun has taken them all out, a little every day. He knew that it would. He took a picture of it where it lay' },
      { say: 'Put a few stones around it, for shade', on: ['photo:stone'], many: 3, then: 'It makes no difference to the picture. You stay a while anyway' },
    ], pays: { cash: 120, goods: { oddium: 1 } } },
  { id: 'drop', chapter: 'At the same time', name: 'A hammer and a feather', after: ['par'],
    say: 'Somebody claimed four hundred years ago that heavy things don’t fall faster. It took until 1971 to try it properly.',
    steps: [
      { say: 'Fly to Hadley Rille, on the moon', on: ['land:apollo15'], then: 'They had the first car up here, and a feather from a falcon' },
      { say: 'Let go of both', on: ['drop:both'], then: 'At the same time. No air, no difference. Everybody had known that it would, and they still cheered' },
    ], pays: { cash: 120, tank: { charge: 1 } } },
  { id: 'birthday', chapter: 'Many happy returns', name: 'A party of one', after: ['dust'],
    say: 'A robot on Mars once sang Happy Birthday to itself. It did it one time, in 2013, and nobody was there.',
    steps: [
      { say: 'Fly to Curiosity, on Mars', on: ['land:gale'], then: 'It shakes sand for a living, to find out what is in it. Whatever can shake can hum, if it is asked nicely' },
      { say: 'Somebody has come with a paper hat. Ask them', on: ['birthday:ask'], then: 'It only did it that once. It takes power, and it had no sand in it' },
      { say: 'Hum it what it knows. It has only four notes, so it isn’t quite the song', on: ['birthday:song'], then: 'It hums back. It is a bit flat. The two of you are the largest birthday party on Mars' },
    ], pays: { cash: 150, tank: { charge: 1 } } },
  { id: 'again', chapter: 'Sorry again', name: 'One more last evening', after: ['fold'],
    say: 'On Next Thursday they say goodbye to each other every week. They are very good at it by now.',
    steps: [
      { say: 'Find Next Thursday on your map, and land there', on: ['land:thursday'], then: 'A banner says THE END IS TONIGHT. The word TONIGHT has been sewn on more than once' },
      { say: 'Be forgiven for something. Anything will do', on: ['farewell:forgiven'], then: 'It is off your chest. You didn’t even do it' },
      { say: 'Dance with somebody', on: ['farewell:danced'], then: '“Same time next week?” they say, and then they look at the sky, and are very embarrassed' },
    ], pays: { cash: 200, tank: { green: 2 } } },
  { id: 'nice', chapter: 'Nice', name: 'Nice', after: ['copy'],
    say: 'It is a city in France, and it is called that. There is a chair.',
    steps: [
      { say: 'Take the tour to Nice', on: ['visit:chair'], then: 'It is a very large chair. It looks at the sea' },
      { say: 'Sit down', on: ['nice:sit'], then: 'Nice' },
    ], pays: { cash: 69 } },
]
