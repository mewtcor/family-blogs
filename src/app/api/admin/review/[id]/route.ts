import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const body = await req.json();
  const public_title =
    typeof body.public_title === "string"
      ? body.public_title.trim()
      : String(existing.public_title || existing.title);
  const public_html =
    typeof body.public_html === "string"
      ? body.public_html
      : String(existing.public_html || existing.content_html);
  const public_notes =
    typeof body.public_notes === "string"
      ? body.public_notes.trim().slice(0, 500)
      : String(existing.public_notes || "");

  const allowedStatuses = ["none", "pending", "approved", "rejected"];
  const public_status = allowedStatuses.includes(body.public_status)
    ? body.public_status
    : String(existing.public_status);

  const approved_at =
    public_status === "approved"
      ? String(existing.approved_at || new Date().toISOString())
      : null;

  db.prepare(
    `UPDATE posts
     SET public_title = ?, public_html = ?, public_notes = ?, public_status = ?, approved_at = ?
     WHERE id = ?`
  ).run(public_title, public_html, public_notes, public_status, approved_at, postId);

  const updated = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);
  return NextResponse.json({ post: updated });
}
