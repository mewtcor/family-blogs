"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutGrid,
  List,
  X,
  BookOpen,
  Images,
  Trophy,
  Shuffle,
  Lock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import { computeBadges, type WritingStats } from "@/lib/space-widgets";
import PostCard, { type PostSummary } from "./PostCard";

export type { WritingStats };

export interface GalleryItem {
  id: number;
  url: string;
  posterUrl: string | null;
  kind: "image" | "video" | "doodle";
  created_at: string;
}

function moodEmojiOnly(mood?: string | null): string {
  if (!mood) return "✍️";
  return mood.split(" ")[0] || "✍️";
}

function moodCellColor(mood?: string | null, isDark = false): string {
  if (!mood) {
    return isDark
      ? "bg-indigo-500/25 border-indigo-400/40 text-indigo-200"
      : "bg-indigo-100 border-indigo-300 text-indigo-900";
  }
  if (mood.includes("Happy") || mood.includes("Excited")) {
    return isDark
      ? "bg-amber-400/25 border-amber-400/45 text-amber-200"
      : "bg-amber-100 border-amber-300 text-amber-900";
  }
  if (mood.includes("Gaming") || mood.includes("Chill")) {
    return isDark
      ? "bg-emerald-500/25 border-emerald-400/45 text-emerald-200"
      : "bg-emerald-100 border-emerald-300 text-emerald-900";
  }
  if (mood.includes("Creative") || mood.includes("Mind Blown")) {
    return isDark
      ? "bg-pink-500/25 border-pink-400/45 text-pink-200"
      : "bg-pink-100 border-pink-300 text-pink-900";
  }
  return isDark
    ? "bg-sky-500/25 border-sky-400/45 text-sky-200"
    : "bg-sky-100 border-sky-300 text-sky-900";
}

