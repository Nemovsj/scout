import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { getPerson, toPerson, type Person } from "@/lib/people";
import { blockedIds } from "@/lib/safety";
import { redactPersonFor } from "@/lib/settings";

/**
 * Reads and writes for the social layer: stories, posts, likes, and direct
 * messages. Follows live in lib/people.ts next to the directory queries.
 */

export type StoryItem = {
  id: string;
  caption: string;
  theme: string;
  image: string | null;
  createdAt: string;
};

export type StoryGroup = {
  person: Person;
  items: StoryItem[];
  mine: boolean;
};

export type Post = {
  id: string;
  body: string;
  image: string | null;
  videoUrl: string | null;
  createdAt: string;
  author: Person;
  likes: number;
  liked: boolean;
  mine: boolean;
};

export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  mine: boolean;
};

export type Conversation = {
  person: Person;
  preview: string;
  createdAt: string;
  mine: boolean;
  /** Unread messages from the other person. Zero when muted or already read. */
  unread: number;
  /** First contact from someone the viewer does not follow yet. */
  request: boolean;
  muted: boolean;
};

type RawPostRow = {
  id: string;
  body: string;
  image: string | null;
  videoUrl: string | null;
  createdAt: string;
  likes: number;
  liked: number;
  authorId: string;
  email: string;
  rawName: string | null;
  school: string | null;
  sport: string | null;
  role: Person["role"] | null;
  age: number | null;
};

function toPost(row: RawPostRow, viewerId: string): Post {
  return {
    id: row.id,
    body: row.body,
    image: row.image,
    videoUrl: row.videoUrl ?? null,
    createdAt: row.createdAt,
    author: toPerson({
      id: row.authorId,
      email: row.email,
      rawName: row.rawName,
      school: row.school ?? "",
      sport: row.sport ?? "",
      role: row.role ?? "player",
      age: row.age ?? 0,
    }),
    likes: row.likes,
    liked: Boolean(row.liked),
    mine: row.authorId === viewerId,
  };
}

/* ------------------------------------------------------------------ */
/* Stories                                                             */
/* ------------------------------------------------------------------ */

export function listStories(viewerId: string): StoryGroup[] {
  const rows = getDb()
    .prepare(
      `select s.id as id, s.user_id as userId, s.caption as caption,
              s.theme as theme, s.image_url as image, s.created_at as createdAt
       from stories s
       left join profiles pr on pr.user_id = s.user_id
       where s.created_at >= datetime('now', '-1 day')
         and (
           s.user_id = @viewerId
           or (
             (
               s.user_id in (
                 select following_id from follows where follower_id = @viewerId
               )
               or s.user_id in (
                 select follower_id from follows where following_id = @viewerId
               )
             )
             and (
               coalesce(pr.age, 0) >= 18
               or (
                 exists (
                   select 1 from follows f1
                   where f1.follower_id = @viewerId and f1.following_id = s.user_id
                 )
                 and exists (
                   select 1 from follows f2
                   where f2.follower_id = s.user_id and f2.following_id = @viewerId
                 )
               )
             )
           )
         )
         and s.user_id not in (
           select blocked_id from blocks where blocker_id = @viewerId
           union
           select blocker_id from blocks where blocked_id = @viewerId
         )
       order by s.created_at asc`,
    )
    .all({ viewerId }) as {
    id: string;
    userId: string;
    caption: string;
    theme: string;
    image: string | null;
    createdAt: string;
  }[];

  const groups = new Map<string, StoryGroup>();

  for (const row of rows) {
    const person = getPerson(row.userId);
    if (!person) continue;

    let group = groups.get(row.userId);
    if (!group) {
      group = { person, items: [], mine: row.userId === viewerId };
      groups.set(row.userId, group);
    }

    group.items.push({
      id: row.id,
      caption: row.caption,
      theme: row.theme,
      image: row.image,
      createdAt: row.createdAt,
    });
  }

  return [...groups.values()].sort((a, b) => {
    if (a.mine !== b.mine) return a.mine ? -1 : 1;
    const aLatest = a.items[a.items.length - 1]?.createdAt ?? "";
    const bLatest = b.items[b.items.length - 1]?.createdAt ?? "";
    return bLatest.localeCompare(aLatest);
  });
}

