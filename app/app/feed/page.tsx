import type { Metadata } from "next";
import { FeedScreen } from "@/components/product/feed-screen";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Home — ${site.name}`,
  description: "Your feed, your sport, and the people in your network.",
};

export default function FeedPage() {
  return <FeedScreen />;
}