function dateKeyLocal(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function BlogBrowser({
  initialPosts,
  gallery,
  stats,
  theme,
  heading,
  isOwner,
  ownerName,
}: {
  initialPosts: PostSummary[];
  gallery: GalleryItem[];
  stats: WritingStats;
  theme: ThemeConfig;
  heading: string;
  isOwner: boolean;
  ownerName: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    "entries" | "calendar" | "gallery" | "badges"
  >("entries");
  const [posts, setPosts] = useState<PostSummary[]>(initialPosts);
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<string>("");
  const [selectedSeries, setSelectedSeries] = useState<string>("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const entriesTopRef = useRef<HTMLDivElement | null>(null);
  const ENTRIES_PER_PAGE = 6;

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth()); // 0..11
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  // Gallery state
  const [mediaFilter, setMediaFilter] = useState<
    "all" | "image" | "doodle" | "video"
  >("all");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      for (const t of p.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag);
  }, [posts]);

  const allMoods = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.mood) set.add(p.mood);
    }
    return Array.from(set);
  }, [posts]);

  const allSeries = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.series_name) set.add(p.series_name);
    }
    return Array.from(set).sort();
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (selectedTag && !(p.tags || []).includes(selectedTag)) return false;
        if (selectedMood && p.mood !== selectedMood) return false;
        if (selectedSeries && p.series_name !== selectedSeries) return false;
        if (q) {
          const hay = `${p.title} ${p.excerpt} ${p.series_name || ""} ${(p.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // When viewing a specific series, sort chronologically like chapters!
        if (selectedSeries) {
          return a.created_at.localeCompare(b.created_at);
        }
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return b.created_at.localeCompare(a.created_at);
      });
  }, [posts, query, selectedTag, selectedMood, selectedSeries]);

  useEffect(() => {
    setPage(1);
  }, [query, selectedTag, selectedMood, selectedSeries]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ENTRIES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * ENTRIES_PER_PAGE;
  const paginated = filtered.slice(pageStart, pageStart + ENTRIES_PER_PAGE);

  function goToPage(next: number) {
    const clamped = Math.max(1, Math.min(totalPages, next));
    setPage(clamped);
    entriesTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Calendar entries map by YYYY-MM-DD
  const postsByDay = useMemo(() => {
    const map = new Map<string, PostSummary[]>();
    for (const p of posts) {
      const k = dateKeyLocal(p.created_at);
      const arr = map.get(k) || [];
      arr.push(p);
      map.set(k, arr);
    }
    return map;
  }, [posts]);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: (null | { day: number; key: string; entries: PostSummary[] })[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, key, entries: postsByDay.get(key) || [] });
    }
    return cells;
  }, [calYear, calMonth, postsByDay]);

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const monthMoodCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cell of calendarDays) {
      if (!cell) continue;
      for (const e of cell.entries) {
        if (e.mood) counts.set(e.mood, (counts.get(e.mood) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [calendarDays]);

  const filteredGallery = useMemo(() => {
    if (mediaFilter === "all") return gallery;
    return gallery.filter((g) => g.kind === mediaFilter);
  }, [gallery, mediaFilter]);

  const badges = useMemo(() => computeBadges(stats), [stats]);

  const unlockedCount = badges.filter((b) => b.current >= b.goal).length;

  async function handleTogglePin(postId: number, nextPinned: boolean) {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, pinned: nextPinned } : p))
    );
    const res = await fetch(`/api/posts/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: nextPinned }),
    });
    if (!res.ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, pinned: !nextPinned } : p))
      );
    }
  }

  function openRandomMemory() {
    if (posts.length === 0) return;
    const pick = posts[Math.floor(Math.random() * posts.length)];
    router.push(`/post/${pick.id}`);
  }

  function stepMonth(delta: number) {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
    setSelectedDayKey(null);
  }

  const hasFilters = Boolean(
    query.trim() || selectedTag || selectedMood || selectedSeries
  );

  const inputClass = theme.isDark
    ? "rounded-xl bg-slate-900/80 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
    : "rounded-xl bg-white border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400";

  const tabBtn = (
    id: "entries" | "calendar" | "gallery" | "badges",
    label: string,
    icon: React.ReactNode
  ) => (
    <button
      type="button"
      onClick={() => setActiveTab(id)}
      className={`px-3.5 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 transition ${
        activeTab === id
          ? theme.accentBg
          : `${theme.cardBg} border ${theme.cardBorder} opacity-80 hover:opacity-100`
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const selectedDayEntries = selectedDayKey
    ? postsByDay.get(selectedDayKey) || []
    : [];

  return (
    <section className="space-y-5">
      {/* Main Section Tabs + Time Capsule */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tabBtn(
            "entries",
            `${heading} (${posts.length})`,
            <BookOpen className="w-4 h-4" />
          )}
          {tabBtn("calendar", "Mood Calendar", <CalendarDays className="w-4 h-4" />)}
          {tabBtn(
            "gallery",
            `Gallery (${gallery.length})`,
            <Images className="w-4 h-4" />
          )}
          {tabBtn(
            "badges",
            `Badges (${unlockedCount}/${badges.length})`,
            <Trophy className="w-4 h-4" />
          )}
        </div>

        {posts.length >= 2 && (
          <button
            type="button"
            onClick={openRandomMemory}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 border transition hover:scale-105 ${theme.cardBg} ${theme.cardBorder}`}
            title="Jump to a random past entry"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-500" />
            Random Memory
          </button>
        )}
      </div>

      {/* TAB 1: ENTRIES */}
      {activeTab === "entries" && (
        <div className="space-y-4">
          {posts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 opacity-50 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search entries..."
                  className={`w-full pl-9 pr-3 ${inputClass}`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {allSeries.length > 0 && (
                  <select
                    value={selectedSeries}
                    onChange={(e) => setSelectedSeries(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">All series</option>
                    {allSeries.map((s) => (
                      <option key={s} value={s}>
                        🗂️ {s}
                      </option>
                    ))}
                  </select>
                )}

                {allMoods.length > 0 && (
                  <select
                    value={selectedMood}
                    onChange={(e) => setSelectedMood(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">All moods</option>
                    {allMoods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}

                <div
                  className={`inline-flex rounded-xl border p-0.5 ${theme.cardBg} ${theme.cardBorder}`}
                >
                  <button
                    type="button"
                    onClick={() => setLayout("grid")}
                    title="Magazine Grid View"
                    className={`p-1.5 rounded-lg transition ${
                      layout === "grid"
                        ? theme.accentBg
                        : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout("list")}
                    title="List View"
                    className={`p-1.5 rounded-lg transition ${
                      layout === "list"
                        ? theme.accentBg
                        : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedSeries && (
            <div className="rounded-xl bg-indigo-500/15 border border-indigo-400/30 px-4 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>
                🗂️ Viewing Series: <strong>{selectedSeries}</strong> (sorted in chapter order)
              </span>
              <button
                type="button"
                onClick={() => setSelectedSeries("")}
                className="underline text-indigo-400"
              >
                Show all entries
              </button>
            </div>
          )}

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {allTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? null : tag)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                      active
                        ? theme.accentBg
                        : `${theme.badgeBg} opacity-80 hover:opacity-100`
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedTag(null);
                    setSelectedMood("");
                    setSelectedSeries("");
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-rose-500 hover:bg-rose-500/10 inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Clear filters
                </button>
              )}
            </div>
          )}

          {posts.length === 0 ? (
            <div
              className={`rounded-2xl border p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}
            >
              <p className="text-lg font-bold">Your space is ready!</p>
              <p className={`text-sm mt-1 ${theme.textMuted}`}>
                {isOwner
                  ? "Click New Post above to write a story, drop in photos or videos, or sketch on the Doodle Studio."
                  : `${ownerName} hasn't written any entries yet.`}
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div
              className={`rounded-2xl border p-8 text-center ${theme.cardBg} ${theme.cardBorder}`}
            >
              <p className="font-bold">No entries match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedTag(null);
                  setSelectedMood("");
                  setSelectedSeries("");
                }}
                className="mt-2 text-xs font-bold underline text-indigo-400"
              >
                Show all entries
              </button>
            </div>
          ) : (
            <div ref={entriesTopRef} className="space-y-5">
              <div
                className={
                  layout === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 gap-4"
                    : "space-y-4"
                }
              >
                {paginated.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    theme={theme}
                    showAuthor={false}
                    layout={layout}
                    canPin={isOwner}
                    onTogglePin={handleTogglePin}
                    onTagClick={(t) =>
                      setSelectedTag(selectedTag === t ? null : t)
                    }
                    onSeriesClick={(s) =>
                      setSelectedSeries(selectedSeries === s ? "" : s)
                    }
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Entries pagination"
                  className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${theme.cardBg} ${theme.cardBorder}`}
                >
                  <span className={`text-xs font-semibold ${theme.textMuted}`}>
                    Showing {pageStart + 1}–{Math.min(pageStart + ENTRIES_PER_PAGE, filtered.length)} of{" "}
                    {filtered.length} entries
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => goToPage(safePage - 1)}
                      disabled={safePage <= 1}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${
                        theme.isDark
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-100"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Newer
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(
                        (n) =>
                          n === 1 ||
                          n === totalPages ||
                          Math.abs(n - safePage) <= 1
                      )
                      .reduce<(number | "ellipsis")[]>((acc, n, idx, arr) => {
                        if (idx > 0 && n - arr[idx - 1] > 1) acc.push("ellipsis");
                        acc.push(n);
                        return acc;
                      }, [])
                      .map((item, idx) =>
                        item === "ellipsis" ? (
                          <span
                            key={`e-${idx}`}
                            className={`px-1.5 text-xs font-bold ${theme.textMuted}`}
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => goToPage(item)}
                            className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-extrabold transition ${
                              item === safePage
                                ? `${theme.accentBg} text-white shadow-sm`
                                : theme.isDark
                                ? "bg-slate-800/80 hover:bg-slate-700 text-slate-200"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}

                    <button
                      type="button"
                      onClick={() => goToPage(safePage + 1)}
                      disabled={safePage >= totalPages}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${
                        theme.isDark
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-100"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                    >
                      Older <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MOOD & ENTRY CALENDAR */}
      {activeTab === "calendar" && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="font-extrabold text-lg">{monthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  className="p-2 rounded-xl border border-current/15 hover:bg-current/5"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = new Date();
                    setCalYear(t.getFullYear());
                    setCalMonth(t.getMonth());
                    setSelectedDayKey(null);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-current/15 text-xs font-bold hover:bg-current/5"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  className="p-2 rounded-xl border border-current/15 hover:bg-current/5"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase opacity-60 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty_${idx}`} className="h-16 sm:h-20" />;
                }
                const hasEntries = cell.entries.length > 0;
                const firstMood = cell.entries[0]?.mood;
                const isSelected = selectedDayKey === cell.key;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={!hasEntries}
                    onClick={() =>
                      setSelectedDayKey(isSelected ? null : cell.key)
                    }
                    className={`h-16 sm:h-20 rounded-xl border p-1.5 flex flex-col items-center justify-between transition ${
                      hasEntries
                        ? `${moodCellColor(firstMood, theme.isDark)} cursor-pointer hover:scale-[1.03] ${
                            isSelected ? "ring-2 ring-indigo-500" : ""
                          }`
                        : "border-current/10 opacity-40 cursor-default"
                    }`}
                  >
                    <span className="text-[11px] font-bold self-start">
                      {cell.day}
                    </span>
                    {hasEntries && (
                      <div className="flex flex-col items-center leading-none">
                        <span className="text-xl sm:text-2xl">
                          {moodEmojiOnly(firstMood)}
                        </span>
                        {cell.entries.length > 1 && (
                          <span className="text-[10px] font-extrabold mt-0.5">
                            +{cell.entries.length - 1} more
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {monthMoodCounts.length > 0 && (
              <div className="mt-4 pt-3 border-t border-current/10 flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${theme.textMuted}`}>
                  This month&apos;s moods:
                </span>
                {monthMoodCounts.map(([m, c]) => (
                  <span
                    key={m}
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${theme.badgeBg}`}
                  >
                    {m} × {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          {selectedDayKey && selectedDayEntries.length > 0 && (
            <div className={`rounded-2xl border p-5 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm">
                  Entries on {selectedDayKey} ({selectedDayEntries.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedDayKey(null)}
                  className="text-xs opacity-60 hover:opacity-100"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2">
                {selectedDayEntries.map((e) => (
                  <Link
                    key={e.id}
                    href={`/post/${e.id}`}
                    className="block rounded-xl border border-current/15 p-3 hover:border-indigo-400 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm">{e.title}</span>
                      {e.mood && <span className="text-xs">{e.mood}</span>}
                    </div>
                    {e.excerpt && (
                      <p className={`text-xs mt-1 line-clamp-2 ${theme.textMuted}`}>
                        {e.excerpt}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY GALLERY */}
      {activeTab === "gallery" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All Media"],
                ["image", "Photos"],
                ["doodle", "Doodles"],
                ["video", "Videos"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMediaFilter(id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  mediaFilter === id
                    ? theme.accentBg
                    : `${theme.badgeBg} opacity-80 hover:opacity-100`
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredGallery.length === 0 ? (
            <div
              className={`rounded-2xl border p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}
            >
              <p className="text-lg font-bold">No media here yet!</p>
              <p className={`text-sm mt-1 ${theme.textMuted}`}>
                Photos, videos, and doodles you add to your entries will automatically show up in your gallery wall.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredGallery.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border overflow-hidden group ${theme.cardBg} ${theme.cardBorder}`}
                >
                  {item.kind === "video" ? (
                    <video
                      src={item.url}
                      poster={item.posterUrl || undefined}
                      controls
                      preload="metadata"
                      className="w-full h-44 object-cover bg-black"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(item.url)}
                      className="block w-full h-44 overflow-hidden bg-black/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.kind}
                        className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </button>
                  )}
                  <div className="px-3 py-2 flex items-center justify-between text-[11px]">
                    <span className="font-bold capitalize">
                      {item.kind === "doodle"
                        ? "🎨 Doodle"
                        : item.kind === "video"
                          ? "🎬 Video"
                          : "📸 Photo"}
                    </span>
                    <span className={theme.textMuted}>
                      {new Date(item.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BADGES & STATS */}
      {activeTab === "badges" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`text-xs font-bold uppercase ${theme.textMuted}`}>
                Total Words
              </div>
              <div className="text-3xl font-extrabold mt-1">
                {stats.totalWords.toLocaleString()}
              </div>
            </div>
            <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`text-xs font-bold uppercase ${theme.textMuted}`}>
                Entries
              </div>
              <div className="text-3xl font-extrabold mt-1">{stats.entryCount}</div>
            </div>
            <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`text-xs font-bold uppercase ${theme.textMuted}`}>
                Doodles
              </div>
              <div className="text-3xl font-extrabold mt-1">{stats.doodleCount}</div>
            </div>
            <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
              <div className={`text-xs font-bold uppercase ${theme.textMuted}`}>
                Photos & Videos
              </div>
              <div className="text-3xl font-extrabold mt-1">
                {stats.photoCount + stats.videoCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {badges.map((b) => {
              const unlocked = b.current >= b.goal;
              const pct = Math.min(100, Math.round((b.current / b.goal) * 100));
              return (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 transition ${theme.cardBg} ${theme.cardBorder} ${
                    unlocked ? "ring-2 ring-amber-400/50" : "opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-3xl ${unlocked ? "" : "grayscale"}`}>
                      {b.emoji}
                    </span>
                    {unlocked ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-500">
                        UNLOCKED
                      </span>
                    ) : (
                      <Lock className="w-3.5 h-3.5 opacity-50" />
                    )}
                  </div>
                  <div className="font-extrabold text-sm">{b.title}</div>
                  <p className={`text-xs mt-0.5 ${theme.textMuted}`}>{b.desc}</p>
                  <div className="mt-3">
                    <div className="h-1.5 rounded-full bg-current/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          unlocked ? "bg-emerald-500" : "bg-indigo-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className={`text-[10px] font-bold mt-1 ${theme.textMuted}`}>
                      {Math.min(b.current, b.goal)} / {b.goal}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Modal for Gallery Photos/Doodles */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-6 h-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Gallery preview"
            className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
