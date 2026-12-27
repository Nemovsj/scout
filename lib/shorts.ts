import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import {
  PERSON_SELECT,
  getPerson,
  toPerson,
  type Person,
  type PersonRow,
} from "@/lib/people";
import { isMinor } from "@/lib/age";
import { canInteract, isBlockedBetween } from "@/lib/safety";
import { areConnections, ensureSettings, redactPersonFor } from "@/lib/settings";
import type { AccountRole } from "@/lib/auth";

/**
 * Short-form sports clips shown in the Explore sports rail.
 *
 * This is a separate stream from the text post feed on purpose: clips carry
 * their own likes, public save counts, shares, and text/photo comments.
 */

export type Short = {
  id: string;
  caption: string;
  sport: string;
  poster: string | null;
  videoUrl: string | null;
  createdAt: string;
  author: Person;
  likes: number;
  liked: boolean;
  saves: number;
  saved: boolean;
  comments: number;
  shares: number;
  mine: boolean;
};

export type ShortComment = {
  id: string;
  body: string;
  image: string | null;
  createdAt: string;
  author: Person;
  likes: number;
  liked: boolean;
  mine: boolean;
  isAuthor: boolean;
  parentId: string | null;
  replies: ShortComment[];
};

type RawShortRow = {
  id: string;
  caption: string;
  sport: string;
  poster: string | null;
  videoUrl: string | null;
  createdAt: string;
  likes: number;
  liked: number;
  saves: number;
  saved: number;
  comments: number;
  shares: number;
  authorId: string;
  email: string;
  rawName: string | null;
  school: string | null;
  authorSport: string | null;
  role: Person["role"] | null;
  age: number | null;
  position: string | null;
  classYear: number | null;
  keyStat: string | null;
};

const NOT_BLOCKED_AUTHOR = `s.user_id not in (
  select blocked_id from blocks where blocker_id = @viewerId
  union
  select blocker_id from blocks where blocked_id = @viewerId
)`;

export type ShortFilters = {
  limit?: number;
  sport?: string;
  role?: AccountRole;
  query?: string;
};

export function listShorts(
  viewerId: string,
  filters: ShortFilters | number = {},
): Short[] {
  const options: ShortFilters =
    typeof filters === "number" ? { limit: filters } : filters;
  const limit = options.limit ?? 20;

  const rows = getDb()
    .prepare(
      `select
         s.id as id,
         s.caption as caption,
         s.sport as sport,
         s.poster_url as poster,
         s.video_url as videoUrl,
         s.created_at as createdAt,
         (select count(*) from short_likes l where l.short_id = s.id) as likes,
         exists(
           select 1 from short_likes l
           where l.short_id = s.id and l.user_id = @viewerId
         ) as liked,
         (select count(*) from short_saves sv where sv.short_id = s.id) as saves,
         exists(
           select 1 from short_saves sv
           where sv.short_id = s.id and sv.user_id = @viewerId
         ) as saved,
         (select count(*) from short_comments c where c.short_id = s.id) as comments,
         (select count(*) from short_shares sh where sh.short_id = s.id) as shares,
         s.user_id as authorId,
         u.email as email,
         pr.name as rawName,
         pr.school as school,
         pr.sport as authorSport,
         pr.role as role,
         pr.age as age,
         pr.position as position,
         pr.class_year as classYear,
         pr.key_stat as keyStat
       from shorts s
       join users u on u.id = s.user_id
       left join profiles pr on pr.user_id = s.user_id
       where ${NOT_BLOCKED_AUTHOR}
         and (
           s.user_id = @viewerId
           or (
             (
               not exists (
                 select 1 from user_settings us
                 where us.user_id = s.user_id and us.is_private = 1
               )
               -- Under-18 clips (or a missing age) are never public.
               and coalesce(pr.age, 0) >= 18
             )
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
         and (@sport is null or lower(s.sport) = lower(@sport))
         and (@role is null or coalesce(pr.role, 'player') = @role)
         and (
           @query is null
           or lower(s.caption) like @query
           or lower(s.sport) like @query
           or lower(coalesce(pr.name, '')) like @query
           or lower(coalesce(pr.school, '')) like @query
           or lower(u.email) like @query
         )
       order by s.created_at desc, s.rowid desc
       limit @limit`,
    )
    .all({
      viewerId,
      limit,
      sport: options.sport ?? null,
      role: options.role ?? null,
      query: options.query ? `%${options.query.toLowerCase()}%` : null,
    }) as RawShortRow[];

  return rows.map((row) => ({
    id: row.id,
    caption: row.caption,
    sport: row.sport,
    poster: row.poster,
    videoUrl: row.videoUrl,
    createdAt: row.createdAt,
    author: redactPersonFor(
      viewerId,
      toPerson({
        id: row.authorId,
        email: row.email,
        rawName: row.rawName,
        school: row.school ?? "",
        sport: row.authorSport ?? row.sport,
        role: row.role ?? "player",
        age: row.age ?? 0,
        position: row.position,
        classYear: row.classYear,
        keyStat: row.keyStat,
      }),
    ),
    likes: row.likes,
    liked: Boolean(row.liked),
    saves: row.saves,
    saved: Boolean(row.saved),
    comments: row.comments,
    shares: row.shares,
    mine: row.authorId === viewerId,
  }));
}

