import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import type { Event } from "@/data/mock";
import { eventDate } from "@/lib/format";
import { Badge } from "./badge";
import { Progress } from "./progress";

export function EventCard({ event }: { event: Event }) {
  const { month, day } = eventDate(event.date);
  const remaining = Math.max(0, event.spots - event.registered);

  return (
    <article className="flex flex-col rounded-product border border-line bg-panel p-4 transition-colors duration-150 hover:border-line-strong">
      <div className="flex items-start gap-3.5">
        <div className="grid w-12 shrink-0 place-items-center rounded-tile border border-line bg-canvas py-1.5">
          <span className="font-data text-[9px] uppercase tracking-[0.1em] text-muted">
            {month}
          </span>
          <span className="font-data text-[18px] leading-none text-fg">{day}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{event.kind}</Badge>
            {event.virtual ? <Badge variant="outline">Online</Badge> : null}
          </div>
          <h3 className="mt-1.5 text-[13.5px] font-medium leading-5 text-fg">
            <Link href={`/app/events/${event.id}`} className="underline-offset-4 hover:underline">
              {event.title}
            </Link>
          </h3>
          <p className="mt-1 font-data text-[10px] uppercase tracking-[0.06em] text-muted">
            {event.host}
          </p>
        </div>
        <Link
          href={`/app/events/${event.id}`}
          aria-label={`Open ${event.title}`}
          className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-fg"
        >
          <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          {event.time}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          {event.location}
        </span>
      </div>

      <div className="mt-3.5 border-t border-line pt-3">
        <Progress
          value={Math.round((event.registered / event.spots) * 100)}
          label={`${event.registered} of ${event.spots} registered`}
          showValue={false}
        />
        <p className="mt-1.5 font-data text-[9.5px] uppercase tracking-[0.08em] text-muted">
          {remaining} spots left · {event.price}
        </p>
      </div>
    </article>
  );
}
