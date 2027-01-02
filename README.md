# Exoverse

*Get out of the house. Experiment irresponsibly.*

A game on the real earth, and past it. You wake up at home on an ordinary day. There are dishes. Then your neighbor steps out of a door in the air, with the only portal gun there is on her belt. She would like to see first who you are.

Outside is your street, past that every other street there is, built from open map data as you get to it, and past that everything else: the moon, other stars, places that aren't on any map.

It is in the making, and rough in places. [The roadmap](ROADMAP.md) says where.

## Start it

Needs Node 26, [pnpm](https://pnpm.io), and Go 1.27 or newer.

```sh
make setup
make dev       # the game on http://localhost:3000
```

To be the host, name an account of yours as `DEV_ACCOUNT` in `.env.local` ([`.env.example`](.env.example) shows how). The server brings its own Postgres; `make up` starts one in Docker instead, for `DATABASE_URL` in `.env.local`. `make help` lists the rest.

- [What is in the game](docs/features.md)
- [How to play](web/play/README.md)
- [Your own home in the game](docs/homes.md)
- [Add a capital, or a home](content/README.md): no code needed
- [How the engine fits together](docs/engine.md)
- [Run your own server](docs/guide/hosting.md), for you and your friends, with or without us
- [How the server is made and run](docs/server.md)
- [The story and where it goes](docs/progression.md) (all of it, so don't read it if you want to be surprised)

## If our server ever goes dark

This repository stays open, and what it is built on goes on being updated. [That is a promise](docs/guide/hosting.md#if-we-are-gone), and most of it needs nobody at home: [small updates](.github/dependabot.yml) merge themselves once every check has passed.

## License

© 2026 Flagon, Inc. [MIT](LICENSE). Map data is from [OpenStreetMap](https://www.openstreetmap.org/copyright) and others, named in [the game's README](web/play/README.md#the-world).
