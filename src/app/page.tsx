import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { mapKidMessageRow, mapParentNoteRow } from "@/lib/parent-notes";
import { getTheme } from "@/lib/themes";
import { getArchivedActivities } from "@/lib/activities";
import ActivitiesCard from "@/components/ActivitiesCard";
import AppShell from "@/components/AppShell";
import LoginView from "@/components/LoginView";
import ParentNotesInbox from "@/components/ParentNotesInbox";
import PostCard, { type PostSummary } from "@/components/PostCard";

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
       LIMIT 50`
    )
    .all();

  const posts: PostSummary[] = postRows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    excerpt: String(r.excerpt || ""),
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

      <section className="mb-8">
        <h2 className="text-sm font-bold uppercase tracking-wider opacity-70 mb-3">
          Kids&apos; Spaces
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {kids.map((m) => {
            const mTheme = getTheme(m.theme, {
              accentColor: m.accent_color,
              cardStyle: m.card_style,
            });
            return (
              <Link
                key={m.id}
                href={`/blog/${m.username}`}
                className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${theme.cardBg} ${theme.cardBorder}`}
              >
                <div
                  className={`h-2.5 rounded-full bg-gradient-to-r ${mTheme.bannerGradient} mb-3`}
                />
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl">{m.avatar_emoji}</span>
                  <div className="min-w-0">
                    <div className="font-extrabold text-base truncate">
                      {m.display_name}
                    </div>
                    <div className={`text-xs truncate ${theme.textMuted}`}>
                      {m.blog_title || `${m.display_name}'s Space`}
                    </div>
                  </div>
                </div>
                {m.currently?.mood && (
                  <div className={`mt-2.5 text-xs truncate ${theme.textMuted}`}>
                    {m.currently.mood}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      <ActivitiesCard
        activities={getArchivedActivities()}
        isParent
        theme={theme}
        heading="Past Activities"
        showOwner
      />

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider opacity-70">
            Latest Entries
          </h2>
          <span className={`text-xs ${theme.textMuted}`}>
            {posts.length} {posts.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {posts.length === 0 ? (
          <div
            className={`rounded-2xl border p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}
          >
            <p className="text-lg font-bold">No entries yet!</p>
            <p className={`text-sm mt-1 ${theme.textMuted}`}>
              Entries written by your authors will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} theme={theme} showAuthor />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
