"use client";

import React, { useRef, useState } from "react";
import { Pin, Plus, Trash2, ImagePlus, Palette, Loader2, X } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import type { PinboardItem, PinColorId } from "@/lib/space-widgets";
import DoodlePadModal from "./DoodlePadModal";

const NOTE_COLORS: Record<
  PinColorId,
  { cardLight: string; cardDark: string; dot: string }
> = {
  amber: {
    cardLight: "bg-amber-100 border-amber-300 text-amber-950",
    cardDark: "bg-amber-400/20 border-amber-400/40 text-amber-100",
    dot: "bg-amber-400",
  },
  pink: {
    cardLight: "bg-pink-100 border-pink-300 text-pink-950",
    cardDark: "bg-pink-400/20 border-pink-400/40 text-pink-100",
    dot: "bg-pink-400",
  },
  sky: {
    cardLight: "bg-sky-100 border-sky-300 text-sky-950",
    cardDark: "bg-sky-400/20 border-sky-400/40 text-sky-100",
    dot: "bg-sky-400",
  },
  mint: {
    cardLight: "bg-emerald-100 border-emerald-300 text-emerald-950",
    cardDark: "bg-emerald-400/20 border-emerald-400/40 text-emerald-100",
    dot: "bg-emerald-400",
  },
  lavender: {
    cardLight: "bg-purple-100 border-purple-300 text-purple-950",
    cardDark: "bg-purple-400/20 border-purple-400/40 text-purple-100",
    dot: "bg-purple-400",
  },
};

export default function PinboardWidget({
  initialItems,
  isOwner,
  theme,
}: {
  initialItems: PinboardItem[];
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [items, setItems] = useState<PinboardItem[]>(initialItems);
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [color, setColor] = useState<PinColorId>("amber");
  const [uploading, setUploading] = useState(false);
  const [doodleOpen, setDoodleOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOwner && items.length === 0) return null;

  async function persist(next: PinboardItem[]) {
    setItems(next);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinboard: next }),
    });
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    const next: PinboardItem[] = [
      {
        id: `pin_${Date.now()}`,
        kind: "note" as const,
        text: text.slice(0, 140),
        imageUrl: null,
        color,
        pinnedAt: new Date().toISOString(),
      },
      ...items,
    ].slice(0, 8);
    setNoteText("");
    setAdding(false);
    void persist(next);
  }

  async function uploadPinImage(file: File | Blob, isDoodle = false) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file instanceof File ? file.name : "pin-doodle.png");
      if (isDoodle) fd.append("isDoodle", "1");
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Upload failed");
        return;
      }
      const next: PinboardItem[] = [
        {
          id: `pin_${Date.now()}`,
          kind: "image" as const,
          text: noteText.trim().slice(0, 100),
          imageUrl: data.url,
          color,
          pinnedAt: new Date().toISOString(),
        },
        ...items,
      ].slice(0, 8);
      setNoteText("");
      setAdding(false);
      await persist(next);
    } finally {
      setUploading(false);
    }
  }

  function removePin(id: string) {
    if (!isOwner) return;
    void persist(items.filter((i) => i.id !== id));
  }

  return (
    <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 font-extrabold text-sm text-left"
        >
          <Pin className="w-4 h-4 text-rose-400" />
          <span>Mini Pinboard</span>
          {items.length > 0 && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${theme.badgeBg}`}>
              {items.length}/8
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          {isOwner && items.length < 8 && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                setAdding((v) => !v);
              }}
              className={`text-xs font-bold px-2 py-0.5 rounded-lg inline-flex items-center gap-0.5 ${theme.accentBg}`}
            >
              <Plus className="w-3 h-3" /> {adding ? "Close" : "Pin"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={`text-xs font-semibold ${theme.textMuted} hover:underline`}
          >
            {open ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-2.5">
          {adding && isOwner && (
            <form
              onSubmit={handleAddNote}
              className={`rounded-xl border p-3 space-y-2 text-xs ${
                theme.isDark
                  ? "bg-slate-900/75 border-slate-700"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                maxLength={140}
                placeholder="Jot a quick sticky note, quote, or caption for a pinned photo..."
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  theme.isDark
                    ? "bg-slate-950 border-slate-700 text-white placeholder-slate-400"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(Object.keys(NOTE_COLORS) as PinColorId[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-5 h-5 rounded-full ${NOTE_COLORS[c].dot} ${
                        color === c ? "ring-2 ring-offset-1 ring-indigo-400" : "opacity-70"
                      }`}
                      title={c}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className={`px-2 py-1 rounded-lg border font-semibold inline-flex items-center gap-1 ${
                      theme.isDark
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-300 hover:bg-white"
                    }`}
                    title="Pin a photo"
                  >
                    {uploading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3 h-3" />
                    )}
                    Photo
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setDoodleOpen(true)}
                    className={`px-2 py-1 rounded-lg border font-semibold inline-flex items-center gap-1 ${
                      theme.isDark
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-300 hover:bg-white"
                    }`}
                    title="Draw & pin a doodle"
                  >
                    <Palette className="w-3 h-3" />
                    Doodle
                  </button>
                </div>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadPinImage(f, false);
                  e.target.value = "";
                }}
              />

              <button
                type="submit"
                disabled={!noteText.trim() || uploading}
                className={`w-full py-1.5 rounded-lg font-bold disabled:opacity-40 ${theme.accentBg}`}
              >
                Pin Sticky Note
              </button>
            </form>
          )}

          {items.length === 0 ? (
            <p className={`text-xs ${theme.textMuted}`}>
              Pin quick sticky notes, favorite quotes, photos, or mini doodles here!
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {items.map((item, idx) => {
                const c = NOTE_COLORS[item.color] || NOTE_COLORS.amber;
                const tilt = idx % 2 === 0 ? "-rotate-1" : "rotate-1";
                return (
                  <div
                    key={item.id}
                    className={`group relative rounded-xl border p-2.5 shadow-sm transition hover:rotate-0 ${tilt} ${
                      theme.isDark ? c.cardDark : c.cardLight
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-xs select-none"
                    >
                      📌
                    </span>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => removePin(item.id)}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 rounded-md bg-black/20 hover:bg-rose-500 text-white transition"
                        title="Unpin"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}

                    {item.kind === "image" && item.imageUrl ? (
                      <div className="mt-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(item.imageUrl)}
                          className="block w-full overflow-hidden rounded-lg"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.imageUrl}
                            alt={item.text || "Pinned image"}
                            className="w-full h-24 object-cover hover:scale-105 transition"
                          />
                        </button>
                        {item.text && (
                          <p className="text-[11px] font-semibold leading-snug break-words">
                            {item.text}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs font-semibold leading-snug whitespace-pre-wrap break-words">
                        {item.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <DoodlePadModal
        open={doodleOpen}
        onClose={() => setDoodleOpen(false)}
        onSave={async (blob) => {
          setDoodleOpen(false);
          await uploadPinImage(blob, true);
        }}
      />

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Pinned item"
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
