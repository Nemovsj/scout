"use client";

import Link from "next/link";
import {
  Ban,
  Bookmark,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MoreHorizontal,
  Play,
  Share2,
} from "lucide-react";
import { useState } from "react";
import { personById, roleLabels } from "@/data/mock";
import type { Post } from "@/data/mock";
import { cn } from "@/lib/cn";
import { Avatar } from "./avatar";
import { Badge, VerifiedBadge } from "./badge";
import { IconButton } from "./button";
import { Dropdown } from "./dropdown";
import { useToast } from "./toast";

function Action({
  icon: Icon,
  label,
  count,
  active = false,
  onClick,
}: {
  icon: typeof Heart;
  label: string;
  count?: number;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-2 py-1 text-[11.5px] text-muted transition-colors duration-150 hover:bg-tile hover:text-fg",
        active && "text-fg",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-4", active && "fill-current text-fg")}
        strokeWidth={1.75}
      />
      {typeof count === "number" ? (
        <span className="font-data text-[10px]">{count}</span>
      ) : null}
    </button>
  );
}

export function PostCard({ post }: { post: Post }) {
  const author = personById(post.authorId);
  const { push } = useToast();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);

  const name = author?.name ?? "Scout member";
  const role = author ? roleLabels[author.role] : "Member";

  return (
    <article className="rounded-product border border-line bg-panel">
      <div className="flex items-start gap-3 px-4 pt-4">
        <Avatar name={name} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={author ? `/app/athletes/${author.id}` : "/app/network"}
              className="text-[13px] font-medium text-fg underline-offset-4 hover:underline"
            >
              {name}
            </Link>
            {author?.verified ? <VerifiedBadge /> : null}
            {post.sponsored ? <Badge variant="outline">Sponsored</Badge> : null}
          </div>
          <p className="mt-0.5 font-data text-[10px] uppercase tracking-[0.08em] text-muted">
            {role} · {post.time}
            {post.aiAssisted ? " · AI-assisted" : ""}
          </p>
        </div>
        <Dropdown
          label="Post options"
          trigger={
            <IconButton label="Post options" className="size-8">
              <MoreHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
          }
          items={[
            {
              label: saved ? "Remove from saved" : "Save post",
              icon: Bookmark,
              onSelect: () => {
                setSaved((value) => !value);
                push(saved ? "Removed from saved posts" : "Saved");
              },
            },
            { label: "Report post", icon: Flag, separatorBefore: true, onSelect: () => push("Report submitted for review") },
            { label: "Block account", icon: Ban, danger: true, onSelect: () => push("Account blocked") },
          ]}
        />
      </div>

      <div className="px-4 pb-4 pt-3">
        <p className="whitespace-pre-line text-[13.5px] leading-6 text-fg">{post.body}</p>

        {post.achievement ? (
          <div className="mt-3 flex items-center gap-2.5 rounded-tile border border-line bg-canvas px-3 py-2.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-lime" />
            <span className="font-data text-[10px] uppercase tracking-[0.1em] text-muted">
              Achievement
            </span>
            <span className="text-[12px] text-fg">{post.achievement}</span>
          </div>
        ) : null}

        {post.tryout ? (
          <Link
            href={`/app/events/${post.tryout.eventId}`}
            className="mt-3 flex items-center justify-between gap-4 rounded-tile border border-line bg-canvas px-3.5 py-3 transition-colors hover:border-line-strong"
          >
            <div>
              <p className="text-[12.5px] text-fg">{post.tryout.title}</p>
              <p className="mt-0.5 font-data text-[10px] uppercase tracking-[0.08em] text-muted">
                {post.tryout.date} · {post.tryout.location}
              </p>
            </div>
            <span className="text-[11.5px] text-fg">View tryout</span>
          </Link>
        ) : null}

        {post.media ? (
          <div className="relative mt-3 grid aspect-video place-items-center overflow-hidden rounded-tile border border-line bg-tile">
            <span className="grid size-11 place-items-center rounded-full border border-line-strong bg-canvas/80">
              {post.media.kind === "video" ? (
                <Play aria-hidden="true" className="ml-0.5 size-4 fill-current" strokeWidth={1.5} />
              ) : (
                <ImageIcon aria-hidden="true" className="size-4" strokeWidth={1.5} />
              )}
            </span>
            <span className="absolute inset-x-3 bottom-2.5 flex items-center justify-between font-data text-[9.5px] uppercase tracking-[0.1em] text-muted">
              <span>{post.media.label}</span>
              {post.media.duration ? <span>{post.media.duration}</span> : null}
            </span>
          </div>
        ) : null}

        {post.tags.length ? (
          <p className="mt-3 font-data text-[9.5px] uppercase tracking-[0.1em] text-muted">
            {post.tags.join(" / ")}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1 border-t border-line px-3 py-1.5">
        <Action
          icon={Heart}
          label={liked ? "Unlike" : "Like"}
          count={post.likes + (liked ? 1 : 0)}
          active={liked}
          onClick={() => setLiked((value) => !value)}
        />
        <Action icon={MessageCircle} label="Comments" count={post.comments} />
        <Action
          icon={Share2}
          label="Share"
          onClick={() => {
            if (typeof navigator !== "undefined" && navigator.clipboard) {
              navigator.clipboard.writeText(`${window.location.origin}/app/feed`).catch(() => undefined);
            }
            push("Link copied");
          }}
        />
        <div className="ml-auto">
          <Action
            icon={Bookmark}
            label={saved ? "Remove from saved" : "Save"}
            active={saved}
            onClick={() => setSaved((value) => !value)}
          />
        </div>
      </div>
    </article>
  );
}
