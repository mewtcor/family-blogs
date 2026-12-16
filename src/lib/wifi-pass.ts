import { getDb, getSettings, setSetting } from "./db";
import { sanitizeHttpUrl } from "./launchpad";

export interface KidWifiConfig {
  enabled: boolean;
  macs: string[];
  min_words: number;
  require_approval: boolean;
}

export type WifiPassState = "locked" | "pending" | "unlocked" | "revoked" | "free";

export interface KidWifiStatus {
  enabled: boolean;
  min_words: number;
  require_approval: boolean;
  pass_date: string;
  status: WifiPassState;
  post_id: number | null;
  post_title: string | null;
  word_count: number;
  unlocked_by: string | null;
  note: string | null;
  updated_at: string | null;
  streak: number;
  mac_count: number;
}

export interface TollgateDevice {
  mac: string;
  name: string;
  nickname: string;
  groups: string[];
  connected: boolean;
  paused: boolean;
  blocked: boolean;
  ip: string;
  maker: string;
  is_private: boolean;
}

export interface PostQualityResult {
  ok: boolean;
  wordCount: number;
  minWords: number;
  reason?: string;
}

export interface WifiPassTriggerResult {
  applicable: boolean;
  status:
    | "disabled"
    | "already_unlocked"
    | "needs_more"
    | "pending"
    | "unlocked";
  wordCount: number;
  minWords: number;
  message?: string;
  tollgateOk?: boolean;
  tollgateError?: string;
}

export const DEFAULT_KID_WIFI_CONFIG: KidWifiConfig = {
  enabled: false,
  macs: [],
  min_words: 80,
  require_approval: false,
};

const MAC_REGEX = /^[0-9a-fA-F]{2}(:[0-9a-fA-F]{2}){5}$/;

export function normalizeMac(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase().replace(/-/g, ":");
  return MAC_REGEX.test(cleaned) ? cleaned : null;
}

