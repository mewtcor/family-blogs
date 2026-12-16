import React from "react";
import Link from "next/link";
import {
  Wifi,
  WifiOff,
  Clock,
  Flame,
  PenSquare,
  Ticket,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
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

  // High-emphasis full-width hero alert when Locked or Revoked
  if (!isUnlocked && !isPending) {
    return (
      <section
        role="alert"
        className="relative overflow-hidden rounded-3xl mb-6 p-5 sm:p-6 text-white shadow-xl border-2 border-amber-300/70 bg-gradient-to-r from-rose-600 via-red-600 to-amber-600"
      >
        {/* Subtle decorative glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/15 blur-2xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <span className="absolute inset-0 rounded-2xl bg-white/30 animate-ping" />
              <div className="relative w-14 h-14 rounded-2xl bg-white text-rose-600 flex items-center justify-center shadow-lg">
                {isRevoked ? (
                  <ShieldAlert className="w-7 h-7" />
                ) : (
                  <WifiOff className="w-7 h-7" />
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-black/30 text-amber-200 border border-white/20">
                  {isRevoked ? "Pass Revoked" : "Internet Locked"}
                </span>
                {status.streak > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-black/25 text-amber-100">
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    Keep your {status.streak}-day streak!
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-1.5 leading-snug">
                {isRevoked
                  ? "Your internet was paused again — write a fresh post to unlock it!"
                  : "Your device is locked out of the internet right now"}
              </h2>

              <p className="text-sm sm:text-base text-white/95 font-medium mt-1">
                Publish today&apos;s journal post with at least{" "}
                <strong className="underline decoration-amber-200 decoration-2 underline-offset-2">
                  {status.min_words} real words
                </strong>{" "}
                to unlock Wi-Fi automatically.
              </p>

              {/* 1-2-3 quick steps */}
              <div className="flex flex-wrap items-center gap-2 mt-3 text-xs font-bold text-white/95">
                <span className="px-2.5 py-1 rounded-xl bg-black/25">
                  1. Click Write Today&apos;s Post
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-80" />
                <span className="px-2.5 py-1 rounded-xl bg-black/25">
                  2. Write {status.min_words}+ real words
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-80" />
                <span className="px-2.5 py-1 rounded-xl bg-black/25">
                  3. Publish → Wi-Fi Unlocks!
                </span>
              </div>
            </div>
          </div>

          {isOwner && (
            <Link
              href="/write"
              className="px-6 py-4 rounded-2xl bg-white hover:bg-amber-50 text-rose-700 font-black text-base shadow-xl hover:scale-[1.02] active:scale-[0.99] transition inline-flex items-center justify-center gap-2 shrink-0"
            >
              <PenSquare className="w-5 h-5" />
              Write Today&apos;s Post
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </section>
    );
  }

  // Pending parent approval banner (prominent amber)
  if (isPending) {
    return (
      <section className="rounded-3xl border-2 border-amber-400 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-5 mb-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white text-amber-600 flex items-center justify-center shrink-0 shadow">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-amber-100">
              Almost There!
            </div>
            <h2 className="text-lg sm:text-xl font-black mt-0.5">
              Post Submitted — Waiting for Mom or Dad to Unlock Wi-Fi
            </h2>
            <p className="text-sm text-white/95 mt-0.5">
              Nice work writing {status.word_count} words! Your internet will unlock as soon as they tap Approve.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Compact celebratory banner when Unlocked or Free Pass
  return (
    <div
      className={`rounded-2xl border px-4 py-3 mb-5 shadow-sm flex flex-wrap items-center justify-between gap-3 ${
        theme.isDark
          ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-100"
          : "bg-emerald-50 border-emerald-200 text-emerald-950"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
          {status.status === "free" ? (
            <Ticket className="w-5 h-5" />
          ) : (
            <Wifi className="w-5 h-5" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-sm inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              {status.status === "free"
                ? "Free Wi-Fi Pass Active Today!"
                : "Today's Wi-Fi Pass Unlocked!"}
            </span>
            {status.streak > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold bg-orange-500/20 text-orange-600 dark:text-orange-300">
                <Flame className="w-3.5 h-3.5" /> {status.streak}-day streak
              </span>
            )}
          </div>
          <p className="text-xs opacity-85">
            {status.status === "free"
              ? "Mom & Dad gave you a free pass today. Enjoy!"
              : `Awesome job! Your ${status.word_count}-word post unlocked Wi-Fi for today.`}
          </p>
        </div>
      </div>
    </div>
  );
}
