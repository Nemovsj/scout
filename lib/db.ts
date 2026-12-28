import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

/**
 * Local SQLite database for Scout accounts, sessions, and athlete profiles.
 *
 * The file lives in ./data and is git-ignored. Set SCOUT_DB_PATH to point
 * somewhere else (for tests or a deployed disk). Swap this module for a hosted
 * Postgres client when the app moves off a single machine.
 */

const globalForDb = globalThis as unknown as {
  __scoutDb?: Database.Database;
};

function defaultDbPath() {
  // Vercel functions have a read-only filesystem except /tmp.
  // Data in /tmp is temporary and not shared between function instances.
  if (process.env.VERCEL) return path.join("/tmp", "scout.db");
  return path.join(process.cwd(), "data", "scout.db");
}

function openDatabase(): Database.Database {
  const file = process.env.SCOUT_DB_PATH ?? defaultDbPath();

  if (file !== ":memory:") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const database = new Database(file);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  migrate(database);
  return database;
}

function migrate(database: Database.Database) {
  database.exec(`
    create table if not exists users (
      id text primary key,
      email text not null unique,
      password_hash text not null,
      created_at text not null default (datetime('now'))
    );

    create table if not exists sessions (
      token_hash text primary key,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      expires_at text not null
    );

    create index if not exists sessions_user_id_idx on sessions (user_id);

    create table if not exists profiles (
      user_id text primary key references users (id) on delete cascade,
      name text,
      age integer not null check (age between 13 and 100),
      school text not null,
      sport text not null,
      role text not null check (role in ('player', 'coach', 'trainer', 'scout')),
      created_at text not null default (datetime('now')),
      updated_at text not null default (datetime('now'))
    );

    create table if not exists stories (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      caption text not null,
      theme text not null,
      image_url text,
      created_at text not null default (datetime('now'))
    );

    create index if not exists stories_user_id_idx on stories (user_id);

    create table if not exists posts (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      body text not null,
      image_url text,
      created_at text not null default (datetime('now'))
    );

    create index if not exists posts_created_at_idx on posts (created_at);

    create table if not exists post_likes (
      post_id text not null references posts (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (post_id, user_id)
    );

    create table if not exists follows (
      follower_id text not null references users (id) on delete cascade,
      following_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (follower_id, following_id)
    );

    create index if not exists follows_following_idx on follows (following_id);

    create table if not exists messages (
      id text primary key,
      sender_id text not null references users (id) on delete cascade,
      recipient_id text not null references users (id) on delete cascade,
      body text not null,
      created_at text not null default (datetime('now'))
    );

    create index if not exists messages_pair_idx
      on messages (sender_id, recipient_id);

    /*
     * Safety layer. Blocks are symmetric in effect (either direction hides
     * both people from each other); reports are an append-only-ish queue for
     * human review and are never acted on automatically.
     */
    create table if not exists blocks (
      blocker_id text not null references users (id) on delete cascade,
      blocked_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (blocker_id, blocked_id)
    );

    create index if not exists blocks_blocked_idx on blocks (blocked_id);

    create table if not exists reports (
      id text primary key,
      reporter_id text not null references users (id) on delete cascade,
      target_user_id text references users (id) on delete set null,
      target_kind text not null check (target_kind in ('user', 'message', 'post')),
      target_id text,
      reason text not null check (
        reason in (
          'harassment',
          'sexual',
          'spam',
          'minor_safety',
          'impersonation',
          'other'
        )
      ),
      note text,
      status text not null default 'open',
      created_at text not null default (datetime('now'))
    );

    create index if not exists reports_status_idx on reports (status, created_at);

    /*
     * Short-form sports clips for Explore: separate from text posts so the
     * sports rail never turns into a LinkedIn-style feed. Likes, saves,
     * shares, and text/photo comments all live here.
     */
    create table if not exists shorts (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      caption text not null,
      sport text not null,
      poster_url text,
      video_url text,
      created_at text not null default (datetime('now'))
    );

    create index if not exists shorts_created_at_idx on shorts (created_at);

    create table if not exists short_likes (
      short_id text not null references shorts (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (short_id, user_id)
    );

    create table if not exists short_saves (
      short_id text not null references shorts (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (short_id, user_id)
    );

    create table if not exists short_comments (
      id text primary key,
      short_id text not null references shorts (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      parent_id text references short_comments (id) on delete cascade,
      body text not null,
      image_url text,
      created_at text not null default (datetime('now'))
    );

    create index if not exists short_comments_short_idx
      on short_comments (short_id);

    create table if not exists short_comment_likes (
      comment_id text not null references short_comments (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (comment_id, user_id)
    );

    create table if not exists short_shares (
      short_id text not null references shorts (id) on delete cascade,
      from_user_id text not null references users (id) on delete cascade,
      to_user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (short_id, from_user_id, to_user_id)
    );

    /*
     * Per-user settings. Defaults for under-18 accounts are written by
     * lib/settings.ts: private account, messages from approved connections
     * only, and age/school visible to connections only.
     */
    create table if not exists user_settings (
      user_id text primary key references users (id) on delete cascade,
      is_private integer not null default 0 check (is_private in (0, 1)),
      age_visibility text not null default 'everyone'
        check (age_visibility in ('everyone', 'connections', 'only_me')),
      school_visibility text not null default 'everyone'
        check (school_visibility in ('everyone', 'connections', 'only_me')),
      who_can_message text not null default 'everyone'
        check (who_can_message in ('everyone', 'connections', 'nobody')),
      message_requests integer not null default 1
        check (message_requests in (0, 1)),
      notify_follows integer not null default 1 check (notify_follows in (0, 1)),
      notify_likes integer not null default 1 check (notify_likes in (0, 1)),
      notify_comments integer not null default 1 check (notify_comments in (0, 1)),
      notify_messages integer not null default 1 check (notify_messages in (0, 1)),
      updated_at text not null default (datetime('now'))
    );

    create table if not exists conversation_prefs (
      user_id text not null references users (id) on delete cascade,
      other_id text not null references users (id) on delete cascade,
      muted integer not null default 0 check (muted in (0, 1)),
      primary key (user_id, other_id)
    );

    create table if not exists notifications (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      type text not null check (type in ('follow', 'like', 'comment', 'message')),
      actor_id text references users (id) on delete set null,
      entity_id text,
      read_at text,
      created_at text not null default (datetime('now'))
    );

    create index if not exists notifications_user_idx
      on notifications (user_id, created_at);

    /*
     * Profile customization: multiple sports, links, key stats, pinned posts,
     * highlights, post tags, and per-profile layout preferences.
     * Old single-sport and single-stat columns stay for compatibility.
     */
    create table if not exists profile_sports (
      user_id text not null references users (id) on delete cascade,
      sport text not null,
      position integer not null default 0,
      primary key (user_id, sport)
    );

    create table if not exists profile_links (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      label text not null,
      url text not null,
      position integer not null default 0,
      created_at text not null default (datetime('now'))
    );

    create index if not exists profile_links_user_idx on profile_links (user_id);

    create table if not exists profile_stats (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      label text not null,
      value text not null,
      position integer not null default 0,
      visible integer not null default 1 check (visible in (0, 1))
    );

    create index if not exists profile_stats_user_idx on profile_stats (user_id);

    create table if not exists profile_pins (
      user_id text not null references users (id) on delete cascade,
      post_id text not null references posts (id) on delete cascade,
      position integer not null default 0,
      created_at text not null default (datetime('now')),
      primary key (user_id, post_id)
    );

    create table if not exists profile_highlights (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      name text not null,
      cover text,
      position integer not null default 0,
      created_at text not null default (datetime('now'))
    );

    create index if not exists profile_highlights_user_idx
      on profile_highlights (user_id);

    create table if not exists profile_highlight_items (
      highlight_id text not null references profile_highlights (id) on delete cascade,
      post_id text not null references posts (id) on delete cascade,
      position integer not null default 0,
      primary key (highlight_id, post_id)
    );

    create table if not exists post_tags (
      post_id text not null references posts (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      created_at text not null default (datetime('now')),
      primary key (post_id, user_id)
    );

    create index if not exists post_tags_user_idx on post_tags (user_id);

    /*
     * Team messaging (test version). Kept in its own tables so the personal
     * social layer above is untouched, and so team-only rules (roles, parent
     * approval, athlete posting hours, reports) are enforced from one place:
     * lib/teams.ts. All timestamps are ISO strings written by that module.
     */
    create table if not exists teams (
      id text primary key,
      name text not null,
      sport text not null default '',
      created_by text not null references users (id) on delete cascade,
      created_at text not null
    );

    create table if not exists team_invites (
      id text primary key,
      team_id text not null references teams (id) on delete cascade,
      code text not null unique,
      created_by text not null references users (id) on delete cascade,
      expires_at text not null,
      revoked_at text,
      created_at text not null
    );

    create index if not exists team_invites_team_idx on team_invites (team_id);

    create table if not exists team_members (
      id text primary key,
      team_id text not null references teams (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      role text not null
        check (role in ('head_coach', 'assistant_coach', 'parent', 'athlete')),
      status text not null default 'pending'
        check (status in ('pending', 'approved', 'removed')),
      parent_email text,
      parent_user_id text references users (id) on delete set null,
      parent_approved_at text,
      time_zone text not null default 'UTC',
      approved_by text references users (id) on delete set null,
      approved_at text,
      removed_by text references users (id) on delete set null,
      removed_at text,
      created_at text not null,
      unique (team_id, user_id)
    );

    create index if not exists team_members_user_idx on team_members (user_id);

    create table if not exists team_messages (
      id text primary key,
      team_id text not null references teams (id) on delete cascade,
      channel text not null check (channel in ('chat', 'announcements')),
      author_id text not null references users (id) on delete cascade,
      body text not null,
      created_at text not null,
      removed_at text,
      removed_by text references users (id) on delete set null
    );

    create index if not exists team_messages_team_idx
      on team_messages (team_id, channel, created_at);

    create table if not exists team_events (
      id text primary key,
      team_id text not null references teams (id) on delete cascade,
      title text not null,
      kind text not null check (kind in ('practice', 'game', 'meeting')),
      event_date text not null,
      start_time text not null,
      time_zone text not null,
      location text not null,
      notes text not null default '',
      status text not null default 'active' check (status in ('active', 'cancelled')),
      created_by text not null references users (id) on delete cascade,
      created_at text not null,
      updated_at text not null,
      cancelled_at text,
      cancelled_by text references users (id) on delete set null
    );

    create index if not exists team_events_team_idx
      on team_events (team_id, event_date, start_time);

    /* Block hides messages both ways inside one team. Mute only silences alerts. */
    create table if not exists team_blocks (
      team_id text not null references teams (id) on delete cascade,
      blocker_id text not null references users (id) on delete cascade,
      blocked_id text not null references users (id) on delete cascade,
      created_at text not null,
      primary key (team_id, blocker_id, blocked_id)
    );

    create table if not exists team_mutes (
      team_id text not null references teams (id) on delete cascade,
      user_id text not null references users (id) on delete cascade,
      muted_user_id text not null references users (id) on delete cascade,
      created_at text not null,
      primary key (team_id, user_id, muted_user_id)
    );

    create table if not exists team_reports (
      id text primary key,
      team_id text not null references teams (id) on delete cascade,
      reporter_id text not null references users (id) on delete cascade,
      target_user_id text references users (id) on delete set null,
      target_kind text not null check (target_kind in ('message', 'member')),
      target_id text not null,
      reason text not null check (
        reason in (
          'harassment',
          'sexual',
          'spam',
          'minor_safety',
          'impersonation',
          'other'
        )
      ),
      note text,
      status text not null default 'open'
        check (status in ('open', 'resolved', 'dismissed')),
      created_at text not null,
      resolved_at text,
      resolved_by text references users (id) on delete set null
    );

    create index if not exists team_reports_status_idx
      on team_reports (status, created_at);

    create table if not exists team_notifications (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      team_id text not null references teams (id) on delete cascade,
      type text not null
        check (type in ('announcement', 'event_created', 'event_changed', 'event_cancelled')),
      actor_id text references users (id) on delete set null,
      entity_id text,
      title text not null,
      body text not null,
      read_at text,
      created_at text not null
    );

    create index if not exists team_notifications_user_idx
      on team_notifications (user_id, team_id, created_at);

    create table if not exists push_subscriptions (
      id text primary key,
      user_id text not null references users (id) on delete cascade,
      endpoint text not null unique,
      p256dh text not null,
      auth text not null,
      created_at text not null
    );

    create index if not exists push_subscriptions_user_idx
      on push_subscriptions (user_id);
  `);

  // Older databases predate profile names; add the column in place.
  const profileColumns = database
    .prepare("pragma table_info(profiles)")
    .all() as { name: string }[];

  if (!profileColumns.some((column) => column.name === "name")) {
    database.exec("alter table profiles add column name text");
  }

  // Sport identity fields. Nullable: older profiles simply have no stat line.
  if (!profileColumns.some((column) => column.name === "position")) {
    database.exec("alter table profiles add column position text");
  }

  if (!profileColumns.some((column) => column.name === "class_year")) {
    database.exec("alter table profiles add column class_year integer");
  }

  if (!profileColumns.some((column) => column.name === "key_stat")) {
    database.exec("alter table profiles add column key_stat text");
  }

  // Settings fields: public username and short bio.
  if (!profileColumns.some((column) => column.name === "username")) {
    database.exec("alter table profiles add column username text");
  }

  if (!profileColumns.some((column) => column.name === "bio")) {
    database.exec("alter table profiles add column bio text");
  }

  // Unread tracking for direct messages.
  const messageColumns = database
    .prepare("pragma table_info(messages)")
    .all() as { name: string }[];

  if (!messageColumns.some((column) => column.name === "read_at")) {
    database.exec("alter table messages add column read_at text");
  }

  // Video attachments on posts (short phone clips, inline data URL or https).
  const postColumns = database
    .prepare("pragma table_info(posts)")
    .all() as { name: string }[];

  if (!postColumns.some((column) => column.name === "video_url")) {
    database.exec("alter table posts add column video_url text");
  }

  database.exec(
    "create index if not exists messages_unread_idx on messages (recipient_id, read_at)",
  );

  /* Extended profile fields. All nullable so existing rows remain valid. */
  const profileExtras: [string, string][] = [
    ["avatar_url", "text"],
    ["cover_url", "text"],
    ["pronouns", "text"],
    ["city", "text"],
    ["height_cm", "integer"],
    ["weight_kg", "integer"],
    ["jersey_number", "text"],
    ["organization", "text"],
    ["title", "text"],
    ["experience_years", "integer"],
    ["specialties", "text"],
    ["layout", "text"],
  ];

  for (const [name, type] of profileExtras) {
    if (!profileColumns.some((column) => column.name === name)) {
      database.exec(`alter table profiles add column ${name} ${type}`);
    }
  }

  /* New privacy controls. Missing columns get safe defaults in code too. */
  const settingColumns = database
    .prepare("pragma table_info(user_settings)")
    .all() as { name: string }[];

  const settingExtras: [string, string][] = [
    ["pronouns_visibility", "text not null default 'everyone'"],
    ["location_visibility", "text not null default 'everyone'"],
    ["height_visibility", "text not null default 'everyone'"],
    ["weight_visibility", "text not null default 'everyone'"],
    ["who_can_comment", "text not null default 'everyone'"],
    ["who_can_tag", "text not null default 'everyone'"],
  ];

  for (const [name, type] of settingExtras) {
    if (!settingColumns.some((column) => column.name === name)) {
      database.exec(`alter table user_settings add column ${name} ${type}`);
    }
  }

  // Backfill: every existing profile has at least its one sport.
  database.exec(`
    insert or ignore into profile_sports (user_id, sport, position)
    select user_id, sport, 0 from profiles;
  `);

  // Backfill: split an old single key_stat (for example "9.6 PPG") into a
  // label and value once. Existing rows are never overwritten.
  const statless = database
    .prepare(
      `select p.user_id as userId, p.key_stat as keyStat
       from profiles p
       where p.key_stat is not null and trim(p.key_stat) != ''
         and not exists (
           select 1 from profile_stats s where s.user_id = p.user_id
         )`,
    )
    .all() as { userId: string; keyStat: string }[];

  const insertStat = database.prepare(
    `insert into profile_stats (id, user_id, label, value, position, visible)
     values (?, ?, ?, ?, 0, 1)`,
  );

  for (const row of statless) {
    const parts = row.keyStat.trim().split(/\s+/);
    const value = parts.shift() ?? row.keyStat.trim();
    const label = parts.join(" ") || "";
    insertStat.run(`migrated-${row.userId}`, row.userId, label, value);
  }

  // Under-18 accounts that already had settings get the stricter new defaults.
  const minors = database
    .prepare(
      `select us.user_id as userId from user_settings us
       join profiles p on p.user_id = us.user_id
       where p.age < 18`,
    )
    .all() as { userId: string }[];

  const tightenMinor = database.prepare(
    `update user_settings set
       who_can_message = 'connections',
       age_visibility = case when age_visibility = 'everyone' then 'connections' else age_visibility end,
       school_visibility = case when school_visibility = 'everyone' then 'connections' else school_visibility end,
       pronouns_visibility = case when pronouns_visibility = 'everyone' then 'connections' else pronouns_visibility end,
       location_visibility = case when location_visibility = 'everyone' then 'connections' else location_visibility end,
       height_visibility = case when height_visibility = 'everyone' then 'connections' else height_visibility end,
       weight_visibility = case when weight_visibility = 'everyone' then 'connections' else weight_visibility end,
       who_can_comment = case when who_can_comment = 'everyone' then 'connections' else who_can_comment end,
       who_can_tag = case when who_can_tag = 'everyone' then 'connections' else who_can_tag end
     where user_id = ?`,
  );

  for (const row of minors) tightenMinor.run(row.userId);
}

export function getDb(): Database.Database {
  globalForDb.__scoutDb ??= openDatabase();
  return globalForDb.__scoutDb;
}
