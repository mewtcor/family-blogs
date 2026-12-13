"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  EyeOff,
  Trash2,
  CheckCircle2,
  XCircle,
  Save,
  AlertTriangle,
} from "lucide-react";
import RichEditor from "./RichEditor";
import ImageBlurModal from "./ImageBlurModal";

interface ReviewPost {
  id: number;
  title: string;
  content_html: string;
  public_title: string | null;
  public_html: string | null;
  public_notes: string | null;
  public_status: string;
  author_name: string;
  author_pen_name: string;
}

export default function ReviewStudio({
  post,
  familyNames = [],
}: {
  post: ReviewPost;
  familyNames?: string[];
}) {
  const router = useRouter();
  const [publicTitle, setPublicTitle] = useState(
    post.public_title || post.title
  );
  const [publicHtml, setPublicHtml] = useState(
    post.public_html || post.content_html
  );
  const [notes, setNotes] = useState(post.public_notes || "");
  const [status, setStatus] = useState(post.public_status);
  const [blurTarget, setBlurTarget] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Extract all /api/media/... image URLs currently in publicHtml
  const imageUrls = useMemo(() => {
    const matches = Array.from(
      publicHtml.matchAll(/<img[^>]+src="(\/api\/media\/(?:uploads|redacted)\/[^"]+)"/g)
    ).map((m) => m[1]);
    return Array.from(new Set(matches));
  }, [publicHtml]);

  const videoUrls = useMemo(() => {
    const matches = Array.from(
      publicHtml.matchAll(/<video[^>]+src="(\/api\/media\/(?:uploads|redacted)\/[^"]+)"/g)
    ).map((m) => m[1]);
    return Array.from(new Set(matches));
  }, [publicHtml]);

  // Smart Privacy Scanner: checks for real names, contact/location info, and unblurred original photos
  const privacyWarnings = useMemo(() => {
    const warnings: string[] = [];
    const plain = `${publicTitle} ${publicHtml.replace(/<[^>]+>/g, " ")}`;

    for (const name of familyNames) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      if (re.test(plain)) {
        warnings.push(`Mentions family name "${name}"`);
      }
    }

    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(plain)) {
      warnings.push("Contains an email address");
    }
    if (/\b(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}\b/.test(plain)) {
      warnings.push("Contains a phone-like number");
    }
    const locMatch = /\b(school|street|road|avenue|drive|address|teacher|suburb)\b/i.exec(plain);
    if (locMatch) {
      warnings.push(`Mentions location/school keyword "${locMatch[1]}"`);
    }

    const unblurred = imageUrls.filter((u) => u.startsWith("/api/media/uploads/"));
    if (unblurred.length > 0) {
      warnings.push(
        `${unblurred.length} original photo(s) not blurred yet — verify no faces, uniforms, or signs are visible`
      );
    }

    return warnings;
  }, [publicTitle, publicHtml, familyNames, imageUrls]);

  function replaceImageUrl(oldUrl: string, newUrl: string) {
    setPublicHtml((prev) => prev.split(oldUrl).join(newUrl));
  }

  function removeMediaTag(url: string, tag: "img" | "video") {
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex =
      tag === "img"
        ? new RegExp(`<img[^>]+src="${escaped}"[^>]*>`, "g")
        : new RegExp(`<video[^>]+src="${escaped}"[^>]*>.*?</video>`, "g");
    setPublicHtml((prev) => prev.replace(regex, ""));
  }

  async function saveDecision(nextStatus: "pending" | "approved" | "rejected") {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/review/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          public_title: publicTitle,
          public_html: publicHtml,
          public_notes: notes,
          public_status: nextStatus,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        alert(d.error || "Save failed");
        return;
      }
      setStatus(nextStatus);
      router.push("/admin");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 text-indigo-950 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Parent Privacy & Redaction Studio
          </div>
          <p className="text-sm mt-1">
            LAN Author: <strong>{post.author_name}</strong> → Public Anonymous Author:{" "}
            <strong className="text-indigo-700">{post.author_pen_name}</strong>
          </p>
          <p className="text-xs text-indigo-800/80 mt-0.5">
            Edits and blurred photos here ONLY affect the anonymous public static export — {post.author_name}&apos;s original LAN post stays untouched.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white border border-indigo-200 uppercase">
          Status: {status}
        </span>
      </div>

      {/* Smart Privacy Scanner Alert */}
      {privacyWarnings.length > 0 ? (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 text-amber-950 space-y-1.5">
          <div className="font-extrabold text-sm flex items-center gap-1.5 text-amber-800">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Smart Privacy Scanner ({privacyWarnings.length}{" "}
            {privacyWarnings.length === 1 ? "item" : "items"} to double-check)
          </div>
          <ul className="list-disc pl-5 text-xs space-y-0.5">
            {privacyWarnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Smart Privacy Scanner: No family names, emails, location keywords, or unblurred photos detected!
        </div>
      )}

      {/* Media Redaction Panel */}
      {(imageUrls.length > 0 || videoUrls.length > 0) && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="font-extrabold text-base text-slate-900 mb-3">
            Media Check ({imageUrls.length} photos, {videoUrls.length} videos)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {imageUrls.map((url) => (
              <div
                key={url}
                className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt="Post media"
                  className="w-full h-40 object-cover bg-slate-200"
                />
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setBlurTarget(url)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Blur Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMediaTag(url, "img")}
                    title="Remove from public copy"
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {videoUrls.map((url) => (
              <div
                key={url}
                className="rounded-xl border border-slate-200 overflow-hidden bg-slate-900 text-white flex flex-col"
              >
                <video src={url} controls className="w-full h-40 object-cover" />
                <div className="p-2.5 flex items-center justify-between gap-2 bg-slate-50 text-slate-800">
                  <span className="text-[11px] font-semibold">Video clip</span>
                  <button
                    type="button"
                    onClick={() => removeMediaTag(url, "video")}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Keep LAN-Only
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Public Title & Redacted Content Editor */}
      <section className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Public Title (remove any real names or locations)
        </label>
        <input
          type="text"
          value={publicTitle}
          onChange={(e) => setPublicTitle(e.target.value)}
          className="w-full text-2xl font-extrabold rounded-2xl bg-white border border-slate-300 px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 pt-2">
          Public Post Content (edit or redact personal details below)
        </label>
        <RichEditor value={publicHtml} onChange={setPublicHtml} isDark={false} />
      </section>

      {/* Parent Notes */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Parent Review Note (internal only, never exported)
        </label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Blurred school logo and removed street name"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
        />
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => saveDecision("rejected")}
          className="px-4 py-2.5 rounded-xl text-sm font-bold border border-rose-300 text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1.5"
        >
          <XCircle className="w-4 h-4" /> Keep LAN-Only
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveDecision("pending")}
            className="px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save Review Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveDecision("approved")}
            className="px-6 py-2.5 rounded-xl text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Saving..." : "Approve for Static Public Export"}
          </button>
        </div>
      </div>

      <ImageBlurModal
        imageUrl={blurTarget}
        onClose={() => setBlurTarget(null)}
        onSaved={(newUrl) => {
          if (blurTarget) {
            replaceImageUrl(blurTarget, newUrl);
          }
        }}
      />
    </div>
  );
}
