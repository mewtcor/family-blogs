import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapKidMessageRow } from "@/lib/parent-notes";

const SELECT_SQL = `
  SELECT m.*,
    s.display_name as sender_name,
    s.avatar_emoji as sender_avatar,
    r.display_name as recipient_name,
    r.username as recipient_username,
    r.avatar_emoji as recipient_avatar
  FROM kid_messages m
  JOIN users s ON s.id = m.sender_id
  JOIN users r ON r.id = m.recipient_id
  WHERE m.id = ?
`;

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const msgId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM kid_messages WHERE id = ?")
    .get(msgId);

  if (!existing) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const isRecipient = user.id === Number(existing.recipient_id);
  const isParent = user.role === "admin" || user.role === "reader";
  if (!isRecipient && !isParent) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const status =
    body.status === "sent" || body.status === "seen" || body.status === "done"
      ? body.status
      : String(existing.status);

  const kid_reply =
    body.kid_reply !== undefined
      ? String(body.kid_reply || "").trim().slice(0, 160) || null
      : existing.kid_reply
        ? String(existing.kid_reply)
        : null;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE kid_messages
     SET status = ?, kid_reply = ?, updated_at = ?
     WHERE id = ?`
  ).run(status, kid_reply, now, msgId);

  const updated = db.prepare(SELECT_SQL).get(msgId);
  return NextResponse.json({
    message: updated ? mapKidMessageRow(updated) : null,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "reader")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const msgId = Number(id);
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM kid_messages WHERE id = ?")
    .get(msgId);

  if (!existing) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  db.prepare("DELETE FROM kid_messages WHERE id = ?").run(msgId);
  return NextResponse.json({ ok: true });
}
