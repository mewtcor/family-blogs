"use client";

import React, { useState } from "react";
import { Plus, Trash2, CheckSquare, Square, Sparkles } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";

export interface BucketItem {
  id: string;
  text: string;
  done: boolean;
}

export default function BucketListWidget({
  initialItems,
  isOwner,
  theme,
}: {
  initialItems: BucketItem[];
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [items, setItems] = useState<BucketItem[]>(initialItems);
  const [newText, setNewText] = useState("");
  const [open, setOpen] = useState(initialItems.length > 0);

  async function persist(next: BucketItem[]) {
    setItems(next);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bucket_list: next }),
    });
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const text = newText.trim();
    if (!text) return;
    const next = [
      ...items,
      { id: `g_${Date.now()}`, text, done: false },
    ];
    setNewText("");
    void persist(next);
  }

  function toggleItem(id: string) {
    if (!isOwner) return;
    const next = items.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
    void persist(next);
  }

  function removeItem(id: string) {
    if (!isOwner) return;
    const next = items.filter((i) => i.id !== id);
    void persist(next);
  }

  if (!isOwner && items.length === 0) return null;

  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 font-extrabold text-sm text-left"
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>My Goals &amp; Bucket List</span>
          {items.length > 0 && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${theme.badgeBg}`}>
              {doneCount}/{items.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`text-xs font-semibold ${theme.textMuted} hover:underline`}
        >
          {open ? "Hide" : "Show"}
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-2.5">
          {items.length === 0 ? (
            <p className={`text-xs ${theme.textMuted}`}>
              Add fun goals you want to achieve this year (learn a song, finish a book, beat a boss, draw a comic)!
            </p>
          ) : (
            <ul className="space-y-1.5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-sm group"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    disabled={!isOwner}
                    className={`flex items-center gap-2 text-left flex-1 ${
                      item.done ? "line-through opacity-55" : ""
                    }`}
                  >
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 opacity-50 shrink-0" />
                    )}
                    <span>{item.text}</span>
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="opacity-0 group-hover:opacity-100 text-rose-500 p-1 transition"
                      title="Remove goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isOwner && (
            <form onSubmit={handleAdd} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Add a goal or bucket list item..."
                className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  theme.isDark
                    ? "bg-slate-900/80 border-slate-700 text-white placeholder-slate-400"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />
              <button
                type="submit"
                disabled={!newText.trim()}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 ${theme.accentBg}`}
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
