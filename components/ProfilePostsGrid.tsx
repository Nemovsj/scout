import type { ReactNode } from "react";
import { Grid3x3 } from "lucide-react";
import type { Post } from "@/lib/social";

/**
 * Posts tab and square grid on a profile. The grid mirrors the feed's media
 * so an account reads the same whether you see it in your feed or on its page.
 */
export function ProfilePostsGrid({
  posts,
  total,
  empty,
  footer,
}: {
  posts: Post[];
  total: number;
  empty: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section aria-labelledby="posts-heading" className="pb-8 pt-2">
      <div className="flex items-center justify-center border-b app-rule">
        <h2
          id="posts-heading"
          className="-mb-px flex items-center gap-1.5 border-b-2 border-[var(--ink)] px-3 pb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink)]"
        >
          <Grid3x3 size={14} strokeWidth={2} aria-hidden="true" />
          Posts
          <span className="app-faint font-medium tabular-nums">{total}</span>
        </h2>
      </div>

      {posts.length === 0 ? (
        <div className="mt-4 px-6 py-14 text-center">{empty}</div>
      ) : (
        <ul className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
          {posts.map((post) => (
            <li
              key={post.id}
              id={`post-${post.id}`}
              className="group relative aspect-square scroll-mt-24 overflow-hidden rounded-lg bg-[var(--paper-sunken)] sm:rounded-xl"
            >
              {post.image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.image}
                    alt={post.body || "Post photo"}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-1.5 left-2 text-[11.5px] tabular-nums text-white/90 drop-shadow">
                    ♥ {post.likes}
                  </span>
                </>
              ) : (
                <div className="flex size-full items-center justify-center bg-[var(--paper-sunken)] p-2.5 transition-transform duration-300 group-hover:scale-[1.02] sm:p-3">
                  <p className="line-clamp-5 text-center text-[11.5px] leading-5 app-soft sm:text-[12.5px]">
                    {post.body}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {footer}
    </section>
  );
}
