/**
 * What the server answers, for every client that speaks to it. It is written in Go; the same shapes are in internal/ there, and whoever
 * changes one of them changes both. What it is asked is checked over there, by the schemas that "npm run content" writes.
 */
import type { States } from '../home/devices'
import type { Kept } from '../story/carried'
import type { Form } from '../home/form'
import type { Layout } from '../home/layout'
import type { Looks } from '../people/looks'
import type { Building } from '../earth/capitals'
import type { CraftId, Elements } from '../space/orbiters'
import type { Off } from '../home/bare'
import type { Plan, Point } from '../home/plan'
import type { Plot } from '../home/plots'
import type { Shop } from '../earth/shops'
import type { Sign } from '../earth/signals'
import type { Placed } from '../story/story'
import type { Spot } from '../play/walk'
import type { MapTile } from '../earth/tile'
import type { Credit, Made } from '../home/credit'

/** A spot anywhere: the tile, in steps from the home's, and the feet from its corner. */
export type Where = { e: number; s: number; x: number; z: number }
/** craft: that it was built in the game and can be changed there. */
/** A 3D model around somebody's home, for admins. waiting: nobody looked at it, so the street doesn't see it. */
export type Around = { id: string; state: 'waiting' | 'in'; home: string; name: string; who: string; faces: number; came: number; credit: Credit }
export type Blueprint = { id: string; name: string; /** The player it belongs to. */ who: string | null; placed: boolean; craft: boolean; /** Where it stands, by steps from the home's tile. */ at?: { e: number; s: number; x: number; z: number }; /** Which way it is turned, in degrees. */ turn?: number
  /** And of one's own ones. revision goes up with every change; ahead: something about the home one lives in waits to be put on one's land. */
  home?: boolean; revision?: number; off?: Off[]; ahead?: boolean; /** Feet across and deep. */ size?: [number, number]; floors?: number; updated?: number; /** Who built it, by name. */ by?: string; credit?: Credit; /** The lot one means it for. */ address?: string; /** An admin took it off the street, and why, if they said so. */ barred?: string }
/** One of one's homes, for the Editor. plan is all of it, and off is what is to be left out (bare.ts). on: what a copy to take apart began with. */
export type Draft = { id: string; name: string; revision: number; off: Off[]; craft: boolean; home: boolean; placed: boolean; ahead: boolean; plan: Plan; /** What the plan was made of, once a wall was changed. */ form?: Form; on?: Plan; /** Who built it, and whose work it is. */ by?: string; credit?: Credit }
/** A home that their AI has finished, and what it says about it. home: it is the one they live in. */
export type Offered = { id: string; name: string; say: string; revision: number; home: boolean }
/** A home as it was once. */
export type Version = { n: number; note: string; off: Off[]; at: number }
/** One's land with another home on it, in feet with north up. why: what is in the way, if anything is; yard: the house alone would fit. */
export type Change = { lot?: Point[]; /** Empty if it goes on another lot than the one they live on now. */ was: Point[]; will: Point[]; /** The garages and sheds that stand by themselves, now and then. */ had?: Point[][]; more?: Point[][]; /** It would stand on a street. */ road?: boolean; why?: string; yard?: boolean; /** What of its fences and plants has no room there and is left out. */ left?: string[]; /** All of it without that. */ plan?: Plan }
/** A blueprint on a tile, and where on that tile it stands. */
export type Lot = { id: string; spot: Spot; who: string | null; /** How often it was changed where it stands. */ built?: number; /** Another one after every change of it, for whoever keeps its plan. */ mark?: string; /** Only seen from outside: the plan has nothing of its rooms, and its doors stay shut. */ shut?: boolean; /** Whose work it is, if nobody lives in it: an admin put it on a free lot. */ made?: Made }
/** Of a claim, what the other players get to know. Whose it is only housemates are told, and whoever has a key: who and name are empty for everybody else. */
export type Held = { plot: string; who: string; name: string; /** One lives on it, also if it belongs to somebody one lives with. */ home?: boolean; /** When it was claimed, in seconds, for those who are told whose it is. */ since?: number; /** Whose work the home is that stands there, if it is one from the Editor. */ made?: Made }
/** What a page gets for one tile. east and south: how far it is to the next ones. */
export type WorldTile = MapTile & { east: Point; south: Point; lots: (Lot & { outline: Point[]; /** What the map has there, which stands in until the home is built. */ before?: MapTile['buildings'] })[]
  /** Where cars get to those homes, and to those just over the edge. */
  paved?: Point[][]
  /** Trees that really stand there: where, and how high in feet. None if nobody knows. */
  grown: [x: number, z: number, high: number][] | null
  /** Who has how much land, without who they are. */
  plots: Plot[]
  /** The traffic lights and stop signs of the map, also those a little past the edge. */
  signs?: Sign[]
  /** And which of the lots belong to players. */
  held: Held[]
  /** That more will be known in a moment. */
  more: boolean }
