# Lore

What happened, to whom, and why somebody at a counter is short with somebody else today. For whoever writes a line, a quest, a sign or a world.

**[The story on one page](story.md) comes first, and wins.** This file tells the same story at length. Where the two disagree, this one is out of date.

**This file has spoilers in it,** in the part called [Mysteries](#mysteries) and nowhere else. The site and the first half of the game never say what stands there.

What players and visitors read is one short file per entry in [`content/lore/`](../content/lore/README.md). `make lore` checks all of them, hands them to the Field Guide, the server and the site, and lists where there is room. When this file and an entry disagree, this one is right and the entry gets fixed.

Three things stay in code, in `web/play/src/rules/lore/index/`, as something is built from each: a people's row (`kin.ts`: it has a body to go with it, and the types say when a people has none), whom they like (`ties.ts`), and their worlds (`homes.ts`: the order there is a world's number in the sky, so it must never change).

*Rewritten on 2026-12-29, after the user had decided the [new story](story.md). The large lines are theirs. The details were decided by the session, under the user's "Go with your recommendations". The user has not seen them yet, and may overrule.*

## All of it, in short

There was a bridge between the worlds, and people walked. At each end stood an inn, and a lit lamp in its window meant that somebody was home and that you were safe. The Pells ran the inns.

Then one of them, Sessaly, wanted to have dinner with her brother without walking for six days. She built the first portal. It worked, so everybody wanted one. **But a portal is a way in, and somebody always uses it.** An army called the Muster did. It doesn't take things. It takes people, and makes them march.

A charming man sold gates to everybody, and that includes the army. One winter a single gate saved four million people from freezing, and let the Muster in to take nine villages. So half of everybody wanted all portals shut, and the other half couldn't live without them. They fought about it for nine thousand years.

It ended in one night, and neither half got its way. There were to be no more open portals: whatever stood around in towns and kitchens was shut, and from then on only a government of all the worlds may run any, in centers, with a guard at each end. The army was sent home in pieces, and everybody walked. In the morning the Pells were gone, and the beds were made.

People on earth came along when all of that was over. We were on nobody's list but the Pells', so nobody ever called. Then, in 1951, we dug up an old gate. Somewhere out there a bell rang that nobody had ever heard. Two came to see who it was, one to look and one to listen, and found out that we do war.

They have been watching us ever since. They would like to know whether we are the next Muster. So would we.

## How to use it

