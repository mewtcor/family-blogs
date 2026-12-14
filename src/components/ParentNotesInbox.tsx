"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Mail,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import {
  KID_MESSAGE_CATEGORIES,
  getCategoryMeta,
  getKidMessageCategoryMeta,
  type KidMessageCategory,
  type KidMessageItem,
  type ParentNoteItem,
} from "@/lib/parent-notes";

export interface KidRecipientOption {
  id: number;
  display_name: string;
  username: string;
  avatar_emoji: string;
}

export default function ParentNotesInbox({
  initialNotes,
  initialKidMessages,
  kids,
  theme,
  canDelete,
}: {
  initialNotes: ParentNoteItem[];
  initialKidMessages: KidMessageItem[];
  kids: KidRecipientOption[];
  theme: ThemeConfig;
  canDelete: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"from_kids" | "to_kids">(
    "from_kids"
  );
  const [notes, setNotes] = useState<ParentNoteItem[]>(initialNotes);
  const [kidMessages, setKidMessages] =
    useState<KidMessageItem[]>(initialKidMessages);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [showDone, setShowDone] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Composer for Mom & Dad -> Kids
  const [composing, setComposing] = useState(false);
  const [recipient, setRecipient] = useState<string>(
    kids.length > 0 ? String(kids[0].id) : "all"
  );
  const [msgCategory, setMsgCategory] = useState<KidMessageCategory>("note");
  const [msgText, setMsgText] = useState("");
  const [msgDueDate, setMsgDueDate] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const openNotes = notes.filter((n) => n.status !== "done");
  const doneNotes = notes.filter((n) => n.status === "done");
  const shownNotes = showDone ? notes : openNotes;

  const openSentMessages = kidMessages.filter((m) => m.status !== "done");
  const doneSentMessages = kidMessages.filter((m) => m.status === "done");
  const shownSentMessages = showDone ? kidMessages : openSentMessages;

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

  async function handleSendToKid(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = msgText.trim();
    if (!trimmed) {
      setSendError("Write a quick message first.");
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/kid-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient_id: recipient === "all" ? "all" : Number(recipient),
          category: msgCategory,
          message: trimmed,
          due_date: msgDueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSendError(data.error || "Could not send message.");
        return;
      }
      if (Array.isArray(data.messages) && data.messages.length > 0) {
        setKidMessages((prev) => [...data.messages, ...prev]);
      }
      setMsgText("");
      setMsgDueDate("");
      setMsgCategory("note");
      setComposing(false);
      setActiveTab("to_kids");
    } finally {
      setSending(false);
    }
  }

  async function deleteKidMessage(id: number) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/kid-messages/${id}`, { method: "DELETE" });
      if (res.ok) {
        setKidMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  const inputClass = theme.isDark
    ? "w-full rounded-xl border border-slate-700 bg-slate-900 text-white px-3 py-2 text-xs"
    : "w-full rounded-xl border border-stone-300 bg-white text-stone-900 px-3 py-2 text-xs";

  return (
    <section
      className={`rounded-2xl border p-5 mb-7 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Mail className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider">
            Family Notes
          </h2>
          <div
            className={`inline-flex rounded-xl p-0.5 border ${
              theme.isDark
                ? "bg-white/5 border-white/10"
                : "bg-black/[0.04] border-black/10"
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab("from_kids")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                activeTab === "from_kids"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : theme.textMuted
              }`}
            >
              📥 From Kids
              {openNotes.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                  {openNotes.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("to_kids")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                activeTab === "to_kids"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : theme.textMuted
              }`}
            >
              📤 Sent to Kids
              {openSentMessages.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-sky-500 text-white">
                  {openSentMessages.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {((activeTab === "from_kids" && doneNotes.length > 0) ||
            (activeTab === "to_kids" && doneSentMessages.length > 0)) && (
            <button
              type="button"
              onClick={() => setShowDone((v) => !v)}
              className={`text-xs font-bold hover:underline ${theme.textMuted}`}
            >
              {showDone
                ? "Show open only"
                : `Show ${
                    activeTab === "from_kids"
                      ? doneNotes.length
                      : doneSentMessages.length
                  } completed`}
            </button>
          )}

          {kids.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setComposing((v) => !v);
                setSendError("");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                composing
                  ? "bg-slate-600 text-white"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {composing ? "Close" : "Message a Kid"}
            </button>
          )}
        </div>
      </div>

      {/* Mom & Dad -> Kid Composer */}
      {composing && kids.length > 0 && (
        <form
          onSubmit={handleSendToKid}
          className={`rounded-xl border p-4 space-y-3 ${
            theme.isDark
              ? "bg-indigo-500/10 border-indigo-400/30"
              : "bg-indigo-50/70 border-indigo-200"
          }`}
        >
          <div className="space-y-1.5">
            <div className={`text-[11px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
              Send To
            </div>
            <div className="flex flex-wrap gap-1.5">
              {kids.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setRecipient(String(k.id))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    recipient === String(k.id)
                      ? "bg-indigo-600 text-white shadow-sm"
                      : theme.isDark
                        ? "bg-white/10 hover:bg-white/20 text-slate-200"
                        : "bg-white hover:bg-stone-100 border border-stone-200"
                  }`}
                >
                  {k.avatar_emoji} {k.display_name}
                </button>
              ))}
              {kids.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRecipient("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    recipient === "all"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : theme.isDark
                        ? "bg-white/10 hover:bg-white/20 text-slate-200"
                        : "bg-white hover:bg-stone-100 border border-stone-200"
                  }`}
                >
                  👨‍👩‍👧‍👦 All Kids
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {KID_MESSAGE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setMsgCategory(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  msgCategory === c.id
                    ? "bg-indigo-600 text-white"
                    : theme.isDark
                      ? "bg-white/10 hover:bg-white/20 text-slate-200"
                      : "bg-white hover:bg-stone-100 border border-stone-200"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            maxLength={280}
            placeholder="e.g. Don't forget to finish your math mission before dinner, or Great job on your drawing today!"
            className={inputClass}
          />

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex items-center gap-2 flex-1">
              <label
                className={`text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${theme.textMuted}`}
              >
                <Calendar className="w-3 h-3" /> Due (optional):
              </label>
              <input
                type="date"
                value={msgDueDate}
                onChange={(e) => setMsgDueDate(e.target.value)}
                className={`${inputClass} flex-1`}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {sending ? "Sending..." : "Send Message"}
            </button>
          </div>

          {sendError && (
            <p className="text-xs font-bold text-rose-500">{sendError}</p>
          )}
        </form>
      )}

      {/* TAB 1: Notes from Kids */}
      {activeTab === "from_kids" && (
        <>
          {shownNotes.length === 0 ? (
            <p className={`text-sm ${theme.textMuted}`}>
              All caught up! When Nathan, Nash, or Gaile leaves a school fee,
              event, or reminder note, it shows up right here.
            </p>
          ) : (
            <div className="space-y-3">
              {shownNotes.map((n) => {
                const cat = getCategoryMeta(n.category);
                const dateStr = new Date(n.created_at).toLocaleDateString(
                  "en-US",
                  { month: "short", day: "numeric" }
                );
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
                        <span
                          className={`px-2 py-0.5 rounded-full ${theme.badgeBg}`}
                        >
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
                            👀 Seen
                            {n.responded_by ? ` by ${n.responded_by}` : ""}
                          </span>
                        )}
                        {n.status === "done" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-700">
                            ✅ Done
                            {n.responded_by ? ` (${n.responded_by})` : ""}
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
                            onClick={() =>
                              updateNote(n.id, "done", n.parent_reply)
                            }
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
        </>
      )}

      {/* TAB 2: Messages Sent to Kids */}
      {activeTab === "to_kids" && (
        <>
          {shownSentMessages.length === 0 ? (
            <p className={`text-sm ${theme.textMuted}`}>
              No active messages sent to the kids yet. Click{" "}
              <strong>Message a Kid</strong> above to leave a note, reminder,
              chore, or shoutout in their personal space!
            </p>
          ) : (
            <div className="space-y-3">
              {shownSentMessages.map((m) => {
                const cat = getKidMessageCategoryMeta(m.category);
                const dateStr = new Date(m.created_at).toLocaleDateString(
                  "en-US",
                  { month: "short", day: "numeric" }
                );
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 space-y-2 ${
                      theme.isDark
                        ? "bg-white/[0.04] border-white/10"
                        : "bg-stone-50/80 border-stone-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span>
                          To: {m.recipient_avatar} {m.recipient_name}
                        </span>
                        <span className={`font-normal ${theme.textMuted}`}>
                          (from {m.sender_name})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full ${theme.badgeBg}`}
                        >
                          {cat.emoji} {cat.label}
                        </span>
                        {m.due_date && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 font-extrabold">
                            Due {m.due_date}
                          </span>
                        )}
                        <span className={`font-normal ${theme.textMuted}`}>
                          {dateStr}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {m.status === "sent" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-700">
                            🟡 Sent
                          </span>
                        )}
                        {m.status === "seen" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/20 text-sky-700">
                            👀 Seen by {m.recipient_name}
                          </span>
                        )}
                        {m.status === "done" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-700">
                            ✅ Done
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={busyId === m.id}
                          onClick={() => deleteKidMessage(m.id)}
                          title="Delete message"
                          className="p-1 rounded-lg opacity-50 hover:opacity-100 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-semibold">{m.message}</p>

                    {m.kid_reply && (
                      <div
                        className={`text-xs rounded-lg px-2.5 py-1.5 ${
                          theme.isDark
                            ? "bg-indigo-500/15 text-indigo-200"
                            : "bg-indigo-50 text-indigo-900"
                        }`}
                      >
                        <strong>{m.recipient_name}:</strong> {m.kid_reply}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
