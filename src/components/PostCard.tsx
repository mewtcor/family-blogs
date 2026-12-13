"use client";

import React from "react";
import Link from "next/link";
import { Globe, Clock, Pin } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";

export interface PostSummary {
  id: number;
  title: string;
  excerpt: string;
  cover_image?: string | null;
  pinned?: boolean;
  series_name?: string | null;
  author_username: string;
  author_name: string;
  author_avatar: string;
  visibility: string;
  public_status: string;
  mood?: string | null;
  rating?: number | null;
  tags?: string[];
  created_at: string;
}

export default function PostCard({
  post,
  theme,
  showAuthor = false,
  layout = "list",
  canPin = false,
  onTogglePin,
  onTagClick,
  onSeriesClick,
}: {
  post: PostSummary;
  theme: ThemeConfig;
  showAuthor?: boolean;
  layout?: "grid" | "list";
  canPin?: boolean;
  onTogglePin?: (postId: number, nextPinned: boolean) => void;
  onTagClick?: (tag: string) => void;
  onSeriesClick?: (series: string) => void;
}) {
  const dateStr = new Date(post.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const isGrid = layout === "grid";

  return (
    <article
      className={`rounded-2xl border overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg flex ${
        isGrid ? "flex-col" : "flex-col sm:flex-row"
      } ${theme.cardBg} ${theme.cardBorder} ${
        post.pinned ? "ring-2 ring-amber-400/50" : ""
      }`}
    >
      {post.cover_image && (
        <Link
          href={`/post/${post.id}`}
          className={
            isGrid
              ? "block w-full h-44 overflow-hidden bg-black/10 shrink-0"
              : "block w-full sm:w-52 h-44 sm:h-auto overflow-hidden bg-black/10 shrink-0"
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover transition duration-300 hover:scale-105"
          />
        </Link>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold">
              {showAuthor && (
                <Link
                  href={`/blog/${post.author_username}`}
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <span className="text-lg">{post.author_avatar}</span>
                  <span>{post.author_name}</span>
                  <span className={`text-xs font-normal ${theme.textMuted}`}>·</span>
                </Link>
              )}
              <span className={`text-xs font-semibold ${theme.textMuted}`}>
                {dateStr}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {post.pinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-500 border border-amber-400/40">
                  <Pin className="w-3 h-3 fill-current" /> Pinned
                </span>
              )}
              {post.series_name &&
                (onSeriesClick ? (
                  <button
                    type="button"
                    onClick={() => onSeriesClick(post.series_name!)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-400/30 hover:bg-indigo-500/25 transition"
                  >
                    🗂️ {post.series_name}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-400/30">
                    🗂️ {post.series_name}
                  </span>
                ))}
              {post.mood && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${theme.badgeBg}`}
                >
                  {post.mood}
                </span>
              )}
              {post.rating ? (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-500 border border-amber-400/30">
                  {"⭐".repeat(post.rating)}
                </span>
              ) : null}
              {showAuthor && post.public_status === "pending" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-400/30">
                  <Clock className="w-3 h-3" /> Queued
                </span>
              )}
              {showAuthor && post.public_status === "approved" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                  <Globe className="w-3 h-3" /> Public
                </span>
              )}
              {canPin && onTogglePin && (
                <button
                  type="button"
                  onClick={() => onTogglePin(post.id, !post.pinned)}
                  title={post.pinned ? "Unpin entry" : "Pin to top of space"}
                  className={`p-1 rounded-lg transition ${
                    post.pinned
                      ? "text-amber-500 bg-amber-500/15 hover:bg-amber-500/25"
                      : theme.isDark
                        ? "text-slate-400 hover:bg-white/10 hover:text-amber-400"
                        : "text-slate-400 hover:bg-black/5 hover:text-amber-600"
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <Link href={`/post/${post.id}`} className="block group">
            <h2 className="text-xl font-extrabold tracking-tight group-hover:underline line-clamp-2">
              {post.title}
            </h2>
            {post.excerpt && (
              <p
                className={`mt-1.5 text-sm leading-relaxed ${
                  isGrid ? "line-clamp-3" : "line-clamp-2"
                } ${theme.textMuted}`}
              >
                {post.excerpt}
                {post.excerpt.length >= 195 ? "…" : ""}
              </p>
            )}
          </Link>
        </div>

        {(post.tags || []).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {(post.tags || []).map((t) =>
              onTagClick ? (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTagClick(t)}
                  className={`text-xs px-2 py-0.5 rounded-lg transition hover:ring-1 hover:ring-indigo-400 ${
                    theme.isDark
                      ? "bg-white/5 text-slate-300 hover:bg-white/10"
                      : "bg-black/5 text-slate-600 hover:bg-black/10"
                  }`}
                >
                  #{t}
                </button>
              ) : (
                <span
                  key={t}
                  className={`text-xs px-2 py-0.5 rounded-lg ${
                    theme.isDark
                      ? "bg-white/5 text-slate-300"
                      : "bg-black/5 text-slate-600"
                  }`}
                >
                  #{t}
                </span>
              )
            )}
          </div>
        )}
      </div>
    </article>
  );
}
