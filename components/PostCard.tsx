import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { LikeButton } from "@/components/LikeButton";
import { ShareButton } from "@/components/ShareButton";
import type { Post } from "@/lib/social";
import { ROLES } from "@/lib/validation";
import { timeAgo } from "@/lib/time";

function roleLabel(role: Post["author"]["role"]) {
  return ROLES.find((item) => item.value === role)?.label ?? role;
}

/** One entry in the feed: author, caption, media, and a quiet action row. */
export function PostCard({ post }: { post: Post }) {
  return (
    <article
      id={`post-${post.id}`}
      className="app-card scroll-mt-24 p-4 sm:p-5"
    >
      <header className="flex items-start gap-3">
        <Link
          href={`/profile/${post.author.id}`}
          aria-label={`Open ${post.author.name}'s profile`}
          className="shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar person={post.author} size={40} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/profile/${post.author.id}`}
              className="app-ink min-w-0 truncate text-[14px] font-semibold leading-tight hover:underline hover:underline-offset-2"
            >
              {post.author.name}
            </Link>
            {post.mine ? <span className="app-chip">You</span> : null}
          </div>
          <p className="app-muted mt-1 truncate text-[12.5px]">
            {roleLabel(post.author.role)} · {post.author.sport}
            <span className="app-faint"> · @{post.author.handle}</span>
          </p>
        </div>

        {!post.mine ? (
          <Link
            href={`/messages?with=${post.author.id}`}
            aria-label={`Message ${post.author.name}`}
            className="app-icon-btn -mr-1 -mt-1"
          >
            <MessageCircle size={18} strokeWidth={1.8} />
          </Link>
        ) : null}
      </header>

      {post.body ? (
        <p className="mt-3.5 whitespace-pre-wrap break-words text-[15px] leading-[1.6] tracking-[-0.005em] text-[var(--ink)]">
          {post.body}
        </p>
      ) : null}

      {post.videoUrl ? (
        <div className="mt-4 overflow-hidden rounded-xl border app-rule-soft bg-black">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            src={post.videoUrl}
            className="max-h-[560px] w-full object-contain"
            controls
            muted
            playsInline
            preload="metadata"
          />
        </div>
      ) : post.image ? (
        <div className="mt-4 overflow-hidden rounded-xl border app-rule-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image}
            alt={`Photo shared by ${post.author.name}`}
            className="max-h-[560px] w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : null}

      <footer className="mt-3.5 flex items-center gap-0.5 border-t app-rule-soft pt-2">
        <LikeButton
          postId={post.id}
          initialLiked={post.liked}
          initialLikes={post.likes}
          label={post.likes === 1 ? "like" : "likes"}
        />

        <Link
          href={`/messages?with=${post.author.id}`}
          className="app-action"
        >
          <MessageCircle size={17} strokeWidth={1.8} aria-hidden="true" />
          <span className="text-[12.5px] font-medium">Reply</span>
        </Link>

        <ShareButton postId={post.id} />

        <span className="app-faint ml-auto pr-1 text-[12px]">
          {timeAgo(post.createdAt)}
        </span>
      </footer>
    </article>
  );
}
