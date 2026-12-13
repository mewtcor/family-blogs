import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  PenSquare,
  Sparkles,
  Gamepad2,
  BookOpen,
  Tv,
  Smile,
  Printer,
} from "lucide-react";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { parseLaunchpadTools } from "@/lib/launchpad";
import { getTheme } from "@/lib/themes";
import AppShell from "@/components/AppShell";
import BucketListWidget from "@/components/BucketListWidget";
import LaunchpadWidget from "@/components/LaunchpadWidget";
import BlogBrowser, {
  type GalleryItem,
  type WritingStats,
} from "@/components/BlogBrowser";
import type { PostSummary } from "@/components/PostCard";

export const dynamic = "force-dynamic";

function extractFirstImage(html: string): string | null {
  const match = /<img[^>]+src="(\/api\/media\/[^"]+)"/i.exec(html);
  return match ? match[1] : null;
}

function countWords(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.split(" ").length : 0;
}

export default async function UserBlogPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const viewer = await getCurrentUser();
  if (!viewer) redirect("/");

  const { username } = await params;
  const db = getDb();
  const settings = getSettings();
  const ownerRow = db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username);

  if (!ownerRow) notFound();
  const owner = mapUserRow(ownerRow);

  // Strict kid isolation: authors can ONLY ever view their own blog
  if (viewer.role === "author" && viewer.id !== owner.id) {
    redirect(`/blog/${viewer.username}`);
  }

  const postRows = db
    .prepare(
      `SELECT p.*,
        u.username as author_username,
        u.display_name as author_name,
        u.avatar_emoji as author_avatar
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.author_id = ?
       ORDER BY p.pinned DESC, p.created_at DESC`
    )
    .all(owner.id);

  const posts: PostSummary[] = postRows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    excerpt: String(r.excerpt || ""),
    cover_image: r.cover_image
      ? String(r.cover_image)
      : extractFirstImage(String(r.content_html || "")),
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

  const mediaRows = db
    .prepare(
      `SELECT id, filename, kind, poster_filename, created_at
       FROM media
       WHERE uploader_id = ?
       ORDER BY created_at DESC`
    )
    .all(owner.id);

  const gallery: GalleryItem[] = mediaRows.map((m) => ({
    id: Number(m.id),
    url: `/api/media/uploads/${String(m.filename)}`,
    posterUrl: m.poster_filename
      ? `/api/media/uploads/${String(m.poster_filename)}`
      : null,
    kind: (m.kind === "video" || m.kind === "doodle" ? m.kind : "image") as GalleryItem["kind"],
    created_at: String(m.created_at),
  }));

  const stats: WritingStats = {
    totalWords: postRows.reduce(
      (sum, r) => sum + countWords(String(r.content_html || "")),
      0
    ),
    entryCount: postRows.length,
    reviewCount: postRows.filter((r) => r.template_type === "review").length,
    top5Count: postRows.filter((r) => r.template_type === "top5").length,
    doodleCount: gallery.filter((g) => g.kind === "doodle").length,
    photoCount: gallery.filter((g) => g.kind === "image").length,
    videoCount: gallery.filter((g) => g.kind === "video").length,
  };

  const theme = getTheme(owner.theme);
  const cur = owner.currently || {};
  const hasCurrently = cur.playing || cur.reading || cur.watching || cur.mood;
  const fav = owner.favorites || {};
  const hasFavorites = fav.game || fav.movie || fav.song || fav.food;
  const isOwner = viewer.id === owner.id;
  const allFamilyTools = parseLaunchpadTools(settings.launchpad_tools_json);
  const hiddenSet = new Set(owner.launchpad_hidden || []);
  const visibleFamilyTools = allFamilyTools.filter((t) => !hiddenSet.has(t.id));

  return (
    <AppShell
      user={viewer}
      siteName={settings.site_name || "Our Family Space"}
      overrideTheme={owner.theme}
      overrideFont={owner.font_style}
      overridePattern={owner.bg_pattern}
    >
      {/* Personal Banner (Custom Image or Theme Gradient) */}
      <section
        className={`relative rounded-3xl overflow-hidden p-7 sm:p-9 text-white shadow-xl mb-6 ${
          owner.banner_image ? "min-h-[200px] flex items-end" : `bg-gradient-to-r ${theme.bannerGradient}`
        }`}
        style={
          owner.banner_image
            ? {
                backgroundImage: `url(${owner.banner_image})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        {owner.banner_image && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
        )}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-4xl sm:text-5xl shadow-inner shrink-0">
              {owner.avatar_emoji}
            </div>
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-black/30 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                <span>
                  {theme.emoji} {theme.name}
                </span>
                {viewer.role === "admin" && (
                  <>
                    <span>·</span>
                    <span>Pen Name: {owner.pen_name}</span>
                  </>
                )}
              </div>
              <h1 className="text-3xl font-extrabold mt-1">
                {owner.blog_title || `${owner.display_name}'s Blog`}
              </h1>
              {owner.blog_bio && (
                <p className="text-sm opacity-90 mt-1 max-w-xl">
                  {owner.blog_bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {isOwner && viewer.role !== "reader" && (
              <Link
                href="/write"
                className="px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-sm shadow hover:scale-105 transition inline-flex items-center gap-1.5"
              >
                <PenSquare className="w-4 h-4" /> New Post
              </Link>
            )}
            {isOwner && (
              <Link
                href="/settings"
                className="px-4 py-2 rounded-xl bg-black/30 hover:bg-black/45 text-white font-semibold text-sm backdrop-blur-sm inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" /> Customize
              </Link>
            )}
            {posts.length > 0 && (
              <Link
                href={`/blog/${owner.username}/yearbook`}
                className="px-3.5 py-2 rounded-xl bg-black/30 hover:bg-black/45 text-white font-semibold text-sm backdrop-blur-sm inline-flex items-center gap-1.5"
                title="Open printable Yearbook PDF view"
              >
                <Printer className="w-4 h-4" /> Yearbook PDF
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Personal Launchpad + Continue Listening + Soundtrack */}
      <LaunchpadWidget
        ownerUsername={owner.username}
        ownerName={owner.display_name}
        familyTools={visibleFamilyTools}
        initialCustomShortcuts={owner.launchpad_custom}
        allowCustomShortcuts={owner.allow_custom_shortcuts}
        hasAbsToken={owner.has_abs_token}
        spotifyEmbedUrl={owner.spotify_embed_url}
        isOwner={isOwner}
        theme={theme}
      />

      {/* Currently... Widget */}
      {hasCurrently && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
          {cur.mood && (
            <div
              className={`rounded-2xl border p-3.5 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div
                className={`text-[11px] font-bold uppercase flex items-center gap-1 ${theme.textMuted}`}
              >
                <Smile className="w-3.5 h-3.5" /> Mood
              </div>
              <div className="font-bold text-sm mt-1">{cur.mood}</div>
            </div>
          )}
          {cur.playing && (
            <div
              className={`rounded-2xl border p-3.5 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div
                className={`text-[11px] font-bold uppercase flex items-center gap-1 ${theme.textMuted}`}
              >
                <Gamepad2 className="w-3.5 h-3.5" /> Playing
              </div>
              <div className="font-bold text-sm mt-1">{cur.playing}</div>
            </div>
          )}
          {cur.reading && (
            <div
              className={`rounded-2xl border p-3.5 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div
                className={`text-[11px] font-bold uppercase flex items-center gap-1 ${theme.textMuted}`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Reading
              </div>
              <div className="font-bold text-sm mt-1">{cur.reading}</div>
            </div>
          )}
          {cur.watching && (
            <div
              className={`rounded-2xl border p-3.5 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div
                className={`text-[11px] font-bold uppercase flex items-center gap-1 ${theme.textMuted}`}
              >
                <Tv className="w-3.5 h-3.5" /> Watching
              </div>
              <div className="font-bold text-sm mt-1">{cur.watching}</div>
            </div>
          )}
        </section>
      )}

      {/* All-Time Favorites + Bucket List */}
      {(hasFavorites || isOwner || owner.bucket_list.length > 0) && (
        <section className="space-y-4 mb-7">
          {hasFavorites && (
            <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`text-[11px] font-bold uppercase tracking-wider mb-2.5 ${theme.textMuted}`}>
                ⭐ All-Time Favorites
              </div>
              <div className="flex flex-wrap gap-2">
                {fav.game && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}>
                    🎮 {fav.game}
                  </span>
                )}
                {fav.movie && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}>
                    🎬 {fav.movie}
                  </span>
                )}
                {fav.song && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}>
                    🎵 {fav.song}
                  </span>
                )}
                {fav.food && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}>
                    🍕 {fav.food}
                  </span>
                )}
              </div>
            </div>
          )}

          <BucketListWidget
            initialItems={owner.bucket_list}
            isOwner={isOwner}
            theme={theme}
          />
        </section>
      )}

      {/* Searchable, Filterable Grid/List Blog Browser + Gallery + Badges */}
      <BlogBrowser
        initialPosts={posts}
        gallery={gallery}
        stats={stats}
        theme={theme}
        heading={isOwner ? "My Entries" : `${owner.display_name}'s Entries`}
        isOwner={isOwner}
        ownerName={owner.display_name}
      />
    </AppShell>
  );
}