export function getLocalDateString(timeZone = "Pacific/Auckland", date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Pacific/Auckland",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}

export function extractPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function evaluatePostQuality(html: string, minWords: number): PostQualityResult {
  const safeMin = Math.max(10, Math.min(2000, Math.round(minWords || 80)));
  const text = extractPlainText(html);
  const rawWords = text.match(/[a-zA-Z0-9''-]+/g) || [];
  const words = rawWords.map((w) => w.toLowerCase().replace(/^['-]+|['-]+$/g, "")).filter(Boolean);
  const wordCount = words.length;

  if (wordCount < safeMin) {
    const remaining = safeMin - wordCount;
    return {
      ok: false,
      wordCount,
      minWords: safeMin,
      reason: `Write ${remaining} more ${remaining === 1 ? "word" : "words"} to reach today's ${safeMin}-word goal.`,
    };
  }

  // Anti-spam / anti-gibberish checks
  const alphaWords = words.filter((w) => /[a-z]/.test(w));
  if (alphaWords.length < Math.ceil(wordCount * 0.6)) {
    return {
      ok: false,
      wordCount,
      minWords: safeMin,
      reason: "Use real words and sentences (not just numbers or symbols) to unlock today's Wi-Fi.",
    };
  }

  const realLengthWords = words.filter((w) => w.length >= 3);
  if (realLengthWords.length < Math.ceil(wordCount * 0.35)) {
    return {
      ok: false,
      wordCount,
      minWords: safeMin,
      reason: "Looks like lots of tiny repeated letters — write real sentences to unlock today's Wi-Fi.",
    };
  }

  const avgLen = words.reduce((s, w) => s + w.length, 0) / wordCount;
  if (avgLen > 16 || avgLen < 2.2) {
    return {
      ok: false,
      wordCount,
      minWords: safeMin,
      reason: "Some words look like keyboard mashing — write real sentences to unlock today's Wi-Fi.",
    };
  }

  if (wordCount >= 20) {
    const freq = new Map<string, number>();
    let maxCount = 0;
    for (const w of words) {
      const next = (freq.get(w) || 0) + 1;
      freq.set(w, next);
      if (next > maxCount) maxCount = next;
    }
    const uniqueRatio = freq.size / wordCount;
    if (uniqueRatio < 0.28 || maxCount / wordCount > 0.28) {
      return {
        ok: false,
        wordCount,
        minWords: safeMin,
        reason: "Too many repeated words — tell a real story or update to unlock today's Wi-Fi!",
      };
    }
  }

  return { ok: true, wordCount, minWords: safeMin };
}

export function getTollgateConnection(): {
  url: string;
  password: string;
  timezone: string;
} {
  const settings = getSettings();
  const url = (settings.tollgate_url || process.env.TOLLGATE_URL || "http://192.168.4.20:8790")
    .trim()
    .replace(/\/+$/, "");
  const password = (settings.tollgate_password || process.env.TOLLGATE_PASSWORD || "").trim();
  const timezone = (settings.wifi_pass_timezone || "Pacific/Auckland").trim() || "Pacific/Auckland";
  return { url, password, timezone };
}

export function getAllKidWifiConfigs(): Record<string, KidWifiConfig> {
  const settings = getSettings();
  try {
    const parsed = JSON.parse(settings.wifi_pass_config_json || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, KidWifiConfig> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!v || typeof v !== "object") continue;
      const obj = v as Record<string, unknown>;
      const macs = Array.isArray(obj.macs)
        ? Array.from(
            new Set(
              obj.macs
                .map((m) => normalizeMac(String(m || "")))
                .filter((m): m is string => Boolean(m))
            )
          )
        : [];
      out[k] = {
        enabled: Boolean(obj.enabled),
        macs,
        min_words: Math.max(10, Math.min(2000, Math.round(Number(obj.min_words) || 80))),
        require_approval: Boolean(obj.require_approval),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function getKidWifiConfig(userId: number): KidWifiConfig {
  const all = getAllKidWifiConfigs();
  return all[String(userId)] || { ...DEFAULT_KID_WIFI_CONFIG };
}

export function saveKidWifiConfig(userId: number, patch: Partial<KidWifiConfig>): KidWifiConfig {
  const all = getAllKidWifiConfigs();
  const curr = all[String(userId)] || { ...DEFAULT_KID_WIFI_CONFIG };
  const next: KidWifiConfig = {
    enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : curr.enabled,
    macs:
      patch.macs !== undefined
        ? Array.from(
            new Set(
              patch.macs
                .map((m) => normalizeMac(String(m || "")))
                .filter((m): m is string => Boolean(m))
            )
          )
        : curr.macs,
    min_words:
      patch.min_words !== undefined
        ? Math.max(10, Math.min(2000, Math.round(Number(patch.min_words) || 80)))
        : curr.min_words,
    require_approval:
      patch.require_approval !== undefined
        ? Boolean(patch.require_approval)
        : curr.require_approval,
  };
  all[String(userId)] = next;
  setSetting("wifi_pass_config_json", JSON.stringify(all));
  return next;
}

export function saveTollgateConnection(input: {
  tollgate_url?: string;
  tollgate_password?: string;
  wifi_pass_timezone?: string;
}) {
  if (typeof input.tollgate_url === "string") {
    const trimmed = input.tollgate_url.trim();
    if (!trimmed) {
      setSetting("tollgate_url", "");
    } else {
      const valid = sanitizeHttpUrl(trimmed);
      if (valid) {
        setSetting("tollgate_url", valid.replace(/\/+$/, ""));
      }
    }
  }
  if (typeof input.tollgate_password === "string") {
    setSetting("tollgate_password", input.tollgate_password.trim());
  }
  if (typeof input.wifi_pass_timezone === "string" && input.wifi_pass_timezone.trim()) {
    setSetting("wifi_pass_timezone", input.wifi_pass_timezone.trim().slice(0, 60));
  }
}

async function tollgatePost<T>(cmd: string, payload?: Record<string, unknown>): Promise<T> {
  const { url, password } = getTollgateConnection();
  if (!url) {
    throw new Error("Tollgate URL is not configured.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (password) {
    headers.Authorization = `Basic ${Buffer.from(`admin:${password}`).toString("base64")}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${url}/api/${cmd}`, {
      method: "POST",
      headers,
      body: payload ? JSON.stringify(payload) : "{}",
      signal: controller.signal,
      cache: "no-store",
    });
    if (res.status === 401) {
      throw new Error("Tollgate rejected the password (HTTP 401).");
    }
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    if (!res.ok) {
      const errMsg =
        parsed && typeof parsed === "object" && "error" in parsed
          ? String((parsed as { error: unknown }).error)
          : `Tollgate returned HTTP ${res.status}`;
      throw new Error(errMsg);
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`Timed out reaching Tollgate at ${url}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchTollgateDevices(): Promise<TollgateDevice[]> {
  const [devicesRaw, prefsRaw] = await Promise.all([
    tollgatePost<Array<Record<string, unknown>>>("devices"),
    tollgatePost<Record<string, unknown>>("get_prefs").catch(() => ({}) as Record<string, unknown>),
  ]);

  const nicks =
    prefsRaw && typeof prefsRaw.nicks === "object" && prefsRaw.nicks !== null
      ? (prefsRaw.nicks as Record<string, string>)
      : {};

  // Tollgate groups can be stored as { GroupName: [mac1, mac2] } or array of { name, macs }
  const macToGroups = new Map<string, string[]>();
  const rawGroups = prefsRaw?.groups;
  if (Array.isArray(rawGroups)) {
    for (const g of rawGroups) {
      if (!g || typeof g !== "object") continue;
      const gObj = g as Record<string, unknown>;
      const gName = String(gObj.name || "").trim();
      const macs = Array.isArray(gObj.macs) ? gObj.macs : [];
      if (!gName) continue;
      for (const m of macs) {
        const key = String(m || "").toLowerCase();
        if (!key) continue;
        const arr = macToGroups.get(key) || [];
        arr.push(gName);
        macToGroups.set(key, arr);
      }
    }
  } else if (rawGroups && typeof rawGroups === "object") {
    for (const [gName, val] of Object.entries(rawGroups as Record<string, unknown>)) {
      const macs = Array.isArray(val) ? val : [];
      for (const m of macs) {
        const key = String(m || "").toLowerCase();
        if (!key) continue;
        const arr = macToGroups.get(key) || [];
        arr.push(gName);
        macToGroups.set(key, arr);
      }
    }
  }

  return (Array.isArray(devicesRaw) ? devicesRaw : [])
    .map((d) => {
      const mac = String(d.mac || "").toLowerCase();
      const name = String(d.name || mac);
      const nickname = String(nicks[mac] || nicks[mac.toUpperCase()] || "").trim();
      return {
        mac,
        name,
        nickname,
        groups: macToGroups.get(mac) || [],
        connected: Boolean(d.connected),
        paused: Boolean(d.paused),
        blocked: Boolean(d.blocked),
        ip: String(d.ip || ""),
        maker: String(d.maker || ""),
        is_private: Boolean(d.is_private),
      };
    })
    .sort((a, b) => {
      if (a.connected !== b.connected) return a.connected ? -1 : 1;
      return (a.nickname || a.name).localeCompare(b.nickname || b.name);
    });
}

export async function setTollgateDevicesPaused(
  macs: string[],
  paused: boolean
): Promise<{ ok: boolean; errors: string[] }> {
  if (macs.length === 0) {
    return { ok: false, errors: ["No Tollgate devices assigned to this kid yet."] };
  }
  const action = paused ? "pause" : "unpause";
  const errors: string[] = [];
  for (const mac of macs) {
    try {
      await tollgatePost("device_action", { mac, action });
    } catch (err) {
      errors.push(`${mac}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

function computeStreak(userId: number, today: string): number {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT pass_date FROM wifi_passes
       WHERE user_id = ? AND status IN ('unlocked', 'free')
       ORDER BY pass_date DESC
       LIMIT 60`
    )
    .all(userId) as { pass_date: string }[];

  if (rows.length === 0) return 0;
  const dates = new Set(rows.map((r) => r.pass_date));

  // Count backwards from today (or yesterday if today isn't unlocked yet)
  let streak = 0;
  const cursor = new Date(`${today}T12:00:00Z`);
  if (!dates.has(today)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dates.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function getKidWifiStatus(userId: number): KidWifiStatus {
  const cfg = getKidWifiConfig(userId);
  const { timezone } = getTollgateConnection();
  const today = getLocalDateString(timezone);
  const db = getDb();

  const row = db
    .prepare(
      `SELECT wp.*, p.title as post_title
       FROM wifi_passes wp
       LEFT JOIN posts p ON p.id = wp.post_id
       WHERE wp.user_id = ? AND wp.pass_date = ?`
    )
    .get(userId, today) as Record<string, unknown> | undefined;

  const status: WifiPassState = row
    ? (String(row.status) as WifiPassState)
    : "locked";

  return {
    enabled: cfg.enabled,
    min_words: cfg.min_words,
    require_approval: cfg.require_approval,
    pass_date: today,
    status,
    post_id: row?.post_id ? Number(row.post_id) : null,
    post_title: row?.post_title ? String(row.post_title) : null,
    word_count: row?.word_count ? Number(row.word_count) : 0,
    unlocked_by: row?.unlocked_by ? String(row.unlocked_by) : null,
    note: row?.note ? String(row.note) : null,
    updated_at: row?.updated_at ? String(row.updated_at) : null,
    streak: computeStreak(userId, today),
    mac_count: cfg.macs.length,
  };
}

function upsertPass(params: {
  userId: number;
  passDate: string;
  status: "pending" | "unlocked" | "revoked" | "free";
  postId: number | null;
  wordCount: number;
  unlockedBy: string;
  note?: string | null;
}) {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO wifi_passes (user_id, pass_date, status, post_id, word_count, unlocked_by, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, pass_date) DO UPDATE SET
       status = excluded.status,
       post_id = COALESCE(excluded.post_id, wifi_passes.post_id),
       word_count = CASE WHEN excluded.word_count > 0 THEN excluded.word_count ELSE wifi_passes.word_count END,
       unlocked_by = excluded.unlocked_by,
       note = excluded.note,
       updated_at = excluded.updated_at`
  ).run(
    params.userId,
    params.passDate,
    params.status,
    params.postId,
    params.wordCount,
    params.unlockedBy,
    params.note ?? null,
    now,
    now
  );
}

async function pingParentWebhook(text: string) {
  const settings = getSettings();
  const webhook = (settings.parent_notify_webhook || "").trim();
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, text }),
    });
  } catch {
    // non-fatal
  }
}

export async function handlePostPublishedForWifiPass(
  userId: number,
  displayName: string,
  postId: number,
  postTitle: string,
  contentHtml: string
): Promise<WifiPassTriggerResult> {
  const cfg = getKidWifiConfig(userId);
  if (!cfg.enabled) {
    return {
      applicable: false,
      status: "disabled",
      wordCount: 0,
      minWords: cfg.min_words,
    };
  }

  const current = getKidWifiStatus(userId);
  if (current.status === "unlocked" || current.status === "free") {
    return {
      applicable: true,
      status: "already_unlocked",
      wordCount: current.word_count,
      minWords: cfg.min_words,
      message: "Today's Wi-Fi pass is already unlocked!",
    };
  }

  const quality = evaluatePostQuality(contentHtml, cfg.min_words);
  if (!quality.ok) {
    return {
      applicable: true,
      status: "needs_more",
      wordCount: quality.wordCount,
      minWords: quality.minWords,
      message: quality.reason,
    };
  }

  if (cfg.require_approval) {
    upsertPass({
      userId,
      passDate: current.pass_date,
      status: "pending",
      postId,
      wordCount: quality.wordCount,
      unlockedBy: "pending",
      note: `Waiting for parent approval (${quality.wordCount} words)`,
    });
    void pingParentWebhook(
      `📝 ${displayName} published "${postTitle}" (${quality.wordCount} words) and is waiting for Wi-Fi Pass approval in Parent Hub.`
    );
    return {
      applicable: true,
      status: "pending",
      wordCount: quality.wordCount,
      minWords: quality.minWords,
      message: "Post submitted! Waiting for Mom or Dad to approve and unlock your Wi-Fi.",
    };
  }

  const tg = await setTollgateDevicesPaused(cfg.macs, false);
  upsertPass({
    userId,
    passDate: current.pass_date,
    status: "unlocked",
    postId,
    wordCount: quality.wordCount,
    unlockedBy: "auto",
    note: tg.ok ? null : `Tollgate warning: ${tg.errors.join("; ")}`,
  });

  void pingParentWebhook(
    `✅ ${displayName} published "${postTitle}" (${quality.wordCount} words) — Wi-Fi Pass unlocked${tg.ok ? "!" : ` (Tollgate warning: ${tg.errors.join("; ")})`}`
  );

  return {
    applicable: true,
    status: "unlocked",
    wordCount: quality.wordCount,
    minWords: quality.minWords,
    tollgateOk: tg.ok,
    tollgateError: tg.ok ? undefined : tg.errors.join("; "),
    message: tg.ok
      ? "🎉 Awesome post! Your Wi-Fi is unlocked for today!"
      : "Post saved & pass earned! (Tell Mom or Dad to check the Tollgate connection.)",
  };
}

export async function performParentWifiAction(
  action: "approve" | "free_pass" | "revoke" | "lock_now" | "lock_all_enabled",
  userId?: number,
  note?: string
): Promise<{ ok: boolean; errors: string[]; affected: number }> {
  const { timezone } = getTollgateConnection();
  const today = getLocalDateString(timezone);

  if (action === "lock_all_enabled") {
    const allConfigs = getAllKidWifiConfigs();
    const errors: string[] = [];
    let affected = 0;
    for (const [uidStr, cfg] of Object.entries(allConfigs)) {
      if (!cfg.enabled || cfg.macs.length === 0) continue;
      const res = await setTollgateDevicesPaused(cfg.macs, true);
      if (!res.ok) errors.push(...res.errors);
      // Clear any unlocked state for today? No — only if they haven't earned it or we mark revoked if needed.
      // Actually lock_all_enabled is for starting the day/trial: pause devices without erasing an earned pass unless revoked.
      affected += cfg.macs.length;
      void uidStr;
    }
    return { ok: errors.length === 0, errors, affected };
  }

  if (!userId) {
    return { ok: false, errors: ["Missing userId"], affected: 0 };
  }

  const cfg = getKidWifiConfig(userId);
  const current = getKidWifiStatus(userId);

  if (action === "approve") {
    const tg = await setTollgateDevicesPaused(cfg.macs, false);
    upsertPass({
      userId,
      passDate: today,
      status: "unlocked",
      postId: current.post_id,
      wordCount: current.word_count,
      unlockedBy: "parent",
      note: note || (tg.ok ? "Approved by parent" : `Tollgate warning: ${tg.errors.join("; ")}`),
    });
    return { ok: tg.ok, errors: tg.errors, affected: cfg.macs.length };
  }

  if (action === "free_pass") {
    const tg = await setTollgateDevicesPaused(cfg.macs, false);
    upsertPass({
      userId,
      passDate: today,
      status: "free",
      postId: current.post_id,
      wordCount: current.word_count,
      unlockedBy: "free",
      note: note || "Free pass from Mom & Dad",
    });
    return { ok: tg.ok, errors: tg.errors, affected: cfg.macs.length };
  }

  if (action === "revoke") {
    const tg = await setTollgateDevicesPaused(cfg.macs, true);
    upsertPass({
      userId,
      passDate: today,
      status: "revoked",
      postId: current.post_id,
      wordCount: current.word_count,
      unlockedBy: "parent",
      note: note || "Pass revoked by parent",
    });
    return { ok: tg.ok, errors: tg.errors, affected: cfg.macs.length };
  }

  // lock_now: pause devices and reset to locked (delete today's pass row if none/unlocked? Better: mark revoked or delete row so they can earn it!)
  const tg = await setTollgateDevicesPaused(cfg.macs, true);
  const db = getDb();
  db.prepare("DELETE FROM wifi_passes WHERE user_id = ? AND pass_date = ?").run(userId, today);
  return { ok: tg.ok, errors: tg.errors, affected: cfg.macs.length };
}
