"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Trash2 } from "lucide-react";
import { REACTION_EMOJIS, type ThemeConfig } from "@/lib/themes";

interface ReactionItem {
  emoji: string;
  user_id: number;
  display_name: string;
}

interface CommentItem {
  id: number;
  body: string;
  created_at: string;
  user_id: number;
  author_name: string;
  author_avatar: string;
  author_username: string;
}

export default function PostInteractions({
  postId,
  currentUserId,
  isAdmin,
  initialReactions,
  initialComments,
  theme,
}: {
  postId: number;
  currentUserId: number;
  isAdmin: boolean;
  initialReactions: ReactionItem[];
  initialComments: CommentItem[];
  theme: ThemeConfig;
}) {
  const router = useRouter();
  const [reactions, setReactions] = useState<ReactionItem[]>(initialReactions);
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function toggleReaction(emoji: string) {
    const res = await fetch(`/api/posts/${postId}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
    if (res.ok) {
      const data = await res.json();
      setReactions(data.reactions || []);
    }
  }

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [...prev, data.comment]);
        setBody("");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComment(commentId: number) {
    const res = await fetch(
      `/api/posts/${postId}/comments?commentId=${commentId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  }

  return (
    <div className="space-y-6 mt-8">
      {/* Reactions */}
      <div className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}>
        <p className={`text-xs font-bold uppercase tracking-wider mb-3 ${theme.textMuted}`}>
          React to this post
        </p>
        <div className="flex flex-wrap gap-2">
          {REACTION_EMOJIS.map((emoji) => {
            const list = reactions.filter((r) => r.emoji === emoji);
            const mine = list.some((r) => r.user_id === currentUserId);
            const names = list.map((r) => r.display_name).join(", ");
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => toggleReaction(emoji)}
                title={names || "Be the first to react!"}
                className={`px-3.5 py-2 rounded-2xl text-sm font-bold border transition flex items-center gap-1.5 hover:scale-105 ${
                  mine
                    ? "bg-indigo-500/20 border-indigo-400 text-indigo-400"
                    : theme.isDark
                      ? "bg-white/5 border-white/10 hover:bg-white/10"
                      : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span className="text-lg">{emoji}</span>
                {list.length > 0 && <span>{list.length}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Comments */}
      <div className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}>
        <h3 className="font-extrabold text-lg mb-4">
          Family Comments ({comments.length})
        </h3>

        <div className="space-y-3 mb-5">
          {comments.length === 0 ? (
            <p className={`text-sm ${theme.textMuted}`}>
              No comments yet — leave a nice note!
            </p>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl p-3.5 border ${
                  theme.isDark
                    ? "bg-white/5 border-white/10"
                    : "bg-slate-50 border-slate-200/80"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <span className="text-lg">{c.author_avatar}</span>
                    <span>{c.author_name}</span>
                    <span className={`text-xs font-normal ${theme.textMuted}`}>
                      {new Date(c.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  {(isAdmin || c.user_id === currentUserId) && (
                    <button
                      type="button"
                      onClick={() => deleteComment(c.id)}
                      className="text-xs text-rose-500 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-sm mt-1.5 whitespace-pre-wrap">{c.body}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={addComment} className="flex gap-2">
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write an encouraging comment..."
            className={`flex-1 rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
              theme.isDark
                ? "bg-black/30 border-white/15 text-white placeholder-slate-400"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          />
          <button
            type="submit"
            disabled={submitting || !body.trim()}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-40 ${theme.accentBg}`}
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
