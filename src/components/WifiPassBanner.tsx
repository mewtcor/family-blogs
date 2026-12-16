import React from "react";
import Link from "next/link";
import { Wifi, Lock, Clock, Flame, PenSquare, Ticket, ShieldAlert } from "lucide-react";
import type { KidWifiStatus } from "@/lib/wifi-pass";
import type { ThemeConfig } from "@/lib/themes";

export default function WifiPassBanner({
  status,
  isOwner,
  theme,
}: {
  status: KidWifiStatus;
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  if (!status.enabled) return null;

  const isUnlocked = status.status === "unlocked" || status.status === "free";
  const isPending = status.status === "pending";
  const isRevoked = status.status === "revoked";

  return (
    <div
      className={`rounded-3xl border p-4 sm:p-5 mb-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isUnlocked
          ? theme.isDark
            ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-100"
            : "bg-emerald-50 border-emerald-200 text-emerald-950"
          : isPending
          ? theme.isDark
            ? "bg-amber-950/50 border-amber-500/40 text-amber-100"
            : "bg-amber-50 border-amber-200 text-amber-950"
          : isRevoked
          ? theme.isDark
            ? "bg-rose-950/50 border-rose-500/40 text-rose-100"
            : "bg-rose-50 border-rose-200 text-rose-950"
          : theme.isDark
          ? "bg-indigo-950/60 border-indigo-400/40 text-indigo-100"
          : "bg-indigo-50 border-indigo-200 text-indigo-950"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            isUnlocked
              ? "bg-emerald-500 text-white"
              : isPending
              ? "bg-amber-500 text-white"
              : isRevoked
              ? "bg-rose-500 text-white"
              : "bg-indigo-600 text-white"
          }`}
        >
          {status.status === "free" ? (
            <Ticket className="w-5 h-5" />
          ) : isUnlocked ? (
            <Wifi className="w-5 h-5" />
          ) : isPending ? (
            <Clock className="w-5 h-5" />
          ) : isRevoked ? (
            <ShieldAlert className="w-5 h-5" />
          ) : (
            <Lock className="w-5 h-5" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-sm sm:text-base">
              {status.status === "free"
                ? "Free Wi-Fi Pass Active Today!"
                : isUnlocked
                ? "Today's Wi-Fi Pass Unlocked!"
                : isPending
                ? "Post Submitted — Waiting for Parent Approval"
                : isRevoked
                ? "Today's Wi-Fi Pass Was Revoked"
                : "Today's Internet Pass is Locked"}
            </span>
            {status.streak > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold bg-orange-500/20 text-orange-600 dark:text-orange-300">
                <Flame className="w-3.5 h-3.5" /> {status.streak}-day streak
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm opacity-85 mt-0.5">
            {status.status === "free"
              ? "Mom & Dad gave you a free pass today. Enjoy!"
              : isUnlocked
              ? `Awesome job! Your ${status.word_count}-word post unlocked Wi-Fi for today.`
              : isPending
              ? `You wrote ${status.word_count} words. Mom or Dad will check it and unlock your Wi-Fi soon.`
              : `Write a post with at least ${status.min_words} real words to unlock your Wi-Fi for today.`}
          </p>
        </div>
      </div>

      {isOwner && !isUnlocked && !isPending && (
        <Link
          href="/write"
          className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow inline-flex items-center justify-center gap-1.5 shrink-0 transition"
        >
          <PenSquare className="w-4 h-4" /> Write Today&apos;s Post
        </Link>
      )}
    </div>
  );
}
