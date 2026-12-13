"use client";

import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  Headphones,
  Music,
  Pencil,
  Play,
  Plus,
  Rocket,
  Search,
  X,
} from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import {
  SHORTCUT_EMOJIS,
  sanitizeHttpUrl,
  type LaunchpadTool,
} from "@/lib/launchpad";

interface AbsContinueItem {
  id: string;
  title: string;
  author: string;
  progressPct: number;
  currentTime: number;
  duration: number;
  resumeUrl: string;
  coverUrl: string;
}

function formatRemaining(currentTime: number, duration: number): string {
  const rem = Math.max(0, Math.round(duration - currentTime));
  if (!duration || rem <= 0) return "";
  const hrs = Math.floor(rem / 3600);
  const mins = Math.floor((rem % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

export default function LaunchpadWidget({
  ownerUsername,
  ownerName,
  familyTools,
  initialCustomShortcuts,
  allowCustomShortcuts,
  hasAbsToken,
  spotifyEmbedUrl,
  isOwner,
  theme,
}: {
  ownerUsername: string;
  ownerName: string;
  familyTools: LaunchpadTool[];
  initialCustomShortcuts: LaunchpadTool[];
  allowCustomShortcuts: boolean;
  hasAbsToken: boolean;
  spotifyEmbedUrl: string | null;
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [customShortcuts, setCustomShortcuts] = useState<LaunchpadTool[]>(
    initialCustomShortcuts
  );
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newIcon, setNewIcon] = useState("🌐");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const [absItem, setAbsItem] = useState<AbsContinueItem | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  function handleGoogleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    window.open(
      `https://www.google.com/search?safe=active&q=${encodeURIComponent(q)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setSearchQuery("");
  }

  useEffect(() => {
    if (!hasAbsToken) return;
    let cancelled = false;
    fetch(`/api/launchpad/abs?username=${encodeURIComponent(ownerUsername)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { item: null }))
      .then((data) => {
        if (!cancelled && data?.item) {
          setAbsItem(data.item);
        }
      })
      .catch(() => {
        // Silently ignore when Audiobookshelf is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, [hasAbsToken, ownerUsername]);

  async function saveCustomShortcuts(next: LaunchpadTool[]) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ launchpad_custom: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Could not save shortcut.");
        return false;
      }
      const data = await res.json();
      if (Array.isArray(data?.user?.launchpad_custom)) {
        setCustomShortcuts(data.user.launchpad_custom);
      } else {
        setCustomShortcuts(next);
      }
      return true;
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const label = newLabel.trim().slice(0, 32);
    const cleanUrl = sanitizeHttpUrl(newUrl);
    if (!label) {
      setErrorMsg("Give your shortcut a short name.");
      return;
    }
    if (!cleanUrl) {
      setErrorMsg("Enter a valid web address (e.g. scratch.mit.edu).");
      return;
    }
    if (customShortcuts.length >= 6) {
      setErrorMsg("You can have up to 6 custom shortcuts.");
      return;
    }
    const next: LaunchpadTool[] = [
      ...customShortcuts,
      {
        id: `custom_${Date.now().toString(36)}`,
        label,
        url: cleanUrl,
        icon: newIcon || "🌐",
      },
    ];
    const ok = await saveCustomShortcuts(next);
    if (ok) {
      setNewLabel("");
      setNewUrl("");
      setNewIcon("🌐");
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    const next = customShortcuts.filter((s) => s.id !== id);
    await saveCustomShortcuts(next);
    if (next.length === 0) setEditing(false);
  }

  const hasAnyTile = familyTools.length > 0 || customShortcuts.length > 0;
  const showLaunchpadBar = true;
  const showMediaRow = Boolean(absItem || spotifyEmbedUrl);

  if (!showLaunchpadBar && !showMediaRow) return null;

  const isDark = theme.isDark;
  const tileClass = isDark
    ? "bg-white/10 hover:bg-white/20 border-white/15 text-white"
    : "bg-black/[0.04] hover:bg-black/[0.08] border-black/10 text-inherit";
  const inputClass = isDark
    ? "w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-900/80 text-white text-sm"
    : "w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm";

  return (
    <section className="space-y-3.5">
      {showLaunchpadBar && (
        <div
          className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div
              className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.textMuted}`}
            >
              <Rocket className="w-3.5 h-3.5" />
              {isOwner ? "My Launchpad" : `${ownerName}'s Launchpad`}
            </div>

            {isOwner && allowCustomShortcuts && (
              <div className="flex items-center gap-1.5">
                {customShortcuts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing((v) => !v);
                      setAdding(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                      editing
                        ? "bg-indigo-600 text-white"
                        : isDark
                          ? "bg-white/10 hover:bg-white/20 text-slate-200"
                          : "bg-black/5 hover:bg-black/10"
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    {editing ? "Done" : "Edit"}
                  </button>
                )}
                {customShortcuts.length < 6 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdding((v) => !v);
                      setEditing(false);
                      setErrorMsg("");
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                      adding
                        ? "bg-indigo-600 text-white"
                        : isDark
                          ? "bg-white/10 hover:bg-white/20 text-slate-200"
                          : "bg-black/5 hover:bg-black/10"
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Shortcut
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Google Search Bar (opens results in a new tab, keeps blog open) */}
          <form onSubmit={handleGoogleSearch} className="mb-3">
            <div
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-indigo-500/50 transition ${
                isDark
                  ? "bg-slate-900/75 border-white/15"
                  : "bg-black/[0.03] border-black/10"
              }`}
            >
              <Search className="w-4 h-4 opacity-55 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Google..."
                aria-label="Search Google in a new tab"
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm outline-none placeholder:opacity-60"
              />
              <button
                type="submit"
                disabled={!searchQuery.trim()}
                title="Search Google in a new tab"
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0 transition disabled:opacity-35"
              >
                Go
              </button>
            </div>
          </form>

          {/* Launchpad Tiles (2-col sidebar grid) */}
          {hasAnyTile && (
            <div className="grid grid-cols-2 gap-2">
            {familyTools.map((tool) => (
              <a
                key={tool.id}
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex items-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition hover:-translate-y-0.5 shadow-sm min-w-0 ${tileClass}`}
              >
                <span className="text-base leading-none shrink-0">{tool.icon}</span>
                <span className="truncate flex-1">{tool.label}</span>
                <ExternalLink className="w-3 h-3 opacity-35 group-hover:opacity-90 transition shrink-0" />
              </a>
            ))}

            {customShortcuts.map((item) => (
              <div key={item.id} className="relative min-w-0">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed text-xs sm:text-sm font-bold transition hover:-translate-y-0.5 min-w-0 ${tileClass} ${
                    editing ? "pr-7" : ""
                  }`}
                >
                  <span className="text-base leading-none shrink-0">{item.icon}</span>
                  <span className="truncate flex-1">{item.label}</span>
                  {!editing && (
                    <ExternalLink className="w-3 h-3 opacity-35 group-hover:opacity-90 transition shrink-0" />
                  )}
                </a>
                {editing && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemove(item.id)}
                    title="Remove shortcut"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
          )}

          {/* Inline Add Shortcut Form */}
          {adding && isOwner && allowCustomShortcuts && (
            <form
              onSubmit={handleAdd}
              className={`mt-3 pt-3 border-t space-y-2.5 ${
                isDark ? "border-white/10" : "border-black/10"
              }`}
            >
              <div className="flex flex-wrap gap-1">
                {SHORTCUT_EMOJIS.map((emoji, idx) => (
                  <button
                    key={`${emoji}_${idx}`}
                    type="button"
                    onClick={() => setNewIcon(emoji)}
                    className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition ${
                      newIcon === emoji
                        ? "bg-indigo-600 ring-2 ring-indigo-400"
                        : isDark
                          ? "bg-white/10 hover:bg-white/20"
                          : "bg-black/5 hover:bg-black/10"
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Shortcut name (e.g. Scratch)"
                  maxLength={32}
                  className={inputClass}
                />
                <input
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Website (e.g. scratch.mit.edu)"
                  maxLength={300}
                  className={inputClass}
                />
              </div>
              {errorMsg && (
                <p className="text-xs font-bold text-rose-500">{errorMsg}</p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Shortcut"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    setErrorMsg("");
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    isDark
                      ? "bg-white/10 hover:bg-white/20 text-slate-200"
                      : "bg-black/5 hover:bg-black/10"
                  }`}
                >
                  Cancel
                </button>
                <span className={`text-[11px] ml-auto ${theme.textMuted}`}>
                  {customShortcuts.length}/6 custom shortcuts
                </span>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Optional Live Media Stack: Audiobookshelf Continue Listening + Spotify Soundtrack */}
      {showMediaRow && (
        <div className="space-y-3.5">
          {absItem && (
            <div
              className={`rounded-2xl border p-3.5 flex items-center gap-3 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-indigo-500/15 border border-black/10 shrink-0 flex items-center justify-center">
                {!coverFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={absItem.coverUrl}
                    alt={absItem.title}
                    onError={() => setCoverFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Headphones className="w-6 h-6 opacity-60" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className={`text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${theme.textMuted}`}
                >
                  <Headphones className="w-3 h-3" /> Continue Listening
                </div>
                <div className="font-extrabold text-xs sm:text-sm truncate mt-0.5">
                  {absItem.title}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-black/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${absItem.progressPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-bold shrink-0 ${theme.textMuted}`}
                  >
                    {absItem.progressPct}%
                  </span>
                </div>
              </div>

              <a
                href={absItem.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow transition"
              >
                <Play className="w-3 h-3 fill-current" /> Play
              </a>
            </div>
          )}

          {spotifyEmbedUrl && (
            <div
              className={`rounded-2xl border p-3 ${theme.cardBg} ${theme.cardBorder}`}
            >
              <div
                className={`text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 mb-2 px-1 ${theme.textMuted}`}
              >
                <Music className="w-3 h-3" /> My Soundtrack
              </div>
              <iframe
                src={spotifyEmbedUrl}
                width="100%"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-xl border-0"
                title="My Soundtrack on Spotify"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
