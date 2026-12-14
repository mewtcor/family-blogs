"use client";

import React, { useState } from "react";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import type { CountdownItem } from "@/lib/space-widgets";

const EMOJI_CHOICES = ["🎉", "🎂", "✈️", "🎮", "🎄", "🏆", "🏖️", "🎬"];

const COLOR_STYLES: Record<
  CountdownItem["color"],
  { light: string; dark: string; dot: string }
> = {
  indigo: {
    light: "bg-indigo-50 border-indigo-200 text-indigo-900",
    dark: "bg-indigo-500/15 border-indigo-400/35 text-indigo-100",
    dot: "bg-indigo-500",
  },
  pink: {
    light: "bg-pink-50 border-pink-200 text-pink-900",
    dark: "bg-pink-500/15 border-pink-400/35 text-pink-100",
    dot: "bg-pink-500",
  },
  amber: {
    light: "bg-amber-50 border-amber-200 text-amber-900",
    dark: "bg-amber-500/15 border-amber-400/35 text-amber-100",
    dot: "bg-amber-500",
  },
  emerald: {
    light: "bg-emerald-50 border-emerald-200 text-emerald-900",
    dark: "bg-emerald-500/15 border-emerald-400/35 text-emerald-100",
    dot: "bg-emerald-500",
  },
  sky: {
    light: "bg-sky-50 border-sky-200 text-sky-900",
    dark: "bg-sky-500/15 border-sky-400/35 text-sky-100",
    dot: "bg-sky-500",
  },
};

function computeDaysDiff(targetDate: string): number {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = targetDate.split("-").map(Number);
  const targetUtc = Date.UTC(y, (m || 1) - 1, d || 1);
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export default function CountdownWidget({
  initialItems,
  isOwner,
  theme,
}: {
  initialItems: CountdownItem[];
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [items, setItems] = useState<CountdownItem[]>(initialItems);
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("🎉");
  const [targetDate, setTargetDate] = useState("");
  const [color, setColor] = useState<CountdownItem["color"]>("indigo");

  if (!isOwner && items.length === 0) return null;

  async function persist(next: CountdownItem[]) {
    setItems(next);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countdowns: next }),
    });
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned || !targetDate) return;
    const next: CountdownItem[] = [
      ...items,
      {
        id: `cd_${Date.now()}`,
        title: cleaned.slice(0, 48),
        emoji,
        targetDate,
        color,
      },
    ].slice(0, 8);
    setTitle("");
    setTargetDate("");
    setAdding(false);
    void persist(next);
  }

  function handleRemove(id: string) {
    if (!isOwner) return;
    void persist(items.filter((i) => i.id !== id));
  }

  const sorted = [...items].sort((a, b) => a.targetDate.localeCompare(b.targetDate));

  return (
    <div className={`rounded-2xl border p-4 ${theme.cardBg} ${theme.cardBorder}`}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 font-extrabold text-sm text-left"
        >
          <CalendarClock className="w-4 h-4 text-indigo-400" />
          <span>Countdowns</span>
          {items.length > 0 && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${theme.badgeBg}`}>
              {items.length}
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
              <Plus className="w-3 h-3" /> {adding ? "Close" : "Add"}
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
        <div className="mt-3 space-y-2">
          {adding && isOwner && (
            <form
              onSubmit={handleAdd}
              className={`rounded-xl border p-3 space-y-2 text-xs ${
                theme.isDark
                  ? "bg-slate-900/75 border-slate-700"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex flex-wrap gap-1">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border transition ${
                      emoji === em
                        ? "border-indigo-500 bg-indigo-500/20 scale-105"
                        : theme.isDark
                          ? "border-slate-700 hover:bg-slate-800"
                          : "border-slate-200 hover:bg-white"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={48}
                placeholder="Birthday, School Holidays, Game Launch..."
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  theme.isDark
                    ? "bg-slate-950 border-slate-700 text-white placeholder-slate-400"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                    theme.isDark
                      ? "bg-slate-950 border-slate-700 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                  }`}
                />
                <div className="flex items-center gap-1">
                  {(Object.keys(COLOR_STYLES) as CountdownItem["color"][]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-5 h-5 rounded-full ${COLOR_STYLES[c].dot} ${
                        color === c ? "ring-2 ring-offset-1 ring-indigo-400" : "opacity-70"
                      }`}
                      title={c}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!title.trim() || !targetDate}
                className={`w-full py-1.5 rounded-lg font-bold disabled:opacity-40 ${theme.accentBg}`}
              >
                Add Countdown
              </button>
            </form>
          )}

          {sorted.length === 0 ? (
            <p className={`text-xs ${theme.textMuted}`}>
              Count down to your birthday, holidays, trips, or a game release!
            </p>
          ) : (
            <div className="space-y-1.5">
              {sorted.map((item) => {
                const diff = computeDaysDiff(item.targetDate);
                const c = COLOR_STYLES[item.color] || COLOR_STYLES.indigo;
                const badgeText =
                  diff === 0
                    ? "Today! 🎉"
                    : diff === 1
                      ? "Tomorrow!"
                      : diff > 1
                        ? `${diff} days`
                        : `${Math.abs(diff)}d ago`;

                return (
                  <div
                    key={item.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      theme.isDark ? c.dark : c.light
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg shrink-0">{item.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">{item.title}</div>
                        <div className="text-[10px] opacity-70">{item.targetDate}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-black px-2 py-0.5 rounded-full bg-black/10">
                        {badgeText}
                      </span>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="opacity-0 group-hover:opacity-100 text-rose-500 p-0.5 transition"
                          title="Remove countdown"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