/** A famous thing: where it stands, its turn on the plan, and how high the land is there. */
export type Standing = { id: string; at: Where; turn: number; high: number; /** For a capitol: what it is like, from its file. */ capital?: { region: string; building: Building }; /** The model that stands there in the place of ours. */ work?: Stood; /** It was put away, and nothing stands there. */ gone?: true }
/** Such a model: what it is called unless it has the name of ours, the room it takes, whose work it is, and since when it is there. */
export type Stood = { model: string; name?: string; clear: [x: number, z: number, r: number][]; pad: [half: number, deep: number]; credit: Credit; by?: string; since: number }
/** A Visitors' Bureau, for whoever looks for one. turn: on the plan. next: what it stands next to. */
/** Where a state or a country is run from: its building and its city. wide: feet along the front. drawn: which of the landmarks it is, or nothing. */
export type Seat = { region: string; name: string; city: string; lat: number; lon: number; wide: number; /** Feet from its front to its back, and its turn: degrees clockwise from a front that looks south. */ deep: number; turn: number; drawn: string; /** The state or country, and what its hall is like inside. */ of: string; style: Building['style']; stone?: string; dome?: string; high?: number }
/** A landmark that the tour goes to. */
export type Sight = { id: string; at: Where; turn: number; /** Nothing stands there at the moment. */ gone?: true; /** How large it is, in feet, for a model that the game doesn't know. */ size?: number; /** For one that was added: what it is called, and where it is. */ name?: string; near?: string; country?: string }
export type Post = { id: string; at: Where; turn: number; next: { name: string; kind: string; at: Where } | null; /** Feet from where one asked, as the crow flies. */ far: number; /** Where its door leads: the capital of the state or country. here: this is the counter under the capitol itself, and `at` is where one comes up in front of it. */ capital: { region: string; name: string; city: string; here: boolean; lines: string[]; building?: Building } | null }
/** A place where the world is worn thin, which anybody can put a tap on. next: what it stands next to, if it stands next to anything. */
export type Worn = { id: string; kind: 'wet' | 'hot'; at: Where; turn: number; next: string; /** Feet from where one asked, as the crow flies. */ far: number }
/** A shop around here, under the name that is ours. */
export type Place = Omit<Shop, 'at'> & { at: Where; /** Feet from where one asked, as the crow flies. */ far: number }
/** Who one is here. home.yaw: unless there is no front to face. kept: what one carries from one device to the next. */
export type Me = { id: string; name: string; looks: Looks | null; host: boolean; /** Looks after this world, as its host does. */ admin: boolean; /** Whether they may have everything at once: admins, and anybody while the game is being built. */ god: boolean; /** The server is for working on the game: what is still to come is shown in full. */ dev?: boolean; /** Whose world this is. */ of: string; /** None for whoever came by a link and never chose a password. */ email?: string; /** Whether they have shown that it is theirs. */ confirmed: boolean; home: { at: Where; yaw: number | null; plot: string } | null; /** Whose home that is. */ household: Lives | null; /** Who would like them to move in. */ asked: Asker[]; /** Where homes may stand in this world, if not anywhere: 'us'. */ homesIn?: string; /** They have an account from before anybody was asked when they were born, and say so before anything else. */ ask?: boolean; /** They have to choose a new password, before even that. Until then the server tells them nothing else. */ renew?: boolean; /** Under 18: the street they live on is picked for them. */ minor?: boolean; kept: Kept }
/** The home one lives in. mine: it is one's own. stands: another one whenever the house or its place is. place: counts those who live there. own: there is a house of one's own to move back into, and kept is the lot it stands on. */
export type Lives = { owner: string; name: string; mine: boolean; stands: string; place: number; own?: boolean; kept?: string; /** How many homes of their own an admin took off the street. */ barred?: number; /** Whose work the house is. */ made?: Made }
/** What a lot costs whoever moves there, and whether the one they have is free for others then. */
export type Terms = { price: number; leaves: boolean }
/** A lot that was picked for somebody under 18, with the streets around it. town: the capital it is near. */
export type Picked<Street> = { at: { lat: number; lon: number }; name: string; town: string; street: Street }
/** A lot, before one does anything about it. made: whose work the house on it is, as far as one may know. why: nobody can live there. */
export type AboutLot = Terms & { made?: Made; at: { lat: number; lon: number }; why?: string }
export type Asker = { id: string; name: string }
/** And everybody in it. asked and links are for the owner alone. */
export type Household = Lives & { people: Asker[]; asked: Asker[]; links: number }
/** What one has to do with somebody: asked is by oneself, and asks by them. */
export type Tie = 'friend' | 'asked' | 'asks' | 'blocked'
/**
 * Where somebody is while they play, as far as one may know. Nothing in it: that they play, and no more. spot: for whoever may know where they live,
 * and at a landmark. out: what they are close to, off the earth. place: the name of a landmark, or "visitors" for a Visitors' Bureau. apart: one would
 * see them, but the place is full, and they are in another copy of it.
 */
