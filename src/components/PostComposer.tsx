"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Trash2,
  Star,
  ImagePlus,
  Pin,
  Loader2,
  X,
  RotateCcw,
  Wifi,
  CheckCircle2,
} from "lucide-react";
import RichEditor from "./RichEditor";
import {
  MOOD_OPTIONS,
  POST_TEMPLATES,
  type ThemeConfig,
} from "@/lib/themes";

export interface ComposerWifiGoal {
  enabled: boolean;
  min_words: number;
  require_approval: boolean;
  already_unlocked: boolean;
}

interface ExistingPost {
  id: number;
  title: string;
  content_html: string;
  cover_image?: string | null;
  pinned?: boolean;
  series_name?: string | null;
  template_type: string;
  mood: string | null;
  rating: number | null;
  tags: string[];
  visibility: string;
  public_status: string;
}

export default function PostComposer({
  existing,
  theme,
  penName,
  existingSeries = [],
  wifiGoal,
}: {
  existing?: ExistingPost;
  theme: ThemeConfig;
  penName: string;
  existingSeries?: string[];
  wifiGoal?: ComposerWifiGoal;
}) {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [templateType, setTemplateType] = useState(
    existing?.template_type || "free"
  );
  const [title, setTitle] = useState(existing?.title || "");
  const [html, setHtml] = useState(existing?.content_html || "<p></p>");
  const [coverImage, setCoverImage] = useState<string | null>(
    existing?.cover_image || null
  );
  const [uploadingCover, setUploadingCover] = useState(false);
  const [pinned, setPinned] = useState(Boolean(existing?.pinned));
  const [seriesName, setSeriesName] = useState(existing?.series_name || "");
  const [mood, setMood] = useState(existing?.mood || "");
  const [rating, setRating] = useState<number>(existing?.rating || 0);
  const [tagsInput, setTagsInput] = useState((existing?.tags || []).join(", "));
  const [saving, setSaving] = useState(false);

  // Auto-save drafts for new posts
  const draftKey = `fb_draft_${penName}`;
  const [pendingDraft, setPendingDraft] = useState<{
    title: string;
    html: string;
    coverImage: string | null;
    mood: string;
    rating: number;
    tagsInput: string;
    templateType: string;
    savedAt: string;
  } | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (existing) return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.title?.trim() || (parsed.html && parsed.html !== "<p></p>"))) {
          setPendingDraft(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [existing, draftKey]);

  useEffect(() => {
    if (existing) return;
    if (!title.trim() && (!html || html === "<p></p>")) return;
    const timer = window.setTimeout(() => {
      try {
        const savedAt = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({
            title,
            html,
            coverImage,
            mood,
            rating,
            tagsInput,
            templateType,
            savedAt,
          })
        );
        setDraftSavedAt(savedAt);
      } catch {
        // ignore quota errors
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [existing, draftKey, title, html, coverImage, mood, rating, tagsInput, templateType]);

  function restoreDraft() {
    if (!pendingDraft) return;
    setTitle(pendingDraft.title || "");
    setHtml(pendingDraft.html || "<p></p>");
    setCoverImage(pendingDraft.coverImage || null);
    setMood(pendingDraft.mood || "");
    setRating(pendingDraft.rating || 0);
    setTagsInput(pendingDraft.tagsInput || "");
    setTemplateType(pendingDraft.templateType || "free");
    setPendingDraft(null);
  }

  function discardDraft() {
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
    setPendingDraft(null);
    setDraftSavedAt(null);
  }

  function applyTemplate(id: (typeof POST_TEMPLATES)[number]["id"]) {
    const tpl = POST_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTemplateType(tpl.id);
    if (!existing) {
      if (tpl.defaultTitle) setTitle(tpl.defaultTitle);
      setHtml(tpl.initialHtml);
    }
  }

  async function uploadCover(file: File) {
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file.name);
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Cover upload failed");
        return;
      }
      setCoverImage(data.url);
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);

      const payload = {
        title: title.trim() || "Untitled Post",
        content_html: html,
        cover_image: coverImage,
        pinned,
        series_name: seriesName.trim() || null,
        template_type: templateType,
        mood: mood || null,
        rating: templateType === "review" && rating > 0 ? rating : null,
        tags,
        visibility: "private",
      };

      const url = existing ? `/api/posts/${existing.id}` : "/api/posts";
      const method = existing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Could not save post.");
        return;
      }

      if (!existing) {
        try {
          window.localStorage.removeItem(draftKey);
        } catch {
          // ignore
        }
      }
      const id = existing ? existing.id : data.post.id;
      const wp = data.wifi_pass;
      if (wp && wp.applicable) {
        if (wp.status === "unlocked" || wp.status === "pending") {
          alert(wp.message || "Wi-Fi Pass updated!");
        } else if (wp.status === "needs_more" && wp.message) {
          alert(`Post saved! Note: ${wp.message}`);
        }
      }
      router.push(`/post/${id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!existing) return;
    if (!confirm("Delete this post permanently?")) return;
    const res = await fetch(`/api/posts/${existing.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  const inputClass = theme.isDark
    ? "w-full rounded-xl bg-slate-900/80 border border-slate-700 px-3.5 py-2.5 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
    : "w-full rounded-xl bg-white border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400";

  const liveWordCount = React.useMemo(() => {
    const plain = html
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const m = plain.match(/[a-zA-Z0-9''-]+/g);
    return m ? m.length : 0;
  }, [html]);

  const showWifiGoal = Boolean(wifiGoal?.enabled && !wifiGoal.already_unlocked);
  const wifiPct = showWifiGoal
    ? Math.min(100, Math.round((liveWordCount / Math.max(1, wifiGoal!.min_words)) * 100))
    : 0;
  const wifiReady = showWifiGoal && liveWordCount >= wifiGoal!.min_words;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl mx-auto">
      {/* Live Wi-Fi Pass Progress Bar */}
      {showWifiGoal && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm transition ${
            wifiReady
              ? "bg-emerald-500/15 border-emerald-400/50"
              : "bg-indigo-500/10 border-indigo-400/40"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="font-extrabold flex items-center gap-1.5">
              {wifiReady ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <Wifi className="w-4 h-4 text-indigo-500" />
              )}
              <span>
                {wifiReady
                  ? wifiGoal!.require_approval
                    ? "Goal reached! Publish to send for Mom & Dad's Wi-Fi approval!"
                    : "Goal reached! Publish to unlock today's Wi-Fi! 🎉"
                  : `Today's Internet Pass: write ${wifiGoal!.min_words - liveWordCount} more ${
                      wifiGoal!.min_words - liveWordCount === 1 ? "word" : "words"
                    } to unlock Wi-Fi`}
              </span>
            </div>
            <span className="text-xs font-extrabold tabular-nums">
              {liveWordCount} / {wifiGoal!.min_words} words
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                wifiReady ? "bg-emerald-500" : "bg-indigo-500"
              }`}
              style={{ width: `${wifiPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Unsaved Draft Restore Banner */}
      {pendingDraft && (
        <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <span className="font-extrabold text-amber-500 mr-1.5">
              📝 Unsaved draft found
            </span>
            <span className={theme.textMuted}>
              (saved at {pendingDraft.savedAt}
              {pendingDraft.title ? ` — "${pendingDraft.title}"` : ""})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={restoreDraft}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restore Draft
            </button>
            <button
              type="button"
              onClick={discardDraft}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold opacity-70 hover:opacity-100"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Template Picker (for new posts) */}
      {!existing && (
        <div>
          <p
            className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${theme.textMuted}`}
          >
            Pick a starter template (optional)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {POST_TEMPLATES.map((tpl) => {
              const active = templateType === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className={`text-left rounded-2xl border p-3 transition ${
                    active
                      ? "border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-500/10"
                      : `${theme.cardBg} ${theme.cardBorder} hover:border-indigo-400/50`
                  }`}
                >
                  <div className="text-2xl">{tpl.emoji}</div>
                  <div className="font-bold text-xs mt-1">{tpl.name}</div>
                  <div
                    className={`text-[11px] mt-0.5 line-clamp-2 ${theme.textMuted}`}
                  >
                    {tpl.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Cover Photo */}
      <div>
        {coverImage ? (
          <div className="relative rounded-2xl overflow-hidden border border-current/15 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage}
              alt="Post cover"
              className="w-full h-56 object-cover"
            />
            <div className="absolute top-3 right-3 flex gap-2">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-black/65 hover:bg-black/80 text-white text-xs font-bold backdrop-blur-sm"
              >
                Change Cover
              </button>
              <button
                type="button"
                onClick={() => setCoverImage(null)}
                className="p-1.5 rounded-xl bg-rose-500/90 hover:bg-rose-500 text-white"
                title="Remove cover photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            disabled={uploadingCover}
            className={`px-3.5 py-2 rounded-xl border border-dashed text-xs font-bold inline-flex items-center gap-1.5 transition hover:border-indigo-400 ${theme.cardBg} ${theme.cardBorder} ${theme.textMuted}`}
          >
            {uploadingCover ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
            {uploadingCover ? "Uploading cover photo..." : "Add Cover Photo (optional)"}
          </button>
        )}
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void uploadCover(f);
            e.target.value = "";
          }}
        />
      </div>

      {/* Title */}
      <div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Give your post an awesome title..."
          className={`w-full text-2xl sm:text-3xl font-extrabold rounded-2xl border px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
            theme.isDark
              ? "bg-slate-900/80 border-slate-700 text-white placeholder-slate-500"
              : "bg-white border-slate-200 text-slate-900 placeholder-slate-400 shadow-sm"
          }`}
          required
        />
      </div>

      {/* Star Rating for Review Template */}
      {templateType === "review" && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center gap-3 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <span className="text-sm font-bold">Your Star Rating:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className="p-1 transition hover:scale-110"
              >
                <Star
                  className={`w-7 h-7 ${
                    n <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-400"
                  }`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <span className="text-sm font-bold text-amber-500">{rating}/5</span>
          )}
        </div>
      )}

      {/* Rich Block Editor */}
      <RichEditor value={html} onChange={setHtml} isDark={theme.isDark} />

      {/* Metadata, Pin & Optional Anonymous Public Publishing */}
      <div
        className={`rounded-2xl border p-5 grid grid-cols-1 md:grid-cols-2 gap-4 ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5">
            Mood
          </label>
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            className={inputClass}
          >
            <option value="">No mood selected</option>
            {MOOD_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5">
            Tags (comma separated)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="gaming, art, movie, weekend"
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5">
            🗂️ Story Series / Notebook (optional)
          </label>
          <input
            type="text"
            list="series-suggestions"
            value={seriesName}
            onChange={(e) => setSeriesName(e.target.value)}
            placeholder="e.g. Minecraft Survival Log, Comic Book Series, Holiday Diary..."
            className={inputClass}
          />
          {existingSeries.length > 0 && (
            <datalist id="series-suggestions">
              {existingSeries.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          )}
          <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
            Group related entries together to automatically add Previous / Next Chapter links!
          </p>
        </div>

        <div className="md:col-span-2 pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="mt-1 w-4 h-4 accent-amber-500 rounded"
            />
            <div>
              <span className="text-sm font-bold flex items-center gap-1.5">
                <Pin className="w-4 h-4 text-amber-500" />
                Pin to Top of My Space
              </span>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Keep this entry featured right at the top of your space.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3">
        {existing ? (
          <button
            type="button"
            onClick={handleDelete}
            className="px-4 py-2.5 rounded-xl text-sm font-bold text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Delete Post
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-3">
          {draftSavedAt && !existing && (
            <span className={`text-xs font-semibold ${theme.textMuted}`}>
              ✓ Draft auto-saved at {draftSavedAt}
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-2xl text-sm font-extrabold shadow-lg inline-flex items-center gap-2 transition hover:scale-105 disabled:opacity-50 ${theme.accentBg}`}
          >
            <Save className="w-4 h-4" />
            {saving
              ? "Saving..."
              : existing
                ? "Save Changes"
                : "Save Entry"}
          </button>
        </div>
      </div>
    </form>
  );
}
