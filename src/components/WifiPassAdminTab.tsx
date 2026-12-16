"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  ShieldAlert,
  Ticket,
  Save,
  Plus,
  X,
  Flame,
  ExternalLink,
} from "lucide-react";
import type {
  KidWifiConfig,
  KidWifiStatus,
  TollgateDevice,
} from "@/lib/wifi-pass";

interface AdminKidWifiRow {
  id: number;
  username: string;
  display_name: string;
  avatar_emoji: string;
  config: KidWifiConfig;
  today: KidWifiStatus;
}

interface HistoryRow {
  id: number;
  user_id: number;
  pass_date: string;
  status: string;
  post_id: number | null;
  word_count: number;
  unlocked_by: string;
  note: string | null;
  updated_at: string;
  display_name: string;
  username: string;
  avatar_emoji: string;
  post_title: string | null;
}

export default function WifiPassAdminTab({
  onPendingCountChange,
}: {
  onPendingCountChange?: (count: number) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [loadingDevices, setLoadingDevices] = useState(false);
  const [tollgateUrl, setTollgateUrl] = useState("http://192.168.4.20:8790");
  const [tollgatePassword, setTollgatePassword] = useState("");
  const [hasPassword, setHasPassword] = useState(false);
  const [piholeUrl, setPiholeUrl] = useState("http://192.168.4.20:8080");
  const [piholePassword, setPiholePassword] = useState("");
  const [hasPiholePassword, setHasPiholePassword] = useState(false);
  const [lockMode, setLockMode] = useState<"pihole" | "tollgate">("pihole");
  const [timezone, setTimezone] = useState("Pacific/Auckland");
  const [connSaved, setConnSaved] = useState(false);

  const [kids, setKids] = useState<AdminKidWifiRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [devices, setDevices] = useState<TollgateDevice[]>([]);
  const [piholeLockedIps, setPiholeLockedIps] = useState<string[]>([]);
  const [tollgateError, setTollgateError] = useState<string | null>(null);
  const [piholeError, setPiholeError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [manualMacDrafts, setManualMacDrafts] = useState<Record<number, string>>({});

  const loadData = useCallback(
    async (withDevices: boolean) => {
      if (withDevices) setLoadingDevices(true);
      else setLoading(true);
      setTollgateError(null);
      try {
        const res = await fetch(
          `/api/admin/wifi-pass${withDevices ? "?devices=1" : ""}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        setTollgateUrl(data.connection?.tollgate_url || "http://192.168.4.20:8790");
        setHasPassword(Boolean(data.connection?.has_tollgate_password));
        setPiholeUrl(data.connection?.pihole_url || "http://192.168.4.20:8080");
        setHasPiholePassword(Boolean(data.connection?.has_pihole_password));
        setLockMode(data.connection?.wifi_pass_lock_mode === "tollgate" ? "tollgate" : "pihole");
        setTimezone(data.connection?.wifi_pass_timezone || "Pacific/Auckland");
        setKids(data.kids || []);
        setHistory(data.history || []);
        if (withDevices) {
          setDevices(data.devices || []);
          setTollgateError(data.tollgate_error || null);
          setPiholeLockedIps(data.pihole_locked_ips || []);
          setPiholeError(data.pihole_error || null);
        }
        const pendingCount = (data.kids || []).filter(
          (k: AdminKidWifiRow) => k.today?.status === "pending"
        ).length;
        onPendingCountChange?.(pendingCount);
      } finally {
        setLoading(false);
        setLoadingDevices(false);
      }
    },
    [onPendingCountChange]
  );

  useEffect(() => {
    void loadData(true);
  }, [loadData]);

  async function saveConnection(e: React.FormEvent) {
    e.preventDefault();
    setConnSaved(false);
    setActionMsg(null);
    const payload: Record<string, string> = {
      tollgate_url: tollgateUrl,
      pihole_url: piholeUrl,
      wifi_pass_lock_mode: lockMode,
      wifi_pass_timezone: timezone,
    };
    if (tollgatePassword.trim()) {
      payload.tollgate_password = tollgatePassword.trim();
    }
    if (piholePassword.trim()) {
      payload.pihole_password = piholePassword.trim();
    }
    const res = await fetch("/api/admin/wifi-pass", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setConnSaved(true);
      setTollgatePassword("");
      setPiholePassword("");
      await loadData(true);
    }
  }

  async function saveKid(kidId: number, patch: Partial<KidWifiConfig>) {
    setBusyKey(`save-${kidId}`);
    setActionMsg(null);
    try {
      const res = await fetch("/api/admin/wifi-pass", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kid: { user_id: kidId, ...patch } }),
      });
      if (res.ok) {
        const data = await res.json();
        setKids(data.kids || []);
        setActionMsg({ kind: "ok", text: "Kid Wi-Fi Pass settings saved." });
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function runAction(
    action: "approve" | "free_pass" | "revoke" | "lock_now" | "lock_all_enabled",
    userId?: number,
    label?: string
  ) {
    setBusyKey(`${action}-${userId ?? "all"}`);
    setActionMsg(null);
    try {
      const res = await fetch("/api/admin/wifi-pass/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, user_id: userId }),
      });
      const data = await res.json();
      if (data.ok) {
        setActionMsg({
          kind: "ok",
          text: label || `Action "${action}" succeeded (${data.affected} device${data.affected === 1 ? "" : "s"}).`,
        });
      } else {
        setActionMsg({
          kind: "err",
          text: (data.errors || []).join("; ") || "Tollgate action had an error.",
        });
      }
      await loadData(true);
    } finally {
      setBusyKey(null);
    }
  }

  function toggleKidMac(kid: AdminKidWifiRow, mac: string) {
    const exists = kid.config.macs.includes(mac);
    const nextMacs = exists
      ? kid.config.macs.filter((m) => m !== mac)
      : [...kid.config.macs, mac];
    void saveKid(kid.id, { macs: nextMacs });
  }

  function addManualMac(kid: AdminKidWifiRow) {
    const raw = (manualMacDrafts[kid.id] || "").trim().toLowerCase().replace(/-/g, ":");
    if (!/^[0-9a-f]{2}(:[0-9a-f]{2}){5}$/.test(raw)) {
      setActionMsg({ kind: "err", text: "Enter a valid MAC address like aa:bb:cc:dd:ee:ff." });
      return;
    }
    const nextMacs = Array.from(new Set([...kid.config.macs, raw]));
    setManualMacDrafts((prev) => ({ ...prev, [kid.id]: "" }));
    void saveKid(kid.id, { macs: nextMacs });
  }

  function statusBadge(status: KidWifiStatus["status"], enabled: boolean) {
    if (!enabled) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-stone-100 text-stone-500">
          Off
        </span>
      );
    }
    switch (status) {
      case "unlocked":
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked Today
          </span>
        );
      case "free":
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-sky-100 text-sky-800 inline-flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" /> Free Pass
          </span>
        );
      case "pending":
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Waiting Approval
          </span>
        );
      case "revoked":
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800 inline-flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Revoked
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-200 text-slate-700 inline-flex items-center gap-1">
            <Lock className="w-3.5 h-3.5" /> Locked
          </span>
        );
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl bg-white border border-stone-200 p-8 text-center text-sm text-stone-500">
        Loading Wi-Fi Pass settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tollgate Connection Card */}
      <div className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-indigo-600" />
              Tollgate Connection (eero Wi-Fi Controller)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Connects to your local Tollgate server on <code className="font-mono">mewtMini</code> so publishing a qualifying blog post automatically unpauses that kid&apos;s devices.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loadingDevices}
              className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDevices ? "animate-spin" : ""}`} />
              {loadingDevices ? "Syncing..." : "Sync Tollgate Devices"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm("Pause Wi-Fi for all enabled kids right now?")) {
                  void runAction(
                    "lock_all_enabled",
                    undefined,
                    "Paused Wi-Fi for all enabled kids."
                  );
                }
              }}
              disabled={busyKey === "lock_all_enabled-all"}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <WifiOff className="w-3.5 h-3.5" />
              Lock All Enabled Kids Now
            </button>
          </div>
        </div>

        <form onSubmit={saveConnection} className="space-y-4">
          {/* Lock Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label
              className={`rounded-2xl border p-3 cursor-pointer flex items-start gap-2.5 transition ${
                lockMode === "pihole"
                  ? "bg-indigo-50 border-indigo-400"
                  : "bg-stone-50 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <input
                type="radio"
                name="lockMode"
                checked={lockMode === "pihole"}
                onChange={() => setLockMode("pihole")}
                className="mt-1 accent-indigo-600"
              />
              <div>
                <div className="text-xs font-extrabold text-stone-900">
                  Pi-hole DNS Lock (Recommended)
                </div>
                <div className="text-[11px] text-stone-600 mt-0.5">
                  Blocks all internet websites via Pi-hole while keeping{" "}
                  <code className="font-mono">http://192.168.4.20:3080</code> reachable on LAN so kids can write their post.
                </div>
              </div>
            </label>
            <label
              className={`rounded-2xl border p-3 cursor-pointer flex items-start gap-2.5 transition ${
                lockMode === "tollgate"
                  ? "bg-indigo-50 border-indigo-400"
                  : "bg-stone-50 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <input
                type="radio"
                name="lockMode"
                checked={lockMode === "tollgate"}
                onChange={() => setLockMode("tollgate")}
                className="mt-1 accent-indigo-600"
              />
              <div>
                <div className="text-xs font-extrabold text-stone-900">
                  eero Pause (Full Wi-Fi Cutoff)
                </div>
                <div className="text-[11px] text-stone-600 mt-0.5">
                  Pauses the device in eero completely (note: eero pause also blocks LAN access to this site).
                </div>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Tollgate URL (device list &amp; IP lookup)
              </label>
              <input
                type="url"
                value={tollgateUrl}
                onChange={(e) => setTollgateUrl(e.target.value)}
                placeholder="http://192.168.4.20:8790"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Tollgate Password {hasPassword ? <span className="text-emerald-600">(Saved ✓)</span> : ""}
              </label>
              <input
                type="password"
                value={tollgatePassword}
                onChange={(e) => setTollgatePassword(e.target.value)}
                placeholder={hasPassword ? "Leave blank to keep saved password" : "TOLLGATE_PASSWORD"}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-3" />
          </div>

          {lockMode === "pihole" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Pi-hole URL
                </label>
                <input
                  type="url"
                  value={piholeUrl}
                  onChange={(e) => setPiholeUrl(e.target.value)}
                  placeholder="http://192.168.4.20:8080"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Pi-hole Web Password {hasPiholePassword ? <span className="text-emerald-600">(Saved ✓)</span> : ""}
                </label>
                <input
                  type="password"
                  value={piholePassword}
                  onChange={(e) => setPiholePassword(e.target.value)}
                  placeholder={hasPiholePassword ? "Leave blank to keep saved password" : "Pi-hole web password"}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save &amp; Test
                </button>
              </div>
            </div>
          )}

          {lockMode === "tollgate" && (
            <div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save &amp; Test
              </button>
            </div>
          )}
        </form>

        {connSaved && !tollgateError && !piholeError && (
          <p className="text-xs font-bold text-emerald-700 mt-2">
            ✓ Connected! Tollgate loaded {devices.length} devices
            {lockMode === "pihole" ? ` · Pi-hole WifiPassLocked group ready (${piholeLockedIps.length} locked)` : ""}.
          </p>
        )}
        {tollgateError && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
            <strong>Tollgate not reachable:</strong> {tollgateError}
          </div>
        )}
        {lockMode === "pihole" && piholeError && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
            <strong>Pi-hole connection issue:</strong> {piholeError}
          </div>
        )}
        {actionMsg && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
              actionMsg.kind === "ok"
                ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                : "bg-rose-50 border border-rose-200 text-rose-900"
            }`}
          >
            {actionMsg.text}
          </div>
        )}
      </div>

      {/* Per-Kid Rules & Live Controls */}
      <div className="grid grid-cols-1 gap-4">
        {kids.map((kid) => {
          const cfg = kid.config;
          const t = kid.today;
          return (
            <div
              key={kid.id}
              className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{kid.avatar_emoji}</span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-stone-900">
                        {kid.display_name}
                      </h3>
                      {statusBadge(t.status, cfg.enabled)}
                      {t.streak > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 inline-flex items-center gap-1">
                          <Flame className="w-3 h-3" /> {t.streak}-day streak
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      @{kid.username} · {cfg.macs.length} device{cfg.macs.length === 1 ? "" : "s"} assigned
                      {t.post_id && (
                        <>
                          {" · "}
                          <Link
                            href={`/post/${t.post_id}`}
                            className="text-indigo-600 hover:underline font-semibold inline-flex items-center gap-0.5"
                          >
                            Today&apos;s post ({t.word_count} words)
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Quick Parent Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {t.status === "pending" && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          "approve",
                          kid.id,
                          `Approved ${kid.display_name}'s post & unlocked Wi-Fi!`
                        )
                      }
                      disabled={busyKey === `approve-${kid.id}`}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Approve & Unlock
                    </button>
                  )}
                  {t.status !== "unlocked" && t.status !== "free" && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          "free_pass",
                          kid.id,
                          `Granted ${kid.display_name} a Free Pass & unlocked Wi-Fi.`
                        )
                      }
                      disabled={busyKey === `free_pass-${kid.id}` || cfg.macs.length === 0}
                      className="px-3 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Ticket className="w-3.5 h-3.5" /> Free Pass
                    </button>
                  )}
                  {(t.status === "unlocked" || t.status === "free" || t.status === "pending") && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          "revoke",
                          kid.id,
                          `Revoked ${kid.display_name}'s pass & paused Wi-Fi.`
                        )
                      }
                      disabled={busyKey === `revoke-${kid.id}` || cfg.macs.length === 0}
                      className="px-3 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Revoke & Pause
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        "lock_now",
                        kid.id,
                        `Paused ${kid.display_name}'s devices & reset today's pass to Locked.`
                      )
                    }
                    disabled={busyKey === `lock_now-${kid.id}` || cfg.macs.length === 0}
                    className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    title="Pause devices and reset today's pass to Locked"
                  >
                    <Lock className="w-3.5 h-3.5" /> Lock Now
                  </button>
                </div>
              </div>

              {/* Rule Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-stone-100">
                <label className="flex items-center gap-2.5 rounded-2xl bg-stone-50 border border-stone-200 px-3.5 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => void saveKid(kid.id, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-stone-800">
                      Require daily blog post
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Shows Wi-Fi Pass banner in their Space
                    </div>
                  </div>
                </label>

                <div className="rounded-2xl bg-stone-50 border border-stone-200 px-3.5 py-2">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Minimum words per post
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    step={10}
                    defaultValue={cfg.min_words}
                    onBlur={(e) => {
                      const val = Number(e.target.value) || 80;
                      if (val !== cfg.min_words) {
                        void saveKid(kid.id, { min_words: val });
                      }
                    }}
                    className="w-24 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-sm font-bold"
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-2xl bg-stone-50 border border-stone-200 px-3.5 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.require_approval}
                    onChange={(e) =>
                      void saveKid(kid.id, { require_approval: e.target.checked })
                    }
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-stone-800">
                      Require parent approval
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {cfg.require_approval
                        ? "Manual 1-tap unlock after reading"
                        : "Auto-unlocks on quality check"}
                    </div>
                  </div>
                </label>
              </div>

              {/* Assigned Tollgate Devices */}
              <div className="pt-2 border-t border-stone-100">
                <div className="text-xs font-extrabold text-stone-700 mb-2">
                  Assigned Tollgate Devices
                </div>

                {/* Currently assigned chips */}
                {cfg.macs.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {cfg.macs.map((mac) => {
                      const dev = devices.find((d) => d.mac === mac);
                      const isDnsLocked = Boolean(dev?.ip && piholeLockedIps.includes(dev.ip));
                      return (
                        <span
                          key={mac}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold"
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              dev?.paused || isDnsLocked
                                ? "bg-rose-500"
                                : dev?.connected
                                ? "bg-emerald-500"
                                : "bg-stone-400"
                            }`}
                            title={
                              isDnsLocked
                                ? "DNS Locked in Pi-hole"
                                : dev?.paused
                                ? "Paused in eero"
                                : dev?.connected
                                ? "Online"
                                : "Offline"
                            }
                          />
                          <span>{dev?.nickname || dev?.name || mac}</span>
                          {dev?.ip && (
                            <span className="text-[10px] font-mono text-indigo-500">
                              {dev.ip}
                            </span>
                          )}
                          {isDnsLocked && (
                            <span className="text-[10px] uppercase tracking-wider text-purple-700 font-extrabold">
                              DNS Locked
                            </span>
                          )}
                          {dev?.paused && (
                            <span className="text-[10px] uppercase tracking-wider text-rose-600 font-extrabold">
                              eero Paused
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleKidMac(kid, mac)}
                            className="text-indigo-400 hover:text-rose-600"
                            title="Remove device"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Picker from Tollgate devices */}
                {devices.length > 0 && (
                  <details className="rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-2">
                    <summary className="text-xs font-bold text-stone-700 cursor-pointer select-none">
                      Pick from Tollgate devices ({devices.length})
                    </summary>
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
                      {devices.map((dev) => {
                        const checked = cfg.macs.includes(dev.mac);
                        return (
                          <button
                            key={dev.mac}
                            type="button"
                            onClick={() => toggleKidMac(kid, dev.mac)}
                            className={`text-left px-2.5 py-1.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                              checked
                                ? "bg-indigo-600 border-indigo-600 text-white font-bold"
                                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-100"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold">
                                {dev.nickname || dev.name}
                              </div>
                              <div
                                className={`text-[10px] font-mono truncate ${
                                  checked ? "text-indigo-100" : "text-stone-400"
                                }`}
                              >
                                {dev.mac}
                                {dev.groups.length > 0 ? ` · ${dev.groups.join(", ")}` : ""}
                              </div>
                            </div>
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                dev.paused
                                  ? "bg-rose-400"
                                  : dev.connected
                                  ? "bg-emerald-400"
                                  : "bg-stone-300"
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </details>
                )}

                {/* Manual MAC fallback */}
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={manualMacDrafts[kid.id] || ""}
                    onChange={(e) =>
                      setManualMacDrafts((prev) => ({ ...prev, [kid.id]: e.target.value }))
                    }
                    placeholder="Or add MAC manually (aa:bb:cc:dd:ee:ff)"
                    className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-mono w-64"
                  />
                  <button
                    type="button"
                    onClick={() => addManualMac(kid)}
                    className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add MAC
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Pass History */}
      {history.length > 0 && (
        <div className="rounded-3xl bg-white border border-stone-200 p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-stone-900 mb-3">
            Recent Wi-Fi Pass History
          </h3>
          <div className="divide-y divide-stone-100 text-sm">
            {history.map((h) => (
              <div
                key={h.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-stone-500">{h.pass_date}</span>
                  <span className="font-bold text-stone-800">
                    {h.avatar_emoji} {h.display_name}
                  </span>
                  {statusBadge(h.status as KidWifiStatus["status"], true)}
                  {h.post_id && (
                    <Link
                      href={`/post/${h.post_id}`}
                      className="text-xs text-indigo-600 hover:underline font-semibold"
                    >
                      &ldquo;{h.post_title || `Post #${h.post_id}`}&rdquo; ({h.word_count}w)
                    </Link>
                  )}
                </div>
                {h.note && <span className="text-xs text-stone-500">{h.note}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
