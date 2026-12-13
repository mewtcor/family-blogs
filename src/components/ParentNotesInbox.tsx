"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, Mail, Trash2 } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import { getCategoryMeta, type ParentNoteItem } from "@/lib/parent-notes";

export default function ParentNotesInbox({
  initialNotes,
  theme,
  canDelete,
}: {
  initialNotes: ParentNoteItem[];
  theme: ThemeConfig;
  canDelete: boolean;
}) {
  const [notes, setNotes] = useState<ParentNoteItem[]>(initialNotes);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [showDone, setShowDone] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const openNotes = notes.filter((n) => n.status !== "done");
  const doneNotes = notes.filter((n) => n.status === "done");
  const shown = showDone ? notes : openNotes;

  async function updateNote(
    id: number,
    status: "seen" | "done",
    existingReply: string | null
  ) {
    setBusyId(id);
    try {
      const draft = replyDrafts[id];
      const reply = draft !== undefined ? draft : existingReply || "";
      const res = await fetch(`/api/parent-notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, parent_reply: reply }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.note) {
          setNotes((prev) => prev.map((n) => (n.id === id ? data.note : n)));
        }
      }
    } finally {
      setBusyId(null);
    }
  }

  async function deleteNote(id: number) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/parent-notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className={`rounded-2xl border p-5 mb-7 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider">
            Notes from the Kids
          </h2>
          {openNotes.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white">
              {openNotes.length} open
            </span>
          )}
        </div>

        {doneNotes.length > 0 && (
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            className={`text-xs font-bold hover:underline ${theme.textMuted}`}
          >
            {showDone
              ? "Show open only"
              : `Show ${doneNotes.length} completed`}
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className={`text-sm ${theme.textMuted}`}>
          All caught up! When Nathan, Nash, or Gaile leaves a school fee, event, or reminder note, it shows up right here.
        </p>
      ) : (
        <div className="space-y-3">
          {shown.map((n) => {
            const cat = getCategoryMeta(n.category);
            const dateStr = new Date(n.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            return (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 space-y-2.5 ${
                  theme.isDark
                    ? "bg-white/[0.04] border-white/10"
                    : "bg-stone-50/80 border-stone-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span>
                      {n.author_avatar} {n.author_name}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full ${theme.badgeBg}`}>
                      {cat.emoji} {cat.label}
                    </span>
                    {n.due_date && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 font-extrabold">
                        Due {n.due_date}
                      </span>
                    )}
                    <span className={`font-normal ${theme.textMuted}`}>
                      {dateStr}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {n.status === "sent" && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-700">
                        🟡 New
                      </span>
                    )}
                    {n.status === "seen" && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/20 text-sky-700">
                        👀 Seen{n.responded_by ? ` by ${n.responded_by}` : ""}
                      </span>
                    )}
                    {n.status === "done" && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-700">
                        ✅ Done{n.responded_by ? ` (${n.responded_by})` : ""}
                      </span>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === n.id}
                        onClick={() => deleteNote(n.id)}
                        title="Delete note"
                        className="p-1 rounded-lg opacity-50 hover:opacity-100 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm font-semibold">{n.message}</p>

                {n.status !== "done" ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={
                        replyDrafts[n.id] !== undefined
                          ? replyDrafts[n.id]
                          : n.parent_reply || ""
                      }
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [n.id]: e.target.value,
                        }))
                      }
                      maxLength={160}
                      placeholder="Optional quick reply (e.g. Paid! or On our calendar!)"
                      className={`flex-1 rounded-xl border px-3 py-1.5 text-xs ${
                        theme.isDark
                          ? "bg-slate-900 border-slate-700 text-white"
                          : "bg-white border-stone-300 text-stone-900"
                      }`}
                    />
                    <div className="flex gap-1.5 shrink-0">
                      {n.status === "sent" && (
                        <button
                          type="button"
                          disabled={busyId === n.id}
                          onClick={() =>
                            updateNote(n.id, "seen", n.parent_reply)
                          }
                          className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Eye className="w-3.5 h-3.5" /> Got it
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === n.id}
                        onClick={() => updateNote(n.id, "done", n.parent_reply)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Done
                      </button>
                    </div>
                  </div>
                ) : (
                  n.parent_reply && (
                    <div className={`text-xs ${theme.textMuted}`}>
                      <strong>Reply:</strong> {n.parent_reply}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
