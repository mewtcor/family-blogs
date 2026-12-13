import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapParentNoteRow } from "@/lib/parent-notes";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "reader")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const noteId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM parent_notes WHERE id = ?")
    .get(noteId);
  if (!existing) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  const body = await req.json();
  const status =
    body.status === "sent" || body.status === "seen" || body.status === "done"
      ? body.status
      : String(existing.status);

  const parent_reply =
    body.parent_reply !== undefined
      ? String(body.parent_reply || "").trim().slice(0, 160) || null
      : existing.parent_reply
        ? String(existing.parent_reply)
        : null;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE parent_notes
     SET status = ?, parent_reply = ?, responded_by = ?, updated_at = ?
     WHERE id = ?`
  ).run(status, parent_reply, user.display_name, now, noteId);

  const updated = db
    .prepare(
      `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
       FROM parent_notes n
       JOIN users u ON u.id = n.author_id
       WHERE n.id = ?`
    )
    .get(noteId);

  return NextResponse.json({
    note: updated ? mapParentNoteRow(updated) : null,
  });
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
  const noteId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT id, author_id FROM parent_notes WHERE id = ?")
    .get(noteId) as { id: number; author_id: number } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  if (user.role === "author" && existing.author_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("DELETE FROM parent_notes WHERE id = ?").run(noteId);
  return NextResponse.json({ ok: true });
}
