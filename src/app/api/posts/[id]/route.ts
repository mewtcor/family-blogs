import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  getLocalDateString,
  getTollgateConnection,
  handlePostPublishedForWifiPass,
} from "@/lib/wifi-pass";

function makeExcerpt(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  const db = getDb();

  const post = db
    .prepare(
      `SELECT p.*,
        u.username as author_username,
        u.display_name as author_name,
        u.pen_name as author_pen_name,
        u.avatar_emoji as author_avatar,
        u.theme as author_theme
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.id = ?`
    )
    .get(postId);

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  if (user.role === "author" && Number(post.author_id) !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const reactions = db
    .prepare(
      `SELECT r.emoji, r.user_id, u.display_name
       FROM reactions r
       JOIN users u ON u.id = r.user_id
       WHERE r.post_id = ?`
    )
    .all(postId);

  const comments = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, c.user_id,
              u.display_name as author_name, u.avatar_emoji as author_avatar, u.username as author_username
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(postId);

  return NextResponse.json({
    post: {
      ...post,
      tags: (() => {
        try {
          return JSON.parse(String(post.tags_json || "[]"));
        } catch {
          return [];
        }
      })(),
    },
    reactions,
    comments,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  if (user.role !== "admin" && Number(existing.author_id) !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : String(existing.title);
  const content_html =
    typeof body.content_html === "string"
      ? body.content_html
      : String(existing.content_html);
  const visibility =
    body.visibility === "private" || body.visibility === "family"
      ? body.visibility
      : String(existing.visibility);
  const mood = body.mood !== undefined ? (body.mood ? String(body.mood).slice(0, 40) : null) : existing.mood;
  const rating =
    body.rating !== undefined
      ? typeof body.rating === "number" && body.rating >= 1 && body.rating <= 5
        ? Math.round(body.rating)
        : null
      : existing.rating;
  const tags_json = Array.isArray(body.tags)
    ? JSON.stringify(
        body.tags.map((t: unknown) => String(t).trim().slice(0, 24)).filter(Boolean).slice(0, 8)
      )
    : String(existing.tags_json || "[]");

  const cover_image =
    body.cover_image !== undefined
      ? body.cover_image
        ? String(body.cover_image)
        : null
      : existing.cover_image;
  const pinned =
    typeof body.pinned === "boolean"
      ? body.pinned
        ? 1
        : 0
      : Number(existing.pinned || 0);
  const series_name =
    body.series_name !== undefined
      ? typeof body.series_name === "string" && body.series_name.trim()
        ? body.series_name.trim().slice(0, 60)
        : null
      : existing.series_name;

  let public_status = String(existing.public_status);
  if (user.role === "admin") {
    if (body.submit_for_public === true && public_status !== "approved") {
      public_status = "pending";
    } else if (body.submit_for_public === false && public_status === "pending") {
      public_status = "none";
    }
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE posts
     SET title = ?, content_html = ?, excerpt = ?, cover_image = ?, pinned = ?, series_name = ?,
         visibility = ?, mood = ?, rating = ?, tags_json = ?, public_status = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    title,
    content_html,
    makeExcerpt(content_html),
    cover_image,
    pinned,
    series_name,
    visibility,
    mood,
    rating,
    tags_json,
    public_status,
    now,
    postId
  );

  const updated = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);

  let wifi_pass = null;
  if (user.role === "author" && Number(existing.author_id) === user.id) {
    try {
      const { timezone } = getTollgateConnection();
      const today = getLocalDateString(timezone);
      const createdDate = getLocalDateString(
        timezone,
        new Date(String(existing.created_at))
      );
      if (createdDate === today) {
        wifi_pass = await handlePostPublishedForWifiPass(
          user.id,
          user.display_name,
          postId,
          title,
          content_html
        );
      }
    } catch {
      // Never block saving a post if Tollgate fails
    }
  }

  return NextResponse.json({ post: updated, wifi_pass });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  if (user.role !== "admin" && Number(existing.author_id) !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM posts WHERE id = ?").run(postId);
  return NextResponse.json({ ok: true });
}
