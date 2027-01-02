/**
 * Whose shop it is. The map is full of real shops, and here none of them is anybody's but ours. What a real chain sells, and which one it
 * is, decides which of our brands it becomes: every trade with many chains has more than one, so that two of them across the street from
 * each other are not the same shop twice. A shop that is no chain gets a name of its own, from names.ts. Which shop has which is worked
 * out in whose.ts. A real name is only ever read, to find out what something is: nothing that leaves this file has one in it.
 *
 * To add a chain, put it into the `is` of one of our brands in OURS. To add a brand, add a line there; the first one of a trade is also
 * the one for lists. A brand sounds like a real business, and the joke is in what it says of itself. To add a trade: a word in TRADES, how the map calls it in SHOP or AMENITY, names in names.ts, a picture in ICONS
 * (scene/earth/signs.ts) and what its front is like in FRONTS (rules/earth/fronts.ts). Then `make content`.
 */
import { named } from './names'

export const TRADES = {
  groceries: 'Groceries', hardware: 'Hardware', coffee: 'Coffee', food: 'Food', fuel: 'Gas', bank: 'Bank', pharmacy: 'Pharmacy', library: 'Library', cinema: 'Cinema', clothes: 'Clothes', doctor: 'Clinic',
  school: 'School', gym: 'Gym', park: 'Park', garage: 'Garage', oil: 'Oil change', tires: 'Tires', parts: 'Car parts', dealer: 'Car dealer', luxury: 'Luxury cars', cycles: 'Motorcycles', wash: 'Car wash', salon: 'Hair and nails', pets: 'Pets', sports: 'Sports', stuff: 'Shop',
  burgers: 'Burgers', pizza: 'Pizza', tacos: 'Tacos', noodles: 'Noodles', ice: 'Ice cream', donuts: 'Donuts',
  bar: 'Bar', pub: 'Pub', club: 'Nightclub', garden: 'Beer garden', theater: 'Theater',
  trattoria: 'Trattoria', bistro: 'Bistro', sushi: 'Sushi', curry: 'Curry', steak: 'Steakhouse', seafood: 'Fish', chicken: 'Chicken', kebab: 'Kebab', sandwiches: 'Sandwiches', tea: 'Tea',
  bakery: 'Bakery', sweets: 'Sweets', butcher: 'Butcher', greens: 'Fruit and vegetables', corner: 'Corner shop', wine: 'Wine', florist: 'Flowers', books: 'Books', optician: 'Glasses', laundry: 'Laundry',
  hotel: 'Hotel', souvenirs: 'Souvenirs', jewelry: 'Jewelry', furniture: 'Furniture', phones: 'Phones and gadgets', toys: 'Toys', shoes: 'Shoes', beauty: 'Beauty', bikes: 'Bicycles', antiques: 'Antiques', kiosk: 'Newsstand', office: 'Office', post: 'Post office',
  bowling: 'Bowling', pool: 'Pool hall', arcade: 'Arcade', lasertag: 'Laser tag', rink: 'Skating rink', escape: 'Escape room', art: 'Gallery', vacant: 'For lease',
} as const
export type Trade = keyof typeof TRADES
/** Where one gets something to eat: whoever orders in has it brought from one of these. */
export const EATS: Trade[] = ['food', 'burgers', 'pizza', 'tacos', 'noodles', 'ice', 'donuts', 'trattoria', 'bistro', 'sushi', 'curry', 'steak', 'seafood', 'chicken', 'kebab', 'sandwiches']
/** What somebody may well sell at home, so that the map has it in a house. Everything else is in no small building that says nothing of itself. */
export const HOMELY: Trade[] = ['salon', 'beauty', 'office', 'doctor', 'pets', 'garage', 'gym', 'antiques', 'stuff', 'phones', 'bikes', 'toys', 'sports', 'clothes', 'florist', 'sweets', 'tea', 'furniture', 'wash']
/** What takes half a strip mall, where every other shop has a door and a window. */
export const ANCHORS: Trade[] = ['groceries', 'furniture', 'cinema', 'bowling', 'gym', 'hardware', 'clothes', 'sports', 'rink', 'lasertag', 'arcade', 'dealer', 'luxury']
/** What is next door in a strip mall, where the map doesn't say. */
export const FILLERS: Trade[] = ['salon', 'laundry', 'phones', 'optician', 'beauty', 'office', 'books', 'shoes', 'toys', 'jewelry', 'florist', 'sweets', 'stuff', 'antiques']
/** sign: what the letters over the door say. band: the color the shop is known by, and that of the letters on it. chain: one of ours, and not a single shop. */
export type Brand = { name: string; sign: string; say: string; band: `#${string}`; ink: `#${string}`; chain?: true }

