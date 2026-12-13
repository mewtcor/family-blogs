import { NextResponse } from "next/server";
import { getCurrentUser, hashPassword, mapUserRow } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { sanitizeLaunchpadTools } from "@/lib/launchpad";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT u.*,
        (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id) as post_count,
        (SELECT COALESCE(SUM(m.size_bytes), 0) FROM media m WHERE m.uploader_id = u.id) as storage_bytes
       FROM users u
       ORDER BY u.id ASC`
    )
    .all();

  return NextResponse.json({
    users: rows.map((r) => ({
      ...mapUserRow(r),
      post_count: Number(r.post_count || 0),
      storage_bytes: Number(r.storage_bytes || 0),
    })),
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const targetId = Number(body.id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(targetId);
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const display_name =
    typeof body.display_name === "string" && body.display_name.trim()
      ? body.display_name.trim().slice(0, 40)
      : String(existing.display_name);
  const pen_name =
    typeof body.pen_name === "string" && body.pen_name.trim()
      ? body.pen_name.trim().slice(0, 40)
      : String(existing.pen_name);
  const role =
    body.role === "admin" || body.role === "reader" || body.role === "author"
      ? body.role
      : String(existing.role);

  db.prepare(
    "UPDATE users SET display_name = ?, pen_name = ?, role = ? WHERE id = ?"
  ).run(display_name, pen_name, role, targetId);

  if (Array.isArray(body.launchpad_hidden)) {
    const hidden = body.launchpad_hidden
      .map((x: unknown) => String(x).trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 30);
    db.prepare("UPDATE users SET launchpad_hidden_json = ? WHERE id = ?").run(
      JSON.stringify(hidden),
      targetId
    );
  }

  if (typeof body.allow_custom_shortcuts === "boolean") {
    db.prepare("UPDATE users SET allow_custom_shortcuts = ? WHERE id = ?").run(
      body.allow_custom_shortcuts ? 1 : 0,
      targetId
    );
  }

  if (Array.isArray(body.launchpad_custom)) {
    const cleaned = sanitizeLaunchpadTools(body.launchpad_custom, 6);
    db.prepare("UPDATE users SET launchpad_custom_json = ? WHERE id = ?").run(
      JSON.stringify(cleaned),
      targetId
    );
  }

  if (typeof body.abs_api_token === "string") {
    const tok = body.abs_api_token.trim().slice(0, 500);
    db.prepare("UPDATE users SET abs_api_token = ? WHERE id = ?").run(
      tok || null,
      targetId
    );
  }

  if (typeof body.new_password === "string" && body.new_password.length >= 4) {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hashPassword(body.new_password),
      targetId
    );
  }

  const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(targetId);
  return NextResponse.json({ user: updated ? mapUserRow(updated) : null });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const username = String(body.username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  const display_name = String(body.display_name || username).trim();
  const pen_name = String(body.pen_name || display_name).trim();
  const password = String(body.password || "");
  const role =
    body.role === "admin" || body.role === "reader" ? body.role : "author";

  if (!username || password.length < 4) {
    return NextResponse.json(
      { error: "Username and password (min 4 chars) are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  try {
    const info = db
      .prepare(
        `INSERT INTO users (username, display_name, pen_name, password_hash, role, avatar_emoji, theme, blog_title, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        username,
        display_name,
        pen_name,
        hashPassword(password),
        role,
        "✨",
        "cozy",
        `${display_name}'s Space`,
        new Date().toISOString()
      );
    const created = db
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(Number(info.lastInsertRowid));
    return NextResponse.json({ user: created ? mapUserRow(created) : null }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "That username already exists." },
      { status: 409 }
    );
  }
}
