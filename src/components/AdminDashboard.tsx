"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Globe,
  Lock,
  Users,
  Rocket,
  Settings,
  KeyRound,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  X,
  Plus,
  Trash2,
  Headphones,
  Wifi,
} from "lucide-react";
import { parseLaunchpadTools, type LaunchpadTool } from "@/lib/launchpad";
import WifiPassAdminTab from "./WifiPassAdminTab";

interface AdminPost {
  id: number;
  title: string;
  author_name: string;
  author_username: string;
  author_pen_name: string;
  author_avatar: string;
  visibility: string;
  public_status: string;
  created_at: string;
}

interface AdminUser {
  id: number;
  username: string;
  display_name: string;
  pen_name: string;
  role: string;
  avatar_emoji: string;
  post_count: number;
  storage_bytes: number;
  launchpad_hidden: string[];
  launchpad_custom: LaunchpadTool[];
  allow_custom_shortcuts: boolean;
  has_abs_token: boolean;
}

export default function AdminDashboard({
  initialPosts,
  initialUsers,
  initialSettings,
}: {
  initialPosts: AdminPost[];
  initialUsers: AdminUser[];
  initialSettings: Record<string, string>;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"queue" | "all" | "launchpad" | "wifi" | "settings">("queue");
  const [wifiPendingCount, setWifiPendingCount] = useState(0);
  const [authorFilter, setAuthorFilter] = useState("all");

  // Launchpad state
  const [tools, setTools] = useState<LaunchpadTool[]>(() =>
    parseLaunchpadTools(initialSettings.launchpad_tools_json)
  );
  const [toolsSaved, setToolsSaved] = useState(false);
  const [absTokenDrafts, setAbsTokenDrafts] = useState<Record<number, string>>({});
  const [kidSavedId, setKidSavedId] = useState<number | null>(null);

  // Settings state
  const [siteName, setSiteName] = useState(
    initialSettings.site_name || "Our Family Space"
  );
  const [siteTagline, setSiteTagline] = useState(
    initialSettings.site_tagline || ""
  );
  const [publicSiteName, setPublicSiteName] = useState(
    initialSettings.public_site_name || "The InkBox"
  );
  const [publicSiteTagline, setPublicSiteTagline] = useState(
    initialSettings.public_site_tagline || ""
  );
  const [parentNotifyWebhook, setParentNotifyWebhook] = useState(
    initialSettings.parent_notify_webhook || ""
  );
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Export state
  const [exporting, setExporting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);
  const [exportResult, setExportResult] = useState<{
    exportDir: string;
    postCount: number;
    mediaCount: number;
    exportedAt: string;
  } | null>(null);

  // Password reset state
  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPw, setResetPw] = useState("");
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);

  const queuePosts = initialPosts.filter(
    (p) => p.public_status === "pending" || p.public_status === "approved"
  );
  const filteredPosts =
    authorFilter === "all"
      ? initialPosts
      : initialPosts.filter((p) => p.author_username === authorFilter);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/export", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Export failed");
        return;
      }
      setExportResult(data);
      setPreviewNonce((n) => n + 1);
    } finally {
      setExporting(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsSaved(false);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site_name: siteName,
        site_tagline: siteTagline,
        public_site_name: publicSiteName,
        public_site_tagline: publicSiteTagline,
        parent_notify_webhook: parentNotifyWebhook,
      }),
    });
    if (res.ok) {
      setSettingsSaved(true);
      router.refresh();
    }
  }

  async function handlePasswordReset(userId: number) {
    if (resetPw.length < 4) {
      alert("Password must be at least 4 characters.");
      return;
    }
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: userId, new_password: resetPw }),
    });
    if (res.ok) {
      setResetId(null);
      setResetPw("");
      alert("Password updated!");
    }
  }

  async function updatePenName(userId: number, pen_name: string) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: userId, pen_name }),
    });
    if (res.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, pen_name } : u))
      );
    }
  }

  async function saveLaunchpadTools(e: React.FormEvent) {
    e.preventDefault();
    setToolsSaved(false);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ launchpad_tools: tools }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.settings?.launchpad_tools_json) {
        setTools(parseLaunchpadTools(data.settings.launchpad_tools_json, false));
      }
      setToolsSaved(true);
      router.refresh();
    }
  }

  async function patchKidLaunchpad(
    userId: number,
    payload: {
      launchpad_hidden?: string[];
      allow_custom_shortcuts?: boolean;
      launchpad_custom?: LaunchpadTool[];
      abs_api_token?: string;
    }
  ) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: userId, ...payload }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  launchpad_hidden: data.user.launchpad_hidden ?? u.launchpad_hidden,
                  launchpad_custom: data.user.launchpad_custom ?? u.launchpad_custom,
                  allow_custom_shortcuts:
                    data.user.allow_custom_shortcuts ?? u.allow_custom_shortcuts,
                  has_abs_token: data.user.has_abs_token ?? u.has_abs_token,
                }
              : u
          )
        );
      }
      setKidSavedId(userId);
      setTimeout(() => setKidSavedId((curr) => (curr === userId ? null : curr)), 2000);
      router.refresh();
    }
  }

  function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-6">
      {/* Header + Export CTA */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-7 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
            <ShieldCheck className="w-4 h-4" /> Parent Admin Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Oversight, Redaction & Static Export
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Review kids&apos; entries, blur sensitive photo details, and build the anonymous static public space.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPreviewNonce((n) => n + 1);
              setPreviewOpen(true);
            }}
            className="px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm inline-flex items-center gap-2 transition"
          >
            <Eye className="w-4 h-4" />
            Live Preview
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg inline-flex items-center gap-2 transition disabled:opacity-50"
          >
            <Rocket className="w-4 h-4" />
            {exporting ? "Building Static Site..." : "Build Static Public Site"}
          </button>
        </div>
      </div>

      {exportResult && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-950 text-sm">
          <div className="font-extrabold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Static public space exported successfully!
          </div>
          <p className="mt-1">
            Exported <strong>{exportResult.postCount}</strong> anonymous posts and{" "}
            <strong>{exportResult.mediaCount}</strong> redacted/clean media files to{" "}
            <code className="px-1.5 py-0.5 rounded bg-emerald-100 font-mono text-xs">
              {exportResult.exportDir}
            </code>
            . Upload or push this folder to Cloudflare Pages / GitHub Pages to publish online.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("queue")}
          className={`px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 ${
            tab === "queue"
              ? "bg-indigo-600 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Globe className="w-4 h-4" /> Public Review Queue ({queuePosts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 ${
            tab === "all"
              ? "bg-indigo-600 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Users className="w-4 h-4" /> All Family Posts ({initialPosts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("launchpad")}
          className={`px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 ${
            tab === "launchpad"
              ? "bg-indigo-600 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Rocket className="w-4 h-4" /> Kids&apos; Launchpad
        </button>
        <button
          type="button"
          onClick={() => setTab("wifi")}
          className={`px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 ${
            tab === "wifi"
              ? "bg-indigo-600 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Wifi className="w-4 h-4" /> Wi-Fi Pass
          {wifiPendingCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-400 text-slate-950">
              {wifiPendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 ${
            tab === "settings"
              ? "bg-indigo-600 text-white"
              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          }`}
        >
          <Settings className="w-4 h-4" /> Site Names & Family Accounts
        </button>
      </div>

      {/* Tab 1: Public Review Queue */}
      {tab === "queue" && (
        <div className="space-y-3">
          {queuePosts.length === 0 ? (
            <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center text-stone-600">
              <p className="font-bold">No posts waiting for public review.</p>
              <p className="text-sm mt-1">
                When a kid checks &ldquo;Submit for Anonymous Public Space&rdquo; (or you pick any post from the All Family Posts tab), it will appear here.
              </p>
            </div>
          ) : (
            queuePosts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span>
                      {p.author_avatar} {p.author_name}
                    </span>
                    <span className="text-stone-400">→</span>
                    <span className="text-indigo-600">Pen name: {p.author_pen_name}</span>
                    {p.public_status === "pending" ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Needs Review
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Approved
                      </span>
                    )}
                  </div>
                  <div className="font-extrabold text-base mt-1 text-stone-900">
                    {p.title}
                  </div>
                </div>

                <Link
                  href={`/admin/review/${p.id}`}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" /> Review & Blur Photos
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: All Family Posts (Including Private) */}
      {tab === "all" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAuthorFilter("all")}
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                authorFilter === "all"
                  ? "bg-stone-900 text-white"
                  : "bg-white border border-stone-200 text-stone-700"
              }`}
            >
              Everyone
            </button>
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setAuthorFilter(u.username)}
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  authorFilter === u.username
                    ? "bg-stone-900 text-white"
                    : "bg-white border border-stone-200 text-stone-700"
                }`}
              >
                {u.avatar_emoji} {u.display_name}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredPosts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold">
                      {p.author_avatar} {p.author_name}
                    </span>
                    <span className="text-stone-400">
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    {p.visibility === "private" ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Private
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-bold">
                        Family
                      </span>
                    )}
                    {p.public_status !== "none" && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold">
                        Public: {p.public_status}
                      </span>
                    )}
                  </div>
                  <div className="font-extrabold text-stone-900 mt-1">{p.title}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/post/${p.id}`}
                    className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Read
                  </Link>
                  <Link
                    href={`/admin/review/${p.id}`}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Review / Public
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Kids' Launchpad */}
      {tab === "launchpad" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Shared Family Tools */}
          <form
            onSubmit={saveLaunchpadTools}
            className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-lg text-stone-900">
                  Shared Family Tools
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Shown on kids&apos; homepages. The Audiobookshelf URL is also used for live &ldquo;Continue Listening&rdquo;.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setTools((prev) => [
                    ...prev,
                    {
                      id: `tool_${Date.now().toString(36)}`,
                      label: "",
                      url: "https://",
                      icon: "🌐",
                    },
                  ])
                }
                disabled={tools.length >= 12}
                className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tool
              </button>
            </div>

            <div className="space-y-2.5">
              {tools.map((tool, idx) => (
                <div
                  key={tool.id}
                  className="rounded-xl border border-stone-200 p-3 space-y-2 bg-stone-50/50"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tool.icon}
                      onChange={(e) => {
                        setToolsSaved(false);
                        setTools((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, icon: e.target.value } : t
                          )
                        );
                      }}
                      className="w-12 text-center rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-base"
                      title="Emoji icon"
                      maxLength={8}
                    />
                    <input
                      type="text"
                      value={tool.label}
                      onChange={(e) => {
                        setToolsSaved(false);
                        setTools((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, label: e.target.value } : t
                          )
                        );
                      }}
                      placeholder="Tool name (e.g. Audiobookshelf)"
                      className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-semibold text-stone-900"
                      maxLength={32}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setToolsSaved(false);
                        setTools((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove tool"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tool.url}
                    onChange={(e) => {
                      setToolsSaved(false);
                      setTools((prev) =>
                        prev.map((t, i) =>
                          i === idx ? { ...t, url: e.target.value } : t
                        )
                      );
                    }}
                    placeholder="http://192.168.4.20:13378 or https://..."
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono text-stone-700"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              {toolsSaved ? (
                <span className="text-xs font-bold text-emerald-600">
                  ✓ Launchpad tools saved!
                </span>
              ) : (
                <span className="text-xs text-stone-400">
                  Never exported to the public static site.
                </span>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold"
              >
                Save Shared Tools
              </button>
            </div>
          </form>

          {/* Per-Kid Controls & Audiobookshelf Tokens */}
          <div className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
            <div>
              <h2 className="font-extrabold text-lg text-stone-900">
                Per-Kid Access &amp; Audiobookshelf
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Choose which tools appear per kid, toggle custom shortcuts, and paste each kid&apos;s Audiobookshelf API token for live Continue Listening.
              </p>
            </div>

            {users
              .filter((u) => u.role === "author")
              .map((kid) => (
                <div
                  key={kid.id}
                  className="rounded-xl border border-stone-200 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-sm text-stone-900 flex items-center gap-1.5">
                      <span className="text-lg">{kid.avatar_emoji}</span>
                      {kid.display_name}
                      <span className="text-xs font-normal text-stone-400">
                        (@{kid.username})
                      </span>
                    </div>
                    {kidSavedId === kid.id && (
                      <span className="text-xs font-bold text-emerald-600">
                        ✓ Saved
                      </span>
                    )}
                  </div>

                  {/* Shared tool checkboxes */}
                  <div className="flex flex-wrap gap-1.5">
                    {tools.map((tool) => {
                      const visible = !kid.launchpad_hidden.includes(tool.id);
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            const nextHidden = visible
                              ? [...kid.launchpad_hidden, tool.id]
                              : kid.launchpad_hidden.filter((id) => id !== tool.id);
                            void patchKidLaunchpad(kid.id, {
                              launchpad_hidden: nextHidden,
                            });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                            visible
                              ? "bg-indigo-50 border-indigo-300 text-indigo-800"
                              : "bg-stone-50 border-stone-200 text-stone-400 line-through"
                          }`}
                        >
                          {tool.icon} {tool.label || "Untitled"}
                        </button>
                      );
                    })}
                  </div>

                  {/* Allow custom shortcuts toggle */}
                  <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kid.allow_custom_shortcuts}
                      onChange={(e) =>
                        void patchKidLaunchpad(kid.id, {
                          allow_custom_shortcuts: e.target.checked,
                        })
                      }
                      className="rounded border-stone-300 text-indigo-600"
                    />
                    Allow {kid.display_name} to add custom shortcuts (up to 6)
                  </label>

                  {/* Show kid's custom shortcuts if any */}
                  {kid.launchpad_custom.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase text-stone-400">
                        Custom shortcuts added by {kid.display_name}:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {kid.launchpad_custom.map((cs) => (
                          <span
                            key={cs.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 text-xs text-stone-700"
                            title={cs.url}
                          >
                            {cs.icon} {cs.label}
                            <button
                              type="button"
                              onClick={() =>
                                void patchKidLaunchpad(kid.id, {
                                  launchpad_custom: kid.launchpad_custom.filter(
                                    (x) => x.id !== cs.id
                                  ),
                                })
                              }
                              className="text-stone-400 hover:text-rose-600 ml-0.5"
                              title="Remove shortcut"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Audiobookshelf API Token */}
                  <div className="pt-2 border-t border-stone-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-700 inline-flex items-center gap-1">
                        <Headphones className="w-3.5 h-3.5 text-indigo-500" />
                        Audiobookshelf API Token
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          kid.has_abs_token ? "text-emerald-600" : "text-stone-400"
                        }`}
                      >
                        {kid.has_abs_token ? "✓ Connected" : "Not set"}
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="password"
                        value={absTokenDrafts[kid.id] || ""}
                        onChange={(e) =>
                          setAbsTokenDrafts((prev) => ({
                            ...prev,
                            [kid.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          kid.has_abs_token
                            ? "Paste new token to replace..."
                            : "Paste Audiobookshelf user API token..."
                        }
                        className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const tok = (absTokenDrafts[kid.id] || "").trim();
                          if (!tok) return;
                          void patchKidLaunchpad(kid.id, { abs_api_token: tok });
                          setAbsTokenDrafts((prev) => ({ ...prev, [kid.id]: "" }));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                      >
                        Save
                      </button>
                      {kid.has_abs_token && (
                        <button
                          type="button"
                          onClick={() =>
                            void patchKidLaunchpad(kid.id, { abs_api_token: "" })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-rose-50 hover:text-rose-600 text-xs font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Tab 3: Site Names & Accounts */}
      {tab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={saveSettings}
            className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4"
          >
            <h2 className="font-extrabold text-lg text-stone-900">
              Editable Site Names
            </h2>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                Home LAN Site Name
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                Home LAN Tagline
              </label>
              <input
                type="text"
                value={siteTagline}
                onChange={(e) => setSiteTagline(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900"
              />
            </div>
            <hr className="border-stone-200" />
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                Anonymous Public Space Name (Static Export)
              </label>
              <input
                type="text"
                value={publicSiteName}
                onChange={(e) => setPublicSiteName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                Anonymous Public Space Tagline
              </label>
              <input
                type="text"
                value={publicSiteTagline}
                onChange={(e) => setPublicSiteTagline(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900"
              />
            </div>
            <hr className="border-stone-200" />
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1">
                Phone Alert Webhook for Kids&apos; Notes (Optional)
              </label>
              <input
                type="text"
                value={parentNotifyWebhook}
                onChange={(e) => setParentNotifyWebhook(e.target.value)}
                placeholder="https://ntfy.sh/your-family-topic (or Discord / Telegram URL)"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-mono text-stone-900"
              />
              <p className="text-[11px] text-stone-400 mt-1">
                Pings your phone instantly when a kid sends a note to Mom &amp; Dad. Leave blank to use the in-app Parent Inbox only.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2">
              {settingsSaved ? (
                <span className="text-xs font-bold text-emerald-600">
                  ✓ Site names updated!
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold"
              >
                Save Site Names
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white border border-stone-200 p-5 space-y-3">
            <h2 className="font-extrabold text-lg text-stone-900">
              Family Accounts & Storage
            </h2>
            {users.map((u) => (
              <div
                key={u.id}
                className="rounded-xl border border-stone-200 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{u.avatar_emoji}</span>
                    <div>
                      <div className="font-bold text-sm text-stone-900">
                        {u.display_name}{" "}
                        <span className="text-xs font-normal text-stone-400">
                          (@{u.username} · {u.role})
                        </span>
                      </div>
                      <div className="text-xs text-stone-500">
                        {u.post_count} posts · {formatBytes(u.storage_bytes)} media
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetId(resetId === u.id ? null : u.id);
                      setResetPw("");
                    }}
                    className="px-2.5 py-1 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Reset PW
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-stone-500 shrink-0">Pen name:</span>
                  <input
                    type="text"
                    defaultValue={u.pen_name}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== u.pen_name) {
                        void updatePenName(u.id, e.target.value.trim());
                      }
                    }}
                    className="flex-1 rounded-lg border border-stone-200 px-2 py-1 text-xs text-stone-900"
                  />
                </div>

                {resetId === u.id && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="password"
                      value={resetPw}
                      onChange={(e) => setResetPw(e.target.value)}
                      placeholder="New password (min 4 chars)"
                      className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => handlePasswordReset(u.id)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Wi-Fi Pass */}
      {tab === "wifi" && (
        <WifiPassAdminTab onPendingCountChange={setWifiPendingCount} />
      )}

      {/* Live Preview Modal for Exported Anonymous Static Site */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[88vh] rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col border border-slate-200">
            <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Eye className="w-4 h-4 text-emerald-400" />
                Live Preview — Anonymous Public Static Site (public-export/)
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/admin/export-preview/index.html"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open in Tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/15"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              key={previewNonce}
              src={`/api/admin/export-preview/index.html?v=${previewNonce}`}
              title="Public Static Space Preview"
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
