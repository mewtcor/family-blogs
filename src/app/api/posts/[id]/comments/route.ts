import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  const reqBody = await req.json();
  const body = String(reqBody.body || "").trim();

  if (!body || body.length > 1000) {
    return NextResponse.json(
      { error: "Comment must be 1–1000 characters." },
      { status: 400 }
    );
  }

  const db = getDb();
  const post = db.prepare("SELECT id, visibility, author_id FROM posts WHERE id = ?").get(postId);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  if (
    post.visibility === "private" &&
    user.role !== "admin" &&
    Number(post.author_id) !== user.id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(
      "INSERT INTO comments (post_id, user_id, body, created_at) VALUES (?, ?, ?, ?)"
    )
    .run(postId, user.id, body, now);

  const comment = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, c.user_id,
              u.display_name as author_name, u.avatar_emoji as author_avatar, u.username as author_username
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    )
    .get(Number(info.lastInsertRowid));

  return NextResponse.json({ comment }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const commentId = Number(searchParams.get("commentId"));
  const db = getDb();
  const existing = db.prepare("SELECT * FROM comments WHERE id = ?").get(commentId);
  if (!existing) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }
  if (user.role !== "admin" && Number(existing.user_id) !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);
  return NextResponse.json({ ok: true });
}
