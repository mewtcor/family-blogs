import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  fetchTollgateDevices,
  getAllKidWifiConfigs,
  getKidWifiStatus,
  getTollgateConnection,
  saveKidWifiConfig,
  saveTollgateConnection,
  testPiholeAndGetLockedIps,
  type TollgateDevice,
} from "@/lib/wifi-pass";

function buildAdminPayload() {
  const db = getDb();
  const conn = getTollgateConnection();
  const configs = getAllKidWifiConfigs();

  const kids = db
    .prepare(
      `SELECT id, username, display_name, avatar_emoji
       FROM users
       WHERE role = 'author'
       ORDER BY id ASC`
    )
    .all()
    .map((u) => {
      const id = Number(u.id);
      const cfg = configs[String(id)] || {
        enabled: false,
        macs: [],
        min_words: 80,
        require_approval: false,
      };
      return {
        id,
        username: String(u.username),
        display_name: String(u.display_name),
        avatar_emoji: String(u.avatar_emoji || "✨"),
        config: cfg,
        today: getKidWifiStatus(id),
      };
    });

  const history = db
    .prepare(
      `SELECT wp.id, wp.user_id, wp.pass_date, wp.status, wp.post_id, wp.word_count,
              wp.unlocked_by, wp.note, wp.updated_at,
              u.display_name, u.username, u.avatar_emoji,
              p.title as post_title
       FROM wifi_passes wp
       JOIN users u ON u.id = wp.user_id
       LEFT JOIN posts p ON p.id = wp.post_id
       ORDER BY wp.pass_date DESC, wp.updated_at DESC
       LIMIT 30`
    )
    .all();

  return {
    connection: {
      tollgate_url: conn.url,
      has_tollgate_password: Boolean(conn.password),
      pihole_url: conn.pihole_url,
      has_pihole_password: Boolean(conn.pihole_password),
      wifi_pass_lock_mode: conn.lock_mode,
      wifi_pass_timezone: conn.timezone,
    },
    kids,
    history,
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const wantDevices = searchParams.get("devices") === "1";

  let devices: TollgateDevice[] = [];
  let tollgateError: string | null = null;
  let piholeLockedIps: string[] = [];
  let piholeError: string | null = null;
  const payload = buildAdminPayload();

  if (wantDevices) {
    try {
      devices = await fetchTollgateDevices();
    } catch (err) {
      tollgateError = err instanceof Error ? err.message : String(err);
    }
    if (payload.connection.wifi_pass_lock_mode === "pihole" && payload.connection.has_pihole_password) {
      const ph = await testPiholeAndGetLockedIps();
      if (ph.ok) {
        piholeLockedIps = ph.lockedIps;
      } else {
        piholeError = ph.error || "Could not connect to Pi-hole.";
      }
    }
  }

  return NextResponse.json({
    ...payload,
    devices,
    tollgate_error: tollgateError,
    pihole_locked_ips: piholeLockedIps,
    pihole_error: piholeError,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();

  if (
    typeof body.tollgate_url === "string" ||
    typeof body.tollgate_password === "string" ||
    typeof body.pihole_url === "string" ||
    typeof body.pihole_password === "string" ||
    typeof body.wifi_pass_lock_mode === "string" ||
    typeof body.wifi_pass_timezone === "string"
  ) {
    saveTollgateConnection({
      tollgate_url: body.tollgate_url,
      tollgate_password: body.tollgate_password,
      pihole_url: body.pihole_url,
      pihole_password: body.pihole_password,
      wifi_pass_lock_mode: body.wifi_pass_lock_mode,
      wifi_pass_timezone: body.wifi_pass_timezone,
    });
  }

  if (body.kid && typeof body.kid === "object") {
    const userId = Number(body.kid.user_id);
    if (Number.isFinite(userId) && userId > 0) {
      saveKidWifiConfig(userId, {
        enabled: body.kid.enabled,
        macs: Array.isArray(body.kid.macs) ? body.kid.macs : undefined,
        min_words: body.kid.min_words,
        require_approval: body.kid.require_approval,
      });
    }
  }

  return NextResponse.json(buildAdminPayload());
}
