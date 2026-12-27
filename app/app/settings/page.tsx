import type { Metadata } from "next";
import { SettingsScreen } from "@/components/product/settings-screen";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Settings — ${site.name}`,
  description: "Account, privacy, notification, and role preview settings.",
};

export default function SettingsPage() {
  return <SettingsScreen />;
}
