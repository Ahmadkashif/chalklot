-- What a department uses everywhere. One row in each workspace.
create table department (
  id text primary key,
  workspace_id text not null unique references organization(id) on delete cascade,
  contact text not null default '',   -- shown on letters and request forms
  appeal_days integer not null default 7,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table field (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  doc text not null,                 -- sports, size, lights, hours, parts, most hours a week, closed dates
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index field_workspace on field (workspace_id, name);
create table league (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  contact text not null default '',
  email text not null default '',
  policy_group text not null default '', -- id of a priority group. A season whose policy lacks it puts the league last and says so
  players integer not null default 0,
  residents integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index league_workspace on league (workspace_id, name);
create table season (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  starts text not null,
  version integer not null default 1,
  doc text not null,                 -- dates, policy, slots, closures and moves
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index season_workspace on season (workspace_id, starts);
create table season_step (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  season_id text not null references season(id) on delete cascade,
  version integer not null,
  label text not null,
  by_name text not null,
  doc text,                          -- the season before this step, for undo
  undone integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index season_step_season on season_step (season_id, version);
-- One league in one season: what it asks for, what it answers, and its games. The league's link opens this row and no other.
create table entry (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  season_id text not null references season(id) on delete cascade,
  league_id text not null references league(id) on delete cascade,
  wants text not null default '[]',
  note text not null default '',
  asked_at text,                     -- when the request was sent in
  asked_by text not null default '',
  answer text,                       -- {number, ok, text, by, at, reply, replyBy, replyAt}
  games text,                        -- teams, games and referees
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (season_id, league_id)
);
create index entry_workspace on entry (workspace_id, season_id);
-- What was approved. Never changed afterwards.
create table approval (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  season_id text not null references season(id) on delete cascade,
  number integer not null,
  by_name text not null,
  reason text not null default '',
  faults text not null default '[]',
  state text not null,               -- the fields, leagues, requests, policy and plan of that moment
  sent_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (season_id, number)
);
create index approval_workspace on approval (workspace_id, created_at);
