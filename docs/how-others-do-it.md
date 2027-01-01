# How others do it

Looked up in December 2026, to save the next one the search.

- **[World Explorer](https://github.com/axieyangb/world-explorer)** (MIT, three.js) has the same sources. Pieces of 1 km are built in a worker, 40 km around, with a plain skirt out to 120 km. Rooms behind windows are painted by a shader, not built. ([thread](https://discourse.threejs.org/t/world-explorer-an-open-world-of-the-whole-planet-streamed-from-openstreetmap/95917))
- **[Glohop](https://discourse.threejs.org/t/glohop-type-any-address-and-walk-around-a-3d-version-of-it/97566)** picks one of four quality levels with a short benchmark and steps down when frames get slow. Houses on a slope stand on a plinth.
- **[Cesium](https://cesium.com/blog/2022/10/20/smoother-lod-transitions-in-cesium-for-unreal/)** fades levels of detail into each other with complementary dither patterns, both drawn whole, for half a second, and never too many at once.
- **[BeamNG](https://documentation.beamng.com/world_editor/tools/road_architect/terraforming/)** shapes the ground to all roads as one set, since fitting one road leaves its neighbors in the air. Where roads cross, the ground follows the lower one and the upper one becomes a bridge. Two numbers: a level margin beside the road, and how far its influence reaches.
- **[Hop.Earth](https://bunpav.com/blog/hop-earth-drive-real-roads-browser-game-august-2026)** says untidy road data is where most bugs come from. What players mind most is sloppy collisions and things popping in. What they love is their own street.
- **[WorldCraft](https://minecraft.pl/en/news/worldcraft-the-entire-earth-recreated-in-minecraft-by-ai)** makes the planet in Minecraft on demand, since all of it would be 2 petabytes. People were most moved by finding their childhood home.
- **[An Earth-sized city game](https://www.dexerto.com/gaming/developer-uses-real-map-data-to-build-gta-style-game-the-size-of-earth-3419664/)** by one developer has made-up rooms in every building; nothing is published about how.
- **Rooms from an outline** ([1](https://unusual-intersection.itch.io/subveillance/devlog/492733/procedural-generation-of-building-interiors-part-1), [2](https://itch.io/devlog/498365/procedural-generation-of-building-interiors-part-2.amp)): zones on a coarse grid first, then rooms, with the hallway laid down before them. Throwing bad plans away and trying again takes far too many tries.

Nobody we found lets one go from a kitchen to another planet, live in one's own real house, or keep land without the maker's server.

## How they put an engine together

Read on 2026-12-29, for [our own](engine.md). Nothing was copied.

| Who | What they do | What we do with it |
|---|---|---|
| **World of ClaudeCraft** | Rules in a folder that knows nothing of the screen, and a test that fails when they do. A governor with a budget for each picture, crowds that get plainer, the world warmed up behind a curtain | The same split and the same kind of test (`layers.test.ts`), the ladder, the curtain. Theirs has one narrow door between rules and screen; ours is still wide |
| **Bruno Simon's folio** | One ticker, and a numbered order in which everything has its turn: time and keys, player, physics, camera, weather and light, plants, sound, picture | The order in engine.md. Not yet: one ticker |
| **PlayCanvas, Babylon.js, three.js** | Core, platform, graphics, scene and framework in layers of their own. Loaders and extras aside | Our `engine` and `scene` |
| **noa, voxelize** | Worlds of cubes: pieces with a border, turned into faces by workers, same faces joined, near ones first | The plan for [blocks](worlds.md#blocks) |
| **BrowserQuest** | Client, server and shared rules since 2012. One updater with a fixed order. What happens is sent in bundles, to those in the same or a neighboring part of the map | Our server does the last two already, by cells |
| **Sixty Frames for the Record** (Codrops) | A budget in dots of the picture, not in how sharp the screen is | The lower steps of the ladder |
| **Inkline Town** | A whole town simulation that runs without a page, by steps, from a list of edits. Tests play complete games with it | What `rules` should be able to do for every universe that is a game |
