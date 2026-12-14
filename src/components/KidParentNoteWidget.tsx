"use client";

import React, { useState } from "react";
import {
  Mail,
  Plus,
  Send,
  Trash2,
  Calendar,
  Eye,
  CheckCircle2,
} from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import {
  KID_MESSAGE_CATEGORIES,
  NOTE_CATEGORIES,
  getCategoryMeta,
  getKidMessageCategoryMeta,
  type KidMessageCategory,
  type KidMessageItem,
  type NoteCategory,
  type ParentNoteItem,
} from "@/lib/parent-notes";

export default function KidParentNoteWidget({
  initialNotes,
  initialParentMessages,
  isOwner,
  isParent,
  ownerId,
  ownerName,
  theme,
}: {
  initialNotes: ParentNoteItem[];
  initialParentMessages: KidMessageItem[];
  isOwner: boolean;
  isParent: boolean;
  ownerId: number;
  ownerName: string;
  theme: ThemeConfig;
}) {
  const [notes, setNotes] = useState<ParentNoteItem[]>(initialNotes);
  const [parentMessages, setParentMessages] = useState<KidMessageItem[]>(
    initialParentMessages
  );
  const [composing, setComposing] = useState(false);
  const [composingParent, setComposingParent] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [category, setCategory] = useState<NoteCategory>("school");
  const [message, setMessage] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Parent -> Kid composer (when Mom/Dad is viewing this kid's space)
  const [pCategory, setPCategory] = useState<KidMessageCategory>("note");
  const [pMessage, setPMessage] = useState("");
  const [pDueDate, setPDueDate] = useState("");
  const [pSaving, setPSaving] = useState(false);
  const [pError, setPError] = useState("");

  // Kid replies to Mom & Dad's messages
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [busyMsgId, setBusyMsgId] = useState<number | null>(null);

  const activeNotes = notes.filter((n) => n.status !== "done");
  const doneNotes = notes.filter((n) => n.status === "done");
  const visibleNotes = showDone ? notes.slice(0, 8) : activeNotes;

  const activeParentMsgs = parentMessages.filter((m) => m.status !== "done");
  const doneParentMsgs = parentMessages.filter((m) => m.status === "done");
  const visibleParentMsgs = showDone
    ? parentMessages.slice(0, 8)
    : activeParentMsgs;
  const unreadParentCount = parentMessages.filter(
    (m) => m.status === "sent"
  ).length;
  const totalDoneCount = doneNotes.length + doneParentMsgs.length;

  if (!isOwner && !isParent && notes.length === 0 && parentMessages.length === 0) {
    return null;
  }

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

  async function handleParentSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = pMessage.trim();
    if (!trimmed) {
      setPError(`Write a quick message for ${ownerName} first.`);
      return;
    }
    setPSaving(true);
    setPError("");
    try {
      const res = await fetch("/api/kid-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient_id: ownerId,
          category: pCategory,
          message: trimmed,
          due_date: pDueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPError(data.error || "Could not send message.");
        return;
      }
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        setParentMessages((prev) => [...data.messages, ...prev]);
      }
      setPMessage("");
      setPDueDate("");
      setPCategory("note");
      setComposingParent(false);
    } finally {
      setPSaving(false);
    }
  }

  async function handleAcknowledgeParentMsg(
    id: number,
    status: "seen" | "done",
    existingReply: string | null
  ) {
    setBusyMsgId(id);
    try {
      const draft = replyDrafts[id];
      const reply = draft !== undefined ? draft : existingReply || "";
      const res = await fetch(`/api/kid-messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, kid_reply: reply }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setParentMessages((prev) =>
            prev.map((m) => (m.id === id ? data.message : m))
          );
        }
      }
    } finally {
      setBusyMsgId(null);
    }
  }

  async function handleDelete(id: number) {
    const res = await fetch(`/api/parent-notes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  }

  async function handleDeleteParentMsg(id: number) {
    setBusyMsgId(id);
    try {
      const res = await fetch(`/api/kid-messages/${id}`, { method: "DELETE" });
      if (res.ok) {
        setParentMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } finally {
      setBusyMsgId(null);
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
          <Mail className="w-3.5 h-3.5" /> Notes with Mom &amp; Dad
          {unreadParentCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white">
              {unreadParentCount} new
            </span>
          )}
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
        {!isOwner && isParent && (
          <button
            type="button"
            onClick={() => {
              setComposingParent((v) => !v);
              setPError("");
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
              composingParent
                ? "bg-indigo-600 text-white"
                : "bg-indigo-600/90 hover:bg-indigo-500 text-white"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {composingParent ? "Close" : `Message ${ownerName}`}
          </button>
        )}
      </div>

      {/* Parent -> Kid Composer (when Mom/Dad visits this kid's space) */}
      {composingParent && isParent && !isOwner && (
        <form onSubmit={handleParentSend} className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {KID_MESSAGE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPCategory(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  pCategory === c.id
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
            value={pMessage}
            onChange={(e) => setPMessage(e.target.value)}
            maxLength={280}
            placeholder={`Write a note, reminder, or shoutout for ${ownerName}...`}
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
              value={pDueDate}
              onChange={(e) => setPDueDate(e.target.value)}
              className={`${inputClass} flex-1`}
            />
          </div>

          {pError && <p className="text-xs font-bold text-rose-500">{pError}</p>}

          <button
            type="submit"
            disabled={pSaving}
            className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {pSaving ? "Sending..." : `Send to ${ownerName}`}
          </button>
        </form>
      )}

      {/* Kid -> Parent Composer */}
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

      {/* Messages FROM Mom & Dad */}
      {visibleParentMsgs.length > 0 && (
        <div className="space-y-2">
          <div
            className={`text-[10px] font-extrabold uppercase tracking-wider ${theme.accentText}`}
          >
            💌 From Mom &amp; Dad
          </div>
          {visibleParentMsgs.map((m) => {
            const cat = getKidMessageCategoryMeta(m.category);
            return (
              <div
                key={`pm-${m.id}`}
                className={`rounded-xl border p-2.5 space-y-2 ${
                  m.status === "sent"
                    ? isDark
                      ? "bg-indigo-500/15 border-indigo-400/40"
                      : "bg-indigo-50/90 border-indigo-200"
                    : isDark
                      ? "bg-white/[0.04] border-white/10"
                      : "bg-black/[0.025] border-black/10"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold">
                    {m.sender_avatar} {m.sender_name} · {cat.emoji} {cat.label}
                    {m.due_date ? ` · Due ${m.due_date}` : ""}
                  </span>
                  <div className="flex items-center gap-1">
                    {statusBadge(m.status)}
                    {isParent && (
                      <button
                        type="button"
                        disabled={busyMsgId === m.id}
                        onClick={() => handleDeleteParentMsg(m.id)}
                        title="Delete message"
                        className="p-0.5 rounded opacity-50 hover:opacity-100 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs font-semibold leading-snug">{m.message}</p>

                {isOwner && m.status !== "done" ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={
                        replyDrafts[m.id] !== undefined
                          ? replyDrafts[m.id]
                          : m.kid_reply || ""
                      }
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [m.id]: e.target.value,
                        }))
                      }
                      maxLength={160}
                      placeholder="Optional quick reply (e.g. Okay! or All done!)"
                      className={inputClass}
                    />
                    <div className="flex gap-1.5">
                      {m.status === "sent" && (
                        <button
                          type="button"
                          disabled={busyMsgId === m.id}
                          onClick={() =>
                            handleAcknowledgeParentMsg(
                              m.id,
                              "seen",
                              m.kid_reply
                            )
                          }
                          className="flex-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Eye className="w-3 h-3" /> Got it
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyMsgId === m.id}
                        onClick={() =>
                          handleAcknowledgeParentMsg(m.id, "done", m.kid_reply)
                        }
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Done
                      </button>
                    </div>
                  </div>
                ) : (
                  m.kid_reply && (
                    <div
                      className={`text-[11px] rounded-lg px-2 py-1 ${
                        isDark
                          ? "bg-white/10 text-slate-200"
                          : "bg-black/5 text-stone-800"
                      }`}
                    >
                      <strong>{ownerName}:</strong> {m.kid_reply}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Notes TO Mom & Dad */}
      {visibleNotes.length === 0 ? (
        !composing &&
        visibleParentMsgs.length === 0 && (
          <p className={`text-xs ${theme.textMuted}`}>
            School fee, event, or reminder? Leave a quick note so Mom &amp; Dad
            don&apos;t forget!
          </p>
        )
      ) : (
        <div className="space-y-2">
          {visibleParentMsgs.length > 0 && (
            <div
              className={`text-[10px] font-extrabold uppercase tracking-wider ${theme.textMuted}`}
            >
              📤 Sent to Mom &amp; Dad
            </div>
          )}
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
                      isDark
                        ? "bg-indigo-500/15 text-indigo-200"
                        : "bg-indigo-50 text-indigo-900"
                    }`}
                  >
                    <strong>{n.responded_by || "Parent"}:</strong>{" "}
                    {n.parent_reply}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {totalDoneCount > 0 && (
        <button
          type="button"
          onClick={() => setShowDone((v) => !v)}
          className={`text-[11px] font-bold hover:underline ${theme.textMuted}`}
        >
          {showDone
            ? "Hide completed notes"
            : `Show ${totalDoneCount} completed ${totalDoneCount === 1 ? "note" : "notes"}`}
        </button>
      )}
    </div>
  );
}