export function createStory({
  userId,
  caption,
  theme,
  image,
}: {
  userId: string;
  caption: string;
  theme: string;
  image: string | null;
}) {
  const id = randomUUID();

  getDb()
    .prepare(
      `insert into stories (id, user_id, caption, theme, image_url)
       values (?, ?, ?, ?, ?)`,
    )
    .run(id, userId, caption, theme, image);

  return id;
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

/**
 * The feed is not a public square: it shows your own posts plus people you
 * follow or who follow you. Blocked accounts are filtered out in both
 * directions. This replaces an unscoped `select ... from posts` that showed
 * every member's posts (and photos) to every other member.
 */
export function listFeed(viewerId: string, limit = 30): Post[] {
  const rows = getDb()
    .prepare(
      `select
         p.id as id,
         p.body as body,
         p.image_url as image,
         p.video_url as videoUrl,
         p.created_at as createdAt,
         (select count(*) from post_likes l where l.post_id = p.id) as likes,
         exists(
           select 1 from post_likes l
           where l.post_id = p.id and l.user_id = @viewerId
         ) as liked,
         p.user_id as authorId,
         u.email as email,
         pr.name as rawName,
         pr.school as school,
         pr.sport as sport,
         pr.role as role,
         pr.age as age
       from posts p
       join users u on u.id = p.user_id
       left join profiles pr on pr.user_id = p.user_id
       where (
         p.user_id = @viewerId
         or (
           (
             p.user_id in (
               select following_id from follows where follower_id = @viewerId
             )
             or p.user_id in (
               select follower_id from follows where following_id = @viewerId
             )
           )
           and (
             -- Under-18 posts (or a missing age) reach only approved
             -- connections: people who follow each other.
             coalesce(pr.age, 0) >= 18
             or (
               exists (
                 select 1 from follows f1
                 where f1.follower_id = @viewerId and f1.following_id = p.user_id
               )
               and exists (
                 select 1 from follows f2
                 where f2.follower_id = p.user_id and f2.following_id = @viewerId
               )
             )
           )
         )
       )
       and p.user_id not in (
         select blocked_id from blocks where blocker_id = @viewerId
         union
         select blocker_id from blocks where blocked_id = @viewerId
       )
       order by p.created_at desc, p.rowid desc
       limit @limit`,
    )
    .all({ viewerId, limit }) as RawPostRow[];

  return rows.map((row) => toPost(row, viewerId));
}

export function listUserPosts(
  viewerId: string,
  userId: string,
  limit = 30,
): Post[] {
  const rows = getDb()
    .prepare(
      `select
         p.id as id,
         p.body as body,
         p.image_url as image,
         p.video_url as videoUrl,
         p.created_at as createdAt,
         (select count(*) from post_likes l where l.post_id = p.id) as likes,
         exists(
           select 1 from post_likes l
           where l.post_id = p.id and l.user_id = @viewerId
         ) as liked,
         p.user_id as authorId,
         u.email as email,
         pr.name as rawName,
         pr.school as school,
         pr.sport as sport,
         pr.role as role,
         pr.age as age
       from posts p
       join users u on u.id = p.user_id
       left join profiles pr on pr.user_id = p.user_id
       where p.user_id = @userId
       order by p.created_at desc, p.rowid desc
       limit @limit`,
    )
    .all({ viewerId, userId, limit }) as RawPostRow[];

  return rows.map((row) => toPost(row, viewerId));
}

export function countUserPosts(userId: string) {
  const row = getDb()
    .prepare("select count(*) as total from posts where user_id = ?")
    .get(userId) as { total: number };

  return row.total;
}

export function createPost({
  userId,
  body,
  image,
  video = null,
}: {
  userId: string;
  body: string;
  image: string | null;
  video?: string | null;
}) {
  const id = randomUUID();

  getDb()
    .prepare(
      "insert into posts (id, user_id, body, image_url, video_url) values (?, ?, ?, ?, ?)",
    )
    .run(id, userId, body, image, video);

  return id;
}

export function toggleLike(postId: string, userId: string) {
  const database = getDb();
  const post = database
    .prepare("select 1 as yes from posts where id = ?")
    .get(postId) as { yes: number } | undefined;

  if (!post) return null;

  const liked = database
    .prepare("select 1 as yes from post_likes where post_id = ? and user_id = ?")
    .get(postId, userId) as { yes: number } | undefined;

  if (liked) {
    database
      .prepare("delete from post_likes where post_id = ? and user_id = ?")
      .run(postId, userId);
  } else {
    database
      .prepare("insert into post_likes (post_id, user_id) values (?, ?)")
      .run(postId, userId);
  }

  const row = database
    .prepare("select count(*) as total from post_likes where post_id = ?")
    .get(postId) as { total: number };

  return { liked: !liked, likes: row.total };
}

/* ------------------------------------------------------------------ */
/* Messages                                                           */
/* ------------------------------------------------------------------ */

export function listConversations(viewerId: string): Conversation[] {
  const rows = getDb()
    .prepare(
      `with pairs as (
         select
           case when sender_id = @viewerId then recipient_id else sender_id end as otherId,
           max(rowid) as latestRow
         from messages
         where sender_id = @viewerId or recipient_id = @viewerId
         group by otherId
       )
       select
         p.otherId as otherId,
         m.body as body,
         m.created_at as createdAt,
         m.sender_id = @viewerId as mine,
         (
           select count(*) from messages u
           where u.sender_id = p.otherId
             and u.recipient_id = @viewerId
             and u.read_at is null
         ) as unread,
         exists(
           select 1 from messages own
           where own.sender_id = @viewerId and own.recipient_id = p.otherId
         ) as replied,
         exists(
           select 1 from follows f
           where f.follower_id = @viewerId and f.following_id = p.otherId
         ) as followingOther,
         coalesce(
           (select cp.muted from conversation_prefs cp
            where cp.user_id = @viewerId and cp.other_id = p.otherId),
           0
         ) as muted
       from pairs p
       join messages m on m.rowid = p.latestRow
       order by m.created_at desc, m.rowid desc`,
    )
    .all({ viewerId }) as {
    otherId: string;
    body: string;
    createdAt: string;
    mine: number;
    unread: number;
    replied: number;
    followingOther: number;
    muted: number;
  }[];

  // A block ends the conversation on both sides; keep it out of the inbox.
  const blocked = new Set(blockedIds(viewerId));

  return rows.flatMap((row) => {
    if (blocked.has(row.otherId)) return [];

    const person = getPerson(row.otherId);
    if (!person) return [];
    const muted = Boolean(row.muted);
    return [
      {
        person: redactPersonFor(viewerId, person),
        preview: row.body,
        createdAt: row.createdAt,
        mine: Boolean(row.mine),
        unread: muted ? 0 : row.unread,
        request: !row.replied && !row.followingOther,
        muted,
      },
    ];
  });
}

/** Marks every message from otherId to viewerId as read. */
export function markThreadRead(viewerId: string, otherId: string) {
  getDb()
    .prepare(
      `update messages set read_at = datetime('now')
       where sender_id = ? and recipient_id = ? and read_at is null`,
    )
    .run(otherId, viewerId);
}

export function setConversationMuted(
  viewerId: string,
  otherId: string,
  muted: boolean,
) {
  getDb()
    .prepare(
      `insert into conversation_prefs (user_id, other_id, muted)
       values (?, ?, ?)
       on conflict (user_id, other_id) do update set muted = excluded.muted`,
    )
    .run(viewerId, otherId, muted ? 1 : 0);
}

export function isConversationMuted(viewerId: string, otherId: string) {
  const row = getDb()
    .prepare(
      "select muted from conversation_prefs where user_id = ? and other_id = ?",
    )
    .get(viewerId, otherId) as { muted: number } | undefined;
  return Boolean(row?.muted);
}

export function listThread(
  viewerId: string,
  otherId: string,
  limit = 100,
): ChatMessage[] {
  const rows = getDb()
    .prepare(
      `select id, body, created_at as createdAt, sender_id as senderId
       from messages
       where (sender_id = @viewerId and recipient_id = @otherId)
          or (sender_id = @otherId and recipient_id = @viewerId)
       order by created_at asc, rowid asc
       limit @limit`,
    )
    .all({ viewerId, otherId, limit }) as {
    id: string;
    body: string;
    createdAt: string;
    senderId: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    createdAt: row.createdAt,
    mine: row.senderId === viewerId,
  }));
}

export function sendMessage({
  from,
  to,
  body,
}: {
  from: string;
  to: string;
  body: string;
}) {
  const id = randomUUID();

  getDb()
    .prepare(
      "insert into messages (id, sender_id, recipient_id, body) values (?, ?, ?, ?)",
    )
    .run(id, from, to, body);

  return id;
}
