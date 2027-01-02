# The desktop app

Exoverse in a window of its own. It shows the client that a server hands out, as a browser does, so there is one game to work on and two ways to open it. Lives in `desktop/`. So far it was only built and tried on Windows.

**It never runs a server.** As with Minecraft, that is something one sets up, on an old computer or a rented one ([how](guide/hosting.md)), and joins from the list at the door.

`make desktop` needs Rust and makes one program of less than 2 MB, `desktop/target/release/Exoverse.exe`.

| Part | What |
| --- | --- |
| `desktop/src/main.rs` | The window ([tao](https://github.com/tauri-apps/tao)) and the page in it ([wry](https://github.com/tauri-apps/wry)): what Tauri is made of. On Windows the page is drawn by the WebView2 of the system, which is Chromium |
| `desktop/src/servers.rs` | Which server it opens, and knocking there until it answers |
| `desktop/build.rs` | Takes the logo and the icon from where the site and the client have them |
| `desktop/src/page.js` | F11 for the full screen, and noticing that a page belongs to a server of the game |

- **It begins where one was last,** and with the official server the first time. Any page of a server that says it is one (`/api/server`) counts. If that server doesn't answer, the app keeps trying, and offers the official one.
- **On this computer** is only what a browser would keep: who is signed in, settings, and the parts of the map and the game that were loaded before. It is in `%LOCALAPPDATA%\Exoverse`, on a Mac `~/Library/Application Support/Exoverse`, on Linux `~/.local/share/Exoverse`. `EXOVERSE_HOME` names another folder.
- **The website and links to elsewhere** open in the browser.
- `EXOVERSE_SERVER=http://localhost:3000` begins at that one, for working on the game. `EXOVERSE_DEVTOOLS=1` allows the developer tools. `EXOVERSE_BROWSER_ARGS` are settings for Chromium, such as `--force_low_power_gpu`; without it the app asks for the quicker graphics card.

What is missing: an installer, a signature, updates, and a try on a Mac and on Linux.

## Whether to draw it without a browser

**No** (the user, January 1, 2027), after measuring how much a renderer of our own in Rust ([wgpu](https://wgpu.rs)) could save at most. It was never written: what it could win is too little on the small chip, and the same time spent on our own code helps the browser as well.

Measured on January 1, 2027 in a dense street of San Francisco, outdoors by day, with vsync off, in a Chrome without a window. The page said which chip it was. Milliseconds for a picture, one number for each round:

| | UHD 770, 1210 by 684, step 3 of the ladder | RTX 4090, 1424 by 805, step 0 |
|---|---|---|
| The whole game | 14.2, 16.0, 13.2; later 15.7, 17.4, 17.7 | 20.7, 19.7, 12.6 |
| The same picture again and again, without the game | 12.8, 12.9, 12.9; later 12.8, 13.7, 13.7 | 10.6, 13.6, 10.6 |
| The chip is busy in the whole game | 13.1 to 15.4 | 2.1 to 2.7 |
| three.js and our pen on the processor, the usual picture | 3.7 to 4.2; later 5.1 to 6.4 | 8.2, 7.9, 4.3 |

- **On the small chip the chip is the limit.** It needs some 13 ms for the picture alone, all of that time busy, and the whole game hardly takes longer. A renderer that gives it the same work can't be quicker than that. Even the slowest round would become 1.4 times as quick, and we wanted at least 1.5.
- **What the browser adds on the chip is next to nothing:** two pictures at a time take twice as long as one.
- **On the large card the page is the limit.** In the quietest round three.js and the pen took 4.3 of 12.6 ms, so without them it would be 1.5 times as quick at most.
- **In a large window it was neither.** At 3440 by 1440 the large card needed 20 to 37 ms for a picture, as the browser copied a part of it by way of the processor that nobody needs. Without that, and with our own code tidied up, it is 6 ms ([what it may cost](engine.md#what-it-may-cost)). So the numbers of the large card above are from before.
- **More than half of what the page does is our own code.** In a profile on the small chip: drawing 42%, finding out which houses are hidden 23%, traffic 11%.

How far to trust it: other programs were running, and the rounds of the whole game differ by more than a tenth. Only those of the picture alone on the small chip agree. That wgpu gives the chip the same work is assumed and wasn't tried. The slowest one in a hundred pictures took 31 to 63 ms on the small chip. The picture alone has such stops too, and why wasn't found out.

It was measured with what is in `desktop/street-test/measure`: a build with `hook.patch`, `serve.mjs` for a server of its own, `series.sh` for the rounds, `table.mjs` and `who.mjs` to read them.

**Three.js stays** until there is a compelling reason against it (the user, January 1, 2027).

## On Steam

**Not with Electron** (decided January 1, 2027). Nothing we found in Valve's rules keeps the app as it is off Steam. What it would most likely lack is Steam's overlay, which reportedly doesn't attach to WebView2; with this app that hasn't been tried. Steam draws it by itself into a window that uses Direct3D, Vulkan, OpenGL or Metal, so a renderer of our own would have it.

Before a release there, whatever draws it: sign-ups that are open and a world that is kept, an official server and maps for that many people, somebody who looks after what strangers upload, an installer tried on an empty computer, and a try on the Steam Deck.

**Tried with Steam on January 1, 2027,** with an HTML menu in a WebView2 on top of a wgpu window:

- Steam's overlay opens over wgpu by itself, with Direct3D 12 and with Vulkan.
- It lies under the menu, which covers it, and clicks on the menu go to the menu while the overlay is open. Steam takes all the others, even those on the X of the window.
- **While the menu has the keyboard, Steam doesn't hear Shift+Tab,** as the page is a process of its own.

So a page that simply lies on top isn't enough. Two ways on, neither of them tried:

1. **Step aside.** The page hears Shift+Tab, the app opens the overlay through Steam's own API, and hides the page until Steam says that it is closed. Little work. Steam's notes stay hidden behind menus, and its screenshots and recordings most likely lack them.
2. **Draw the page into the picture.** The app takes what the WebView2 shows as a texture, draws it over the game, and hands the mouse and the keys on. The window of the game keeps the keyboard, so Steam works as in any other game. More work, above all for typing.

The first does to begin with, the second is where it should end up.

`desktop/overlay-test` is what it was tried with: `cargo build --release` in there, and add the program to Steam as a game that isn't from Steam. With *Vulkan* in the name of its file it draws with Vulkan, else with Direct3D 12. Without Steam both show the page over the picture, see-through as well.
