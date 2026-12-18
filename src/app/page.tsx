import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { mapKidMessageRow, mapParentNoteRow } from "@/lib/parent-notes";
import { getTheme } from "@/lib/themes";
import { getAllActivities } from "@/lib/activities";
import AppShell from "@/components/AppShell";
import LoginView from "@/components/LoginView";
import ParentNotesInbox from "@/components/ParentNotesInbox";
import ParentOverviewWorkspace, {
  type KidSpaceSummary,
} from "@/components/ParentOverviewWorkspace";
import { type PostSummary } from "@/components/PostCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const settings = getSettings();
  const siteName = settings.site_name || "Our Family Space";
  const siteTagline =
    settings.site_tagline || "Stories, sketches, reviews & memories";

  if (!user) {
    return <LoginView siteName={siteName} siteTagline={siteTagline} />;
  }

  // Kids go straight to their own private blog space — never see other kids' blogs
  if (user.role === "author") {
    redirect(`/blog/${user.username}`);
  }

  // Parent overview (Dad & Mom): silent read-only oversight of all kids' blogs & entries
  const db = getDb();
  const kids = db
    .prepare("SELECT * FROM users WHERE role = 'author' ORDER BY id ASC")
    .all()
    .map(mapUserRow);

  const postRows = db
    .prepare(
      `SELECT p.*,
        u.username as author_username,
        u.display_name as author_name,
        u.avatar_emoji as author_avatar
       FROM posts p
       JOIN users u ON u.id = p.author_id
       ORDER BY p.created_at DESC
       LIMIT 500`
    )
    .all();

  const posts: PostSummary[] = postRows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    excerpt: String(r.excerpt || ""),
    cover_image: r.cover_image ? String(r.cover_image) : null,
    pinned: Boolean(r.pinned),
    series_name: r.series_name ? String(r.series_name) : null,
    author_username: String(r.author_username),
    author_name: String(r.author_name),
    author_avatar: String(r.author_avatar || "✨"),
    visibility: String(r.visibility),
    public_status: String(r.public_status),
    mood: r.mood ? String(r.mood) : null,
    rating: r.rating ? Number(r.rating) : null,
    tags: (() => {
      try {
        return JSON.parse(String(r.tags_json || "[]"));
      } catch {
        return [];
      }
    })(),
    created_at: String(r.created_at),
  }));

  const theme = getTheme(user.theme, {
    accentColor: user.accent_color,
    cardStyle: user.card_style,
  });

  const noteRows = db
    .prepare(
      `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
       FROM parent_notes n
       JOIN users u ON u.id = n.author_id
       ORDER BY CASE n.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, n.created_at DESC
       LIMIT 60`
    )
    .all();
  const parentNotes = noteRows.map(mapParentNoteRow);

  const kidMessageRows = db
    .prepare(
      `SELECT m.*,
        s.display_name as sender_name,
        s.avatar_emoji as sender_avatar,
        r.display_name as recipient_name,
        r.username as recipient_username,
        r.avatar_emoji as recipient_avatar
       FROM kid_messages m
       JOIN users s ON s.id = m.sender_id
       JOIN users r ON r.id = m.recipient_id
       ORDER BY CASE m.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, m.created_at DESC
       LIMIT 60`
    )
    .all();
  const kidMessages = kidMessageRows.map(mapKidMessageRow);
  const kidOptions = kids.map((k) => ({
    id: k.id,
    display_name: k.display_name,
    username: k.username,
    avatar_emoji: k.avatar_emoji,
  }));

  const kidStatsMap = new Map<
    string,
    { postCount: number; lastPostAt: string | null }
  >();
  for (const p of posts) {
    const key = p.author_username.toLowerCase();
    const cur = kidStatsMap.get(key);
    if (!cur) {
      kidStatsMap.set(key, { postCount: 1, lastPostAt: p.created_at });
    } else {
      cur.postCount += 1;
    }
  }

  const kidSummaries: KidSpaceSummary[] = kids.map((m) => {
    const mTheme = getTheme(m.theme, {
      accentColor: m.accent_color,
      cardStyle: m.card_style,
    });
    const stats = kidStatsMap.get(m.username.toLowerCase());
    return {
      id: m.id,
      username: m.username,
      display_name: m.display_name,
      avatar_emoji: m.avatar_emoji,
      blog_title: m.blog_title,
      mood: m.currently?.mood || null,
      bannerGradient: mTheme.bannerGradient,
      postCount: stats?.postCount || 0,
      lastPostAt: stats?.lastPostAt || null,
    };
  });

  const allActivities = getAllActivities();

  return (
    <AppShell user={user} siteName={siteName}>
      <section
        className={`rounded-3xl bg-gradient-to-r ${theme.bannerGradient} p-6 sm:p-8 text-white shadow-lg mb-7`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-85">
              Parent View · Private Oversight
            </p>
            <h1 className="text-3xl font-extrabold mt-1">
              Welcome, {user.display_name} {user.avatar_emoji}
            </h1>
            <p className="text-sm opacity-90 mt-1">
              Quietly browse the kids&apos; entries. Each kid only sees their own private space.
            </p>
          </div>

          {user.role === "admin" && (
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-2xl bg-white text-slate-900 font-bold text-sm shadow hover:scale-105 transition inline-flex items-center gap-2 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" /> Open Parent Hub
            </Link>
          )}
        </div>
      </section>

      <ParentNotesInbox
        initialNotes={parentNotes}
        initialKidMessages={kidMessages}
        kids={kidOptions}
        theme={theme}
        canDelete={user.role === "admin"}
      />

      <ParentOverviewWorkspace
        kids={kidSummaries}
        posts={posts}
        activities={allActivities}
        theme={theme}
      />
    </AppShell>
  );
}
