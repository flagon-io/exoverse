# The console

What whoever runs an Exoverse server sees at `sudo.exoverse.io`: reports, models, lots and players. [What is in it and how it is set up](../../docs/sudo.md).

`make dev-sudo` shows it at <http://localhost:3101>, signed in as the first `DEV_ACCOUNT` of `.env.local`. What stands in front of it there is `tools/dev.ts`, which does what Cloudflare Access does online: it signs who somebody is. The server checks that the same way in both places, so there is no way around it that could be left open.
