import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Edit3,
  Globe,
  Clock,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { getTheme } from "@/lib/themes";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { id } = await params;
  const postId = Number(id);
  const db = getDb();
  const settings = getSettings();

  const post = db
    .prepare(
      `SELECT p.*,
        u.username as author_username,
        u.display_name as author_name,
        u.pen_name as author_pen_name,
        u.avatar_emoji as author_avatar,
        u.avatar_image as author_avatar_image,
        u.avatar_frame as author_avatar_frame,
        u.theme as author_theme,
        u.accent_color as author_accent,
        u.card_style as author_card_style,
        u.font_style as author_font,
        u.bg_pattern as author_pattern,
        u.bg_image as author_bg_image,
        u.bg_image_fit as author_bg_fit,
        u.bg_dim as author_bg_dim,
        u.bg_blur as author_bg_blur,
        u.ambient_effect as author_ambient
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.id = ?`
    )
    .get(postId);

  if (!post) notFound();

  // Strict kid isolation: authors can ONLY read their own posts
  if (user.role === "author" && Number(post.author_id) !== user.id) {
    redirect(`/blog/${user.username}`);
  }

  const tags: string[] = (() => {
    try {
      return JSON.parse(String(post.tags_json || "[]"));
    } catch {
      return [];
    }
  })();

  const theme = getTheme(String(post.author_theme || user.theme), {
    accentColor: String(post.author_accent || user.accent_color),
    cardStyle: String(post.author_card_style || user.card_style),
  });
  const canEdit = user.role === "admin" || Number(post.author_id) === user.id;

  // Series chapters (Previous / Next Chapter)
  const seriesName = post.series_name ? String(post.series_name) : null;
  let seriesChapters: { id: number; title: string }[] = [];
  let chapterIdx = -1;
  if (seriesName) {
    seriesChapters = (
      db
        .prepare(
          `SELECT id, title FROM posts
           WHERE author_id = ? AND series_name = ?
           ORDER BY created_at ASC, id ASC`
        )
        .all(Number(post.author_id), seriesName) as { id: number; title: string }[]
    ).map((r) => ({ id: Number(r.id), title: String(r.title) }));
    chapterIdx = seriesChapters.findIndex((c) => c.id === postId);
  }
  const prevChapter = chapterIdx > 0 ? seriesChapters[chapterIdx - 1] : null;
  const nextChapter =
    chapterIdx >= 0 && chapterIdx < seriesChapters.length - 1
      ? seriesChapters[chapterIdx + 1]
      : null;

  return (
    <AppShell
      user={user}
      siteName={settings.site_name || "Our Family Space"}
      overrideTheme={String(post.author_theme || user.theme)}
      overrideAccent={String(post.author_accent || user.accent_color)}
      overrideCardStyle={String(post.author_card_style || user.card_style)}
      overrideFont={String(post.author_font || user.font_style)}
      overridePattern={String(post.author_pattern || user.bg_pattern)}
      overrideBgImage={
        post.author_bg_image ? String(post.author_bg_image) : null
      }
      overrideBgFit={String(post.author_bg_fit || "cover")}
      overrideBgDim={
        post.author_bg_dim !== undefined && post.author_bg_dim !== null
          ? Number(post.author_bg_dim)
          : 35
      }
      overrideBgBlur={
        post.author_bg_blur !== undefined && post.author_bg_blur !== null
          ? Number(post.author_bg_blur)
          : 0
      }
      overrideAmbient={String(post.author_ambient || "none")}
    >
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2 mb-5">
          <Link
            href={`/blog/${post.author_username}`}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold hover:underline ${theme.textMuted}`}
          >
            <ArrowLeft className="w-4 h-4" />{" "}
            {Number(post.author_id) === user.id
              ? "Back to My Space"
              : `Back to ${String(post.author_name)}'s Space`}
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={`/blog/${post.author_username}/yearbook?postId=${postId}`}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${theme.cardBg} ${theme.cardBorder}`}
              title="Print or save this entry as PDF"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </Link>
            {canEdit && (
              <Link
                href={`/write/${postId}`}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${theme.cardBg} ${theme.cardBorder}`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </Link>
            )}
            {user.role === "admin" && (
              <Link
                href={`/admin/review/${postId}`}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Review / Redact for Public
              </Link>
            )}
          </div>
        </div>

        <article
          className={`rounded-3xl border overflow-hidden shadow-sm ${theme.cardBg} ${theme.cardBorder}`}
        >
          {post.cover_image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={String(post.cover_image)}
              alt={String(post.title)}
              className="w-full max-h-[380px] object-cover border-b border-current/10"
            />
          ) : null}

          <div className="p-6 sm:p-9">
          {seriesName && chapterIdx >= 0 && (
            <div className={`mb-3 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold ${theme.badgeBg}`}>
              <span>🗂️ {seriesName}</span>
              <span>·</span>
              <span>
                Part {chapterIdx + 1} of {seriesChapters.length}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className={`text-xs font-semibold ${theme.textMuted}`}>
              {new Date(String(post.created_at)).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>

            {post.mood ? (
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.badgeBg}`}
              >
                {String(post.mood)}
              </span>
            ) : null}

            {post.rating ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-500 border border-amber-400/30">
                {"⭐".repeat(Number(post.rating))} ({Number(post.rating)}/5)
              </span>
            ) : null}

            {user.role === "admin" && post.public_status === "pending" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-400/30">
                <Clock className="w-3 h-3" /> Queued for Public Space
              </span>
            )}
            {user.role === "admin" && post.public_status === "approved" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                <Globe className="w-3 h-3" /> Published Anonymously (
                {String(post.author_pen_name)})
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-6">
            {String(post.title)}
          </h1>

          <div
            className="blog-prose"
            dangerouslySetInnerHTML={{ __html: String(post.content_html) }}
          />

          {tags.length > 0 && (
            <div className="mt-8 pt-4 border-t border-current/10 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${theme.badgeBg}`}
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
          </div>
        </article>

        {/* Previous / Next Chapter Navigation */}
        {seriesName && (prevChapter || nextChapter) && (
          <nav className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {prevChapter ? (
              <Link
                href={`/post/${prevChapter.id}`}
                className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${theme.cardBg} ${theme.cardBorder}`}
              >
                <div className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                  ← Previous Chapter
                </div>
                <div className="font-extrabold text-sm mt-1 truncate">
                  {prevChapter.title}
                </div>
              </Link>
            ) : (
              <div />
            )}

            {nextChapter ? (
              <Link
                href={`/post/${nextChapter.id}`}
                className={`rounded-2xl border p-4 text-right transition hover:-translate-y-0.5 hover:shadow-md ${theme.cardBg} ${theme.cardBorder}`}
              >
                <div className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                  Next Chapter →
                </div>
                <div className="font-extrabold text-sm mt-1 truncate">
                  {nextChapter.title}
                </div>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        )}
      </div>
    </AppShell>
  );
}