export type At = { spot?: Where; out?: string; place?: string; home?: boolean; apart?: boolean }
export type Member = { id: string; name: string; at?: At }
/** An invitation into a party. with: who else is in it. */
export type Bid = { party: string; by: Member; with: string[]; at: number }
/** The party one is in, if any, whom it has asked, and those one may come into. */
export type Party = { id?: string; lead?: string; people: Member[]; asked: Member[]; bids: Bid[]; most: number }
/** What one sees of somebody by standing next to them. */
export type Face = { id: string; name: string; looks: Looks | null; host?: boolean; admin?: boolean }
/** Somebody one has something to do with, or whose username one typed. home: only for housemates, and for whoever has a key to it. at: where they are, while they play, for those, friends and the party, each as far as they may know. */
export type Somebody = { id: string; name: string; host: boolean; admin?: boolean; /** Shut out right now. Only admins are told. */ banned?: boolean; tie?: Tie; /** Since when one of the two waits for an answer, and until when that stands. */ asked?: { at: number; until: number }; looks: Looks | null; lots: number; /** Whose home they live in, if not their own. */ with?: string; /** Who gets their home if they are shown out. */ heir?: string; home: { at: Where; yaw: number | null; /** The house this world is laid out from. */ first?: boolean; /** Their way down, on the plan of that home. */ hatch?: Placed } | null; /** In the same party. */ party?: boolean; at: At | null }
/** What lets somebody's AI in. */
/** key: one that was made by hand, before apps could sign in. host: where an app is, and may: what the player ticked. */
export type Agent = { id: string; name: string; key: boolean; host: string; may: string[]; created_at: number; seen_at: number | null }
/** A player's page. Nothing in it says where they live, where they are, or how much money they have. won: the day they reached each step of an achievement, in seconds. since: the month they came. */
export type Profile = { id: string; name: string; looks: Looks | null; host?: boolean; admin?: boolean; since: number; won: Record<string, number[]>; title: string; /** n: how much. place: whether that is the most, and of: among how many players who have any. */ numbers: Record<string, { n: number; place: number; of: number }> }
/** Somebody on the list of the best at something. */
export type Best = { name: string; n: number; place: number }
export type Called = { name: string; of: string | null }
export type Sky = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow'
/** cloud: from 0 to 1. hard: how hard it rains or snows, from 0 to 1. wind in feet a second, temperature in °F. */
export type Outside = { sky: Sky; say: string; cloud: number; hard: number; wind: number; temperature: number; day: boolean; thunder: boolean; /** How many seconds its clocks are ahead of Greenwich. */ clock: number | null }
/** What a page gets: the ones with a name, and the two swarms. */
export type Orbits = { named: Partial<Record<CraftId, Elements>>; gps: Elements[]; starlink: Elements[] }
export type Found = { id: string; who: string; owner: string; at: number }
export type Session = { id: string; name: string; created_at: number; seen_at: number; /** The player. */ account: string }
export type SavedLayout = { id: string; name: string; data: Layout; revision: number; /** The one the house is furnished by, for everyone who visits. */ on: boolean; created_at: number; updated_at: number }
export type Status = 'open' | 'doing' | 'done'
/** of and at: for a still taken from a video, which one and how many seconds in. */
export type Media = { id: string; type: string; size: number; of: string | null; at: number | null }
export type Followup = { id: string; text: string; room: string | null; status: Status; source: string; result: string | null; created_at: number; updated_at: number; media: Media[] }
export type HouseEvent = { source: string; type: string; text: string | null; at: number }
export type Message = { kind: 'states'; states: States } | { kind: 'changed'; what: 'followups' | 'layouts' | 'lab' | 'world' | 'people' | 'about' | 'outposts' | 'finds' | 'story' | 'offer' | 'unread' | 'brought' | 'all' } | { kind: 'event'; event: HouseEvent } | { kind: 'said'; said: Said } | /** They were signed out by an admin. */ { kind: 'out' }
/** A line of the chat. It is text and never anything else. news are from the server itself. whose: whom it was whispered to. admin: the server says that whoever said it looks after this world. */
export type Said = { id: string; who: string; name: string; admin?: boolean; to: 'near' | 'friends' | 'party' | 'whisper' | 'news'; whom?: string; whose?: string; text: string; at: number }
/** Something to type instead of a line. whom: a username comes first. */
export type Command = { name: string; also?: string[]; args?: string; say: string; whom?: boolean; admin?: boolean }
export type Chat = { commands: Command[]; said: Said[]; /** How long a line may be. */ most: number }
/** What comes of a line: it was said, there is something to read, or something for the browser to do. */
export type Answer = { said?: Said; say?: string[]; do?: 'god' | 'visit'; who?: string; on?: boolean }
/** Keys to homes: whose one has, and who has one to one's own. */
export type Keyring = { mine: Asker[]; given: Asker[] }
/** What somebody reported, with the last lines they heard. of: the id of the one it is about. */
export type Report = { id: string; who: string; whom: string; of: string; /** The home of theirs that it is about. */ home?: string; why: string; said: { to: string; text: string; at: number }[]; at: number }
/** What an admin did. */
export type Noted = { id: string; who: string; did: string; whom?: string; note?: string; at: number }
