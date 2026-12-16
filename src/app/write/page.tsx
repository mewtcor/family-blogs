import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { getTheme } from "@/lib/themes";
import AppShell from "@/components/AppShell";
import PostComposer from "@/components/PostComposer";
import { getKidWifiStatus } from "@/lib/wifi-pass";

export const dynamic = "force-dynamic";

export default async function WritePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role === "reader") redirect("/");

  const settings = getSettings();
  const theme = getTheme(user.theme, {
    accentColor: user.accent_color,
    cardStyle: user.card_style,
  });
  const db = getDb();
  const existingSeries = (
    db
      .prepare(
        "SELECT DISTINCT series_name FROM posts WHERE author_id = ? AND series_name IS NOT NULL AND series_name != '' ORDER BY series_name ASC"
      )
      .all(user.id) as { series_name: string }[]
  ).map((r) => r.series_name);

  const wifiStatus = user.role === "author" ? getKidWifiStatus(user.id) : null;
  const wifiGoal = wifiStatus
    ? {
        enabled: wifiStatus.enabled,
        min_words: wifiStatus.min_words,
        require_approval: wifiStatus.require_approval,
        already_unlocked:
          wifiStatus.status === "unlocked" || wifiStatus.status === "free",
      }
    : undefined;

  return (
    <AppShell user={user} siteName={settings.site_name || "Our Family Space"}>
      <div className="mb-6 max-w-4xl mx-auto">
        <h1 className="text-3xl font-extrabold">Create a New Post ✍️</h1>
        <p className={`text-sm mt-1 ${theme.textMuted}`}>
          Write a story, drop in photos or videos, or draw something on the Doodle Studio.
        </p>
      </div>
      <PostComposer
        theme={theme}
        penName={user.pen_name}
        existingSeries={existingSeries}
        wifiGoal={wifiGoal}
      />
    </AppShell>
  );
}
