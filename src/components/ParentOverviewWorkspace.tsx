"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlignJustify,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  KeyRound,
  LayoutGrid,
  List,
  Pin,
  Printer,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { PrintableActivity } from "@/lib/activities";
import type { ThemeConfig } from "@/lib/themes";
import PostCard, { type PostSummary } from "./PostCard";

export interface KidSpaceSummary {
  id: number;
  username: string;
  display_name: string;
  avatar_emoji: string;
  blog_title: string | null;
  mood: string | null;
  bannerGradient: string;
  postCount: number;
  lastPostAt: string | null;
}

interface ParentOverviewWorkspaceProps {
  kids: KidSpaceSummary[];
  posts: PostSummary[];
  activities: PrintableActivity[];
  theme: ThemeConfig;
}

type WorkspaceTab = "entries" | "activities";
type EntryViewMode = "compact" | "grid" | "list";
type ActivityStatusFilter = "all" | "active" | "past";

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelativeDay(iso: string | null): string {
  if (!iso) return "No entries yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / 86_400_000
  );
  if (diffDays === 0) return "Posted today";
  if (diffDays === 1) return "Posted yesterday";
  if (diffDays > 1 && diffDays <= 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function PaginationBar({
  page,
  totalPages,
  pageStart,
  pageSize,
  totalItems,
  itemLabel,
  theme,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  pageStart: number;
  pageSize: number;
  totalItems: number;
  itemLabel: string;
  theme: ThemeConfig;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
    .reduce<(number | "ellipsis")[]>((acc, n, idx, arr) => {
      if (idx > 0 && n - arr[idx - 1] > 1) acc.push("ellipsis");
      acc.push(n);
      return acc;
    }, []);

  const navBtnClass = theme.isDark
    ? "bg-slate-800 hover:bg-slate-700 text-slate-100"
    : "bg-slate-100 hover:bg-slate-200 text-slate-800";

  return (
    <nav
      aria-label={`${itemLabel} pagination`}
      className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${theme.cardBg} ${theme.cardBorder}`}
    >
      <span className={`text-xs font-semibold ${theme.textMuted}`}>
        Showing {pageStart + 1}–{Math.min(pageStart + pageSize, totalItems)} of{" "}
        {totalItems} {itemLabel}
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${navBtnClass}`}
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Newer
        </button>

        {pageNumbers.map((item, idx) =>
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
              onClick={() => onPageChange(item)}
              className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-extrabold transition ${
                item === page
                  ? `${theme.accentBg} shadow-sm`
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
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${navBtnClass}`}
        >
          Older <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </nav>
  );
}

export default function ParentOverviewWorkspace({
  kids,
  posts,
  activities,
  theme,
}: ParentOverviewWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("entries");
  const workspaceTopRef = useRef<HTMLDivElement | null>(null);

  // Entries state
  const [selectedKid, setSelectedKid] = useState<string>("all");
  const [entryQuery, setEntryQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<
    "all" | "pending" | "approved" | "private"
  >("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<EntryViewMode>("grid");
  const [entryPage, setEntryPage] = useState(1);

  // Activities state
  const [activityStatus, setActivityStatus] =
    useState<ActivityStatusFilter>("all");
  const [activityKid, setActivityKid] = useState<string>("all");
  const [activityQuery, setActivityQuery] = useState("");
  const [activityPage, setActivityPage] = useState(1);

  const kidMap = useMemo(() => {
    const map = new Map<string, KidSpaceSummary>();
    for (const k of kids) {
      map.set(k.username.toLowerCase(), k);
    }
    return map;
  }, [kids]);

  const activeActivitiesCount = useMemo(
    () => activities.filter((a) => !a.archivedAt).length,
    [activities]
  );
  const pastActivitiesCount = activities.length - activeActivitiesCount;

  // Derived metadata for entry filters
  const allMoods = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.mood) set.add(p.mood);
    }
    return Array.from(set);
  }, [posts]);

  const postCountByKid = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of posts) {
      const key = p.author_username.toLowerCase();
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = entryQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (
        selectedKid !== "all" &&
        p.author_username.toLowerCase() !== selectedKid
      ) {
        return false;
      }
      if (selectedMood && p.mood !== selectedMood) return false;
      if (selectedTag && !(p.tags || []).includes(selectedTag)) return false;
      if (selectedStatus === "pending" && p.public_status !== "pending") {
        return false;
      }
      if (selectedStatus === "approved" && p.public_status !== "approved") {
        return false;
      }
      if (
        selectedStatus === "private" &&
        (p.public_status === "pending" || p.public_status === "approved")
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.excerpt} ${p.author_name} ${p.series_name || ""} ${(p.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    posts,
    selectedKid,
    selectedMood,
    selectedTag,
    selectedStatus,
    entryQuery,
  ]);

  const entryPageSize =
    viewMode === "compact" ? 12 : viewMode === "grid" ? 8 : 6;
  const entryTotalPages = Math.max(
    1,
    Math.ceil(filteredPosts.length / entryPageSize)
  );
  const safeEntryPage = Math.min(entryPage, entryTotalPages);
  const entryPageStart = (safeEntryPage - 1) * entryPageSize;
  const paginatedPosts = filteredPosts.slice(
    entryPageStart,
    entryPageStart + entryPageSize
  );

  useEffect(() => {
    setEntryPage(1);
  }, [
    selectedKid,
    entryQuery,
    selectedMood,
    selectedStatus,
    selectedTag,
    viewMode,
  ]);

  const hasEntryFilters = Boolean(
    selectedKid !== "all" ||
      entryQuery.trim() ||
      selectedMood ||
      selectedStatus !== "all" ||
      selectedTag
  );

  function clearEntryFilters() {
    setSelectedKid("all");
    setEntryQuery("");
    setSelectedMood("");
    setSelectedStatus("all");
    setSelectedTag(null);
  }

  // Activities filtering & pagination
  const activityCountByKid = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of activities) {
      const key = a.username.toLowerCase();
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [activities]);

  const filteredActivities = useMemo(() => {
    const q = activityQuery.trim().toLowerCase();
    return activities.filter((a) => {
      if (activityStatus === "active" && a.archivedAt) return false;
      if (activityStatus === "past" && !a.archivedAt) return false;
      if (
        activityKid !== "all" &&
        a.username.toLowerCase() !== activityKid
      ) {
        return false;
      }
      if (q) {
        const hay = `${a.title} ${a.subtitle} ${a.badge} ${a.description} ${a.username}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, activityStatus, activityKid, activityQuery]);

  const ACTIVITY_PAGE_SIZE = 8;
  const activityTotalPages = Math.max(
    1,
    Math.ceil(filteredActivities.length / ACTIVITY_PAGE_SIZE)
  );
  const safeActivityPage = Math.min(activityPage, activityTotalPages);
  const activityPageStart = (safeActivityPage - 1) * ACTIVITY_PAGE_SIZE;
  const paginatedActivities = filteredActivities.slice(
    activityPageStart,
    activityPageStart + ACTIVITY_PAGE_SIZE
  );

  useEffect(() => {
    setActivityPage(1);
  }, [activityStatus, activityKid, activityQuery]);

  const hasActivityFilters = Boolean(
    activityStatus !== "all" || activityKid !== "all" || activityQuery.trim()
  );

  function clearActivityFilters() {
    setActivityStatus("all");
    setActivityKid("all");
    setActivityQuery("");
  }

  function scrollToWorkspaceTop() {
    workspaceTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const inputClass = theme.isDark
    ? "rounded-xl bg-slate-900/80 border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
    : "rounded-xl bg-white border border-black/15 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50";

  const dividerClass = theme.isDark ? "divide-white/10" : "divide-black/10";
  const subtleHoverClass = theme.isDark
    ? "hover:bg-white/[0.04]"
    : "hover:bg-black/[0.025]";

  return (
    <div className="space-y-7">
      {/* KIDS' SPACES OVERVIEW */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider opacity-70">
            Kids&apos; Spaces
          </h2>
          <span className={`text-xs ${theme.textMuted}`}>
            Click a space to visit their full blog
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {kids.map((m) => (
            <Link
              key={m.id}
              href={`/blog/${m.username}`}
              className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div>
                <div
                  className={`h-2 rounded-full bg-gradient-to-r ${m.bannerGradient} mb-3`}
                />
                <div className="flex items-center gap-2.5">
                  <span className="text-3xl leading-none">{m.avatar_emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-base truncate">
                      {m.display_name}
                    </div>
                    <div className={`text-xs truncate ${theme.textMuted}`}>
                      {m.blog_title || `${m.display_name}'s Space`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between gap-2 text-xs">
                <span className={`truncate ${theme.textMuted}`}>
                  {m.mood ? m.mood : formatRelativeDay(m.lastPostAt)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${theme.badgeBg}`}
                >
                  {m.postCount} {m.postCount === 1 ? "entry" : "entries"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* UNIFIED SCALABLE WORKSPACE: ENTRIES + ACTIVITIES */}
      <section ref={workspaceTopRef} className="space-y-4 scroll-mt-20">
        {/* Segmented Workspace Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Parent overview sections"
            className={`inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl border ${theme.cardBg} ${theme.cardBorder}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "entries"}
              onClick={() => setActiveTab("entries")}
              className={`px-4 py-2 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 transition ${
                activeTab === "entries"
                  ? `${theme.accentBg} shadow-sm`
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Latest Entries</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "entries"
                    ? "bg-white/20 text-current"
                    : theme.badgeBg
                }`}
              >
                {posts.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "activities"}
              onClick={() => setActiveTab("activities")}
              className={`px-4 py-2 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 transition ${
                activeTab === "activities"
                  ? `${theme.accentBg} shadow-sm`
                  : "opacity-75 hover:opacity-100"
              }`}
            >
              <span aria-hidden="true">🎯</span>
              <span>Activities</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  activeTab === "activities"
                    ? "bg-white/20 text-current"
                    : theme.badgeBg
                }`}
              >
                {activities.length}
              </span>
            </button>
          </div>

          {activeTab === "activities" && activities.length > 0 && (
            <span className={`text-xs font-semibold ${theme.textMuted}`}>
              {activeActivitiesCount} active · {pastActivitiesCount} past
            </span>
          )}
        </div>

        {/* TAB 1: LATEST ENTRIES */}
        {activeTab === "entries" && (
          <div className="space-y-4">
            {/* Kid Filter Pills */}
            {kids.length > 0 && posts.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedKid("all")}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 border ${
                    selectedKid === "all"
                      ? `${theme.accentBg} border-transparent shadow-sm`
                      : `${theme.cardBg} ${theme.cardBorder} opacity-80 hover:opacity-100`
                  }`}
                >
                  <span>All Kids</span>
                  <span className="opacity-80">({posts.length})</span>
                </button>
                {kids.map((k) => {
                  const key = k.username.toLowerCase();
                  const count = postCountByKid.get(key) || 0;
                  const active = selectedKid === key;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setSelectedKid(active ? "all" : key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 border ${
                        active
                          ? `${theme.accentBg} border-transparent shadow-sm`
                          : `${theme.cardBg} ${theme.cardBorder} opacity-80 hover:opacity-100`
                      }`}
                    >
                      <span>{k.avatar_emoji}</span>
                      <span>{k.display_name}</span>
                      <span className="opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search, Filter & View Density Toolbar */}
            {posts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-4 h-4 opacity-50 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={entryQuery}
                    onChange={(e) => setEntryQuery(e.target.value)}
                    placeholder="Search entries, tags, or series..."
                    className={`w-full pl-9 pr-8 ${inputClass}`}
                  />
                  {entryQuery && (
                    <button
                      type="button"
                      onClick={() => setEntryQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-2.5 opacity-55 hover:opacity-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {allMoods.length > 0 && (
                    <select
                      aria-label="Filter by mood"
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

                  <select
                    aria-label="Filter by visibility status"
                    value={selectedStatus}
                    onChange={(e) =>
                      setSelectedStatus(
                        e.target.value as
                          | "all"
                          | "pending"
                          | "approved"
                          | "private"
                      )
                    }
                    className={inputClass}
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Queued for public</option>
                    <option value="approved">Public</option>
                    <option value="private">Private only</option>
                  </select>

                  <div
                    className={`inline-flex rounded-xl border p-0.5 ${theme.cardBg} ${theme.cardBorder}`}
                    role="group"
                    aria-label="Entry layout"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("compact")}
                      title="Compact rows (scan more at once)"
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === "compact"
                          ? theme.accentBg
                          : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <AlignJustify className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      title="2-Column Grid View"
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === "grid"
                          ? theme.accentBg
                          : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      title="Detailed List View"
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === "list"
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

            {/* Active Filters Indicator */}
            {hasEntryFilters && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-semibold ${theme.textMuted}`}>
                  Showing {filteredPosts.length} of {posts.length} entries
                </span>
                {selectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className={`px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${theme.badgeBg}`}
                  >
                    #{selectedTag} <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearEntryFilters}
                  className="px-2.5 py-0.5 rounded-full font-bold text-rose-500 hover:bg-rose-500/10 inline-flex items-center gap-1 transition"
                >
                  <X className="w-3 h-3" /> Clear filters
                </button>
              </div>
            )}

            {/* Entries Content */}
            {posts.length === 0 ? (
              <div
                className={`rounded-2xl border p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}
              >
                <p className="text-lg font-bold">No entries yet!</p>
                <p className={`text-sm mt-1 ${theme.textMuted}`}>
                  Entries written by your authors will appear here.
                </p>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div
                className={`rounded-2xl border p-8 text-center ${theme.cardBg} ${theme.cardBorder}`}
              >
                <p className="font-bold">No entries match your filters.</p>
                <button
                  type="button"
                  onClick={clearEntryFilters}
                  className="mt-2 text-xs font-bold underline opacity-80 hover:opacity-100"
                >
                  Reset filters
                </button>
              </div>
            ) : viewMode === "compact" ? (
              <div
                className={`rounded-2xl border overflow-hidden divide-y ${theme.cardBg} ${theme.cardBorder} ${dividerClass}`}
              >
                {paginatedPosts.map((p) => (
                  <div
                    key={p.id}
                    className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 transition ${subtleHoverClass}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Link
                        href={`/blog/${p.author_username}`}
                        title={`Visit ${p.author_name}'s space`}
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-lg shrink-0 bg-current/5 hover:scale-105 transition"
                      >
                        {p.author_avatar}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <Link
                            href={`/post/${p.id}`}
                            className="font-extrabold text-sm hover:underline truncate max-w-full"
                          >
                            {p.title}
                          </Link>
                          {p.pinned && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-500">
                              <Pin className="w-2.5 h-2.5 fill-current" />
                            </span>
                          )}
                          {p.series_name && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-500">
                              🗂️ {p.series_name}
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-xs truncate mt-0.5 ${theme.textMuted}`}
                        >
                          <span className="font-semibold">{p.author_name}</span>
                          <span> · {formatShortDate(p.created_at)}</span>
                          {p.excerpt && (
                            <span className="hidden md:inline">
                              {" "}
                              — {p.excerpt}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pl-10 sm:pl-0 flex-wrap">
                      {p.mood && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${theme.badgeBg}`}
                        >
                          {p.mood}
                        </span>
                      )}
                      {p.public_status === "pending" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-600 border border-amber-400/30">
                          <Clock className="w-3 h-3" /> Queued
                        </span>
                      )}
                      {p.public_status === "approved" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 border border-emerald-400/30">
                          <Globe className="w-3 h-3" /> Public
                        </span>
                      )}
                      <Link
                        href={`/post/${p.id}`}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${theme.cardBorder} hover:opacity-100 opacity-80`}
                      >
                        Read
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 gap-4"
                    : "space-y-4"
                }
              >
                {paginatedPosts.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    theme={theme}
                    showAuthor
                    layout={viewMode}
                    onTagClick={(t) =>
                      setSelectedTag(selectedTag === t ? null : t)
                    }
                  />
                ))}
              </div>
            )}

            <PaginationBar
              page={safeEntryPage}
              totalPages={entryTotalPages}
              pageStart={entryPageStart}
              pageSize={entryPageSize}
              totalItems={filteredPosts.length}
              itemLabel="entries"
              theme={theme}
              onPageChange={(next) => {
                setEntryPage(Math.max(1, Math.min(entryTotalPages, next)));
                scrollToWorkspaceTop();
              }}
            />
          </div>
        )}

        {/* TAB 2: ACTIVITIES (ACTIVE & PAST ARCHIVE) */}
        {activeTab === "activities" && (
          <div className="space-y-4">
            {activities.length === 0 ? (
              <div
                className={`rounded-2xl border p-10 text-center ${theme.cardBg} ${theme.cardBorder}`}
              >
                <p className="text-lg font-bold">No printable activities yet</p>
                <p className={`text-sm mt-1 ${theme.textMuted}`}>
                  Active and retired printable packets for the kids will appear
                  here with quick print &amp; answer key links.
                </p>
              </div>
            ) : (
              <>
                {/* Activity Filters Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ["all", `All (${activities.length})`],
                        ["active", `Active (${activeActivitiesCount})`],
                        ["past", `Past (${pastActivitiesCount})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActivityStatus(id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition border ${
                          activityStatus === id
                            ? `${theme.accentBg} border-transparent shadow-sm`
                            : `${theme.cardBg} ${theme.cardBorder} opacity-80 hover:opacity-100`
                        }`}
                      >
                        {label}
                      </button>
                    ))}

                    {kids.length > 1 && (
                      <select
                        aria-label="Filter activities by kid"
                        value={activityKid}
                        onChange={(e) => setActivityKid(e.target.value)}
                        className={`ml-1 ${inputClass} py-1.5 text-xs font-semibold`}
                      >
                        <option value="all">All kids</option>
                        {kids.map((k) => {
                          const key = k.username.toLowerCase();
                          const count = activityCountByKid.get(key) || 0;
                          return (
                            <option key={k.id} value={key}>
                              {k.avatar_emoji} {k.display_name} ({count})
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>

                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 opacity-50 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={activityQuery}
                      onChange={(e) => setActivityQuery(e.target.value)}
                      placeholder="Search activities..."
                      className={`w-full pl-9 pr-8 ${inputClass}`}
                    />
                    {activityQuery && (
                      <button
                        type="button"
                        onClick={() => setActivityQuery("")}
                        aria-label="Clear activity search"
                        className="absolute right-2.5 top-2.5 opacity-55 hover:opacity-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {filteredActivities.length === 0 ? (
                  <div
                    className={`rounded-2xl border p-8 text-center ${theme.cardBg} ${theme.cardBorder}`}
                  >
                    <p className="font-bold">
                      No activities match your filters.
                    </p>
                    {hasActivityFilters && (
                      <button
                        type="button"
                        onClick={clearActivityFilters}
                        className="mt-2 text-xs font-bold underline opacity-80 hover:opacity-100"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl border overflow-hidden divide-y ${theme.cardBg} ${theme.cardBorder} ${dividerClass}`}
                  >
                    {paginatedActivities.map((activity) => {
                      const baseHref = `/api/activities/${encodeURIComponent(
                        activity.username.toLowerCase()
                      )}/${encodeURIComponent(activity.slug)}`;
                      const answerHref = `${baseHref}?answers=1`;
                      const owner = kidMap.get(activity.username.toLowerCase());
                      const isActive = !activity.archivedAt;

                      return (
                        <div
                          key={`${activity.username}-${activity.slug}`}
                          className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 transition ${subtleHoverClass}`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${theme.badgeBg}`}
                              aria-hidden="true"
                            >
                              {activity.emoji}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm sm:text-base font-extrabold truncate">
                                  {activity.title}
                                </h3>
                                {isActive ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-400/35">
                                    <Sparkles className="w-3 h-3" /> Active
                                  </span>
                                ) : (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                      theme.isDark
                                        ? "bg-white/10 text-slate-300"
                                        : "bg-black/[0.06] text-slate-600"
                                    }`}
                                  >
                                    Retired {activity.archivedAt}
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${theme.badgeBg}`}
                                >
                                  {owner?.avatar_emoji && (
                                    <span>{owner.avatar_emoji}</span>
                                  )}
                                  <span className="capitalize">
                                    {owner?.display_name || activity.username}
                                  </span>
                                </span>
                              </div>

                              <div
                                className={`text-xs font-semibold mt-0.5 flex flex-wrap items-center gap-x-1.5 ${theme.textMuted}`}
                              >
                                <span>{activity.subtitle}</span>
                                <span>·</span>
                                <span>{activity.badge}</span>
                              </div>

                              <p
                                title={activity.description}
                                className={`text-xs mt-1 line-clamp-1 ${theme.textMuted}`}
                              >
                                {activity.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-12 lg:pl-0">
                            <a
                              href={baseHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm hover:scale-[1.02] transition inline-flex items-center gap-1.5 ${theme.accentBg}`}
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Open &amp; Print</span>
                              <ExternalLink className="w-3 h-3 opacity-80" />
                            </a>

                            {activity.hasParentAnswerKey && (
                              <a
                                href={answerHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`px-3 py-2 rounded-xl font-bold text-xs border transition inline-flex items-center gap-1.5 ${
                                  theme.isDark
                                    ? "bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25"
                                    : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
                                }`}
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Answer Key</span>
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <PaginationBar
                  page={safeActivityPage}
                  totalPages={activityTotalPages}
                  pageStart={activityPageStart}
                  pageSize={ACTIVITY_PAGE_SIZE}
                  totalItems={filteredActivities.length}
                  itemLabel="activities"
                  theme={theme}
                  onPageChange={(next) => {
                    setActivityPage(
                      Math.max(1, Math.min(activityTotalPages, next))
                    );
                    scrollToWorkspaceTop();
                  }}
                />
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
