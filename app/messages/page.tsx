import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { MessagesClient } from "@/components/MessagesClient";
import { getProfile, getSessionUser } from "@/lib/auth";
import {
  getPerson,
  listFollowing,
  listProfiles,
  listSuggestions,
  type Person,
} from "@/lib/people";
import { checkMessaging } from "@/lib/safety";
import { ensureSettings, redactPersonFor } from "@/lib/settings";
import {
  isConversationMuted,
  listConversations,
  listThread,
  markThreadRead,
} from "@/lib/social";

export const metadata: Metadata = {
  title: "Messages — Scout",
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  viewportFit: "cover",
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = getProfile(user.id);
  if (!profile) redirect("/onboarding");

  const viewer = getPerson(user.id);
  if (!viewer) redirect("/onboarding");

  ensureSettings(user.id);

  const { with: withParam } = await searchParams;
  const otherRaw = withParam ? getPerson(withParam) : null;

  /*
   * The same gate the API uses. A thread the rules forbid is not rendered at
   * all, so there is no message history to read through and no composer to
   * try.
   */
  const decision = otherRaw ? checkMessaging(user.id, otherRaw.id) : null;
  const allowed = Boolean(otherRaw && decision?.allowed);

  if (allowed && otherRaw) {
    markThreadRead(user.id, otherRaw.id);
  }

  const messages = allowed && otherRaw ? listThread(user.id, otherRaw.id) : [];
  const conversations = listConversations(user.id);
  const other = otherRaw ? redactPersonFor(user.id, otherRaw) : null;
  const muted =
    allowed && otherRaw ? isConversationMuted(user.id, otherRaw.id) : false;

  // With no conversations, suggest up to five people (adults only, with
  // role and school or club).
  const suggested =
    conversations.length === 0 ? listSuggestions(user.id, 5) : [];

  // People the viewer may actually start a conversation with, for the new
  // message picker. Every candidate passes the server messaging rules.
  const seen = new Set<string>([user.id]);
  const contacts: Person[] = [];
  const pool = [
    ...listFollowing(user.id, 40),
    ...listProfiles(user.id, { adultsOnly: true }, 80),
  ];

  for (const person of pool) {
    if (seen.has(person.id)) continue;
    seen.add(person.id);
    if (checkMessaging(user.id, person.id).allowed) {
      contacts.push(redactPersonFor(user.id, person));
    }
    if (contacts.length >= 30) break;
  }

  return (
    <AppShell viewer={viewer} active="messages" full>
      <MessagesClient
        conversations={conversations}
        other={other}
        messages={messages}
        canSend={allowed}
        blockedReason={decision?.reason}
        muted={muted}
        suggested={suggested}
        contacts={contacts}
      />
    </AppShell>
  );
}
