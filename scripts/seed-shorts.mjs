import path from "node:path";
import Database from "better-sqlite3";

/**
 * Seeds the Explore sports rail with placeholder shorts, likes, saves,
 * comments/replies, and share records. Safe to run again: seed IDs are
 * replaced, and the viewer's own interactions are left alone.
 */
const dbPath = process.env.SCOUT_DB_PATH ?? path.join(process.cwd(), "data", "scout.db");
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Sport identity columns on profiles (kept in sync with lib/db.ts).
const profileColumns = db.prepare("pragma table_info(profiles)").all();
for (const [name, type] of [
  ["position", "text"],
  ["class_year", "integer"],
  ["key_stat", "text"],
]) {
  if (!profileColumns.some((column) => column.name === name)) {
    db.exec(`alter table profiles add column ${name} ${type}`);
  }
}

db.exec(`
  create table if not exists shorts (
    id text primary key,
    user_id text not null references users (id) on delete cascade,
    caption text not null,
    sport text not null,
    poster_url text,
    video_url text,
    created_at text not null default (datetime('now'))
  );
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
`);

function art(kind) {
  switch (kind) {
    case "ball":
      return `
        <circle cx="520" cy="470" r="140" fill="#f6c453"/>
        <g fill="none" stroke="#2a1a12" stroke-width="10" opacity=".72">
          <circle cx="520" cy="470" r="140"/>
          <path d="M380 470h280M520 330v280M420 380c70 60 70 120 0 180M620 380c-70 60-70 120 0 180"/>
        </g>`;
    case "hoop":
      return `
        <rect x="300" y="300" width="280" height="190" rx="14" fill="none" stroke="#ffffff" stroke-width="9" opacity=".34"/>
        <rect x="392" y="350" width="96" height="66" rx="6" fill="none" stroke="#ffffff" stroke-width="7" opacity=".5"/>
        <ellipse cx="440" cy="520" rx="96" ry="22" fill="none" stroke="#f26a3d" stroke-width="12"/>
        <g stroke="#ffffff" stroke-width="5" opacity=".35">
          <path d="M364 540l24 100 52 34 52-34 24-100"/>
          <path d="M390 552l16 70M416 560l8 84M440 560v90M464 560l-8 84M490 552l-16 70"/>
        </g>`;
    case "steps":
      return `
        <g fill="#ffffff" opacity=".22">
          <rect x="360" y="610" width="260" height="64" rx="10"/>
          <rect x="330" y="530" width="320" height="64" rx="10"/>
          <rect x="300" y="450" width="380" height="64" rx="10"/>
        </g>
        <circle cx="510" cy="360" r="58" fill="#f26a3d"/>
        <path d="M470 360h80M510 320v80" stroke="#22120c" stroke-width="8" opacity=".55" stroke-linecap="round"/>`;
    case "film":
      return `
        <rect x="250" y="320" width="420" height="300" rx="32" fill="#ffffff" opacity=".12"/>
        <rect x="250" y="320" width="420" height="300" rx="32" fill="none" stroke="#ffffff" stroke-width="6" opacity=".3"/>
        <path d="M430 410l98 60-98 60z" fill="#f6c453"/>
        <g fill="#ffffff" opacity=".35">
          <rect x="290" y="650" width="80" height="12" rx="6"/>
          <rect x="390" y="650" width="150" height="12" rx="6"/>
          <rect x="560" y="650" width="70" height="12" rx="6"/>
        </g>`;
    default:
      return `
        <g fill="none" stroke="#ffffff" opacity=".25" stroke-width="8">
          <rect x="130" y="300" width="460" height="420" rx="8"/>
          <path d="M130 510h460"/>
          <circle cx="360" cy="510" r="86"/>
          <path d="M130 390h130v240H130M590 390H460v240h130"/>
        </g>
        <circle cx="500" cy="430" r="74" fill="#f6c453"/>
        <g fill="none" stroke="#2a1a12" stroke-width="6" opacity=".65">
          <circle cx="500" cy="430" r="74"/>
          <path d="M426 430h148M500 356v148"/>
        </g>`;
  }
}

