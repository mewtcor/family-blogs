import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { handlePostPublishedForWifiPass } from "@/lib/wifi-pass";

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "post"}-${suffix}`;
}

function makeExcerpt(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const authorUsername = searchParams.get("author");
  const scope = searchParams.get("scope") || "feed";
  const db = getDb();

  const whereClauses: string[] = [];
  const params: unknown[] = [];

  if (user.role === "author") {
    // Strict kid isolation: authors can ONLY ever list their own posts
    whereClauses.push("p.author_id = ?");
    params.push(user.id);
  } else if (scope === "mine") {
    whereClauses.push("p.author_id = ?");
    params.push(user.id);
  } else if (authorUsername) {
    whereClauses.push("LOWER(u.username) = LOWER(?)");
    params.push(authorUsername);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT p.*,
        u.username as author_username,
        u.display_name as author_name,
        u.pen_name as author_pen_name,
        u.avatar_emoji as author_avatar,
        u.theme as author_theme,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
        (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) as reaction_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       ${whereSql}
       ORDER BY p.created_at DESC`
    )
    .all(...params);

  const posts = rows.map((r) => ({
    ...r,
    tags: (() => {
      try {
        return JSON.parse(String(r.tags_json || "[]"));
      } catch {
        return [];
      }
    })(),
  }));

  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role === "reader") {
    return NextResponse.json(
      { error: "Reader accounts cannot create posts." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const title = String(body.title || "").trim() || "Untitled Post";
  const content_html = String(body.content_html || "<p></p>");
  const visibility = body.visibility === "private" ? "private" : "family";
  const template_type = String(body.template_type || "free");
  const mood = body.mood ? String(body.mood).slice(0, 40) : null;
  const rating =
    typeof body.rating === "number" && body.rating >= 1 && body.rating <= 5
      ? Math.round(body.rating)
      : null;
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t: unknown) => String(t).trim().slice(0, 24)).filter(Boolean).slice(0, 8)
    : [];
  const cover_image = body.cover_image ? String(body.cover_image) : null;
  const pinned = body.pinned ? 1 : 0;
  const series_name =
    typeof body.series_name === "string" && body.series_name.trim()
      ? body.series_name.trim().slice(0, 60)
      : null;
  const submitForPublic = user.role === "admin" && Boolean(body.submit_for_public);
  const public_status = submitForPublic ? "pending" : "none";

  const now = new Date().toISOString();
  const slug = slugify(title);
  const excerpt = makeExcerpt(content_html);

  const db = getDb();
  const info = db
    .prepare(
      `INSERT INTO posts (
        author_id, title, slug, content_html, excerpt, cover_image,
        template_type, mood, rating, tags_json, visibility, public_status,
        pinned, series_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      title,
      slug,
      content_html,
      excerpt,
      cover_image,
      template_type,
      mood,
      rating,
      JSON.stringify(tags),
      visibility,
      public_status,
      pinned,
      series_name,
      now,
      now
    );

  const createdId = Number(info.lastInsertRowid);
  const created = db
    .prepare("SELECT * FROM posts WHERE id = ?")
    .get(createdId);

  let wifi_pass = null;
  if (user.role === "author") {
    try {
      wifi_pass = await handlePostPublishedForWifiPass(
        user.id,
        user.display_name,
        createdId,
        title,
        content_html
      );
    } catch {
      // Never block saving a post if Tollgate fails
    }
  }

  return NextResponse.json({ post: created, wifi_pass }, { status: 201 });
}
