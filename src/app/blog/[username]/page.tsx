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
import { getActivitiesForUser } from "@/lib/activities";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import {
  getKidLaunchpadTools,
  parseLaunchpadTools,
  type LaunchpadTool,
} from "@/lib/launchpad";
import { mapKidMessageRow, mapParentNoteRow } from "@/lib/parent-notes";
import { getTheme } from "@/lib/themes";
import {
  computeBadges,
  TITLE_STYLES,
  type SidebarWidgetId,
} from "@/lib/space-widgets";
import AppShell from "@/components/AppShell";
import ActivitiesCard from "@/components/ActivitiesCard";
import WifiPassBanner from "@/components/WifiPassBanner";
import { getKidWifiStatus } from "@/lib/wifi-pass";
import UserAvatar from "@/components/UserAvatar";
import BucketListWidget from "@/components/BucketListWidget";
import CountdownWidget from "@/components/CountdownWidget";
import KidParentNoteWidget from "@/components/KidParentNoteWidget";
import LaunchpadWidget from "@/components/LaunchpadWidget";
import PinboardWidget from "@/components/PinboardWidget";
import SpaceCompanionWidget from "@/components/SpaceCompanionWidget";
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

  const theme = getTheme(owner.theme, {
    accentColor: owner.accent_color,
    cardStyle: owner.card_style,
  });
  const cur = owner.currently || {};
  const hasCurrently = cur.playing || cur.reading || cur.watching || cur.mood;
  const fav = owner.favorites || {};
  const hasFavorites = fav.game || fav.movie || fav.song || fav.food;
  const isOwner = viewer.id === owner.id;
  const isParent = viewer.role === "admin" || viewer.role === "reader";
  const activities = getActivitiesForUser(owner.username);
  const wifiPassStatus = owner.role === "author" ? getKidWifiStatus(owner.id) : null;
  const allFamilyTools = parseLaunchpadTools(settings.launchpad_tools_json);
  const kidExtraTools = getKidLaunchpadTools(owner.username);
  const activityLaunchpadTools: LaunchpadTool[] = activities.map((act) => ({
    id: `activity_${act.slug}`,
    label: act.launchpadLabel,
    url: `/api/activities/${encodeURIComponent(owner.username.toLowerCase())}/${encodeURIComponent(act.slug)}`,
    icon: act.emoji,
  }));
  const hiddenSet = new Set(owner.launchpad_hidden || []);
  const visibleFamilyTools = [
    ...activityLaunchpadTools,
    ...kidExtraTools,
    ...allFamilyTools,
  ].filter((t) => !hiddenSet.has(t.id));

  const parentNoteRows = db
    .prepare(
      `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
       FROM parent_notes n
       JOIN users u ON u.id = n.author_id
       WHERE n.author_id = ?
       ORDER BY CASE n.status WHEN 'done' THEN 1 ELSE 0 END ASC, n.created_at DESC
       LIMIT 30`
    )
    .all(owner.id);
  const parentNotes = parentNoteRows.map(mapParentNoteRow);

  const parentMessageRows = db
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
       WHERE m.recipient_id = ?
       ORDER BY CASE m.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, m.created_at DESC
       LIMIT 30`
    )
    .all(owner.id);
  const parentMessages = parentMessageRows.map(mapKidMessageRow);
  const allBadges = computeBadges(stats);
  const unlockedBadgeMap = new Map(
    allBadges.filter((b) => b.unlocked).map((b) => [b.id, b])
  );
  const featuredBadgeItems = owner.featured_badges
    .map((id) => unlockedBadgeMap.get(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));
  const titleStyleClass = TITLE_STYLES[owner.title_style]?.className || "";
  const labels = owner.widget_labels;
  const entriesHeading =
    labels.entriesHeading ||
    (isOwner ? "My Entries" : `${owner.display_name}'s Entries`);
  const hiddenWidgets = new Set<SidebarWidgetId>(owner.widget_layout.hidden);
  const sidebarOnLeft = owner.widget_layout.sidebarPosition === "left";

  function renderSidebarWidget(widgetId: SidebarWidgetId): React.ReactNode {
    if (hiddenWidgets.has(widgetId)) return null;
    switch (widgetId) {
      case "companion":
        return (
          <SpaceCompanionWidget
            key="companion"
            initialPet={owner.pet}
            isOwner={isOwner}
            theme={theme}
          />
        );
      case "launchpad":
        return (
          <LaunchpadWidget
            key="launchpad"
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
        );
      case "countdowns":
        return (
          <CountdownWidget
            key="countdowns"
            initialItems={owner.countdowns}
            isOwner={isOwner}
            theme={theme}
          />
        );
      case "pinboard":
        return (
          <PinboardWidget
            key="pinboard"
            initialItems={owner.pinboard}
            isOwner={isOwner}
            theme={theme}
          />
        );
      case "parent_notes":
        return (
          <KidParentNoteWidget
            key="parent_notes"
            initialNotes={parentNotes}
            initialParentMessages={parentMessages}
            isOwner={isOwner}
            isParent={isParent}
            ownerId={owner.id}
            ownerName={owner.display_name}
            theme={theme}
          />
        );
      case "currently":
        if (!hasCurrently) return null;
        return (
          <div
            key="currently"
            className={`rounded-2xl border p-4 space-y-2 ${theme.cardBg} ${theme.cardBorder}`}
          >
            <div
              className={`text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}
            >
              ✨ Currently
            </div>
            <div className="space-y-1.5 text-xs">
              {cur.mood && (
                <div className="flex items-center gap-2">
                  <Smile className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  <span className={theme.textMuted}>{labels.currently.mood}:</span>
                  <span className="font-bold truncate">{cur.mood}</span>
                </div>
              )}
              {cur.playing && (
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  <span className={theme.textMuted}>{labels.currently.playing}:</span>
                  <span className="font-bold truncate">{cur.playing}</span>
                </div>
              )}
              {cur.reading && (
                <div className="flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  <span className={theme.textMuted}>{labels.currently.reading}:</span>
                  <span className="font-bold truncate">{cur.reading}</span>
                </div>
              )}
              {cur.watching && (
                <div className="flex items-center gap-2">
                  <Tv className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  <span className={theme.textMuted}>{labels.currently.watching}:</span>
                  <span className="font-bold truncate">{cur.watching}</span>
                </div>
              )}
            </div>
          </div>
        );
      case "favorites":
        if (!hasFavorites) return null;
        return (
          <div
            key="favorites"
            className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}
          >
            <div
              className={`text-[11px] font-bold uppercase tracking-wider mb-2.5 ${theme.textMuted}`}
            >
              ⭐ All-Time Favorites
            </div>
            <div className="flex flex-wrap gap-1.5">
              {fav.game && (
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}
                  title={labels.favorites.game}
                >
                  <span className="opacity-70 font-semibold mr-1">
                    {labels.favorites.game}:
                  </span>
                  {fav.game}
                </span>
              )}
              {fav.movie && (
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}
                  title={labels.favorites.movie}
                >
                  <span className="opacity-70 font-semibold mr-1">
                    {labels.favorites.movie}:
                  </span>
                  {fav.movie}
                </span>
              )}
              {fav.song && (
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}
                  title={labels.favorites.song}
                >
                  <span className="opacity-70 font-semibold mr-1">
                    {labels.favorites.song}:
                  </span>
                  {fav.song}
                </span>
              )}
              {fav.food && (
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${theme.badgeBg}`}
                  title={labels.favorites.food}
                >
                  <span className="opacity-70 font-semibold mr-1">
                    {labels.favorites.food}:
                  </span>
                  {fav.food}
                </span>
              )}
            </div>
          </div>
        );
      case "bucket_list":
        if (!isOwner && owner.bucket_list.length === 0) return null;
        return (
          <BucketListWidget
            key="bucket_list"
            initialItems={owner.bucket_list}
            isOwner={isOwner}
            theme={theme}
          />
        );
      default:
        return null;
    }
  }

  return (
    <AppShell
      user={viewer}
      siteName={settings.site_name || "Our Family Space"}
      overrideTheme={owner.theme}
      overrideAccent={owner.accent_color}
      overrideCardStyle={owner.card_style}
      overrideFont={owner.font_style}
      overridePattern={owner.bg_pattern}
      overrideBgImage={owner.bg_image}
      overrideBgFit={owner.bg_image_fit}
      overrideBgDim={owner.bg_dim}
      overrideBgBlur={owner.bg_blur}
      overrideAmbient={owner.ambient_effect}
      overrideAvatarImage={owner.avatar_image}
      overrideAvatarEmoji={owner.avatar_emoji}
      overrideAvatarFrame={owner.avatar_frame}
    >
      {/* Wi-Fi Pass Banner (Very top of Space so locked state is unmistakable) */}
      {wifiPassStatus && (
        <WifiPassBanner
          status={wifiPassStatus}
          isOwner={isOwner}
          theme={theme}
        />
      )}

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
        {owner.banner_stickers.length > 0 && (
          <div
            aria-hidden="true"
            className="absolute top-3 right-4 z-10 flex items-center gap-1.5 select-none pointer-events-none"
          >
            {owner.banner_stickers.map((s, idx) => (
              <span
                key={`${s}-${idx}`}
                className="text-xl sm:text-2xl drop-shadow-md inline-block"
                style={{
                  transform: `rotate(${idx % 2 === 0 ? -8 : 8}deg)`,
                }}
              >
                {s}
              </span>
            ))}
          </div>
        )}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
          <div className="flex items-center gap-4">
            <UserAvatar
              emoji={owner.avatar_emoji}
              image={owner.avatar_image}
              frame={owner.avatar_frame}
              size="lg"
              alt={owner.display_name}
            />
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
              <h1 className={`text-3xl font-extrabold mt-1 ${titleStyleClass}`}>
                {owner.blog_title || `${owner.display_name}'s Space`}
              </h1>
              {featuredBadgeItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {featuredBadgeItems.map((b) => (
                    <span
                      key={b.id}
                      title={b.desc}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/35 border border-white/25 backdrop-blur-md text-[11px] font-extrabold shadow-sm"
                    >
                      <span>{b.emoji}</span>
                      <span>{b.title}</span>
                    </span>
                  ))}
                </div>
              )}
              {owner.motto && (
                <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold shadow-sm">
                  <span>💬</span>
                  <span>&ldquo;{owner.motto}&rdquo;</span>
                </div>
              )}
              {owner.blog_bio && (
                <p className="text-sm opacity-90 mt-1.5 max-w-xl">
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

      {/* Customizable 2-Column Laptop Homepage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column: Printable Activities, Entries, Calendar, Gallery, Badges */}
        <div
          className={`lg:col-span-8 min-w-0 ${sidebarOnLeft ? "lg:order-2" : "lg:order-1"}`}
        >
          <ActivitiesCard
            activities={activities}
            ownerUsername={owner.username}
            isParent={isParent}
            theme={theme}
          />
          <BlogBrowser
            initialPosts={posts}
            gallery={gallery}
            stats={stats}
            theme={theme}
            heading={entriesHeading}
            isOwner={isOwner}
            ownerName={owner.display_name}
          />
        </div>

        {/* Sidebar: User-ordered & toggled widgets */}
        <aside
          className={`lg:col-span-4 space-y-4 min-w-0 ${sidebarOnLeft ? "lg:order-1" : "lg:order-2"}`}
        >
          {owner.widget_layout.order.map((wId) => renderSidebarWidget(wId))}
        </aside>
      </div>
    </AppShell>
  );
}