function poster({ from, to, accent, label, sub, kind }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${from}"/>
        <stop offset="1" stop-color="${to}"/>
      </linearGradient>
      <radialGradient id="glow" cx="78%" cy="18%" r="70%">
        <stop offset="0" stop-color="${accent}" stop-opacity=".42"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="720" height="1280" fill="url(#g)"/>
    <rect width="720" height="1280" fill="url(#glow)"/>
    <circle cx="620" cy="180" r="220" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2"/>
    <circle cx="620" cy="180" r="310" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-width="2"/>
    ${art(kind)}
    <text x="58" y="270" font-family="Arial, Helvetica, sans-serif" font-size="92" font-weight="800" letter-spacing="-2" fill="#ffffff">${label}</text>
    <text x="62" y="316" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#ffffff" fill-opacity=".62">${sub}</text>
    <rect x="0" y="1120" width="720" height="160" fill="#0d1210" fill-opacity=".38"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const shorts = [
  {
    id: "short-1",
    userId: "dummy-taylor",
    caption: "Crossover into a pull-up. Three reps, both hands — keep the dribble low.",
    sport: "Basketball",
    poster: poster({
      from: "#e4572e",
      to: "#3a1710",
      accent: "#ffd166",
      label: "PULL-UP",
      sub: "HANDLE · FOOTWORK",
      kind: "ball",
    }),
    ago: "-2 hours",
  },
  {
    id: "short-2",
    userId: "dummy-morgan",
    caption: "Closeout drill: sprint, brake, contest. Watch the feet, not the hands.",
    sport: "Basketball",
    poster: poster({
      from: "#2f5d50",
      to: "#10201c",
      accent: "#f26a3d",
      label: "CLOSEOUT",
      sub: "DEFENSE · REACTION",
      kind: "hoop",
    }),
    ago: "-5 hours",
  },
  {
    id: "short-3",
    userId: "dummy-casey",
    caption: "Box jump into a quiet landing. Five rounds, full rest between sets.",
    sport: "Basketball",
    poster: poster({
      from: "#3b6ea5",
      to: "#142033",
      accent: "#ffd166",
      label: "BOUNCE",
      sub: "POWER · LANDING",
      kind: "steps",
    }),
    ago: "-8 hours",
  },
  {
    id: "short-4",
    userId: "dummy-riley",
    caption: "Three things scouts look for on film: first step, help defense, body language.",
    sport: "Basketball",
    poster: poster({
      from: "#7a4a67",
      to: "#231322",
      accent: "#ffd166",
      label: "FILM ROOM",
      sub: "SCOUT NOTES",
      kind: "film",
    }),
    ago: "-1 day",
  },
  {
    id: "short-5",
    userId: "dummy-taylor",
    caption: "27 in the regional semi. The full reel is on my profile.",
    sport: "Basketball",
    poster: poster({
      from: "#b84a2f",
      to: "#2a130c",
      accent: "#f6c453",
      label: "GAME DAY",
      sub: "REGIONAL SEMI",
      kind: "court",
    }),
    ago: "-1 day, -4 hours",
  },
];

const likes = {
  "short-1": ["seed-jordan", "seed-alex", "seed-priya", "dummy-morgan", "dummy-riley"],
  "short-2": ["seed-maya", "seed-alex", "dummy-casey", "dummy-taylor"],
  "short-3": ["seed-maya", "seed-jordan", "seed-priya", "dummy-morgan"],
  "short-4": ["seed-jordan", "seed-alex", "dummy-taylor", "dummy-casey"],
  "short-5": ["seed-jordan", "seed-alex", "seed-priya", "dummy-morgan", "dummy-riley"],
};

const saves = {
  "short-1": ["seed-maya", "dummy-morgan", "seed-priya"],
  "short-2": ["seed-jordan", "dummy-casey"],
  "short-3": ["seed-maya", "dummy-riley", "seed-alex"],
  "short-4": ["seed-priya", "dummy-morgan"],
  "short-5": ["seed-alex", "dummy-morgan"],
};

const comments = [
  {
    id: "short-comment-1",
    shortId: "short-1",
    userId: "seed-maya",
    parentId: null,
    body: "That pull-up is so smooth 🔥",
    ago: "-90 minutes",
    likes: ["dummy-taylor", "seed-jordan", "dummy-casey"],
  },
  {
    id: "short-comment-2",
    shortId: "short-1",
    userId: "dummy-taylor",
    parentId: "short-comment-1",
    body: "Appreciate it — working on the left hand next.",
    ago: "-70 minutes",
    likes: ["seed-maya", "seed-jordan"],
  },
  {
    id: "short-comment-3",
    shortId: "short-1",
    userId: "seed-jordan",
    parentId: null,
    body: "Good pace on the second rep.",
    ago: "-45 minutes",
    likes: ["dummy-taylor"],
  },
  {
    id: "short-comment-4",
    shortId: "short-2",
    userId: "dummy-casey",
    parentId: null,
    body: "The brake step is the whole drill.",
    ago: "-4 hours",
    likes: ["dummy-morgan"],
  },
  {
    id: "short-comment-5",
    shortId: "short-2",
    userId: "dummy-morgan",
    parentId: "short-comment-4",
    body: "Yes — feet quiet first, then hands up.",
    ago: "-3 hours",
    likes: ["dummy-casey", "seed-alex"],
  },
  {
    id: "short-comment-6",
    shortId: "short-3",
    userId: "seed-maya",
    parentId: null,
    body: "Trying this before practice tomorrow.",
    ago: "-6 hours",
    likes: ["dummy-casey"],
  },
  {
    id: "short-comment-7",
    shortId: "short-4",
    userId: "seed-alex",
    parentId: null,
    body: "Body language is so underrated on film.",
    ago: "-20 hours",
    likes: ["dummy-riley", "seed-priya"],
  },
  {
    id: "short-comment-8",
    shortId: "short-5",
    userId: "dummy-riley",
    parentId: null,
    body: "Great second half. The pull-up is college ready.",
    ago: "-1 day",
    likes: ["seed-maya"],
  },
  {
    id: "short-comment-9",
    shortId: "short-5",
    userId: "dummy-taylor",
    parentId: "short-comment-8",
    body: "Thank you! Working on the floater next.",
    ago: "-22 hours",
    likes: ["dummy-riley", "seed-jordan"],
  },
];

const shares = [
  ["short-1", "seed-jordan", "dummy-riley"],
  ["short-1", "seed-alex", "dummy-casey"],
  ["short-1", "seed-maya", "dummy-taylor"],
  ["short-2", "dummy-casey", "dummy-morgan"],
  ["short-3", "seed-maya", "seed-jordan"],
  ["short-4", "seed-priya", "dummy-riley"],
  ["short-5", "seed-jordan", "seed-alex"],
  ["short-5", "seed-priya", "dummy-morgan"],
];

const playerStats = [
  ["dummy-taylor", "Guard", 2027, "18.4 PPG"],
  ["seed-maya", "Guard", 2028, "12.1 PPG"],
  ["97012eb0-1f32-4e07-bd24-3b3aef68b50d", "Forward", 2028, "9.6 PPG"],
];

const seedIds = shorts.map((item) => item.id);

const run = db.transaction(() => {
  const placeholders = seedIds.map(() => "?").join(", ");
  db.prepare(`delete from short_likes where short_id in (${placeholders})`).run(...seedIds);
  db.prepare(`delete from short_saves where short_id in (${placeholders})`).run(...seedIds);
  db.prepare(`delete from short_shares where short_id in (${placeholders})`).run(...seedIds);
  db.prepare("delete from short_comments where id like 'short-comment-%'").run();

  const insertShort = db.prepare(
    `insert or replace into shorts (id, user_id, caption, sport, poster_url, video_url, created_at)
     values (?, ?, ?, ?, ?, null, datetime('now', ?))`,
  );
  for (const item of shorts) {
    insertShort.run(item.id, item.userId, item.caption, item.sport, item.poster, item.ago);
  }

  const insertLike = db.prepare(
    "insert or ignore into short_likes (short_id, user_id) values (?, ?)",
  );
  for (const [shortId, userIds] of Object.entries(likes)) {
    for (const userId of userIds) insertLike.run(shortId, userId);
  }

  const insertSave = db.prepare(
    "insert or ignore into short_saves (short_id, user_id) values (?, ?)",
  );
  for (const [shortId, userIds] of Object.entries(saves)) {
    for (const userId of userIds) insertSave.run(shortId, userId);
  }

  const insertComment = db.prepare(
    `insert or replace into short_comments (id, short_id, user_id, parent_id, body, image_url, created_at)
     values (?, ?, ?, ?, ?, null, datetime('now', ?))`,
  );
  for (const comment of comments) {
    insertComment.run(comment.id, comment.shortId, comment.userId, comment.parentId, comment.body, comment.ago);
  }

  const insertCommentLike = db.prepare(
    "insert or ignore into short_comment_likes (comment_id, user_id) values (?, ?)",
  );
  for (const comment of comments) {
    for (const userId of comment.likes) insertCommentLike.run(comment.id, userId);
  }

  const insertShare = db.prepare(
    "insert or ignore into short_shares (short_id, from_user_id, to_user_id) values (?, ?, ?)",
  );
  for (const [shortId, fromId, toId] of shares) {
    insertShare.run(shortId, fromId, toId);
  }

  const setStats = db.prepare(
    `update profiles
     set position = ?, class_year = ?, key_stat = ?
     where user_id = ? and role = 'player'`,
  );
  for (const [userId, position, classYear, keyStat] of playerStats) {
    setStats.run(position, classYear, keyStat, userId);
  }
});

run();

const counts = {
  shorts: db.prepare("select count(*) as c from shorts").get().c,
  likes: db.prepare("select count(*) as c from short_likes").get().c,
  saves: db.prepare("select count(*) as c from short_saves").get().c,
  comments: db.prepare("select count(*) as c from short_comments").get().c,
  shares: db.prepare("select count(*) as c from short_shares").get().c,
};
console.log("Seeded shorts:", counts);
db.close();
