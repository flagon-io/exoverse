# Let an AI build your house

You can connect an AI that you already use to your player. It finds out what is public about your house, asks you for the rest, and builds it while you play.

It uses MCP, an open way for an AI to use other programs. You don't have to know more about it than one address.

## The quick way

Paste this into your AI:

```text
Read https://mcp.exoverse.io/llms.txt and follow it.
Stop when I need to sign in.
Then ask me where my house is, and find out what is public about it: the lot, the size, plans, old listings, and how it looks from above and from the street. Use my browser if you can.
Find photos of the front yourself, close enough to see the trim, the stone and the porch, and build a first version without asking me more. Then show me what you found and what you guessed, and I tell you what looks wrong.
```

It connects itself, a page of the game opens, and you say what it may do. An AI that can't change its own settings, as in a chat in a browser, tells you the steps instead.

## Connect it yourself

The address is `https://mcp.exoverse.io`. Opened in a browser, it shows how to connect.

If you play on somebody else's server, it is the address of that one with `/mcp` at its end, like `https://play.example.com/mcp`. Either way it is in the game under [*Account*, *Apps*](https://play.exoverse.io/account/apps), with a button to copy it.

| App | How |
| --- | --- |
| Claude | *Customize*, then *Connectors*. Add a custom connector, paste the address and press *Connect* |
| ChatGPT | On the web, open [Plugins](https://chatgpt.com/plugins), press the plus, then *Add custom MCP server*. Paste the address, pick *OAuth*, create and install it. In a chat, type `@` and pick it. At work or at school, whoever runs the workspace has to allow it |
| Claude Code | `claude mcp add --scope user --transport http exoverse <address>`, then `claude mcp login exoverse` |
| Codex | `codex mcp add exoverse --url <address>`. If no browser opens by itself, `codex mcp login exoverse` |
| Cursor | In `.cursor/mcp.json`: `{ "mcpServers": { "exoverse": { "url": "<address>" } } }`. Then sign in on its MCP page |
| VS Code | *MCP: Add Server* in the Command Palette, then *HTTP*, and paste the address |
| Anything else | Add a remote server with the address. If it asks for a kind, it is Streamable HTTP |

Then a page of the game opens and asks what the app may do. There is no key to copy.

## What it may do

You tick each of them yourself:

- **Look at your homes:** your homes and drafts, the shape of your lot, and how much money you have. This one always comes along.
- **Build and design:** walls, floors, doors, windows, roofs, paint, the yard, and all the furniture that is free. Building costs nothing.
- **Buy furniture:** the big pieces that the shop asks money for, with money you have in the game. Never with real money.

It never learns from us where you live, your email or your password. From us it knows your lot only as a shape in feet, and which way north is. If you tell it your address so that it can look your house up, that stays between you and your AI: it is told never to write it into the game, unless you ask it to keep it in your home's `address`, where only you see it. It doesn't play for you: no quests, no travel, no work. It can't touch anybody else's home.

## How it goes

1. It asks where your house is, and looks up what is public: the records of the county, the shape of the lot, old listings with photos and plans, and how it looks from above and from the street. An AI that can use your browser looks at the pictures there. You don't have to say where you live: then give it what you have.
2. It builds a first version from that, tells you what it found and what it guessed, and asks what looks wrong to you. A photo of that spot is the quickest way to say it. It also asks for what nobody can look up, such as photos of rooms that nobody has pictures of, or the length of one wall. It lays all of it next to its own drawings of the house, from the same side.
3. Go on playing. It works in your [*Editor*](https://play.exoverse.io/editor), and nothing around you moves. Open the draft there whenever you like, and look at it from every side before it is yours.
4. When there is something to see, the game says so. *Look at it in the Editor* shows it from every side, and changes nothing. *Walk around in it* puts the new version on your lot. *Not now* leaves everything as it is.
5. How the house was before is in the *Editor*, under its versions.

The first time it reads a house that was never changed in the Editor, your game has to be open in a browser: only the game can take such a plan apart.

## Say this

- "Find out what is public about my house, and ask me for the rest."
- "Build my house from these photos."
- "Here is my floor plan. Make it match."
- "This is my lot from above. Does the house sit right on it?"
- "Move the kitchen wall two feet back, and paint the hall green."

The server checks what it sends. What is wrong or doesn't fit is said in plain words, so it can put it right.

You can do it without connecting anything as well. Give an AI [the page about the home file](home-file.md) and your floor plan, and bring the file it writes into the Editor.

## When it doesn't work

- **It can't reach the address.** Most apps want `https`, or `localhost` on the same computer. An app that runs in the cloud can't reach a server that is only in your home.
- **It says there is nothing it can do.** Something was left unticked. Disconnect it, connect again, and tick it.
- **It worked, and now it doesn't.** It was disconnected, your password was reset, or it wasn't used for 60 days. Sign in again from the app.

To end it, open [*Account*, *Apps*](https://play.exoverse.io/account/apps) and disconnect. That works at once.

## For whoever makes an app

- **Transport:** Streamable HTTP, without sessions. `POST` to the address itself.
- **Signing in:** OAuth 2.1 with PKCE (S256). An answer of 401 names the metadata of the resource, at `/.well-known/oauth-protected-resource`, and that leads to `/.well-known/oauth-authorization-server`.
- **Clients** are public ones, known by the address of their metadata. Registering at `/oauth/register` works too.
- **Tokens** hold for an hour, and a refresh token for 60 days and once. Using one twice ends the connection.
- **In plain text:** `/llms.txt` on the same server says all of this to an AI.
