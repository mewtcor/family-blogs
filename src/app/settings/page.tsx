import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import type { WritingStats } from "@/lib/space-widgets";
import ProfileCustomizer from "@/components/ProfileCustomizer";

export const dynamic = "force-dynamic";

function countWords(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.split(" ").length : 0;
}

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  const db = getDb();
  const settings = getSettings();

  const postRows = db
    .prepare("SELECT content_html, template_type FROM posts WHERE author_id = ?")
    .all(user.id);
  const mediaRows = db
    .prepare("SELECT kind FROM media WHERE uploader_id = ?")
    .all(user.id);

  const stats: WritingStats = {
    totalWords: postRows.reduce(
      (sum, r) => sum + countWords(String(r.content_html || "")),
      0
    ),
    entryCount: postRows.length,
    reviewCount: postRows.filter((r) => r.template_type === "review").length,
    top5Count: postRows.filter((r) => r.template_type === "top5").length,
    doodleCount: mediaRows.filter((m) => m.kind === "doodle").length,
    photoCount: mediaRows.filter((m) => m.kind === "image").length,
    videoCount: mediaRows.filter((m) => m.kind === "video").length,
  };

  return (
    <ProfileCustomizer
      user={user}
      siteName={settings.site_name || "Our Family Space"}
      stats={stats}
    />
  );
}