/**
 * A clip the viewer may see: not blocked, and approved connections only when
 * the author is under 18 or has a private account. Same rule as listShorts.
 */
function visibleShort(shortId: string, viewerId: string) {
  const row = getDb()
    .prepare(
      `select s.user_id as authorId, pr.age as age
       from shorts s
       left join profiles pr on pr.user_id = s.user_id
       where s.id = ?`,
    )
    .get(shortId) as { authorId: string; age: number | null } | undefined;

  if (!row) return null;
  if (isBlockedBetween(viewerId, row.authorId)) return null;
  if (viewerId !== row.authorId) {
    const restricted = isMinor(row.age) || ensureSettings(row.authorId).isPrivate;
    if (restricted && !areConnections(viewerId, row.authorId)) return null;
  }
  return row;
}

export function canViewShort(shortId: string, viewerId: string) {
  return Boolean(visibleShort(shortId, viewerId));
}

function canTouchShort(shortId: string, viewerId: string) {
  return visibleShort(shortId, viewerId);
}

export function toggleShortLike(shortId: string, userId: string) {
  if (!canTouchShort(shortId, userId)) return null;

  const database = getDb();
  const liked = database
    .prepare("select 1 as yes from short_likes where short_id = ? and user_id = ?")
    .get(shortId, userId) as { yes: number } | undefined;

  if (liked) {
    database
      .prepare("delete from short_likes where short_id = ? and user_id = ?")
      .run(shortId, userId);
  } else {
    database
      .prepare("insert into short_likes (short_id, user_id) values (?, ?)")
      .run(shortId, userId);
  }

  const row = database
    .prepare("select count(*) as total from short_likes where short_id = ?")
    .get(shortId) as { total: number };

  return { liked: !liked, likes: row.total };
}

export function toggleShortSave(shortId: string, userId: string) {
  if (!canTouchShort(shortId, userId)) return null;

  const database = getDb();
  const saved = database
    .prepare("select 1 as yes from short_saves where short_id = ? and user_id = ?")
    .get(shortId, userId) as { yes: number } | undefined;

  if (saved) {
    database
      .prepare("delete from short_saves where short_id = ? and user_id = ?")
      .run(shortId, userId);
  } else {
    database
      .prepare("insert into short_saves (short_id, user_id) values (?, ?)")
      .run(shortId, userId);
  }

  const row = database
    .prepare("select count(*) as total from short_saves where short_id = ?")
    .get(shortId) as { total: number };

  return { saved: !saved, saves: row.total };
}

type RawCommentRow = {
  id: string;
  body: string;
  image: string | null;
  createdAt: string;
  parentId: string | null;
  authorId: string;
  email: string;
  rawName: string | null;
  school: string | null;
  authorSport: string | null;
  role: Person["role"] | null;
  age: number | null;
  likes: number;
  liked: number;
  shortAuthorId: string;
};

export function listShortComments(shortId: string, viewerId: string) {
  const rows = getDb()
    .prepare(
      `select
         c.id as id,
         c.body as body,
         c.image_url as image,
         c.created_at as createdAt,
         c.parent_id as parentId,
         c.user_id as authorId,
         u.email as email,
         pr.name as rawName,
         pr.school as school,
         pr.sport as authorSport,
         pr.role as role,
         pr.age as age,
         (select count(*) from short_comment_likes l where l.comment_id = c.id) as likes,
         exists(
           select 1 from short_comment_likes l
           where l.comment_id = c.id and l.user_id = @viewerId
         ) as liked,
         (select user_id from shorts where id = c.short_id) as shortAuthorId
       from short_comments c
       join users u on u.id = c.user_id
       left join profiles pr on pr.user_id = c.user_id
       where c.short_id = @shortId
         and c.user_id not in (
           select blocked_id from blocks where blocker_id = @viewerId
           union
           select blocker_id from blocks where blocked_id = @viewerId
         )
       order by c.created_at asc, c.rowid asc`,
    )
    .all({ shortId, viewerId }) as RawCommentRow[];

  const map = new Map<string, ShortComment>();
  const roots: ShortComment[] = [];

  for (const row of rows) {
    const comment: ShortComment = {
      id: row.id,
      body: row.body,
      image: row.image,
      createdAt: row.createdAt,
      author: toPerson({
        id: row.authorId,
        email: row.email,
        rawName: row.rawName,
        school: row.school ?? "",
        sport: row.authorSport ?? "",
        role: row.role ?? "player",
        age: row.age ?? 0,
      }),
      likes: row.likes,
      liked: Boolean(row.liked),
      mine: row.authorId === viewerId,
      isAuthor: row.authorId === row.shortAuthorId,
      parentId: row.parentId,
      replies: [],
    };
    map.set(comment.id, comment);
  }

  for (const comment of map.values()) {
    const parent = comment.parentId ? map.get(comment.parentId) : undefined;
    if (parent) parent.replies.push(comment);
    else roots.push(comment);
  }

  return roots;
}

