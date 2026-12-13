import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { REACTION_EMOJIS } from "@/lib/themes";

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
  const body = await req.json();
  const emoji = String(body.emoji || "").trim();

  if (!REACTION_EMOJIS.includes(emoji)) {
    return NextResponse.json({ error: "Unsupported reaction" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare(
      "SELECT id FROM reactions WHERE post_id = ? AND user_id = ? AND emoji = ?"
    )
    .get(postId, user.id, emoji);

  if (existing) {
    db.prepare("DELETE FROM reactions WHERE id = ?").run(Number(existing.id));
  } else {
    db.prepare(
      "INSERT INTO reactions (post_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)"
    ).run(postId, user.id, emoji, new Date().toISOString());
  }

  const reactions = db
    .prepare(
      `SELECT r.emoji, r.user_id, u.display_name
       FROM reactions r
       JOIN users u ON u.id = r.user_id
       WHERE r.post_id = ?`
    )
    .all(postId);

  return NextResponse.json({ reactions });
}
