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

The app uses the engine of a browser, so by itself it is no quicker than one. The question is what a renderer of our own in Rust ([wgpu](https://wgpu.rs)) would save. It can save what three.js does on the processor, and most of what Direct3D and the browser's translation to it take in the browser's process for graphics. It can't save the work of the chip, nor what the game itself does.

**How much that is hasn't been measured properly yet.** A first try on January 1, 2027 ran while another session had the processor at its limit, and its numbers differed by a factor of two from one minute to the next, so they aren't here. To do, on the UHD 770 and a computer that does nothing else:

1. What the page, the process for graphics and the chip each take for a picture, in a room and in a dense street.
2. The same block with the same ink and shadows in both renderers. Twice as quick, the slowest one in a hundred pictures as well, and it is worth keeping two of them for good; less than half again as quick, and it isn't.

**Three.js stays** until there is a compelling reason against it (the user, January 1, 2027), also if the app gets a renderer of its own.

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
