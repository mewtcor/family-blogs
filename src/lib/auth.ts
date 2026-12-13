import crypto from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getDb } from "./db";
import { sanitizeLaunchpadTools, type LaunchpadTool } from "./launchpad";

export const SESSION_COOKIE = "fb_session";

export interface UserProfile {
  id: number;
  username: string;
  display_name: string;
  pen_name: string;
  role: "admin" | "reader" | "author";
  avatar_emoji: string;
  avatar_image: string | null;
  avatar_frame: string;
  banner_color: string;
  banner_image: string | null;
  theme: string;
  accent_color: string;
  card_style: string;
  font_style: string;
  bg_pattern: string;
  bg_image: string | null;
  bg_image_fit: string;
  bg_dim: number;
  bg_blur: number;
  ambient_effect: string;
  motto: string;
  banner_stickers: string[];
  blog_title: string;
  blog_bio: string;
  currently: {
    playing?: string;
    reading?: string;
    watching?: string;
    mood?: string;
  };
  favorites: {
    game?: string;
    movie?: string;
    song?: string;
    food?: string;
  };
  bucket_list: {
    id: string;
    text: string;
    done: boolean;
  }[];
  launchpad_hidden: string[];
  launchpad_custom: LaunchpadTool[];
  allow_custom_shortcuts: boolean;
  spotify_embed_url: string | null;
  has_abs_token: boolean;
  created_at: string;
}

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  let currently = {};
  try {
    currently = JSON.parse(String(row.currently_json || "{}"));
  } catch {
    currently = {};
  }
  let favorites = {};
  try {
    favorites = JSON.parse(String(row.favorites_json || "{}"));
  } catch {
    favorites = {};
  }
  let bucket_list: UserProfile["bucket_list"] = [];
  try {
    const parsed = JSON.parse(String(row.bucket_list_json || "[]"));
    if (Array.isArray(parsed)) bucket_list = parsed;
  } catch {
    bucket_list = [];
  }
  let launchpad_hidden: string[] = [];
  try {
    const parsed = JSON.parse(String(row.launchpad_hidden_json || "[]"));
    if (Array.isArray(parsed)) {
      launchpad_hidden = parsed.map((x) => String(x));
    }
  } catch {
    launchpad_hidden = [];
  }
  let launchpad_custom: LaunchpadTool[] = [];
  try {
    const parsed = JSON.parse(String(row.launchpad_custom_json || "[]"));
    launchpad_custom = sanitizeLaunchpadTools(parsed, 6);
  } catch {
    launchpad_custom = [];
  }
  let banner_stickers: string[] = [];
  try {
    const parsed = JSON.parse(String(row.banner_stickers_json || "[]"));
    if (Array.isArray(parsed)) {
      banner_stickers = parsed
        .map((s) => String(s).trim().slice(0, 8))
        .filter(Boolean)
        .slice(0, 5);
    }
  } catch {
    banner_stickers = [];
  }
  return {
    id: Number(row.id),
    username: String(row.username),
    display_name: String(row.display_name),
    pen_name: String(row.pen_name),
    role: row.role as UserProfile["role"],
    avatar_emoji: String(row.avatar_emoji || "✨"),
    avatar_image: row.avatar_image ? String(row.avatar_image) : null,
    avatar_frame: String(row.avatar_frame || "none"),
    banner_color: String(
      row.banner_color || "from-indigo-500 via-purple-500 to-pink-500"
    ),
    banner_image: row.banner_image ? String(row.banner_image) : null,
    theme: String(row.theme || "cozy"),
    accent_color: String(row.accent_color || "default"),
    card_style: String(row.card_style || "rounded"),
    font_style: String(row.font_style || "modern"),
    bg_pattern: String(row.bg_pattern || "clean"),
    bg_image: row.bg_image ? String(row.bg_image) : null,
    bg_image_fit: String(row.bg_image_fit || "cover"),
    bg_dim:
      row.bg_dim === undefined || row.bg_dim === null
        ? 35
        : Math.max(0, Math.min(80, Number(row.bg_dim) || 0)),
    bg_blur:
      row.bg_blur === undefined || row.bg_blur === null
        ? 0
        : Math.max(0, Math.min(16, Number(row.bg_blur) || 0)),
    ambient_effect: String(row.ambient_effect || "none"),
    motto: String(row.motto || ""),
    banner_stickers,
    blog_title: String(row.blog_title || ""),
    blog_bio: String(row.blog_bio || ""),
    currently,
    favorites,
    bucket_list,
    launchpad_hidden,
    launchpad_custom,
    allow_custom_shortcuts:
      row.allow_custom_shortcuts === undefined
        ? true
        : Boolean(Number(row.allow_custom_shortcuts)),
    spotify_embed_url: row.spotify_embed_url
      ? String(row.spotify_embed_url)
      : null,
    has_abs_token: Boolean(
      typeof row.abs_api_token === "string" && row.abs_api_token.trim().length > 0
    ),
    created_at: String(row.created_at),
  };
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, new Date().toISOString());

  if (!row) return null;
  return mapUserRow(row);
}

export function createSession(userId: number): { token: string; expiresAt: Date } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)"
  ).run(token, userId, expiresAt.toISOString());
  return { token, expiresAt };
}

export function deleteSession(token: string): void {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function verifyCredentials(
  username: string,
  password: string
): UserProfile | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username.trim());
  if (!row) return null;
  const ok = bcrypt.compareSync(password, String(row.password_hash));
  if (!ok) return null;
  return mapUserRow(row);
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}