/** Our own, by trade, and which real chains become which: by a piece of their name, in small letters. The first line that fits counts. */
const OURS: [trade: Trade, name: string, say: string, band: Brand['band'], ink: Brand['ink'], is?: RegExp][] = [
  ['corner', 'Cornerlight', 'Always open. We lost the key', '#2f7d4a', '#fff0b0', /7.?eleven|\bcircle k\b|セブン|\bspar\b|\bnisa\b|\bwawa\b|\bsheetz\b/],
  ['corner', 'Milk & Matches', 'Also open for other milk', '#2f6fae', '#ffffff', /family ?mart|ファミリーマート|carrefour (express|city)|tesco express|co.?op food|\bspati\b|ah to go/],
  ['corner', 'Quarter Past', 'Closed from four to ten past', '#c23b45', '#fff3d6', /\blawson\b|ローソン|ministop|ミニストップ|franprix|monop'|sainsbury'?s local|\blittle waitrose\b/],
  ['fuel', 'Glug', 'Gas, snacks, and a smell', '#5f3a9c', '#c8f04a', /maveri[ck]k?\b|chevron|\bshell\b|phillips 66|conoco|holiday (oil|station)|\barco\b|\beni\b|\baral\b/],
  ['fuel', 'Fullwell', 'It says full. It means nearly', '#d8502f', '#fff3d6', /exxon|\bmobil\b|sinclair|speedway|\besso\b|total ?energies|\brepsol\b|\bavia\b|common cents/],
  ['fuel', 'Longhaul', 'Showers, pie, and a parking lot the size of Delaware', '#274a8f', '#ffd23f', /love'?s travel|flying j|pilot travel|ta travel|petro stopping|kwik trip|\bbuc.?ee/],
  ['fuel', 'Sunmile', 'For the last mile', '#1f6f78', '#ffe27a', /texaco|valero|\bbp\b|top stop|\bq8\b|\beneos\b|\bidemitsu\b|\btamoil\b/],
  ['groceries', 'Plenty Foods', 'Most of what you came for', '#2f8f5b', '#fff3c4', /smith'?s|walmart|harmons|kroger|safeway|publix|ridley'?s|\btesco\b|carrefour|albert heijn|\bconad\b|\bedeka\b|\blife supermarket/],
  ['groceries', 'Broadcart', 'It is in the other aisle', '#c8452f', '#fff0cf', /\btarget\b|albertsons|macey'?s|winco|lee'?s market|sainsbury|auchan|\brewe\b|\bcoop\b|\bseiyu\b|\bjumbo\b|\besselunga\b/],
  ['groceries', 'Basket & Co.', 'You came in for bread', '#23568c', '#ffe9a8', /\baldi\b|\blidl\b|\bnetto\b|\bpenny\b|\beurospin\b|leader price|\bcasino\b|\bdirk\b|\biceland\b|\basda\b/],
  ['groceries', 'Bulkhead Wholesale', 'You only needed one', '#3a4658', '#ffcf4a', /costco|sam'?s club|bj'?s wholesale|\bmakro\b|\bmetro cash|restaurant depot/],
  ['groceries', 'Thistle & Oat', 'It is good for you. It tastes like it', '#6f8f3a', '#fffbe6', /whole foods|trader joe|sprouts|fresh market|waitrose|marks (&|and) spencer|m&s (food|simply)|monoprix|bio ?c('| )?bon|naturalia|biocoop/],
  ['hardware', 'Nail & Timber', 'You will be back twice today', '#1f7f8c', '#ffd23f', /home depot|ace hardware|harbor freight|sherwin|leroy merlin|\bb&q\b|\bobi\b|\bgamma\b/],
  ['hardware', 'Board & Bolt', 'We have the right screw as well. Somewhere', '#c9641f', '#fff1cf', /lowe'?s|true value|menards|tractor supply|castorama|screwfix|\bbauhaus\b|\bpraxis\b|bricorama/],
  ['donuts', 'The Hole Dozen', 'We sell what is around them', '#d96aa8', '#fff3d9', /dunkin|krispy kreme|crumbl|daylight donuts|insomnia cookies/],
  ['ice', 'Cold Snap', 'Ow. Worth it. Ow', '#59b9d6', '#fff7fb', /baskin|dairy queen|cold stone|ben (&|and) jerry|h(ä|a)agen|nielsen'?s|menchie'?s|yogurtland/],
  ['coffee', 'Moonbean', 'Roasted on the dark side', '#5a3a28', '#ffe2b0', /starbucks|スターバックス|dutch bros|tim hortons|\bdoutor\b|ドトール/],
  ['coffee', 'Daybreak Coffee', 'Wrong name, right cup', '#2f6d66', '#ffeec4', /\bswig\b|\bsodalicious|fiiz|beans (&|and) brews|costa( coffee)?\b|columbus caf|\btully'?s|タリーズ|coffee ?company/],
  ['coffee', 'Brisk', 'With an extra shot, and mild panic', '#c0562f', '#fff0d2', /caff(e|è) nero|\bpeet'?s\b|\bblank street\b|gregory'?s coffee|saint marc|excelsior caf|starbucks reserve/],
  ['tea', 'Steep', 'Like the price', '#3f7a5c', '#f7f0cf', /\bgong cha\b|\bpalais des th|mariage fr|\bwhittard\b|kusmi|kung fu tea|\bt2 tea\b/],
  ['pharmacy', 'Wellby', 'Feel better. Or at least different', '#2f9a94', '#ffffff', /walgreens|^boots( (the chemist|pharmacy))?$|\bfarmacie comunali|citypharma|matsumoto ?kiyoshi|マツモトキヨシ/],
  ['pharmacy', 'Carrow Drugs', 'With food. Without joy', '#b8404a', '#fff6ec', /\bcvs\b|superdrug|\bsundrug\b|サンドラッグ|\bkruidvat\b|\bdm\b/],
  ['pharmacy', 'Mendwell', 'May cause drowsiness. So may the line', '#4a62a8', '#fff3c9', /rite aid|duane reade|welcia|ウエルシア|\betos\b|rossmann|lloyds ?pharmacy/],
  ['garage', 'Clunk', 'We hear it too', '#33363f', '#ffb020', /\bmidas\b|meineke|\bnorauto\b|christian brothers auto/],
  ['garage', 'Fairly Good Auto', 'It was fine before, you say', '#2b5f8c', '#ffe1a0', /aamco|maaco|caliber collision|feu vert|\bspeedy\b/],
  ['oil', 'Dipstick Oil & Lube', 'Stay in the car. He is under it', '#c9821f', '#2a2a31', /jiffy|valvoline|grease monkey/],
  ['oil', 'Quick Quart', 'Ten minutes, and a talk about your filter', '#b8322e', '#fff1cf', /take 5|express oil|oil can henry|mister? lube/],
  ['tires', 'Roundabout Tire', 'They are round again', '#c2402f', '#ffffff', /big o tires|discount tire|goodyear|kwik.?fit|mavis (discount )?tire/],
  ['tires', 'Tread Co.', 'You have five. You have looked at four', '#26262e', '#ffd23f', /les schwab|firestone|bridgestone|michelin\b|euromaster|america'?s tire/],
  ['parts', 'Spares & Co.', 'What year? What half of the year?', '#c8452f', '#fff0cf', /auto ?zone|napa auto|advance auto|euro car parts/],
  ['parts', 'Spark & Bracket', 'It fits. You may need a hammer', '#2f6b4f', '#fff3c4', /o'?reilly|pep boys|carquest|\bhalfords\b/],
  ['luxury', 'Velluto', 'You may look. With your hands behind your back', '#1d1d26', '#e8c97a', /ferrari|lamborghini|maserati|bugatti|pagani|koenigsegg|alfa romeo/],
  ['luxury', 'Halcyon Motorcars', 'It does forty in the garage', '#7a1f2b', '#f4e6c8', /porsche (cent|zentrum|of )|bentley motors|rolls.?royce|aston martin|lotus cars/],
  ['cycles', 'Iron Pigeon', 'It leaks so that you know there is oil in it', '#26262e', '#ff9a3d', /harley.?davidson|indian motorcycle/],
  ['cycles', 'Apex & Elbow', 'Knee down. Not that far', '#b8322e', '#fff1cf', /ducati|\bktm\b|kawasaki|yamaha motor|triumph motor|aprilia|moto guzzi|royal enfield/],
  ['dealer', 'Mileage Motors', 'He has to talk to his manager', '#24476b', '#ffe9b0', /\b(toyota|honda|nissan|hyundai|subaru|mazda|volkswagen|renault|peugeot|citro(e|ë)n)\b|^kia\b/],
  ['dealer', 'Second Owner', 'One careful owner. And then him', '#8c2433', '#fff1cf', /carmax|carvana|\b(chevrolet|cadillac|chrysler|jeep|buick|lexus|mercedes|audi|bmw|tesla|volvo)\b|^ford$|^dodge$/],
  ['wash', 'Sudsy', 'It will rain tomorrow', '#2f8fd0', '#ffffff', /quick quack|mister car ?wash|zips car ?wash|tommy'?s express|tagg.?n.?go/],
  ['burgers', 'Flame & Bun', 'Flame something. Possibly grilled', '#c92f2a', '#ffe066', /mcdonald|マクドナルド|culver'?s|arctic circle|hardee'?s|in.?n.?out|jack in the box|hires big h|^quick$/],
  ['burgers', 'Big Stack', 'One more. It will hold', '#d98324', '#3a1f14', /burger king|wendy'?s|carl'?s jr|freddy'?s|whataburger|white castle|\bmos ?burger|モスバーガー|\bwimpy\b/],
  ['burgers', 'Rollerskate Drive-In', 'She has only dropped it twice', '#1f7f9a', '#ffe9c2', /\bsonic\b|\ba ?&(amp;)? ?w\b|checkers|rally'?s/],
  ['burgers', 'Bun & Done', 'Eight minutes, start to napkin', '#2f6b52', '#ffeaa8', /five guys|shake shack|smashburger|\bbyron\b|honest burgers|big fernand|habit burger|fatburger|red robin/],
  ['chicken', 'Cluckworth’s', 'Some of the bird. We will not say which', '#b8322e', '#fff4d8', /chick.?fil|\bkfc\b|ケンタッキー|kentucky fried|\bchurch'?s chicken|\bnando/],
  ['chicken', 'Drum & Thigh', 'It walked a lot', '#e08a28', '#4a1a12', /popeyes|raising cane|wingstop|bojangles|zaxby|torikizoku|鳥貴族/],
  ['pizza', 'Crustworthy', 'Eight slices. Always eight', '#2e7d4f', '#fff1c9', /pizza hut|papa john|marco'?s pizza|pizza ?express/],
  ['pizza', 'Pronto Pie', 'He is just around the corner', '#285a9c', '#ffe08a', /domino|papa murphy|pizza ?pilgrims|pizza[- ]?la\b/],
  ['pizza', 'Big Wheel Pizza', 'It did not fit through the door', '#c23b2e', '#ffe6a8', /round table|little caesar|sbarro|\bmod pizza|blaze pizza|cici'?s/],
  ['tacos', 'Taco Union', 'It falls apart. That is how you know', '#e8892b', '#fff6df', /taco bell|taco time|chipotle|costa vida|del taco|o'?tacos/],
  ['tacos', 'Casa Verdina', 'The guac is extra. It is always extra', '#5a8a3a', '#fff3c0', /cafe rio|qdoba|\bmoe'?s southwest|tortilla mexican|\bwahaca\b/],
  ['noodles', 'Slurp House', 'Loud is polite', '#8c2f5c', '#ffd9a0', /panda express|wagamama|noodles? (&|and) co|\bichiran\b|一蘭|\bippudo\b|一風堂|yoshinoya|吉野家|sukiya|すき家|wok to walk/],
  ['sushi', 'Round Sushi', 'Round and raw. Mostly round', '#27506e', '#ffe9d2', /yo!? ?sushi|sushi ?shop|sushiro|スシロー|kura sushi|くら寿司|itsu\b|genki sushi/],
  ['sandwiches', 'Breadline Subs', 'Two breads, and something in between', '#2f7a4a', '#ffe36a', /subway|サブウェイ|jimmy john|jersey mike|quiznos|firehouse subs/],
  ['sandwiches', 'Heel & Crust', 'The middle bit is the good bit', '#7a2f3f', '#ffeccb', /pret a manger|zupas|panera|\bpaul\b|brioche dor|\bgreggs\b|\beat\.|schlotzsky/],
  ['food', 'Grubb’s Diner', 'It is hot, and it is food', '#d8432f', '#ffe07a', /arby'?s|denny'?s|デニーズ|\bihop\b|waffle house|gusto|ガスト|saizeriya|サイゼリヤ|flunch|\bautogrill\b/],
  ['food', 'Booth & Skillet', 'All sixty pages of the menu are laminated', '#3a5a86', '#ffe9b4', /applebee|chili'?s|olive garden|cheesecake factory|hippopotamus|buffalo grill|\bprezzo\b|\bzizzi\b|cracker barrel|\bpizza e/],
  ['bank', 'First Certain Bank', 'Your money is probably here', '#24476b', '#e9f3ff', /wells fargo|zions|bank of america|\bbarclays\b|bnp paribas|\bunicredit\b|\bing\b|\bmufg\b|三菱/],
  ['bank', 'Fine Print Savings', 'You did read it', '#7a2436', '#ffeed2', /\bchase\b|\bhsbc\b|soci(é|e)t(é|e) g(é|e)n(é|e)rale|intesa|\bsantander\b|\bmizuho\b|みずほ|abn amro/],
  ['bank', 'Yours & Mine Credit Union', 'Mostly yours. Four per cent of the time', '#2f6b4f', '#f6f0c9', /america first credit|mountain america|navy federal|\btd bank\b|\blloyds\b|cr(é|e)dit agricole|\brabobank\b|\bmps\b|三井住友|\bcitibank\b/],
  ['cinema', 'Grand Nine Cinemas', 'The popcorn is the good part', '#7a1f3a', '#ffd23f', /\bamc\b|cinemark|\bodeon\b|\bugc\b|\btoho\b/],
  ['cinema', 'Row Q Theatres', 'Behind somebody tall', '#2b2f5c', '#ffb46a', /megaplex|regal cinema|\bvue\b|\bpath(é|e)\b|\bmk2\b|cineworld|gaumont/],
  ['gym', 'Grunt', 'Pick it up. Put it down. Pay monthly', '#e2662c', '#fff6ea', /vasa|planet fitness|crunch|\beos fitness|basic.?fit|puregym|\banytime fitness/],
  ['gym', 'Ironwell Fitness', 'It was leg day yesterday', '#3a3f4a', '#c8f060', /gold'?s gym|orangetheory|fitness park|the gym group|equinox|virgin active|\bneoness\b/],
  ['pets', 'Good Boys Pet Supply', 'Cats too, officially', '#4a78c5', '#fff3c4', /petsmart|petco|banfield|petsense|maxi ?zoo|pets at home/],
  ['shoes', 'Left & Right', 'In that order', '#3f3a5c', '#ffe3a8', /foot ?locker|\bdsw\b|payless|famous footwear|\bclarks\b|\bskechers\b|\bgeox\b|\babc.?mart\b|\bbata\b/],
  ['clothes', 'Sleeves', 'Two on everything', '#d65a8c', '#fff6fa', /old navy|\bross\b|\bh ?(&|and) ?m\b|\bgap\b|\bprimark\b|\bkiabi\b|deseret industries/],
  ['clothes', 'Sandstone', 'The same, but beige. Now in sand', '#b59a78', '#fffaf0', /\bzara\b|\bmango\b|massimo dutti|\bcos\b|\bmuji\b|無印良品|banana republic|\bnordstrom\b|\bsandro\b/],
  ['clothes', 'Thread Bin', 'It shrank. You did not grow', '#2f7a8c', '#fff1c4', /uniqlo|ユニクロ|\bgu\b|t\.?j\.? ?maxx|t\.?k\.? ?maxx|marshalls|goodwill|\bc ?& ?a\b|\bbershka\b|pull ?& ?bear/],
  ['clothes', 'Pell & Marrow', 'Four floors. The one you want is on five', '#23232b', '#f0d9a0', /kohl'?s|macy'?s|galeries lafayette|printemps|selfridges|john lewis|\brinascente\b|isetan|伊勢丹|bloomingdale|^coin$/],
  ['sports', 'Long Stride Sports', 'Everything for the week you start running', '#2f7f6b', '#fff1a8', /dick'?s sporting|academy sports|big 5 sport|sportsman'?s warehouse|\bal'?s sporting|decathlon|sports direct/],
  ['sports', 'Summit & Stream', 'A personal worst. But you came', '#c2402f', '#ffffff', /\brei\b|scheels|golf galaxy|pga tour superstore|\bnike\b|\badidas\b|\bjd sports\b|go sport|intersport/],
  ['furniture', 'Flat & Square', 'One screw left. It is not a spare', '#2a5ea8', '#ffd84a', /\bikea\b|conforama|maisons du monde|^but\b|nitori|ニトリ|\bjysk\b|ashley (home|furn)/],
  ['phones', 'Fullbars', 'Low battery? We know a cable', '#3a3f4a', '#8fe8a0', /best buy|\bapple\b|\bfnac\b|\bdarty\b|\bcurrys\b|media ?markt|bic camera|ビックカメラ|yodobashi|ヨドバシ/],
  ['phones', 'Signal Hill Wireless', 'Stand by the window', '#c23a6b', '#fff0e0', /\bt.?mobile|verizon|\bat ?(&|and) ?t\b|vodafone|\borange\b|\bsfr\b|\bee\b|\bo2\b|softbank|ソフトバンク|docomo|ドコモ|\btim\b|bouygues/],
  ['toys', 'Some Assembly Toys', 'And some tears', '#e0a82a', '#3a2350', /\blego\b|toys ?.?r.? ?us|hamleys|la grande r(é|e)cr(é|e)|jou(é|e)club|smyths/],
  ['beauty', 'Veloura', 'It smells expensive. It is', '#2b2430', '#f6d5c0', /sephora|\bulta\b|marionnaud|nocib(é|e)|\bkiko\b|douglas\b|l'?occitane|yves rocher|the body shop|\blush\b/],
  ['books', 'Spine & Page', 'It is how you see them all day', '#1f5a4a', '#ffeebf', /barnes (&|and) noble|waterstones|gibert|feltrinelli|kinokuniya|紀伊國屋|book ?off|ブックオフ|\bfoyles\b/],
  ['optician', 'Lens & Line', 'Better, or worse? And now?', '#2b7a6b', '#ffffff', /specsavers|vision express|\bafflelou\b|krys\b|\batol\b|optic 2000|lenscrafters|\bjins\b|zoff\b|\bgrandvision|pearle/],
  ['bakery', 'Oven & Daughter', 'We talk about it at four in the morning', '#8a5a34', '#ffeccb', /le pain quotidien|\bgail'?s\b|eric kayser|andersen bakery|\bbackwerk\b|great harvest/],
  ['wine', 'Second Bottle Wine & Spirits', 'The first one was fine', '#5c1f34', '#f3dcae', /\bnicolas\b|majestic wine|\bgall ?(&|en) ?gall|total wine|\blavinia\b/],
  ['hotel', 'Adequate Suites', 'They have walls', '#2f4f7a', '#ffeec0', /holiday inn|hampton|best western|\bibis\b|novotel|premier inn|travelodge|courtyard|toyoko inn|東横|\bapa hotel|アパホテル|\bnh\b/],
  ['hotel', 'The Larkmoor Grand', 'Late checkout is at eleven', '#5a2438', '#f3d79a', /hilton|marriott|hyatt|sheraton|westin|intercontinental|sofitel|\britz\b|four seasons|pullman|\bmelia\b|radisson/],
  ['hotel', 'Roadlight Motel', 'Two queens, and a kettle. Nobody is sure about the kettle', '#c2602c', '#fff2cf', /motel 6|super 8|days inn|la quinta|econo ?lodge|comfort inn|red roof|quality inn|knights inn|rodeway/],
  ['hotel', 'Top Bunk Hostel', 'Mind the ceiling', '#2f8a7a', '#fff0a8', /hostelling international|generator\b|\bmeininger|\byha\b|st\.? christopher'?s|\ba&o\b|auberge de jeunesse/],
  ['post', 'Parcel & Post', 'Sorry we missed you. We did not ring', '#c99a22', '#2a2a38', /\busps\b|\bfedex\b|\bups\b|\bdhl\b|mondial relay/],
  ['office', 'Deskworks', 'Reply all. Please stop', '#3f566e', '#eaf3f7', /regus|wework|\bspaces\b/],
  ['stuff', 'Things & More', 'You needed one of these', '#c9771a', '#ffe9b0', /dollar (tree|general)|family dollar|hobby lobby|michaels|staples|office depot|don quijote|ドン・キホーテ|\baction\b|poundland/],
  ['stuff', 'Dollar Drawer', 'Dig', '#2f7f9a', '#fff1c9', /five below|big lots|daiso|ダイソー|flying tiger|\bhema\b|\bgifi\b|wilko|søstrene/],
  ['bowling', 'Gutterball Lanes', 'The bumpers are for everybody', '#1f4f7a', '#ffd23f', /\b(amf|bowlero|main event|lucky strike|round ?1|hollywood bowl|tenpin)\b|ラウンドワン/],
  ['arcade', 'Quarterland', 'It ate your quarter. It does that', '#4a2a7a', '#5ff0d0', /dave (&|and) buster|chuck e|\bround ?one\b|taito|タイトー|\bgigo\b|namco|namja|アドアーズ/],
  // for lists of what there is around; over its door each has a name of its own
  ['theater', 'Mostly Standing', 'Three hours. One interval. No refunds', '#8c2433', '#ffe2a0'],
  ['bar', 'Some Bar', 'It has a stool', '#7a2f4a', '#ffd27a'], ['pub', 'Some Pub', 'Older than its carpet, barely', '#1f4a3a', '#f2cf7a'], ['club', 'Somewhere Loud', 'You will hear it before you see it', '#2a1c52', '#ff5fc4'], ['garden', 'Some Benches', 'Outdoors, but with foam', '#2f6b3f', '#ffe9a8'],
  ['salon', 'Snip', 'It grows back', '#9a5bb5', '#fff6ff', /great clips|supercuts|jean louis david|toni ?(&|and) ?guy|franck provost|dessange|sport clips/],
  ['trattoria', 'Some Trattoria', 'His mother is in the kitchen', '#9c3328', '#ffe9b8'], ['bistro', 'Some Bistro', 'It comes with butter', '#6b2438', '#f7dcb0'], ['curry', 'Some Curry House', 'Mild is a matter of opinion', '#c98a24', '#fff6dc'], ['steak', 'Some Steakhouse', 'The salad is a decoration', '#2a2a31', '#f0c96a'],
  ['seafood', 'Some Fish Place', 'The lemon is included', '#23395b', '#f4e3c1'], ['kebab', 'Some Kebab', 'With everything? With everything', '#9c3328', '#ffe9b8'], ['sweets', 'Some Sweets', 'Do not chew that one', '#553a6b', '#ffe2f0'], ['butcher', 'Some Butcher', 'A pound and a bit', '#9c3328', '#ffe9b8'],
  ['greens', 'Some Greengrocer', 'It is a fruit, technically', '#2f5d43', '#f6e6b4'], ['florist', 'Some Florist', 'What did you do?', '#2f5d43', '#f6e6b4'], ['laundry', 'Some Laundry', 'Do not lean on number four', '#7fb4cc', '#22384a'], ['souvenirs', 'Some Souvenirs', 'It is a hat now', '#c98a24', '#fff6dc'],
  ['jewelry', 'Some Jeweler', 'The clocks do not agree', '#2a2a31', '#f0c96a'], ['bikes', 'Some Bike Shop', 'That noise is normal', '#1f6468', '#ffe7c2'], ['antiques', 'Some Antiques', 'The scratch is original', '#5c3d2a', '#ffe2b4'], ['kiosk', 'Some Newsstand', 'This is not a library', '#2f5d43', '#f6e6b4'],
  ['pool', 'Some Pool Hall', 'Chalk is free', '#1f5a3f', '#ffe9b0'], ['lasertag', 'Some Laser Tag', 'You are out. No, you are', '#23233a', '#7dff6a'], ['rink', 'Some Rink', 'Hold on to the edge', '#3f86b8', '#ffffff'], ['escape', 'Some Locked Room', 'The key is in there with you', '#4a3524', '#ffd27a'], ['art', 'Some Gallery', 'Please do not lean on it', '#efe9dc', '#2a2a31'],
]
/** All of ours by trade: the number of a brand is its place in here. */
export const CHAINS = {} as Partial<Record<Trade, Brand[]>>
/** What makes a chain one of ours: a trade, a number in it, and what is in its name. */
export const KNOWN: { trade: Trade; no: number; is: RegExp }[] = []
// nobody's shop, and so the same one everywhere
OURS.push(['vacant', 'For Lease', 'It has potential', '#8d9096', '#ffffff'])
for (const [trade, name, say, band, ink, is] of OURS) {
  const all = (CHAINS[trade] ??= [])
  if (is) KNOWN.push({ trade, no: all.length, is })
  all.push({ name, sign: name.toUpperCase(), say, band, ink, ...(is && { chain: true as const }) })
}
/** The one for lists. Trades without one (a school, a library) are nobody's shop. */
export const BRANDS = Object.fromEntries(Object.entries(CHAINS).map(([t, all]) => [t, all[0]])) as Partial<Record<Trade, Brand>>

/** Where one gets a drink. */
export const BARS = ['bar', 'pub', 'club', 'garden'] as const
export type Bar = (typeof BARS)[number]
export const isBar = (trade?: string): trade is Bar => (BARS as readonly string[]).includes(trade ?? '')
/** What it says over a door. sign: from the server, by way of whose.ts: below 0 one of our chains, from 1 on a name of its own. */
export function brandOf(trade: Trade, sign: number): Brand | undefined {
  const usual = BRANDS[trade]
  if (!usual) return
  if (!sign) return usual
  if (sign < 0) return CHAINS[trade]![-1 - sign] ?? usual
  const own = named(trade, Math.round(sign) - 1)
  if (!own) return usual
  return { name: own.name, sign: own.name.toUpperCase(), say: own.say, band: own.paint[0], ink: own.paint[1] }
}
/** The sign of a building. One that nobody gave a sign to, in a test or in a film, has some name of its own all the same. */
export const signOf = (b: { id: number; sign?: number }) => b.sign ?? 1 + (Math.abs(Math.round(b.id)) % 997)

/** Which of ours a chain is, by its name; null for one nobody has put on the list yet. first: only if the name begins with it, for a shop that says nothing of a brand: a street, a color or somebody's uncle can be called like a chain as well. */
export function chainOf(name = '', first = false): { trade: Trade; no: number } | null {
  const said = name.toLowerCase().replaceAll('’', "'")
  const from = said.startsWith('the ') ? 4 : 0
  const found = said && KNOWN.find(({ is }) => { const at = said.search(is); return at >= 0 && (!first || at === from || at === 0) })
  return found ? { trade: found.trade, no: found.no } : null
}
/** The chain that something on the map belongs to. */
export const chainAt = (tags: Record<string, string> = {}): { trade: Trade; no: number } | null => (tags['our:trade'] ? (tags['our:chain'] ? { trade: tags['our:trade'] as Trade, no: +tags['our:chain'] } : null) : tags.brand ? chainOf(tags.brand) : tags.shop || tags.amenity ? chainOf(tags.name, true) : tags.tourism ? chainOf(tags.name) : null)

/** What a kitchen is known for, by what the map says it cooks, or else by its name. The first line that fits counts. */
export const CUISINE: [Trade, RegExp][] = [
  ['ice', /ice_cream|gelat|glacier|frozen_yogurt|custard|eisdiele/], ['donuts', /donut|doughnut|cookie/], ['sushi', /sushi|寿司|鮨|すし/], ['noodles', /noodle|ramen|ラーメン|らーめん|soba|蕎麦|そば|udon|うどん|chinese|japanese|vietnamese|thai|korean|asian|\bpho\b|dim ?sum|中華|\bwok\b|teriyaki/],
  ['curry', /indian|curry|カレー|tandoor|pakistani|bangladeshi|nepal|masala|punjab/], ['kebab', /kebab|kebap|turkish|lebanese|falafel|d(ö|o)ner|gyros?\b|shawarma|middle_eastern/], ['pizza', /pizz/], ['trattoria', /italian|trattoria|osteria|ristorante|pasta|hostaria/],
  ['tacos', /mexican|taco|tex-mex|burrito|latin|taqueria/], ['steak', /steak|churrasc|焼肉|barbecue|\bbbq\b|argentinian|korean_bbq/], ['chicken', /chicken|poulet|\bwings\b|yakitori|焼き?鳥/], ['seafood', /seafood|fish|poisson|oyster|hu(î|i)tre|海鮮/],
  ['burgers', /burger|american|grill/], ['bistro', /french|bistro|brasserie|bouillon|regional/], ['sandwiches', /sandwich|bagel|\bdeli\b|panini|baguette/], ['tea', /\btea\b|\bth(é|e)s?\b|bubble_tea|茶/], ['bakery', /bakery|pastry|boulangerie|p(â|a)tisserie|cr(ê|e)pe|cake/],
]
/** What a garage or a car dealer really is, by its name: most of the map says no more than that it is for cars. */
export const WORKSHOP: [Trade, RegExp][] = [['cycles', /motorcycle|motor ?sports|power ?sports|choppers?\b|\b(yamaha|triumph)\b/], ['luxury', /\bexotics?\b|motorcars|(luxury|sports|classic) (auto|car|motor)|\b(porsche|bentley|lotus|lucid|mclaren)\b/], ['oil', /\blube\b|oil change|quick oil/], ['tires', /\bt(i|y)res?\b|\bpneus?\b|reifen/], ['parts', /\bparts\b|auto supply|salvage/], ['dealer', /auto sales|used cars|pre.?owned|car sales/], ['wash', /car ?wash|detailing|auto spa/]]
const workshop = (trade: Trade, name = ''): Trade => ((trade === 'garage' || trade === 'dealer') && WORKSHOP.find(([, is]) => is.test(name.toLowerCase()))?.[0]) || trade
/** Which kitchen it is, for whatever is one of them. */
function kitchen(trade: Trade, tags: Record<string, string>): Trade {
  if (trade !== 'food' && trade !== 'coffee') return trade
  const chain = chainAt(tags)?.trade
  if (chain && (chain === 'coffee' || chain === 'tea' || chain === 'bakery' || EATS.includes(chain))) return chain
  for (const said of [tags.cuisine, tags.name]) {
    const own = said && CUISINE.find(([, is]) => is.test(said.toLowerCase()))?.[0]
    // a cafe with a cake in its name is still one
    if (own && (trade === 'food' || said === tags.cuisine || ['ice', 'donuts', 'tea'].includes(own))) return own
  }
  return trade
}

export const SHOP: Record<string, Trade> = {
  supermarket: 'groceries', wholesale: 'groceries', frozen_food: 'groceries', greengrocer: 'greens', farm: 'greens', health_food: 'greens', butcher: 'butcher', bakery: 'bakery', pastry: 'bakery', coffee: 'coffee', tea: 'tea', confectionery: 'sweets', chocolate: 'sweets', ice_cream: 'ice',
  deli: 'sandwiches', cheese: 'sandwiches', seafood: 'seafood', convenience: 'corner', variety_store: 'stuff', gas: 'fuel', alcohol: 'wine', wine: 'wine', beverages: 'wine', doityourself: 'hardware', hardware: 'hardware', garden_centre: 'hardware', trade: 'hardware', paint: 'hardware', locksmith: 'hardware', electrical: 'hardware',
  chemist: 'pharmacy', hearing_aids: 'optician', optician: 'optician', medical_supply: 'pharmacy', perfumery: 'beauty', cosmetics: 'beauty', beauty: 'beauty', massage: 'beauty', hairdresser: 'salon', tattoo: 'salon',
  clothes: 'clothes', boutique: 'clothes', fabric: 'clothes', tailor: 'clothes', bag: 'clothes', leather: 'clothes', fashion_accessories: 'clothes', second_hand: 'clothes', department_store: 'clothes', mall: 'clothes', shoes: 'shoes', jewelry: 'jewelry', watches: 'jewelry',
  car_repair: 'garage', car_parts: 'parts', tyres: 'tires', car: 'dealer', motorcycle: 'cycles', bicycle: 'bikes', pet: 'pets', pet_grooming: 'pets', sports: 'sports', golf: 'sports', outdoor: 'sports', florist: 'florist', books: 'books', stationery: 'books', comics: 'books', copyshop: 'office', travel_agency: 'office', estate_agent: 'office',
  laundry: 'laundry', dry_cleaning: 'laundry', gift: 'souvenirs', souvenir: 'souvenirs', furniture: 'furniture', interior_decoration: 'furniture', bed: 'furniture', carpet: 'furniture', kitchen: 'furniture', lamps: 'furniture', houseware: 'furniture', antiques: 'antiques', art: 'art', music: 'antiques', musical_instrument: 'antiques',
  mobile_phone: 'phones', electronics: 'phones', computer: 'phones', hifi: 'phones', video_games: 'toys', toys: 'toys', games: 'toys', kiosk: 'kiosk', newsagent: 'kiosk', tobacco: 'kiosk', 'e-cigarette': 'kiosk', lottery: 'kiosk', ticket: 'kiosk',
}
export const AMENITY: Record<string, Trade> = {
  restaurant: 'food', fast_food: 'food', food_court: 'food', pub: 'pub', bar: 'bar', nightclub: 'club', biergarten: 'garden', cafe: 'coffee', ice_cream: 'ice', fuel: 'fuel', bank: 'bank', pharmacy: 'pharmacy', library: 'library', cinema: 'cinema', theatre: 'theater',
  clinic: 'doctor', hospital: 'doctor', doctors: 'doctor', dentist: 'doctor', school: 'school', kindergarten: 'school', car_wash: 'wash', veterinary: 'pets', post_office: 'post', bureau_de_change: 'bank',
}
export const LEISURE: Record<string, Trade> = { fitness_centre: 'gym', sports_centre: 'gym', bowling_alley: 'bowling', amusement_arcade: 'arcade', ice_rink: 'rink', escape_game: 'escape' }
export const TOURISM: Record<string, Trade> = { hotel: 'hotel', hostel: 'hotel', motel: 'hotel', guest_house: 'hotel' }
/** What a thing on the map is to somebody with errands, or null for everything else. */
export function tradeOf(tags: Record<string, string> = {}): Trade | null {
  // worked out already, where it was found: see found.ts
  if (tags['our:trade']) return tags['our:trade'] as Trade
  if (tags.amenity && AMENITY[tags.amenity]) return kitchen(AMENITY[tags.amenity], tags)
  // a church or a town hall sells nothing, whatever its name sounds like
  if (tags.amenity && !tags.shop) return null
  const chain = tags.brand || tags.shop ? chainAt(tags) : null
  // what sells milk beside its pumps is a corner shop as well
  if (chain && (chain.trade !== 'fuel' || tags.shop !== 'convenience')) return chain.trade
  if (tags.shop) return SHOP[tags.shop] ? workshop(SHOP[tags.shop], tags.name) : /^(no|vacant)$/.test(tags.shop) ? null : 'stuff'
  if (tags.tourism && TOURISM[tags.tourism]) return TOURISM[tags.tourism]
  if (tags.leisure && LEISURE[tags.leisure]) return LEISURE[tags.leisure]
  return tags.leisure === 'park' ? 'park' : null
}
/** What people eat where nobody says what a restaurant cooks, by the look of the region (see regions.ts): one of these, by the number of the place. Read by tradeAt in whose.ts. */
export const LOCAL: Record<string, Trade[]> = {
  rome: ['trattoria', 'trattoria', 'trattoria', 'trattoria', 'pizza', 'seafood'], paris: ['bistro', 'bistro', 'bistro', 'bistro', 'food', 'seafood'], south: ['food', 'food', 'seafood', 'trattoria', 'steak'], london: ['food', 'food', 'curry', 'bistro', 'steak', 'seafood'],
  dutch: ['food', 'food', 'bistro', 'steak', 'noodles'], central: ['food', 'food', 'food', 'trattoria', 'steak'], tokyo: ['noodles', 'noodles', 'sushi', 'sushi', 'curry', 'steak', 'chicken', 'food'],
  newyork: ['food', 'food', 'trattoria', 'steak', 'bistro', 'noodles', 'sandwiches'], american: ['food', 'food', 'food', 'steak', 'trattoria', 'seafood'],
}
