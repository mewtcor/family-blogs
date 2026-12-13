"use client";

import React, { useState } from "react";
import { Mail, Plus, Send, Trash2, Calendar } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import {
  NOTE_CATEGORIES,
  getCategoryMeta,
  type NoteCategory,
  type ParentNoteItem,
} from "@/lib/parent-notes";

export default function KidParentNoteWidget({
  initialNotes,
  isOwner,
  theme,
}: {
  initialNotes: ParentNoteItem[];
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [notes, setNotes] = useState<ParentNoteItem[]>(initialNotes);
  const [composing, setComposing] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [category, setCategory] = useState<NoteCategory>("school");
  const [message, setMessage] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const activeNotes = notes.filter((n) => n.status !== "done");
  const doneNotes = notes.filter((n) => n.status === "done");
  const visibleNotes = showDone ? notes.slice(0, 8) : activeNotes;

  if (!isOwner && notes.length === 0) return null;

  const isDark = theme.isDark;
  const inputClass = isDark
    ? "w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-900/80 text-white text-xs"
    : "w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-stone-900 text-xs";

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setErrorMsg("Write a quick note for Mom & Dad first.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/parent-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: trimmed,
          due_date: dueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send note.");
        return;
      }
      if (data.note) {
        setNotes((prev) => [data.note, ...prev]);
      }
      setMessage("");
      setDueDate("");
      setCategory("school");
      setComposing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    const res = await fetch(`/api/parent-notes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  }

  function statusBadge(status: ParentNoteItem["status"]) {
    if (status === "done") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-500">
          ✅ Done
        </span>
      );
    }
    if (status === "seen") {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-500">
          👀 Seen
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-500">
        🟡 Sent
      </span>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.textMuted}`}
        >
          <Mail className="w-3.5 h-3.5" /> Note for Mom &amp; Dad
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={() => {
              setComposing((v) => !v);
              setErrorMsg("");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
              composing
                ? "bg-indigo-600 text-white"
                : isDark
                  ? "bg-white/10 hover:bg-white/20 text-slate-200"
                  : "bg-black/5 hover:bg-black/10"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {composing ? "Close" : "Send Note"}
          </button>
        )}
      </div>

      {composing && isOwner && (
        <form onSubmit={handleSend} className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {NOTE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  category === c.id
                    ? "bg-indigo-600 text-white"
                    : isDark
                      ? "bg-white/10 hover:bg-white/20 text-slate-200"
                      : "bg-black/5 hover:bg-black/10"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={280}
            placeholder="e.g. Need $15 for school trip, or teacher meeting on Friday..."
            className={inputClass}
          />

          <div className="flex items-center gap-2">
            <label
              className={`text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${theme.textMuted}`}
            >
              <Calendar className="w-3 h-3" /> Due (optional):
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputClass} flex-1`}
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-500">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {saving ? "Sending..." : "Send to Mom & Dad"}
          </button>
        </form>
      )}

      {visibleNotes.length === 0 ? (
        !composing && (
          <p className={`text-xs ${theme.textMuted}`}>
            School fee, event, or reminder? Leave a quick note so Mom &amp; Dad don&apos;t forget!
          </p>
        )
      ) : (
        <div className="space-y-2">
          {visibleNotes.map((n) => {
            const cat = getCategoryMeta(n.category);
            return (
              <div
                key={n.id}
                className={`rounded-xl border p-2.5 space-y-1.5 ${
                  isDark
                    ? "bg-white/[0.04] border-white/10"
                    : "bg-black/[0.025] border-black/10"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold">
                    {cat.emoji} {cat.label}
                    {n.due_date ? ` · Due ${n.due_date}` : ""}
                  </span>
                  <div className="flex items-center gap-1">
                    {statusBadge(n.status)}
                    {isOwner && n.status === "sent" && (
                      <button
                        type="button"
                        onClick={() => handleDelete(n.id)}
                        title="Delete note"
                        className="p-0.5 rounded opacity-50 hover:opacity-100 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs leading-snug">{n.message}</p>
                {n.parent_reply && (
                  <div
                    className={`text-[11px] rounded-lg px-2 py-1 ${
                      isDark ? "bg-indigo-500/15 text-indigo-200" : "bg-indigo-50 text-indigo-900"
                    }`}
                  >
                    <strong>{n.responded_by || "Parent"}:</strong> {n.parent_reply}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {doneNotes.length > 0 && (
        <button
          type="button"
          onClick={() => setShowDone((v) => !v)}
          className={`text-[11px] font-bold hover:underline ${theme.textMuted}`}
        >
          {showDone
            ? "Hide completed notes"
            : `Show ${doneNotes.length} completed ${doneNotes.length === 1 ? "note" : "notes"}`}
        </button>
      )}
    </div>
  );
}
