-- Personal OS schema. Run this in the Supabase SQL Editor (one paste, Run).
-- Safe to re-run: uses "if not exists" / "or replace" throughout.

-- ============================================================
-- CONTACTS  (the prospecting CRM — current state per person)
-- ============================================================
create table if not exists contacts (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  platform      text not null default 'instagram',  -- instagram | x | linkedin | email | other
  stage         text not null default 'dm_sent',    -- dm_sent | replied | call_booked | closed_won | closed_lost
  notes         text default '',
  next_action   text default '',
  value         numeric default 0,                  -- deal value when closed
  created_at    timestamptz not null default now(), -- date of first DM
  stage_at      timestamptz not null default now(), -- when current stage was entered
  updated_at    timestamptz not null default now()
);

-- ============================================================
-- EVENTS  (append-only log — source of truth for analytics + XP)
-- Every action writes a row here. Conversion rates, "DMs today",
-- XP, and streaks are all derived from this table.
-- ============================================================
create table if not exists events (
  id          uuid primary key default gen_random_uuid(),
  contact_id  uuid references contacts(id) on delete set null,
  type        text not null,   -- dm_sent | replied | call_booked | closed_won | closed_lost | content_created | content_published | journal
  xp          int  not null default 0,
  meta        jsonb default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists events_type_created_idx on events (type, created_at);
create index if not exists events_created_idx on events (created_at);

-- ============================================================
-- CONTENT  (idea -> in_production -> done)
-- ============================================================
create table if not exists content_items (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  platform     text not null default 'x',     -- x | instagram | youtube | tiktok | other
  format       text not null default 'short', -- short | long | thread | other
  status       text not null default 'idea',  -- idea | in_production | done
  created_at   timestamptz not null default now(),
  published_at timestamptz,
  updated_at   timestamptz not null default now()
);

-- ============================================================
-- FINANCE  (one row per month, manual input)
-- ============================================================
create table if not exists finance_entries (
  id         uuid primary key default gen_random_uuid(),
  month      date not null unique,  -- first day of the month
  revenue    numeric not null default 0,
  expenses   numeric not null default 0,
  cash       numeric not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- FINANCE LOGS  (day-level ledger — manual revenue/expense entries)
-- The monthly finance_entries row above is the rollup/cash snapshot; this is
-- the granular daily trend. Closed-won deal revenue is derived live from the
-- CRM (contacts.value + stage_at), so it is NOT duplicated here — these rows
-- are the *manual* additions: extra income and categorized expenses.
-- ============================================================
create table if not exists finance_logs (
  id          uuid primary key default gen_random_uuid(),
  occurred_on date not null default current_date,  -- the day it happened
  kind        text not null default 'expense',     -- revenue | expense
  amount      numeric not null default 0,          -- always positive; kind sets the sign
  category    text not null default 'other',       -- business | personal | groceries | software | client | other
  note        text default '',                     -- the reason ("AdSpend Q2", "groceries")
  created_at  timestamptz not null default now()
);
create index if not exists finance_logs_day_idx on finance_logs (occurred_on);

-- ============================================================
-- JOURNAL  (reflections, from Telegram voice or manual)
-- Journals are "thinking", not "operating": they earn 0 XP and exist here only
-- as a capture inbox. tools/sync_journal.py pulls un-synced rows down into
-- brain/journal/*.md (the real source of truth) and stamps synced_at.
-- ============================================================
create table if not exists journal_entries (
  id         uuid primary key default gen_random_uuid(),
  content    text not null,    -- full transcript
  summary    text default '',
  created_at timestamptz not null default now(),
  synced_at  timestamptz       -- when this entry was written to brain/journal/ (null = pending)
);
-- Safe to add to an existing table:
alter table journal_entries add column if not exists synced_at timestamptz;

-- ============================================================
-- TASKS  (prioritized to-do. priority 1=Critical .. 4=Low; lower = higher up)
-- Completing a task logs a task_done event carrying priority-weighted XP.
-- ============================================================
create table if not exists tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  priority     smallint not null default 3,          -- 1..4
  done         boolean not null default false,
  due_date     date not null default current_date,
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists tasks_priority_idx on tasks (done, priority, created_at);

-- ============================================================
-- GOALS  (daily | weekly | monthly objectives)
-- metric-tied goals auto-count from the events log; manual goals track
-- progress/done by hand. Hitting a goal logs a goal_done event with XP.
-- ============================================================
create table if not exists goals (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  horizon      text not null,                         -- daily | weekly | monthly
  metric       text,                                  -- null = manual; else an events.type to count
  target       numeric not null default 1,
  progress     numeric not null default 0,            -- used only when metric is null
  period_start date not null default current_date,
  done         boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists goals_horizon_idx on goals (horizon, period_start);

-- ============================================================
-- RANK SEASONS  (one row per calendar month)
-- Rank is based on *season* XP = start_xp + sum(this month's event XP).
-- At each new month the previous rank is demoted one tier and start_xp is set
-- to that tier's floor (Commander→Operator, Operator→Recruit, Recruit stays).
-- ============================================================
create table if not exists seasons (
  id         uuid primary key default gen_random_uuid(),
  month      date not null unique,        -- first day of the month
  start_xp   numeric not null default 0,  -- carried-in floor after demotion
  prev_rank  text,                        -- rank key at the end of the prior season
  created_at timestamptz not null default now()
);

-- ============================================================
-- DAILY SETTLEMENTS  (idempotent record that a day has been judged)
-- One row per settled day. Records the penalties applied (0 if none) so the
-- settlement pass never double-charges a day. Penalties themselves are stored
-- as negative-XP events (type 'penalty') dated to that day.
-- ============================================================
create table if not exists daily_settlements (
  id            uuid primary key default gen_random_uuid(),
  day           date not null unique,
  goal_penalty  numeric not null default 0,  -- points lost for missed daily goals
  task_penalty  numeric not null default 0,  -- points lost for unfinished critical tasks
  created_at    timestamptz not null default now()
);

-- ============================================================
-- RANK REWARDS  (personal reward you set for reaching each rank)
-- ============================================================
create table if not exists rank_rewards (
  id         uuid primary key default gen_random_uuid(),
  rank_key   text not null unique,        -- recruit | operator | commander
  reward     text not null default '',
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TIME BLOCKS  (the home-page day planner — time-blocking for tasks)
-- start_min/duration_min are minutes-from-midnight + length. A block may link
-- to a task (task_id) or be a free-standing block. Future: sync to Google Calendar.
-- ============================================================
create table if not exists time_blocks (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid references tasks(id) on delete cascade,
  title        text not null,
  day          date not null default current_date,
  start_min    int not null,                  -- minutes from midnight (480 = 08:00)
  duration_min int not null default 30,
  done         boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists time_blocks_day_idx on time_blocks (day, start_min);

-- ------------------------------------------------------------
-- RLS: this app talks to Supabase only from the server using the
-- service-role key (which bypasses RLS). We enable RLS with no
-- public policies so the anon/public key can read nothing.
-- ------------------------------------------------------------
alter table contacts         enable row level security;
alter table events           enable row level security;
alter table content_items    enable row level security;
alter table finance_entries  enable row level security;
alter table finance_logs     enable row level security;
alter table journal_entries  enable row level security;
alter table tasks            enable row level security;
alter table goals            enable row level security;
alter table seasons          enable row level security;
alter table daily_settlements enable row level security;
alter table rank_rewards     enable row level security;
alter table time_blocks      enable row level security;