export function countShortComments(shortId: string) {
  const row = getDb()
    .prepare("select count(*) as total from short_comments where short_id = ?")
    .get(shortId) as { total: number };

  return row.total;
}

export function createShortComment({
  shortId,
  userId,
  body,
  image,
  parentId,
}: {
  shortId: string;
  userId: string;
  body: string;
  image: string | null;
  parentId: string | null;
}) {
  const short = canTouchShort(shortId, userId);
  if (!short) return null;

  // The clip author's comment setting and the minor safety rule apply here,
  // not only in the UI.
  const decision = canInteract(userId, short.authorId, "comment");
  if (!decision.allowed) return null;

  if (parentId) {
    const parent = getDb()
      .prepare(
        "select 1 as yes from short_comments where id = ? and short_id = ?",
      )
      .get(parentId, shortId) as { yes: number } | undefined;
    if (!parent) return null;
  }

  const id = randomUUID();

  getDb()
    .prepare(
      `insert into short_comments (id, short_id, user_id, parent_id, body, image_url)
       values (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, shortId, userId, parentId, body, image);

  return id;
}

export function toggleShortCommentLike(
  shortId: string,
  commentId: string,
  userId: string,
) {
  if (!canTouchShort(shortId, userId)) return null;

  const database = getDb();
  const comment = database
    .prepare(
      "select 1 as yes from short_comments where id = ? and short_id = ?",
    )
    .get(commentId, shortId) as { yes: number } | undefined;

  if (!comment) return null;

  const liked = database
    .prepare(
      "select 1 as yes from short_comment_likes where comment_id = ? and user_id = ?",
    )
    .get(commentId, userId) as { yes: number } | undefined;

  if (liked) {
    database
      .prepare(
        "delete from short_comment_likes where comment_id = ? and user_id = ?",
      )
      .run(commentId, userId);
  } else {
    database
      .prepare(
        "insert into short_comment_likes (comment_id, user_id) values (?, ?)",
      )
      .run(commentId, userId);
  }

  const row = database
    .prepare(
      "select count(*) as total from short_comment_likes where comment_id = ?",
    )
    .get(commentId) as { total: number };

  return { liked: !liked, likes: row.total };
}

export function recordShortShare(shortId: string, fromId: string, toId: string) {
  if (fromId === toId) return null;
  if (!canTouchShort(shortId, fromId)) return null;
  if (!getPerson(toId) || isBlockedBetween(fromId, toId)) return null;

  const database = getDb();
  database
    .prepare(
      `insert into short_shares (short_id, from_user_id, to_user_id)
       values (?, ?, ?)
       on conflict (short_id, from_user_id, to_user_id) do nothing`,
    )
    .run(shortId, fromId, toId);

  const row = database
    .prepare("select count(*) as total from short_shares where short_id = ?")
    .get(shortId) as { total: number };

  return { shared: true, shares: row.total };
}

/** People the viewer can send a clip to, in a stable scrollable list. */
export function listSharePeople(viewerId: string): Person[] {
  const rows = getDb()
    .prepare(
      `select ${PERSON_SELECT}
       from profiles p
       join users u on u.id = p.user_id
       where p.user_id != @viewerId
         and p.user_id not in (
           select blocked_id from blocks where blocker_id = @viewerId
           union
           select blocker_id from blocks where blocked_id = @viewerId
         )
       order by (p.name is null) asc, p.name collate nocase asc, u.email asc
       limit 80`,
    )
    .all({ viewerId }) as PersonRow[];

  return rows.map((row) => redactPersonFor(viewerId, toPerson(row)));
}
