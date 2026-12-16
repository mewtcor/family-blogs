import React from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { getTheme } from "@/lib/themes";
import AppShell from "@/components/AppShell";
import PostComposer from "@/components/PostComposer";
import {
  getKidWifiStatus,
  getLocalDateString,
  getTollgateConnection,
} from "@/lib/wifi-pass";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { id } = await params;
  const db = getDb();
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(Number(id));
  if (!post) notFound();

  if (user.role !== "admin" && Number(post.author_id) !== user.id) {
    redirect("/");
  }

  const settings = getSettings();
  const theme = getTheme(user.theme, {
    accentColor: user.accent_color,
    cardStyle: user.card_style,
  });

  const tags: string[] = (() => {
    try {
      return JSON.parse(String(post.tags_json || "[]"));
    } catch {
      return [];
    }
  })();

  const existingSeries = (
    db
      .prepare(
        "SELECT DISTINCT series_name FROM posts WHERE author_id = ? AND series_name IS NOT NULL AND series_name != '' ORDER BY series_name ASC"
      )
      .all(Number(post.author_id)) as { series_name: string }[]
  ).map((r) => r.series_name);

  let wifiGoal = undefined;
  if (user.role === "author" && Number(post.author_id) === user.id) {
    const { timezone } = getTollgateConnection();
    const today = getLocalDateString(timezone);
    const createdDate = getLocalDateString(timezone, new Date(String(post.created_at)));
    if (createdDate === today) {
      const wifiStatus = getKidWifiStatus(user.id);
      wifiGoal = {
        enabled: wifiStatus.enabled,
        min_words: wifiStatus.min_words,
        require_approval: wifiStatus.require_approval,
        already_unlocked:
          wifiStatus.status === "unlocked" || wifiStatus.status === "free",
      };
    }
  }

  return (
    <AppShell user={user} siteName={settings.site_name || "Our Family Space"}>
      <div className="mb-6 max-w-4xl mx-auto">
        <h1 className="text-3xl font-extrabold">Edit Post ✏️</h1>
      </div>
      <PostComposer
        theme={theme}
        penName={user.pen_name}
        existingSeries={existingSeries}
        wifiGoal={wifiGoal}
        existing={{
          id: Number(post.id),
          title: String(post.title),
          content_html: String(post.content_html),
          cover_image: post.cover_image ? String(post.cover_image) : null,
          pinned: Boolean(post.pinned),
          series_name: post.series_name ? String(post.series_name) : null,
          template_type: String(post.template_type || "free"),
          mood: post.mood ? String(post.mood) : null,
          rating: post.rating ? Number(post.rating) : null,
          tags,
          visibility: String(post.visibility),
          public_status: String(post.public_status),
        }}
      />
    </AppShell>
  );
}
