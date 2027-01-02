-- Each domain has a schema of its own, and none looks into that of another, so no key points across. What we name ourselves is a uuid;
-- what somebody else named is text: lots, tiles, sites, apps, and the devices on a plan.
-- +goose Up

-- ---------- accounts: who plays here ----------

CREATE SCHEMA accounts;
CREATE TABLE accounts.accounts (
  id          uuid PRIMARY KEY,
  name        text NOT NULL,
  looks       jsonb,
  -- the host has the last word. Admins look after a world together with them; the host is one for good and needs no mark for it
  host        boolean NOT NULL DEFAULT false,
  admin       boolean NOT NULL DEFAULT false,
  -- 'house' for their own one, or the id of a lot
  home        text,
  -- what they carry from one browser to the next: by name, a value and since when
  kept        jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  -- when an account goes for good that whoever has it deleted. Signing in before then takes it back
  leaves_at   timestamptz,
  -- whether they have said when they were born. The date itself is kept nowhere, only the first of the month from which on they are 18, for
  -- whoever isn't
  aged        boolean NOT NULL DEFAULT false,
  minor_until date,
  -- their password doesn't count any more: they can do nothing before they have chosen another
  renew       boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX accounts_name ON accounts.accounts (lower(name));
CREATE UNIQUE INDEX accounts_one_host ON accounts.accounts (host) WHERE host;
CREATE INDEX accounts_leaves ON accounts.accounts (leaves_at) WHERE leaves_at IS NOT NULL;

-- How somebody proves who they are: a password, and an email address to get a new one with. Of a password only an argon2id hash is kept.
CREATE TABLE accounts.logins (
  account     uuid PRIMARY KEY REFERENCES accounts.accounts (id) ON DELETE CASCADE,
  email       text NOT NULL,
  -- none until they have opened the link that was sent there
  confirmed_at timestamptz,
  password    text NOT NULL,
  changed_at  timestamptz NOT NULL DEFAULT now()
);
-- whoever proves that an address is theirs has it; until then anybody can say so
CREATE UNIQUE INDEX logins_email ON accounts.logins (lower(email)) WHERE confirmed_at IS NOT NULL;
CREATE INDEX logins_any_email ON accounts.logins (lower(email));

-- of cookies and links only the hash is kept
CREATE TABLE accounts.sessions (
  id          uuid PRIMARY KEY,
  hash        text NOT NULL UNIQUE,
  name        text NOT NULL,
  account     uuid NOT NULL REFERENCES accounts.accounts (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  seen_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_account ON accounts.sessions (account);
CREATE TABLE accounts.pairings (
  hash        text PRIMARY KEY,
  -- nobody: for somebody new
  account     uuid REFERENCES accounts.accounts (id) ON DELETE CASCADE,
  -- whose home the invitation leads into
  home        uuid REFERENCES accounts.accounts (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
-- what was sent by mail
CREATE TABLE accounts.letters (
  hash        text PRIMARY KEY,
  account     uuid NOT NULL REFERENCES accounts.accounts (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('confirm', 'reset')),
  email       text NOT NULL,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX letters_account ON accounts.letters (account);
-- how often somebody has tried, by the hash of who they are
CREATE UNLOGGED TABLE accounts.tries (who text PRIMARY KEY, times int NOT NULL, since timestamptz NOT NULL);

-- Whoever is shut out, for some time or until somebody lets them in again. They point at nothing, so that loading a saved world lets nobody in.
CREATE TABLE accounts.bans (
  account     uuid PRIMARY KEY,
  why         text NOT NULL,
  until       timestamptz,
  -- nobody, once whoever did it is gone
  by          uuid,
  created_at  timestamptz NOT NULL DEFAULT now()
);
-- What those who look after a world did. Names are written down as they were, since accounts come and go. It can only grow.
CREATE TABLE accounts.log (
  id          uuid PRIMARY KEY,
  who         uuid NOT NULL,
  name        text NOT NULL,
  did         text NOT NULL,
  whom        uuid,
  whose       text NOT NULL DEFAULT '',
  note        text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now()
);
-- +goose StatementBegin
CREATE FUNCTION accounts.only_grows() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'nobody changes the log'; END $$;
-- +goose StatementEnd
CREATE TRIGGER log_only_grows BEFORE UPDATE OR DELETE OR TRUNCATE ON accounts.log FOR EACH STATEMENT EXECUTE FUNCTION accounts.only_grows();

-- What domains owe each other. They share no transaction, so whoever changes something of their own and wants something done elsewhere
-- writes that down in the same go, and it is done after that: at once, or by a worker if something came in between. Three domains have
-- such a table. what: the call that is owed, and body what goes along with it. about: calls about the same thing are made one after the
-- other, in the order of n. due_at: not before then. tries: how often somebody has begun with it.
CREATE TABLE accounts.owed (
  id          uuid PRIMARY KEY,
  n           bigint GENERATED ALWAYS AS IDENTITY,
  account     uuid NOT NULL,
  about       text NOT NULL,
  what        text NOT NULL,
  body        jsonb NOT NULL,
  tries       integer NOT NULL DEFAULT 0,
  due_at      timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX owed_about ON accounts.owed (about, n);
CREATE INDEX owed_due ON accounts.owed (due_at);

-- ---------- world: the land, the homes on it, and who lives there ----------

CREATE SCHEMA world;
-- the lot of each player: one for everybody
CREATE TABLE world.claims (
  plot        text PRIMARY KEY,
  tile        text NOT NULL,
  -- in feet on its tile, as it was when it was claimed, so that nobody loses land to a new map
  outline     jsonb NOT NULL,
  account     uuid NOT NULL UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  -- whether it was picked for them, and isn't an address that they typed or clicked
  offered     boolean NOT NULL DEFAULT false
);
-- a lot that was picked for somebody under 18, and that they haven't moved to yet
CREATE TABLE world.offers (
  account     uuid PRIMARY KEY,
  plot        text NOT NULL,
  lat         double precision NOT NULL,
  lon         double precision NOT NULL
);
CREATE INDEX claims_tile ON world.claims (tile);
-- when somebody was last in a square of the map, in days since 1970: what nobody goes to is forgotten (internal/maps/keep.go). Not who.
CREATE TABLE world.visits (
  x    integer NOT NULL,
  y    integer NOT NULL,
  day  bigint NOT NULL,
  PRIMARY KEY (x, y)
);
-- when something was last done that one server does for all of them
CREATE TABLE world.rounds (
  what  text PRIMARY KEY,
  at    timestamptz NOT NULL DEFAULT now()
);

-- Homes. Those that nobody lives in are drafts, and stand nowhere. Everything about one is written down with a number that counts up.
-- what a street has to know of a home: a small part of a large file, so that a tile full of homes is read without opening any of them
-- +goose StatementBegin
CREATE FUNCTION world.street(data jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT jsonb_strip_nulls(jsonb_build_object(
    'house', data->'site'->'house', 'start', data->'house'->'start', 'fencing', data->'site'->'fencing', 'fences', data->'site'->'fences',
    'apron', data->'site'->'apron', 'walks', data->'site'->'walks', 'shed', data->'site'->'shed', 'more', data->'site'->'more',
    'spans', jsonb_path_query_array(data, '$.floors.*.devices[*].span')))
$$;
-- +goose StatementEnd

CREATE TABLE world.blueprints (
  id          uuid PRIMARY KEY,
  name        text NOT NULL,
  -- what stands: the home without what was taken off
  data        jsonb NOT NULL,
  street      jsonb NOT NULL GENERATED ALWAYS AS (world.street(data)) STORED,
  -- what it is with all of that, if anything was taken off: fences, shed, beds, lot, yard
  whole       jsonb,
  off         text[] NOT NULL DEFAULT '{}',
  -- the same for what was changed about a home while somebody lives in it, until they put it on their land
  ahead       jsonb,
  ahead_whole jsonb,
  ahead_off   text[],
  -- how it will be furnished then, if an app changed that
  ahead_inside jsonb,
  -- what an app says about a home that it has finished, until its owner has seen it or put it off
  offered     text,
  -- an app wants to read it, and only a game can take a plan apart: what came of that, and which revision it was
  unread      boolean NOT NULL DEFAULT false,
  reading     jsonb,
  reading_of  integer,
  revision    integer NOT NULL DEFAULT 1,
  -- where it stands
  tile        text,
  x           double precision,
  z           double precision,
  turn        double precision,
  -- how often it was changed where it stands
  built       integer NOT NULL DEFAULT 0,
  -- where it stood when somebody last lived in it: tile, x, z and turn
  stood       jsonb,
  -- what of its yard has no room there: stretches of its fences, and plants. The home keeps all of it, for the next lot
  spared      jsonb,
  account     uuid,
  -- who built it: nobody for a starter as it comes. It stays with the home, whoever lives in it and wherever it goes
  builder     uuid,
  -- whose work it is and what it was made with. Empty: it was built in the game
  credit      jsonb NOT NULL DEFAULT '{}',
  -- the lot its owner means it for, as they wrote it into the file. Nobody else is ever told, and a copy for somebody else has none
  address     text NOT NULL DEFAULT '',
  -- an admin took it off the street, and why, if they said so. Nobody can live in it until an admin lets them
  barred      text,
  -- the home that a copy to take apart began with
  based       uuid,
  -- whether everybody may see all of it, the inside included
  open        boolean NOT NULL DEFAULT false,
  -- what costs money and came with it, and how many of each
  came        jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX blueprints_tile ON world.blueprints (tile);
CREATE INDEX blueprints_account ON world.blueprints (account);
CREATE INDEX blueprints_builder ON world.blueprints (builder);
-- what a home was before, to have back
CREATE TABLE world.versions (
  blueprint   uuid NOT NULL REFERENCES world.blueprints (id) ON DELETE CASCADE,
  n           integer NOT NULL,
  note        text NOT NULL,
  data        jsonb NOT NULL,
  whole       jsonb,
  off         text[] NOT NULL DEFAULT '{}',
  furniture   jsonb,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blueprint, n)
);

-- the 3D models that people put around their homes, by their fingerprints. state: waiting until an admin had a look, in, or out of this
-- world. What is out can be brought back for a while, and then only its fingerprint is left
CREATE TABLE world.models (
  id          text PRIMARY KEY,
  body        bytea NOT NULL,
  faces       integer NOT NULL,
  -- the box it fills, in feet
  low         double precision[] NOT NULL,
  high        double precision[] NOT NULL,
  who         uuid,
  state       text NOT NULL CHECK (state IN ('waiting', 'in', 'out')),
  looked      uuid,
  looked_at   timestamptz,
  why         text NOT NULL DEFAULT '',
  came        timestamptz NOT NULL DEFAULT now(),
  -- when the admins got a letter about it
  told_at     timestamptz
);
CREATE INDEX models_who ON world.models (who);
CREATE INDEX models_waiting ON world.models (came) WHERE state = 'waiting';
-- where a model that was taken out stood, for as long as it can come back: around a home as it is, as it will be (ahead), or as it was (n)
CREATE TABLE world.removed (
  model       text NOT NULL REFERENCES world.models (id) ON DELETE CASCADE,
  blueprint   uuid NOT NULL REFERENCES world.blueprints (id) ON DELETE CASCADE,
  n           integer,
  ahead       boolean NOT NULL DEFAULT false,
  -- what its file said about it there
  house       jsonb NOT NULL,
  form        jsonb
);
CREATE INDEX removed_model ON world.removed (model);
CREATE INDEX removed_blueprint ON world.removed (blueprint);
-- What Exoverse stands somewhere for everybody, as far as it isn't as the release has it. id: one of ours ('chrysler', 'capitol US-CO'), or
-- of a building that we drew ('w33194160'), or one of its own ('own-...') for what was added. Without a model it was put away
CREATE TABLE world.works (
  id          text PRIMARY KEY,
  model       text REFERENCES world.models (id),
  -- for what was added: what it is called, where that is, and where its front looks
  name        text NOT NULL DEFAULT '',
  near        text NOT NULL DEFAULT '',
  country     text NOT NULL DEFAULT '',
  lat         double precision NOT NULL DEFAULT 0,
  lon         double precision NOT NULL DEFAULT 0,
  turn        double precision NOT NULL DEFAULT 0,
  credit      jsonb NOT NULL DEFAULT '{}',
  who         uuid,
  at          timestamptz NOT NULL DEFAULT now(),
  CHECK (model IS NOT NULL OR id NOT LIKE 'own-%')
);
CREATE INDEX works_model ON world.works (model);
-- Buildings that players brought for everybody. state: waiting for an admin, in, or sent back. One that is in stands in world.works, for as
-- long as it does. turn is clockwise from north
CREATE TABLE world.brought (
  id          uuid PRIMARY KEY,
  who         uuid,
  model       text REFERENCES world.models (id) ON DELETE SET NULL,
  name        text NOT NULL,
  near        text NOT NULL DEFAULT '',
  country     text NOT NULL DEFAULT '',
  lat         double precision NOT NULL,
  lon         double precision NOT NULL,
  turn        double precision NOT NULL,
  credit      jsonb NOT NULL,
  state       text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'in', 'back')),
  why         text NOT NULL DEFAULT '',
  work        text REFERENCES world.works (id) ON DELETE SET NULL,
  came        timestamptz NOT NULL DEFAULT now(),
  looked      uuid,
  looked_at   timestamptz,
  told_at     timestamptz
);
CREATE INDEX brought_who ON world.brought (who);
CREATE INDEX brought_model ON world.brought (model);
CREATE INDEX brought_work ON world.brought (work);
CREATE INDEX brought_waiting ON world.brought (came) WHERE state = 'waiting';
CREATE INDEX blueprints_model ON world.blueprints ((data #>> '{house,model,id}'));

-- Everybody has a home of their own, and the world is laid out from it for them.
CREATE TABLE world.homes (
  account     uuid PRIMARY KEY,
  blueprint   uuid NOT NULL UNIQUE REFERENCES world.blueprints (id),
  created_at  timestamptz NOT NULL DEFAULT now()
);
-- Several players can live in one home. It belongs to one of them, and the others are their housemates: one home for each, and nobody
-- who has housemates is one. What a housemate had before stays where it is.
CREATE TABLE world.housemates (
  account     uuid PRIMARY KEY,
  owner       uuid NOT NULL REFERENCES world.homes (account) ON UPDATE CASCADE,
  -- what they had around their own house, as told from its front door: for when they move back
  aside       jsonb NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (account <> owner)
);
CREATE INDEX housemates_owner ON world.housemates (owner, created_at);
-- who was asked to move in and has not said yes. Whoever said no isn't asked again at once
CREATE TABLE world.asked (
  account     uuid NOT NULL,
  owner       uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  declined_at timestamptz,
  PRIMARY KEY (account, owner)
);
CREATE INDEX asked_owner ON world.asked (owner);
-- Who has a key to whose home. It goes along when they move.
CREATE TABLE world.keys (
  owner       uuid NOT NULL,
  account     uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner, account),
  CHECK (owner <> account)
);
CREATE INDEX keys_account ON world.keys (account);
-- What somebody has bought for their home, and how many of each. It stays theirs, wherever they live.
CREATE TABLE world.goods (
  account     uuid NOT NULL,
  good        text NOT NULL,
  many        integer NOT NULL CHECK (many > 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account, good)
);

-- the mark of each district and the building next to it: chosen once, and never moved
CREATE TABLE world.bureaus (
  district    text PRIMARY KEY,
  id          text NOT NULL UNIQUE,
  tile        text NOT NULL,
  body        jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bureaus_tile ON world.bureaus (tile);
-- the thin spots of each square of the map, one of each kind: chosen once, and never moved
CREATE TABLE world.thin (
  square      text NOT NULL,
  kind        text NOT NULL,
  id          text NOT NULL UNIQUE,
  body        jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (square, kind)
);
CREATE TABLE world.owed (LIKE accounts.owed INCLUDING ALL);

-- ---------- space: what players put up on other planets ----------

CREATE SCHEMA space;
CREATE TABLE space.outposts (
  site        text PRIMARY KEY,
  body        text NOT NULL,
  lat         double precision NOT NULL,
  lon         double precision NOT NULL,
  name        text NOT NULL,
  account     uuid NOT NULL,
  -- where its first thing went up
  x           double precision NOT NULL DEFAULT 0,
  z           double precision NOT NULL DEFAULT 0,
  modules     jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outposts_account ON space.outposts (account);
CREATE TABLE space.finds (id text PRIMARY KEY, account uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX finds_account ON space.finds (account);
CREATE TABLE space.owed (LIKE accounts.owed INCLUDING ALL);

-- ---------- house: what goes on in the homes ----------

CREATE SCHEMA house;
CREATE TABLE house.settings (key text PRIMARY KEY, value jsonb NOT NULL);
-- Ways to furnish something: only what is different from the plan. It belongs to the home, and not to whoever lives there. Without a
-- home it is for the lab, or for the house that somebody walks around in who has none yet.
CREATE TABLE house.layouts (
  id          uuid PRIMARY KEY,
  account     uuid NOT NULL,
  home        uuid,
  lab         boolean NOT NULL DEFAULT false,
  -- the one it is furnished by, out of all for the same place
  chosen      boolean NOT NULL DEFAULT false,
  name        text NOT NULL,
  data        jsonb NOT NULL,
  revision    integer NOT NULL DEFAULT 1,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT lab OR home IS NULL)
);
CREATE INDEX layouts_home ON house.layouts (home);
CREATE UNIQUE INDEX layouts_chosen ON house.layouts (account, home, lab) NULLS NOT DISTINCT WHERE chosen;
-- The lab of each player: only what they have changed about the one that everybody begins with. Whoever isn't in here has it as it comes.
CREATE TABLE house.labs (
  account     uuid PRIMARY KEY,
  data        jsonb NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
-- what is switched on, by whose home it is in
CREATE TABLE house.devices (
  account     uuid NOT NULL,
  id          text NOT NULL,
  state       jsonb NOT NULL,
  PRIMARY KEY (account, id)
);
CREATE TABLE house.followups (
  id          uuid PRIMARY KEY,
  text        text NOT NULL,
  room        text,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'doing', 'done')),
  source      text NOT NULL,
  result      text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE house.media (
  id          uuid PRIMARY KEY,
  followup    uuid NOT NULL REFERENCES house.followups (id) ON DELETE CASCADE,
  file        text NOT NULL,
  type        text NOT NULL,
  size        bigint NOT NULL,
  -- of a still: which video it was taken from, and how many seconds in
  of          uuid REFERENCES house.media (id) ON DELETE CASCADE,
  at          double precision,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_followup ON house.media (followup);
CREATE TABLE house.webhooks (id uuid PRIMARY KEY, name text NOT NULL, hash text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE house.events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source      text NOT NULL,
  key         text,
  type        text NOT NULL,
  text        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, key)
);

-- ---------- story: how far everybody is, and their money ----------

CREATE SCHEMA story;
CREATE TABLE story.stories (
  account     uuid PRIMARY KEY,
  story       jsonb NOT NULL,
  -- the last bundles of deeds, by the names that the pages gave them, so that one that is sent twice only counts once
  bundles     text[] NOT NULL DEFAULT '{}',
  refused     integer NOT NULL DEFAULT 0,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
-- A receipt for each payment, by the id of whoever asked for it: asked twice it is paid once, and the answer is the same. paid: false if
-- there was not enough. undone_at: given back, or called off before it came.
CREATE TABLE story.receipts (
  id          uuid PRIMARY KEY,
  account     uuid NOT NULL,
  change      bigint NOT NULL,
  had         bigint NOT NULL,
  paid        boolean NOT NULL,
  undone_at   timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX receipts_account ON story.receipts (account);
CREATE INDEX receipts_created ON story.receipts (created_at);
-- The numbers by which players are compared, worked out of each story whenever it is saved. What somebody has none of isn't in here.
CREATE TABLE story.records (
  account     uuid NOT NULL,
  stat        text NOT NULL,
  n           bigint NOT NULL,
  PRIMARY KEY (account, stat)
);
CREATE INDEX records_best ON story.records (stat, n DESC, account);

-- ---------- agent: the apps that players signed in with ----------

-- They come in by OAuth: the player signs in and says yes, and nobody copies a key. Of every code and token only the hash is kept.
CREATE SCHEMA agent;
-- which app may do what, for whom
CREATE TABLE agent.agents (
  id          uuid PRIMARY KEY,
  account     uuid NOT NULL,
  name        text NOT NULL,
  client      text NOT NULL,
  host        text NOT NULL,
  -- the address that its tokens are good at
  resource    text NOT NULL,
  may         text[] NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  seen_at     timestamptz
);
CREATE INDEX agents_account ON agent.agents (account);
-- Apps that introduced themselves, and what others say about themselves at the address that is their id, for as long as that is fresh.
CREATE TABLE agent.clients (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  redirects   text[] NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  used_at     timestamptz,
  fresh_until timestamptz
);
-- What an app gets when somebody says yes. It works once; agent is what came of it, so that a second try can end that.
CREATE TABLE agent.codes (
  hash        text PRIMARY KEY,
  account     uuid NOT NULL,
  client      text NOT NULL,
  name        text NOT NULL,
  host        text NOT NULL,
  redirect    text NOT NULL,
  challenge   text NOT NULL,
  resource    text NOT NULL,
  may         text[] NOT NULL,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  agent       uuid
);
CREATE INDEX codes_account ON agent.codes (account);
-- One to come in with for an hour, and one to get the next pair with, once. Used ones stay until they run out, to notice when one comes again.
CREATE TABLE agent.tokens (
  hash        text PRIMARY KEY,
  agent       uuid NOT NULL REFERENCES agent.agents (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('access', 'refresh')),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);
CREATE INDEX tokens_agent ON agent.tokens (agent);

-- ---------- ideas: the mailboxes in the universes that are still being built ----------

CREATE SCHEMA ideas;
-- what somebody wrote, for the host alone to read
CREATE TABLE ideas.ideas (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place       text NOT NULL,
  account     uuid NOT NULL,
  idea        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ideas_account ON ideas.ideas (account, created_at);

-- ---------- social: playing together ----------

CREATE SCHEMA social;
-- since: from when on they are friends. Until then one of them has asked, which runs out after a while, and declined_at is when the other one
-- said no. Whoever asked isn't told that, and can take it back as if nobody had: withdrawn.
CREATE TABLE social.friends (
  asker       uuid NOT NULL,
  asked       uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  since       timestamptz,
  declined_at timestamptz,
  withdrawn   boolean NOT NULL DEFAULT false,
  PRIMARY KEY (asker, asked),
  CHECK (asker <> asked)
);
CREATE INDEX friends_asked ON social.friends (asked);
CREATE TABLE social.blocks (
  account     uuid NOT NULL,
  other       uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account, other),
  CHECK (account <> other)
);
CREATE INDEX blocks_other ON social.blocks (other);
-- A few who play together. Everybody is in one at most. away_at: since when they don't play any more, as far as was looked.
CREATE TABLE social.parties (
  id          uuid PRIMARY KEY,
  lead        uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE social.members (
  account     uuid PRIMARY KEY,
  party       uuid NOT NULL REFERENCES social.parties (id) ON DELETE CASCADE,
  joined_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  away_at     timestamptz
);
CREATE INDEX members_party ON social.members (party);
-- whom somebody asked into one, for ten minutes
CREATE TABLE social.bids (
  party       uuid NOT NULL REFERENCES social.parties (id) ON DELETE CASCADE,
  account     uuid NOT NULL,
  by          uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (party, account)
);
CREATE INDEX bids_account ON social.bids (account);
-- What was said, for a day: to be there after a page was loaded again, and for a report. heard: who got to hear it, whoever said it included.
CREATE TABLE social.said (
  id          uuid PRIMARY KEY,
  account     uuid NOT NULL,
  place       text NOT NULL CHECK (place IN ('near', 'friends', 'party', 'whisper')),
  whom        uuid,
  words       text NOT NULL,
  heard       uuid[] NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX said_heard ON social.said USING gin (heard);
CREATE INDEX said_created ON social.said (created_at);
-- account: nobody, once whoever reported it is gone. said: the last things that they heard from the other one.
CREATE TABLE social.reports (
  id          uuid PRIMARY KEY,
  account     uuid,
  whom        uuid NOT NULL,
  -- the home of theirs that it is about, if it is about one
  home        uuid,
  why         text NOT NULL,
  said        jsonb NOT NULL DEFAULT '[]',
  created_at  timestamptz NOT NULL DEFAULT now(),
  closed_at   timestamptz,
  closed_by   uuid
);
CREATE INDEX reports_open ON social.reports (created_at) WHERE closed_at IS NULL;

-- +goose Down
DROP SCHEMA social, ideas, agent, story, house, space, world, accounts CASCADE;