- **Each thing happens because of the one before.** "And then" is not a reason. If a line needs a rule of physics to work, look for something that people do instead.
- **Funny on the surface, and not underneath.** The joke is how people deal with something that hurt. If a line is only a joke, look for what it is hiding from.
- **Nobody makes a speech.** People out there talk about lunch, rent and whose turn it is. But what happens is said plainly: whoever has read nothing else knows what just happened.
- **Small first.** Not "millions fled", but a teaspoon that was not lost. A number only counts when somebody has counted it.
- **Everybody is right about something.** That goes for the [one villain](#the-villain) too, and it is what makes him one. Nobody else is.
- **No guilt for using a portal, ever,** and no hint that one should stop. Portals are for visiting. What went wrong was never the portal, it was that nobody asked who had the other end.
- **Earth's rule: people built and wrote everything here.** Whoever came by from elsewhere was a tourist, and lost something. No visitor ever put one stone on another, taught anybody anything, or was taken for a god. When a leaflet says otherwise, the leaflet is wrong, and somebody corrects it.
- **What was held at the Layover stays in the game.** Nothing that the site shows mentions the sock, the heels or what is on the ticket.
- **Before the Layover nobody in the game says any of this,** and nobody says "alien". [Nobody expects aliens](progression.md#nobody-expects-aliens).
- **Ours only.** No name, word or idea that belongs to somebody else's universe, and no real people, faith or war in a costume. A test looks for the best-known names.

## The ages

**This table is the only source for when something was.** Asked for by the user on 2026-12-28: *"Our timelines need to be more than a few thousand years ago."* The long version is [further down](#the-thirteen-ages-told).

| | Age | Years ago | What happened | So | What is left of it |
|---|---|---|---|---|---|
| 1 | **First Lamps** | 700 to 600 million | The Ollum are the first people there ever were, as large as hills, and very wise. They put a light on a ridge, in case somebody came along. A light comes on, a very long way off: the kitchen of the Pells, the second people there ever were. Six Ollum, one of each color, make a bridge to it, and get soup. Then thousands of them walk off in all directions, and leave a bridge to every world | There is a bridge, before nearly anybody else is there | The oldest path, forty feet deep. *"As an Ollum goes"*: slowly, and it gets there |
| 2 | **The Walking** | 600 to 180 million | The Pells follow the Ollum and put up an inn wherever the bridge comes down, with a lamp in the window, mostly on worlds where nobody lives yet. Then one people after another comes along, and finds a light on | Everybody can visit everybody, on foot | The Layover, and round metal tokens, good for a bowl |
| 3 | **Full House** | 180 to 66 million | More peoples than ever before or since. The longest table had nine thousand of them at it | People know each other | The Last Stop, and chairs that fit nobody. *"Move up."* |
| 4 | **Suns Going Out** | 66 to 9 million | The old suns were used up. People walked each other to the next one | The ones who are left live far apart, and miss somebody | Mortmain, and one chair in each kitchen that nobody sits on. *"Leave a light on."* |
| 5 | **The First Portals** | 9 to 8.6 million | Sessaly Pell builds one, to have dinner with her brother. Then somebody else comes through | Everybody has heard of portals, and of the Muster | Half a lump of blue glass in every gate. *"Watch yours."* |
| 6 | **The Timetable** | 8.6 to 2.4 million | Gates for everybody, listed and on time. Lorrimer Fairway sells them, and to the Muster as well | An army no longer has to walk | The Registry, the Plaza, the Lost and Found, and peoples whom nobody can explain |
| 7 | **The Wanting** | 2.4 million to 309,000 | Everybody wants one more gate. At the end one saves four million, and lets in the Muster to take nine villages | Half of everybody wants them shut, the other half would freeze | Nine lamps that nobody lights |
| 8 | **The War of the Latch** | 309,000 to 300,000 | Shut them, or leave them open. Nine thousand years. In one night every open portal is shut, only the government keeps a few, and the Muster is cut into four thousand pieces. **On earth the first people sit around a fire** | Everybody is wherever they are, and has to walk home. The Pells are gone | Fallow and its machines, the knights of Umbra, eight pages of a peace that had nine |
| 9 | **The Apology** | 300,000 to 210,000 | Everybody walks home, rebuilds, and lets everybody else go first | Nobody opens anything for a very long time | Customs, the tea house in Twin Dunes, the government of all the worlds |
| 10 | **The Hush** | 210,000 to 52,000 | It is a long walk, so people stop visiting. Whole worlds forget that there are others | Nobody remembers how one visits | Dead gates under moss, and jokes that only one world gets |
| 11 | **The Tours** | 52,000 to 1,900 | The government opens more centers, and sells tickets. People go on tours | Somebody sees the earth, from Mars, through a telescope | The centers. Whatever is found on earth and doesn't belong there |
| 12 | **Wearing Thin** | 1,900 to 322 | On Tilt nine peoples had each dug a secret shelter from the Muster, and none had told the others. The ground gives way. The Broggs carry everybody off by hand | Nine peoples have the same bedtime song | The Nine Removes, a leaning town, one unpaid bill |
| 13 | **Opening Hours** | 322 to today | Everything has a counter. In 1951 an old gate rings, and it is the earth | They come to have a look at us | You are here |

**How it is said.** On the site and in the game always as "300,000 years ago", never as a year in somebody's calendar. In the files a `year` is counted from the night when the war ended, for sorting: that night is 0, and today is 300,012. A year on earth is that number less 297,986, so 1951 is 299,937.

### What a portal does

**It has two ends, and somebody has the other one.** That is all there is to it, and everything else follows.

- **Blue** needs a gate at each end. In each stands a piece of the same glass. Whatever goes into the one half comes out of the other. It can be guarded, since it stays where it is.
- **It takes nothing from anybody.** Going from one place to another touches nothing in between. No portal ever has.
- **It carries what comes through it:** bread, a doctor, an aunt, firewood, an army. It can't tell them apart. Somebody has to look.
- **The law since the Tours:** a gate stands in a center, a guard looks at papers at each end, and only those who are trusted may put one up. It works. It is also why nobody has had a new idea about portals in nine million years.
- **Out there everybody knows one color.** Nobody has banned the others. Nobody knows that there are any. [Which there are](story.md#colors-and-why-the-basement-matters), and who finds them, is the story of the player.
- **A portal gun** is something that nobody anywhere has ever had. It makes an end wherever one stands. That is what everybody is afraid of, and they are right.

### What had to be solved

Holes that readers found, and what fills them.

- **Why has nobody ever called on us?** Calling was the job of the Pells. Their rule was: *one calls on somebody once they keep a fire going for one who isn't back yet.* A fire for warmth doesn't count. Somebody on earth did it, by herself, in the last centuries of the war, so we went to the bottom of the list. When it was our turn the Pells were gone, and we were on nobody else's. In "Half a Scarf" it is a fire on a hill, and nobody says a word about it.
- **How did soldiers get lost in a village?** They didn't. The Muster takes whoever can walk, so its soldiers *are* the villages. That is why cutting it into pieces ended it: hardly anybody in it had wanted to be there.
- **Why did it take a whole war to think of a guard?** Umbra had one, and it was the only gate that the Muster never came through. But to guard every gate, all of them had to be shut first, and then opened one at a time. That is what the peace is for.
- **Why not simply give each gate a guard back then?** There were too many. People had them in the kitchen.
- **Nim's father** needs no trick: he is thirty-one years late, on foot, and both of them live to see it. What is long ago is the story. Nim wrote it down as an old moth, and on Vesper it has been read out ever since, on every evening's end, once in forty years. So "300,000 years ago" is said by whoever reads it out, and "I was six" is Nim. A reader learns it from one sentence under the comic on `/lore`.
- **How can it be the first ring in nine million years,** if gates were on earth's side before? One of the nine on the very first list had been set down on an empty rock with a nice view, before there was anybody to use it. Nobody ever did. Everybody had thought that it was broken.
- **Who can still be alive:** [the list](#who-is-alive-and-why). Everybody else in an old story is dead, and is told about.

### Who is alive, and why

| Who | Since | Why |
|---|---|---|
| Orlind, who writes the list of portals | 8.4 million years ago | Aevari can't die |
| Lorrimer Fairway | 8.4 million years ago | The same. Where he is, is [a mystery](#what-became-of-lorrimer-fairway) |
| The elevator called Fourth Car | 300,000 years ago, near the end of the war | It is an elevator |
| Cosimo, who answers the mail | 612,000 years ago | Downstairs nobody gets older |
| Number One and the other machines on Fallow | The last hundred years of the war | Machines. They sit |
| The knights of Umbra, Dame Audley among them | The war | Suits of armor |
| Wick, at the lever | 421 years ago | Hoods, with nobody in them |
| Clatterbox, who counts spoons | 382 years ago | A robot, and he works next to a black hole |
| Dolores | She came to the Last Stop some 319 years ago | By her clock it is a few weeks |
| Captain Quorl and four hundred passengers | They left 317 years ago | The ship goes so fast that it has been nine years on board |
| Ferrow, Nemmy, Hark, Marl | 110 to 272 years ago | Spindrels, keepers and Cochlans get to be three hundred and more |
| The clerk at the Visitors' Bureau | They have had the job since 1951 | Not from here. Hark came along, and listens |
| Tilda | 72 years ago | She is 72. The government hired her in the eighties |

**Pells are violet,** down to the fingertips, and have three heels on each foot. **Nobody who is alive has ever met one,** but for Orlind, Lorrimer, Fourth Car, Number One and the knights. Number One points at a daisy, the knights were looking the other way, and nobody has thought of asking the others.

## The calendar

Nobody out there has one that goes back to the war, and nobody misses it. People say "before the war", "when Tilt still stood", and "in my mother's time". The number in the files is ours, [for sorting](#the-ages).

A week has eight days. The eighth is **Pimsday,** and on Pimsday one pays for somebody else's meal. It keeps falling on our Thursday, which is why Thursdays are the way they are, and why Gus takes them off.

## The thirteen ages, told

### 1. First Lamps (700 to 600 million years ago)

The **Ollum** were the first. They were as large as hills, thought one thing a season, and for a very long time there was nobody else. So they looked at how everything works, until they knew. They put a light on a ridge, in case somebody came along. In the end one came on, a very long way off: the kitchen of the **Pells,** small and round, the second people there ever were, who thought that they were the only ones. They were all born stone and moss. But there were stones lying about, red, yellow and blue ones, that were older than anybody, and now and then an Ollum had eaten one, and turned that color. Whoever had two different ones came out orange, green or violet. One of each color took each other by the hand and walked over, and that was the first bridge. The Pells said *you’ve walked,* and put a pot on. The bridge and the inns are **older than nearly every people there is** (the user, 2026-12-29). The Ollum showed the Pells how to look after it. Then all of them got up and walked away, thousands of them, six by six, and where they had gone there was a bridge ([more](story.md#who-made-the-bridge)). They are asleep at the far ends of them. Nobody knows that, and nothing on the site or in the Field Guide says so: it is for the end of the game.

*It leaves behind:* the first stretch of the bridge, and "as an Ollum goes".

### 2. The Walking (600 to 180 million years ago)

The Ollum had made a **bridge**: a band of every color there is, through the open sky, from one world to the next. One step on it is as far as a month at home. Even so it took a season, with good shoes. It was there before nearly everybody who walked on it: the Pells had an inn open at each landing long before anybody lived there. It went to worlds, and not to houses. It glowed by itself. Each world had one landing, a round of stone steps where the bridge came down out of the sky and ended. From there on it was an ordinary path. Next to the steps stood a marker: a stone with that world on top, and its name. ([All about it](story.md#the-bridge).)

The **Pells** kept the bridge. One Pell, many Pells. They were neither large nor clever, and very good on their feet, of which each had three heels. At every landing they built an inn: a roof, soup, a lamp in the window, and a shelf for what people had left behind. Whoever has just come in out of the sky wants to sit down. Nobody paid: each world took in the travelers of every other, since its own were out there as well. The Layover is one of them. It stood at the landing on **Mars,** where people lived in those days, and had the best view: next door there was a small wet planet without a landing, since nobody lived on it whom one could call on, only very large animals.

**The lamp is the oldest rule there is.** If it is lit, somebody is home, and you can come in and are safe. If not, you knock, and wait. It stands at inns and houses, and not along the way. It worked for as long as people arrived on foot.

This is the longest age by far and the one with the least written about it. Nothing went wrong.

*It leaves behind:* the Layover, the fork where the Plaza stands, round tokens, and the lamp.

### 3. Full House (180 to 66 million years ago)

More peoples than ever before or since. The longest table had nine thousand of them at it, and somebody always had to stand. The Last Stop was built for all of them at once. "Move up" was a greeting, and in some places it still is.

*It leaves behind:* the Last Stop, and chairs in sizes that fit nobody.

### 4. Suns Going Out (66 to 9 million years ago)

The old suns went out one at a time, with a good deal of warning. People fetched each other. The Pells walked in front with a lamp, and everybody else carried something. The **Mortlins** began their work then: they bury whoever didn't get there, no matter who it was, and always carry them the long way around, so that it would have been a walk. Most of the peoples from the long table are gone, and the ways between the others had got very long.

**Not everybody could blame a sun.** The people on Mars had used up their world: the sea first, and then the air. They locked the door behind them, and what they had left outside rusted, which is why it is red. They were fetched like everybody else, and nobody said anything. They still know that nobody said anything.

So by the end of it everybody missed somebody who lived too far away. Everybody put a light in the window at night, and then went to bed and left it on.

*It leaves behind:* Mortmain, one chair in each kitchen that nobody sits on, and "Leave a light on."

### 5. The First Portals (9 to 8.6 million years ago)

**Sessaly Pell** kept an inn at Lower Turning. Her brother **Tamm** looked after a lamp, six days away, and when she brought him soup it was cold. A lump of blue glass had come for her in the mail, broken in two, and Tamm had taken one half along, for luck. Then his lamp went out, for eleven nights. When she wanted to put her half away, her fingers went into it. She wedged it into the frame of the pantry door, and it was one step. He had fallen off the ladder. They had dinner, and it was hot.

It was meant for the two of them. But a half can be broken in two again, and she showed whoever asked. By spring everybody had a pair, and one could have breakfast with an aunt four suns away.

**Nethering,** the village next door, put theirs on the square, so that anybody could come. One night somebody did. In the morning two hundred and fourteen people were gone, the tables were still laid, and there were boot marks in the mud, out of the portal and back into it, with small shoes in between. That was the **Muster.** Until then it had been a story from far away, about an army that takes people and makes them march.

She never told her brother. She took her own portal apart that night, and wrote to everybody who had one: *A door has two sides. There were 214 of them. Watch yours.* Everybody was very sorry. Everybody kept theirs. **"Watch yours"** is still on a yellow sign at most gates. People take it for a warning about luggage.

Only one person came to have a look at the empty village: a gentleman with a measuring wheel. He wrote down the number.

*It leaves behind:* the blue glass, the letter, and a saying.

### 6. The Timetable (8.6 to 2.4 million years ago)

Everybody had read the letter, and everybody had a good reason to keep theirs. So it was decided to do it properly: large gates, bolted down, listed and on time. **Orlind** wrote the first list, in one night. It had nine gates on it. That is how the **Registry** began. At the desk across from Orlind sat **Lorrimer Fairway,** who sold the gates.

He sold to whoever asked, and the Muster asked. As long as it had to walk, people had seen it coming for weeks. Now it stood in the square before they were out of bed. The list said for each gate where its two ends were. It had no column for who had them.

Whole villages ran away at night, with an umbrella and no papers. There was one place that takes in whatever is lost, so they went there. It is the **Lost and Found.** The clerk was very kind, and had a form: *what does it look like?* It was dark, and they were tired, and some of them asked a neighbor to answer for them. It has stood in their passports ever since, and people grow into a description. That is where the stranger peoples come from.

It was a good time, for anybody who hadn't been visited yet. The language of the counters became the language of everybody. The Plaza was built where the path forked, by a Trivet named Zorbo, who had put it to the vote: a market or a carousel. It is why it is a market, and why it is round.

*It leaves behind:* the Registry, Counter (the language), the Plaza, and the first grudges.

### 7. The Wanting (2.4 million to 309,000 years ago)

Everybody wanted just one more gate: for the bread, for the doctor, for the other half of the family. By the end half of all worlds couldn't have lived a week without one. The Muster came through them as well, every few years, somewhere else. People were sorry to hear of it.

Then came the **Winter of Scoria.** Their sun went dull for eleven years. Four million people lay down to be cold in good order. The Karstoks opened a gate to the forests of Loam and carried wood through it, day and night, and nobody froze. It had to stay open, since the stoves burned faster than anybody could carry.

Next to that gate lay the **Nine Lanterns,** nine villages on the old path. The Vespertines kept the signal lamps there. Oil was short that winter, and they had put them out, to save it for the hospital. On one of the first nights the Muster came through the gate, past the people with the wood. Nobody carrying a tree in the dark looks at who else is walking. There was no light to see it by, and none to warn anybody. In the morning the nine villages were empty.

A gentleman with a wheel had looked at the valley beforehand and said that it would be quiet. He had also told a customer when the gate would be open, and that it would be dark. Nobody asked him about that.

Four million on one side. Six thousand and some on the other. It was the same gate. There is no sum for it. People have been trying ever since.

*It leaves behind:* the question, and nine lamps that nobody lights.

### 8. The War of the Latch (309,000 to 300,000 years ago)

In the spring in which the last load of wood came through, some people went to shut that gate, and others went to keep it open. Somebody fired. Eleven people were still on the other side when it shut. It took them nineteen years to walk home.

| | **Latch** | **Ajar** |
|---|---|---|
| Says | Shut them. An army comes through | Leave them open. So does the bread |
| Is right, because | The Nine Lanterns are empty | Four million are alive |
| At its worst | Shut a portal with a hospital behind it | Opened one into a town that had been told it was safe |
| Began it | Vespertines, Loamkin, Orrecks, Mortlins, Tuffins | Scorians, Karstoks, Grunders, Leewins, Palpari |

It lasted nine thousand years, with breaks for meals. After the first few hundred nobody had met anybody who remembered it any other way. Everybody fought about the gates, and nobody about who was coming through them, so the Muster went on marching.

**Things were left behind** with orders, and nobody to give them new ones: lamps, elevators, suits of armor, and at the end machines made for nothing but war. After a hundred years or so they began to make up their own minds. The large ones, today's Oxidons, were lined up at **Fallow** in the last spring, told to go, and thought about it. Then they sat down. It is the only battle of the war that everybody commemorates.

**The gate of Umbra** was the only one that the Muster never came through. The town around it was put on a sun, where nobody can walk up from the side, and somebody always stood at the gate and asked who it was. The Muster didn't know.

**In a quarry near Withy** eleven thousand people hid under a ceiling of paper that was painted like a hill. It was dark in there, and the little ones wouldn't stop crying. So a school painted the walls: a street, a pond, a bakery with a light on. They did only the fronts.

Both armies ate at the Layover. The cook was a Pell and her name was **Pim.** She had one rule, which was that weapons go in the umbrella stand, and one ladle. When somebody couldn't pay she wrote it on a slate. Nobody could pay.

She sent the generals into the **Slow Room,** where a day takes a minute. They went in after lunch and argued for nine years, and came out before the coffee was cold, older, with a paper of nine pages. It is simple. **There are no more open portals, from midnight on. Nobody may have one of their own. A government of all the worlds keeps a few, in centers, with a guard at each end. The Muster is cut into four thousand pieces, and everybody in it is told that they can go home.** Nobody knew whether it had friends somewhere, so a fence was put up around everything that anybody had ever walked to. No gate works past it. That is **the edge.**

Bells were rung on every world, an hour before. Orlind read out the whole list and shut the open ones one by one, and then read out who was still on the other side. It took until morning. **"Half a Scarf"** is that night, from the steps.

In the morning the Pells were gone. Every inn, every one of them. The beds were made. In the kitchen of the Layover the soup was on low, and there was a note: *Back in a while. P.* On the desk the **list of introductions** lay open. There was one name left on it, and it was ours.

*It leaves behind:* eight pages of a peace that had nine, and an empty chair in every kitchen on the line.

### 9. The Apology (300,000 to 210,000 years ago)

Whoever was on the wrong side that night had to walk. For some it took a week, and for many it took years. There was a lamp in most windows, so that they would find it. People who had been in the Muster since they were small knocked at doors, and asked whether anybody knew them.

Then everybody was very polite for a long time. Fallow was planted. Once a year everybody met there and shouted across at each other, and that is the **government of all the worlds** to this day. Two deserters, one from each side, opened a tea house in Twin Dunes. Both armies set up **Customs,** to watch each other, and nobody ever told it to stop. The knights of **Umbra** had been told to hold a gate until relieved, and went on holding it.

The people on earth had missed all of it. Nobody told them that there was anybody else.

*It leaves behind:* Customs, the tea house, a government, and a great many forms.

### 10. The Hush (210,000 to 52,000 years ago)

The open portals were gone, and there were few centers. The nearest was often farther away than the place one wanted to go to, and there was a form. It was a long walk. First people wrote instead of coming by. Then they meant to write. Whole worlds forgot that there were others, and languages that two suns had shared drifted apart until a joke in one was a weather report in the other. Moss grew over the dead gates. On earth people walked all the way around their own world in those years, and nobody who would have liked to know that heard of it, but for [one wall on a sun](#the-watch-on-the-wall).

*It leaves behind:* mossy gates, and jokes that only one world gets.

### 11. The Tours (52,000 to 1,900 years ago)

After a quarter of a million years people wanted to go places again. The government had agreed on little since the peace but the seating. It agreed on this: there may be more **centers,** one in the middle of every large town, by the old rule. A guard stands at each end, and only the government runs them. It had worked in Umbra. **That is how it still is.**

Nobody remembered how one visits, so they went on tours. The cheapest of them stopped at the Layover, which was on Mars then, where nobody lived anymore. One can see a small wet planet from its terrace. Nobody went down. There is no landing there and never was, and nobody had introduced the people. So the rule was: look, and don't speak. There was one telescope for all of them. They saw painted hands in a cave, and the first towns, and later people were putting up large stones, on their own, with ropes, bread and beer. The visitors did nothing but look, and lose things over the railing: a stone, pennies, a suitcase in the year 80. It takes about two years to get down there. They have brought it up at dinner ever since.

*It leaves behind:* the centers, and what is found on earth and doesn't belong there.

### 12. Wearing Thin (1,900 to 322 years ago)

**Tilt** was a large, plain, friendly world with nine peoples on it. In the war each of them had dug a shelter from the Muster, and then a deeper one. It was a secret, so nobody mentioned it to the neighbors. When a Mullwit went and asked all nine how deep theirs was, and added it up, the ground was mostly cellar. First cups slid. Then a street did.

The **Broggs** lived there, and moved furniture for a living. They began to carry Tilt away, house by house, by hand, with the families at breakfast. It took them a hundred and fourteen years. They got everybody. The last house was put down 322 years ago, and then they went back in for a teaspoon.

This is **the Moving,** and it is why nine peoples who look nothing like each other have the same bedtime song. It is also why one doesn't mention Dewlards to a Brogg. The Dewlards had the largest house, and asked for it to be moved twice, because of the light. The bill went out that same week. It is in the post.

*It leaves behind:* the Nine Removes, a leaning town, and one unpaid bill.

### 13. Opening Hours (322 years ago to now)

Nobody has had a large idea for three hundred years, and most people think that this is for the best. The last one was the **Long Weekend.** It left 317 years ago, to have a look at the edge, and is still on the way.

The night shift at the lever of the sun, in Umbra, ends when the relief comes. 285 years ago the relief went out for milk, and took the nearest piece of paper for a list. It was a page of the map of everything. On its back it said *milk*. On its front it said where the earth is. That isn't why nobody has called. But since then nobody could have, even if they had wanted to.

**Then, in 1951, a bell rang at the Registry.** It belonged to a gate that had been sold and never collected, and had no address ([whose it was](story.md#how-the-gate-got-here) is told late in the game). Nobody had ever heard it. On earth a government had dug something up, put a fence around it and told nobody. It named its new department the **Office of Short Distances,** and couldn't make the thing do anything but hum.

Out there two were sent over to see who it was, and they got there in time for the evening news. So they learned two things about us in one day: that we have a gate, and that we do war. **They have seen what an army does with a portal.** The same week somebody in sunglasses applied for a job at the counter, and got it. The other one, **Hark,** answered an ad for an interpreter, and has sat at the back of every large meeting since, writing everything down twice: once for them, and once to be handed in.

In the eighties the Office hired somebody who can hear what is wrong with a machine. Her name is **Tilda,** and she got it to work. The first test was eleven soldiers, before lunch, into a place where nobody expected them. Everybody was very pleased. Tilda wasn't. She quit, and took home a splinter of blue glass that had come off the edge. It took her years at the kitchen table to make something out of it: a portal that one can carry. Nobody has ever had one. She thought of what a general would do with it, told nobody, and has worn a tinfoil hat ever since.

She is your neighbor. One day she gives you her lab, and says that you may put the way in wherever you like. [The rest is the game.](progression.md)

## Why there is a

- **Layover:** an inn on the paths, the one with the best view. A Spindrel has the kitchen now and keeps Pim's ladle on its hook. Nobody else has used it.
- **Last Stop:** the last inn before the hole in the middle of the galaxy, where the paths ended and one had to turn around. It has always been half empty. It was built for more people than ever came that far.
- **Plaza:** a fork in the path, then a market, then a mall. Two wanted a market, and the third a carousel, and all of them got their way.
- **Umbra:** a fortress on a sun, to have one gate that could be guarded. What we see from the earth is its shadow. The knights still guard it.
- **Lost and Found:** the place where lost things go. For a while it was where lost people went as well.
- **Mortmain:** where everybody is buried, whoever they were.
- **The Ward** (in the game, and not switched on yet): a hospital from the war. When the gates were shut, some of them were in a bad way, and somebody had to look after them.
- **First Draft:** a world of paper, and the people there fold themselves. Nobody drew them.
- **Downstairs and Sugarfall:** worlds without a neighbor. No path ever led there, and no gate. Whoever is there was born there and has never had a visitor. Downstairs has at least had mail: what is lost for good falls down to them. They answer all of it, have applied for a gate every year for 612,000 years, and have a waiting room ready, with numbers. **You are the first who ever comes,** and in both places they are thrilled.
- **Exo:** past the fence. There is a line for it on the timetable, without a destination.

## What things are

- **Blue glass.** It is a piece of [the bridge](story.md#the-bridge), out of its blue band, and that is why it can make a long way short. The first lump came in the mail, broken in two. Sessaly only noticed what it does, and nobody has ever got another color out. It never quite left the bridge: an open portal leans on it. One is nothing. With millions open day and night the bridge gave way, blue first, and came down. Blue was the band that made the way short. A half can be broken in two again, and those two are a pair.
- **Oddium** is sold as a mineral. It is black and heavy, and burns with a dark flame. Ships that go very far use it. (What it is: [see below](#what-is-oddium).)
- **The hum.** Every blue gate has one. People have complained about the noise for 300,000 years. (What it is: [see below](#where-did-the-pells-go).)
- **Mother** is Tilda's jug of what a portal is poured from, and lives in your lab. One feeds it like sourdough, and it gets moody.
- **Colors** other than blue: [the story](story.md#colors-and-why-the-basement-matters) has the table, and [what each of them means](progression.md#what-the-colors-mean) is in the plan.

## People across peoples

What somebody belongs to says more about them than how many legs they have. Every faction has members from all over.

| | What it wants | What it does | At its best | At its worst | Can't stand |
|---|---|---|---|---|---|
| **Registry** | That there are few portals, and a list of them | Lists, stamps, forms in triplicate. It works for the government of all the worlds | On the night of the peace it knew where every single portal was | Its form still has no question about who will be coming through | Ajar |
| **Latch** | That every door is shut behind you | Goes around at night and checks handles. Sits with whoever is afraid of the dark | Stays until it is light | Shuts it before asking who is out | Ajar |
| **Ajar** | That nobody is ever locked out | Smuggles, mostly people, medicine and cheese. Leaves a shoe in the door | Gets there first | Has never once closed anything, including the oven | Latch, Customs |
| **Lamplighters** | A light in the window of every inn that is left | Trims, fills, watches | There is a light on | They won't say for whom | Nobody. It worries people |
| **Movers' Union** | That everybody gets there with all their cups | Carries. Strikes on Pimsday, out of respect | Tilt | Three breaks before noon | Dewlards |
| **Long Table** | That everybody has eaten | Inns, kitchens, canteens. Keeps slates | It fed both sides | Won't tell you what it was | People who say they aren't hungry |
| **Choir** | To find the rest of a tune | Collects hums, from gates, pipes and stones, and writes them down | Has eleven notes | Rehearses at night | Gramaphons, who say they've heard it |
| **Pinch Swap** | That nothing useful lies in a drawer | Swap days, and a mending bench in every town | Has mended everything at least once | Ends the day in somebody else's trousers | Customs |
| **Customs** | To know what is in the bag | Stands at both ends of every portal and looks at papers | Lets people through, with a sigh | Was set up by two armies, and still searches for both | Ajar, and swap days |

**The Overdue** are no faction, but one meets them: people who want to see what is behind the edge, and are about to leave. They say goodbye very well. They have had practice.

**Two offices, and never mix them up.** The **Registry** is out there, and as old as the first list. The **Office of Short Distances** is *ours:* a secret department of a government on earth, founded in 1951. It believes that it invented the blue portal. Its only connection to the other one is a clerk in sunglasses.

## Everyday things

- **Language.** *Counter* is what everybody speaks to somebody else's people. It has nine words for waiting. *Next* means hello, and *closed* means goodbye.
- **Money.** A **short** is what it costs not to walk a mile. There are 84 **steps** in it, and nobody knows why. At the old inns the Pells gave everybody who came in on foot a round metal token, good for a bowl of soup.
- **Food.** Soup, everywhere, because it was what there was at an inn. "What is it?" is a rude question, "Is there more?" is a polite one.
- **At the door.** One looks at the window first. Everybody out there also checks the window before they go to bed, and says that it is because of the draft. It has been a habit since the Muster.
- **Pimsday.** One says "that's on Pim" and pays for a stranger. The stranger may not say thank you. They say: "I'll tell her."
- **An empty chair.** In kitchens along the old paths one chair is never used. Visitors get told that it wobbles.
- **Burials.** On most worlds one is carried the long way around. Even people who take a portal to the bakery walk behind a coffin.
- **Children's games.** *Muster:* one is it, and whoever gets caught is it as well and has to help catch the others. It ends when nobody is left, or when somebody shouts "home". *Nine Lanterns:* one blows out candles and has to say who lived there. Only the first few names are right by now.
- **Cards.** *Left Luggage,* for three to eighty-four players. One wins by describing one's hand badly.
- **Songs, a line each.** Tilt's bedtime song: "Lift the cat, and then the kitchen." The Choir's: eleven notes, no words. Both armies had the same one, about soup. Umbra's: "None shall pass, and nobody has asked." On the paths, for walking: *left, and left, and left, and right.* It makes no sense with two heels.
- **Said everywhere.** "Watch yours." "Every shut door is somebody's winter." "Ask who is out before you lock up." "It was fine until somebody saved time."

## The villain

Asked for by the user on 2026-12-28: *"we need a villain."*

**The Muster** is what everybody is afraid of. It has no face, since there is hardly anybody in it who had wanted to be. **Lorrimer Fairway** has one, and it is a very friendly one. He is an Aevari, and sat across from Orlind at the same lamp for more than eight million years. Orlind kept the list. He sold the gates.

- **What one knows him by, from the outline alone:** he is very tall and narrow, with two long ears tied together behind the head like a bow, and he pushes a **measuring wheel** on a long handle, as tall as his hip. It goes TOCK once a turn. A small white cake box is tied to the handle with string.
- **What he does, always:** he holds the door open for others. *"After you."* **He never goes through one himself.** It takes some time until anybody asks why.
- **What he wants.** Aevari don't die, and everybody else does, mostly while one is on the way to them. Once, before there were portals, he walked four summers to a friend, with a cake. She had waited at the gate for him until the spring. He has the box still. Nobody was ever going to be late again. He means it, and he cried at every reunion that he made possible.
- **What he does wrong.** He sells to whoever asks. When somebody wants a way into a town that isn't theirs, he goes there first. He sits at their table, brings cake, learns the names of the children, and counts them. **The Muster pays by the head.**
- **What he calls it.** His ledger has four columns: *From. To. Days.* And **Scenery.** That is the number of people who live at the other end. Nethering is on the first page: *Scenery: 214.* He has never written down a wrong number, and has never hidden the book. Eight million years long nobody asked what the column means.
- **Why he gets away with it.** He never lies, and he always waits to be asked. Fourth Car did ask, near the end of the war, on the road to **Middling,** and he told it straight away: *people. The Muster pays by the head.* Did they know? *Nobody has asked.* Fourth Car stopped between two floors to talk him out of it, and forgot about Middling, which was one hour away. Sixty-one people.
- **Why one can't simply say no to him.** Four million people in Scoria are alive because of a gate that he sold.
- **Who loved him.** Everybody, and Orlind most.

**The other side isn't simply good either.** To shut the portals strands everybody who is out. Orlind had been told what the fourth column was, by Sessaly Pell, by a log from a signal station and by Fourth Car, and had stamped all of it FILED without reading it. On the last night Orlind read out the names of all who were still out, and then shut the gates anyway, one by one, with a six-year-old's father on the other side.

**Rules for him.** He never threatens anybody, never raises his voice, is never cruel to somebody he can see, and gets rich from it without noticing: he walks, and carries a cake box. He isn't stupid, and nobody defeats him with a speech. **Bette** does it with names. She was six, and the only one left of Middling, since she had run after him with a paper crown that he had forgotten. No one people stands behind him, and he has no secret society: he had a desk, and everybody signed.

## The watch on the wall

Asked for by the user on 2026-12-28: *"The sunspot city shouldn't just be an easteregg but be involved in the lore, they've been around longer than humans."*

**Who they are.** The knights of Umbra, the Clankards, were told in the war to hold one gate on a sun, and were never relieved. They are our nearest neighbors, and they were on the wall before anybody on earth sat by a fire for somebody who was late. What everybody else says about them is that they were looking the other way when it mattered. **They were looking at us.**

- **What they see.** The sun turns once in about four weeks as seen from here. For two of them the earth is over the wall, always the whole bright side of it. For the other two it isn't.
- **The log.** One line a day since the night of that fire, some hundred and ten million of them. Nearly all say *Small wet world. Still lit.* When it can't be seen: *Not in view. Presumably still lit.* **Dame Audley** writes it, and drew a hill in a margin once.
- **Why they never called.** Their orders say to hold the gate, and nothing about speaking. They passed the question up three times, and nobody has been up there since the war. They are ashamed of it, proud of us, and have favorites. "None shall pass, and nobody has asked" is about this. Nobody ever asked them what they see either.
- **They never helped, taught or built anything.** They only watched, and cheered. They are the only witnesses there are that people did all of it by themselves. Dame Audley gets quite sharp about the pyramids.
- **What they lost.** The hearth by the river, and every other one. They have seen everybody whom they were fond of go out, and have written down each.
- **They aren't the watchers.** Those came in 1951, with a question and a form. The wall has never sent a report to anybody. At the [second summit](story.md#two-summits-one-room) somebody could think of asking for the log.

**Real history, seen from both sides.** The dates are real, and what we know about them isn't bent.

| When | On earth | On the wall |
|---|---|---|
| June 2 to July 8, 1612 | Galileo, near Florence, draws the sun with its spots every day | They all stand on the wall and wave, in shifts. He draws the spot very well, and no arms |
| 1633 to 1642 | He is shut up in his house, goes blind, and dies there. It was about whether the earth goes around the sun | They see that he is in trouble, and think that it was their waving |
| 1645 to 1715 | Hardly any sunspots for seventy years | The shutters are closed, so that nobody else gets into trouble for looking. Nobody up there likes to talk about it |
| May 3, 1715 | An eclipse goes over London. Edmond Halley has printed a map of the shadow beforehand and asked everybody to go out and look | They open the shutters. It would have been rude not to |
| September 1, 1859 | The largest solar storm on record. Richard Carrington happens to be drawing the sun. Telegraphs throw sparks | Wick leaned on the lever |

The player can tell them that it wasn't their fault: the two pages of the notebook that say it are Gus's drawing with corners and Dame Audley's line.

**Lorrimer Fairway and the gate.** [He](#the-villain) came by every hundred years, on foot, with the cake box, and asked whether they would sell. A gate that nobody can walk up to would have been worth a great deal to one of his customers. He never said so, as nobody asked. They said no. **It is the only one that anybody ever said to him,** and they have felt bad about it ever since, because he was so nice.

**What the figures have, and what they need.** Suits of armor with plumes (`knight`) and hoods with nobody in them (`hood`), who do everything else: the market, the kites, the lever. For the watch there is a Dame Audley of her own (a visor that opens when she talks, ink on one glove, a quill where others have a plume), a pose for looking over a wall, and one for cheering without a sound. Both are used in the watch room (`game/places/watchroom.ts`): the first all day long, the second once.

## Grudges, and what is under them

All of them are in the data, with a reason. These are the ones that one runs into.

- **Loamkin and Karstoks.** The wood for Scoria was cut out of somebody's mother. The Karstoks asked first, in Counter. Nobody in the forest spoke it. They eat wood, too, and that doesn't help.
- **Vespertines and Scorians** never quarrel. They leave the room. One of them put out the lamps, and the other is alive because of the gate next to them.
- **Broggs and Dewlards.** A bill.
- **Brackans and Chromari.** Lunch. Before the war Chromari ate shellfish and thought nothing of it, and Brackans took it to court. Both families of lawyers have married each other twice.
- **Brinnocks and Foldwins.** One writes everything down, and the other is what it was written on.
- **Haggelins and Brimmers.** A contract that said "final" was swapped for a hat. Both of them think that they had been perfectly clear.
- **Clankards and Oxidons.** One was told to stand, and still stands. The other was told to go, and sat down. Neither can look at the other for long.

## Earth

- **Why nobody ever called.** (Decided by the user on 2026-12-28: we came out after the war and the separation were over.) Introducing people was the Pells' work. They put us at the bottom of their list some five hundred years before the end. When it was our turn they were gone, and we were on nobody else's.
- **We are on no side.** Everybody else signed something, lost something, or owes somebody a winter. We are the only people of whom that isn't true.
- **We do war.** That is the other thing that everybody out there knows about us, since 1951. It is mostly the first thing that comes up.
- **We have a gate, and it is a secret** from everybody down here, and from nobody up there. [Why they are watching us](story.md#why-they-are-watching-us) has the three sides, and what each of them is afraid of.
- **It is on nobody's map.** The page went for milk in 1741. That comes on top; it isn't the reason. In newer copies there is a blank page, and everybody takes it for a printing error.
- **The list** is behind the counter of the Layover, open at the same page (`introductions`, `unintroduced`). One reads it there, and not before.
- **Visitors have been to see it:** a family in a ship of their own, some fifty thousand years ago, and since then the tours, from Mars, through a telescope. What they lost there is theirs. What stands there is ours.
- **What we were left with** was half a claim ticket for a child's sock. People have kept it for fifty thousand years: painted it on a wall, filed it, prayed to it, tied it into cords, made laws and declarations on it, copied it with its crooked edge nine times, and never lost it once. Nobody told them to. That is the trail of [the main story](progression.md). It is also the best thing that anybody can say about us, and at the [second summit](story.md#two-summits-one-room) somebody can.

## Mysteries

**Spoilers.** Each has a true answer, so that whoever writes doesn't contradict it. In the game a player gets the clues and never this text. On the site there are at most the questions.

Clues are readings, by id, in `content/lore/note`; a test knows each of them. Where a clue belongs to the main story, that is said.

### Where did the Pells go?

*They were everywhere, and the beds were made.*

**Into the doorways.** Shutting the open portals was the easy part. A few were kept, for good reasons, and Pim knew that there would be more one day. During the war there had been too many portals and too few Pells. Now there were few enough. So they took their coats and their good shoes, and since that night **one of them stands in every doorway there is.** They don't stop anybody. They are awake, and if an army comes through, they wake up the house. That is all it would have taken in Nethering. It had begun long before, with Tamm: when Sessaly was dead he found her letter, went to the next village that had a portal, and sat down beside it for the night. Others came and did the same. Each of them had once come home to an empty village. ([I Like the Walk](comics/the-nine.md#9-i-like-the-walk) tells it, after the last evening.)

**The hum is them, singing, to stay awake.** It is why no two gates sound the same, and why the tune gets longer the more of them one has heard. It is also why the gate on earth hummed before anybody had got it to work.

**Green doesn't hum.** Nobody can stand in a doorway that wasn't there a minute ago. It is the one kind of door that nobody looks after. A careful player notices that it is quiet, and nobody in the game remarks on it.

*Clues:* `beds`, `heels`, `eleven`, `walking`. The last word on it is the song on the great stage.

### Who took page nine?

*Everybody knows that the peace had nine pages, and that there are eight. The Aevari say that it was never handed in. The Brimmers say that the Aevari have misfiled it, and enjoy saying so.*

**Nobody took it. Pim wrote it.** The generals had stopped at eight, tired, and gone in to eat. There was a thing they had left out: how to call the Pells back. She had her coat on, and nothing to write on but the shelf. On it lay the half of a claim slip, for a child's sock that a family had left there to dry. She wrote on the back: *When you can do without us, sing this, and we will come in. Until then keep a light on, and watch your door. P.* And below it the tune.
Then she counted the pages out loud, so that somebody would hear that there were nine, and put it back on the shelf, where nobody ever looks.
**The player has it from episode "The Layover" on,** since the front of it is the other half of the ticket from earth, and doesn't know. It can be turned over much later.
*Clues:* `nine`, `slate`, `shelf`. On earth there are none: nobody there ever had her words.

### How does it end?

**They come in.** At the end of the [second summit](story.md#two-summits-one-room) every world has one portal, next to its inn, with a lamp that says whether somebody is home. So people can look after their own doors, and the Pells can be told that they are relieved. [How it goes](progression.md#when-they-come-home) is in the game.

### What is behind the gate of Umbra?

*It hasn't been opened since the war. The guard say that they don't know what is behind it, a little too fast.*

**A Pell.** One stands in that doorway as well, in the dark, behind a gate that is never opened. The knights have known since the first night. They were asked not to mention it, and gave their word, and it is the only thing that anybody has ever asked them for. Every Pimsday somebody carries a bowl of soup down to the gate, and somebody else washes the empty one. The two of them have never exchanged a word, but for "Thank you", once, after about a hundred thousand years.
When the Pells come in, this one does too, and says the one sentence that the guard has waited for: *You are relieved.*
*Clues:* the hum is loudest at the gate, and nobody on the wall mentions it. None of this is said anywhere before the end.

### What became of Lorrimer Fairway?

*In the oldest ledger of the Registry a name has been cut out, very neatly, with a ruler. Orlind says that it was mice.*

**He can't die, and somebody made him ask.** On the night of the peace Orlind shut the last portal with him on the wrong side of it, in the snow. Bette was old by then, and had followed the track of his wheel all her life. She gave him back the paper crown, and he read out *sixty-one.* She told him to write down who instead, and they said all of the names. He knew every one of them. *You could have told us,* she said. *You would have said no. Yes. And then we would have been somewhere else.* She didn't forgive him. She told him that he has the time, and to go and ask them, all of them.
**So that is what he does.** Since there are gates again, somebody walks to the place where one is to stand, knocks at every door, and asks who minds. When somebody says no he thanks them and writes down *no*. The permits are signed *L. F.,* with a small wheel, and go to Orlind for the list. Orlind knew the hand on the first morning. Neither of them has ever added a word. Sometimes the ink of the entry is smudged.
**What isn't good about it:** on the back he still writes who lives there, by name, all of them, and how the soup was. It could be that he wants to know it this time. It could be that he is still counting. He doesn't know either.
*Decided by the session on 2026-12-29. Open for the user to overrule.*
*Traces:* the track of a wheel in the snow that stops, on the last page of *The Last Portal*, and the signature on the permit at the Bureau. No comic and no page of the site says where he is.

### Who made the bridge?

*The Registry has a folder for the invoice, and keeps it open. The Pells say who it was. Nobody can say how.*

**The Ollum did,** the first people of all, and the only ones who ever understood how far and near work. They walked off hand in hand, thousands of them, and it was there behind them: one step on it is one of theirs. It broke when people used the blue stones for doors: it stood because its six colors were in perfect balance, and each open door drew on the blue alone. [All of it is in the story](story.md#who-made-the-bridge). That there are any left nobody knows: one finds out when a hill opens one eye.
*Clues:* `stride`, `invoice`, `hands`.

### What is oddium?

**Old front doors.** On the night of the peace the open gates were shut, and a good many were smashed as well, by people who wanted to be sure. Blue glass goes dark when it is broken a second time, and gets heavy. It lies about in pieces wherever a gate once stood, mostly in a ring, and all the pieces have one flat side. Hold it to the light, and there is still a bit of blue on it. A ship that burns it goes very far, since that is what it was made for.
Every piece was somebody's kitchen wall. Whoever sells it knows that, and doesn't like to be asked.
*Clues:* `milestone`, `assay`.

### What does the number mean?

*It is on the portal gun, on a suitcase, on a switch, on a ticket. Tilda reads it as 84.*

At the Layover it is read out as **NOT PICKED UP,** and that is what it says, for anybody who works at a counter. The Pells wrote it on whatever was on the shelf, and on the list of those who hadn't come in off the path yet. To them it was the same sign, and it means *still on the way.* There are 84 steps in a short because somebody copied it off a token. **84 is who they were keeping the soup warm for.**
*Clues:* `tally`, `token`, `shelf`.

### What became of the family with the sock?

**Secret:** no page and nothing in the game says it before the story gets there. Two grown-ups and a child, travelers, in a ship of their own, some fifty thousand years ago. They had stopped at the Layover, which has always been there, and had hung up a wet sock. They got half a slip for it. They wanted to see the small world next door, only for the afternoon, and came down badly.

There was a fire on a hill. Somebody was sitting up next to it, and a place had been kept free. It wasn't meant for them. They got it, and something to eat before anybody asked who they were. At a cave by the sea somebody painted the child, moon and bare foot and all, as nobody was going to believe it.

It took them a while to mend the ship. When it flew again they thanked everybody. The child gave the slip to the one who had painted the picture: *somebody will call for it.* It was the only thing that they had. They never came by the Layover again. It was a long way home, and it was only a sock.

- *What it changes:* the slip wasn't lost on earth. It was given to somebody, to keep. So everybody who copied it did what they had been asked to, and couldn't know.
- *Rule about earth:* it holds. The family taught nobody anything, and was taught what it is like.
- *Open:* the sock has three heels, and so do the Pells. The small foot on [the last evening](progression.md#the-second-summit), which the sock fits, is that of a child who came to the fence with two tired people. Our proposal is that the family were the last Pells who weren't called in, since they were out in a ship, and that they went looking for the others and stood in a doorway in the end. The game says none of it and only shows the foot.

### Who was the relief?

**Somebody named Harrow Dim,** who found milk, on earth, in 1741 of our years, and somebody to drink it with. The map was used to light a stove. They thought about going back every single evening, when it got dark, on time, and knew who was still doing that.
Wick doesn't know. Whoever finds out has to decide whether to say so.
*Clues:* `milk`, `lever`.

### Why did the Oxidons sit down?

*They have been asked. They say that there was a daisy.*

**There was a daisy.** It really is all there is to it.
*Clues:* `daisy`.

### Who bent the paths?

In plain words: who put up the fence. The peace asked for one, and everybody at the table thought that somebody else had done it. **The main story says it at the very end of Exo, and nowhere before:** [Lull](progression.md#gold-and-exo-written-out), a Nadirim who had a hand free on the night of the peace, stayed outside, and has held it shut ever since. Nothing else out of this file may answer it, and nobody in the game may guess right. *Decided by the session on 2026-12-29. The user has not seen it yet, and may overrule.*

## What may be shown where

| `shown:` | Who sees it |
|---|---|
| `open` | Everybody, on the site as well |
| `layover` | Only in the game, and only once one has been at the Layover |
| `game` | Only in the game, where it is found |

What isn't `open` leaves no trace on the site, not even its name. **Whatever the state, no page tells:**

- that the hum is the Pells, or where they are
- that the clerk at the Bureau is a watcher
- that portals have more colors than blue and what the player does with them, beyond what the first page of the site shows
- that Tilda goes missing, or where Exo is
- what the claim ticket is for, and what page nine says or who has it
- who put up the fence, and anything else under [Mysteries](#mysteries). The relief's name stays in this file

`check.ts` looks for the words that would give something away.

**The black door** goes nowhere, and makes room: it is what your lab is behind, and what grows in there grows fast ([the rule](progression.md#black)). On the site it may say so. Rome in the year 80 is an accident of it. Time travel solves nothing, and nobody finishes explaining it. The Slow Room is slow, and forward only.

## How it is told

Decided on 2026-12-28, after the user had seen the first try, a map called "The Road" with a page for everything: *"This whole 'road' thing you're doing is not making sense to me"*, and *"I want the story telling here to be immaculate."*

- **It is called Lore, and it lives at `/lore`.** It opens with the covers of the comics that are public, side by side, and one picks one (the user, 2026-12-29). Each has a page of its own, `/lore/<issue>`, where it is turned like a book, and under it are the others. Nothing scrolls, plays or turns by itself, sound is off until somebody wants it, and all of it can be read as text.
- **It looks like a printed comic,** and the pictures break their own frames: slanted cuts, somebody who leans out of a panel, sounds as drawn letters, dots that grow with the dark, warm paper. One big idea a page, and never dots over a face. Told in yellow boxes, spoken in balloons with a tail that points at a mouth, lettered in Shantell Sans.
- **People first.** History happens to somebody with a face, a want and a loss.
- **Worlds and characters** follow the same way: Vesper and Dolores are the first two, and the measure for the rest. A page is only linked when it is done.
- **Pictures** are staged by us, in the film studio, with the game's own people and places.
- **A few pages have one part missing** and say that it is in the game. It is always extra: nobody needs it to follow the story.
- **Plain words.** Outside of this file nobody has to know a name for everything. The rules are in [content/lore/README.md](../content/lore/README.md#how-to-write-it).

**An evening on Vesper ends in a morning of about twenty minutes,** once in forty years. Nim and Orrin Vane are of the family of Moreth Vane.

### The timeline on the site

Under the comics on `/lore` stand the thirteen ages, one picture each. One steps through them by a row of numbers, by the buttons before and after, or by the arrow keys while one is in it. Nothing plays, scrolls or moves by itself, and all of it is there as text. The pictures are in `web/play/tools/film/ages.ts`, and the words in `web/www/lib/comics/ages.ts`; how long an age was comes from its entry.

## Comics in the game

Asked for by the user on 2026-12-28: "intermittent lore drops that are comic books that you can go back and play", and then the way Marvel Rivals hands out its comics. We take how that works, and nothing of how it looks or what it calls things.

**All nine issues** tell [the new story](story.md#the-nine-comics).

**Built:** the gallery, the reader, scenes with a date, what each of them asks for, series, and somebody who tells one in chapters. **Not built:** the poster for a complete issue, and the second cover.

**What the site shows is everybody's from the start,** also somebody brand new's (asked for by the user on 2026-12-28: "The base comics from the website need to be available under the comics section"). A scene is marked once, `public` in its own file, and the site and the game both go by that. So these comics may be read before the Layover. The game itself still says nothing of it until then.

- **Comics, a gallery of its own,** on the main menu and on the pause menu. By series, then by issue: the covers as large as they get, how many pages one has, and under it what the missing ones ask for. What one hasn't opened yet says *New*, and so does the way in, once. An issue that one hasn't come across is plain paper with its number and a line on how to come by it, and has no title.
- **What one gets is a scene:** two to five pages that end where one wants to turn the page. The reader always begins on the cover and lets one read everything one has. Missing pages are one blank sheet, with a line about how to get them.
- **Somebody tells it.** An issue that isn't on the site belongs to somebody who was there. One talks to them, they begin, and the first chapter is among the comics. The next one comes when one talks to them again, further along (`web/play/src/rules/lore/tellers.ts`; the server counts it as `who/<id>`, by the same rule). The line always says who has it, and gives nothing of the story away.
- **Series.** The nine are the first, *Who shut the portals*. Another one is an entry in `content/comics/series.json` and a folder for each issue: a name, an order, and if it is told in another universe, a paper and a color for the captions of its own. A scene has a day on which it comes out, the same one in the game and on the site. The server never mentions one that isn't out yet.
- **Nothing is sold, and nothing runs out.** What an event gave can be earned later in another way. No quest, price or door ever asks for a page.
- **A complete issue** brings its cover as a poster in a frame. **A complete series** brings a second cover, drawn by somebody from the story. (Not built.)
- **It is never lying around, and never for sale** (decided by the user on 2026-12-28: "after we talk to main lore characters"). A note says that there are new pages, and nothing opens by itself. It isn't one of [the seven moments that play by themselves](progression.md#moments-that-play-by-themselves).
- **It plays:** panels move for a second or two, sounds are drawn and heard, and a page is turned with an arrow key, a swipe, a click or the controller. With reduced motion it is stills and a plain change of page, and every issue can be read as text.

### Which there are

The nine are in [the story](story.md#the-nine-comics), who tells them and from when on in [the plan](progression.md#the-nine-comics), and their scripts in [comics/](comics/README.md). Beside them:

- **Side stories,** drawn and in the game: *Directions* (Number One, on what the machines didn't do), *Still Lit* (the log of Umbra), *Table Four* (Dolores).
- **Short Distances,** ideas, printed by the Office for its own staff: cheap paper, two colors, a rule at the end of each. All of it earthly, so it can be had before the Layover. *Hold the Door, Dennis* (a ladder, sideways, through a door), *The Night Shift* (Tilda, drawn by Tilda on the back of forms, with a corner torn off the last panel), *Bread, Beer and Days Off* (stone haulers in Giza, on the day before a holiday), *Channel Twelve* (Gus's first winter in Antarctica).
- **More from out there,** ideas: *Teaspoon,* *Nine Years After Lunch,* *What I Did in the War* (by Wim, who is nine, with the teacher's remarks), *One Afternoon* (the end of the war, four times over, and nobody agrees).
- **From worlds without a neighbor,** ideas: *One More Place at Dinner* on Sugarfall, *Address Unknown* from Downstairs, *Crease* in the First Draft.
- *After Exo:* an idea about the player, drawn from what the server has written down of their own way, with an empty page at the end.

### How it is made

- **One format and one reader for the site and the game:** the package [`web/comic`](../web/comic/README.md), which knows nothing of either. An issue is a folder in `content/comics/<id>/`: `issue.json` with its number, series, name and scenes, and its pictures beside it ([how to write one](../content/README.md#add-a-comic)).
- **Pictures** are staged in the film studio like those of the site. An issue of six pages is about 14 MB with its moving panels in both formats, of which a browser fetches a half at most. The reader fetches one page ahead, and nothing before an issue is opened but its cover.
- **The server decides who has which** (`internal/comics`). It works that out of the story that it keeps already: which episodes are done, and what of the lore somebody has found out. It hands out a picture only to whoever has the scene that it is in. The issues are built into the server, so none is ever without them.
- **What was opened** is remembered in the browser for now.
- **Whoever read ahead on the site** has read ahead. That is fine, since the site tells the story after the fact, and the game doesn't refer to it.

## For whoever adds something

Most things are a file and no code: [how to write one](../content/lore/README.md). Then `make lore`.

1. A tie belongs to both. Give it a reason that both would admit to.
2. A date is [a number for sorting](#the-ages), and lies in the age that it names.
3. A note to read is two to five sentences, and has somebody who wrote it. A story has 600 to 1,500 words, a form of its own (a log, a trial, homework), is funny first, and then hurts a little.
4. **Haggelins swap, and enjoy it.** Never greed, a trick with money, or a hand in something secret: that is an old lie about real people, and it doesn't get a new coat here. Nobody's nose means anything, either.
5. If it answers a mystery, it is a clue and not an answer. If it needs a new answer, write that here first.
6. Say what is certain with `facts:`. Two entries that give the same fact a different value fail the check, which is how we stay out of our own way for years.
7. Then hold it against [the list at the end of the story](story.md#what-to-check-every-page-against).

### Add a people

**Presumed extinct** (the cast page, and `gone: yes` in the file) is only for peoples whom nobody can account for: the Ollum, the Pells, the Brisks and the Skulks. Whoever has moved, sleeps or has been left off a list is around, and is on the wall with everybody else. (The user, 2026-12-29: *"ruddocks are around, they moved."*) `unmet: yes` is for a people that is around and has no body in the game yet: the Ruddocks, the Drowsels, the Omitts.

1. A body in `scene/people/species/index`, and a line in `rules/people/peoples.ts`.
2. A row in `lore/kin.ts` and a home in `lore/homes.ts`. A new star goes at the end, a new world at the end of its star.
3. At least one friend and one grudge in `lore/ties.ts`.
4. A landmark for the home in `scene/kit/marks.ts`, and something to read there: `content/lore/note/`.
5. Anything longer goes into `content/lore/people/<id>.md`, and adds to the row. Then `make lore content`.
