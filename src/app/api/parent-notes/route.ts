import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import {
  mapParentNoteRow,
  sendParentWebhookNotification,
  type NoteCategory,
} from "@/lib/parent-notes";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows =
    user.role === "author"
      ? db
          .prepare(
            `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
             FROM parent_notes n
             JOIN users u ON u.id = n.author_id
             WHERE n.author_id = ?
             ORDER BY CASE n.status WHEN 'done' THEN 1 ELSE 0 END ASC, n.created_at DESC
             LIMIT 30`
          )
          .all(user.id)
      : db
          .prepare(
            `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
             FROM parent_notes n
             JOIN users u ON u.id = n.author_id
             ORDER BY CASE n.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, n.created_at DESC
             LIMIT 60`
          )
          .all();

  return NextResponse.json({ notes: rows.map(mapParentNoteRow) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const message = String(body.message || "").trim().slice(0, 280);
  if (!message) {
    return NextResponse.json(
      { error: "Please write a short note first." },
      { status: 400 }
    );
  }

  const rawCat = String(body.category || "school");
  const category: NoteCategory =
    rawCat === "school" || rawCat === "fee" || rawCat === "event"
      ? rawCat
      : "other";

  const dueDateRaw =
    typeof body.due_date === "string" ? body.due_date.trim().slice(0, 24) : "";
  const due_date = dueDateRaw || null;

  const now = new Date().toISOString();
  const db = getDb();
  const info = db
    .prepare(
      `INSERT INTO parent_notes (author_id, category, message, due_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'sent', ?, ?)`
    )
    .run(user.id, category, message, due_date, now, now);

  const row = db
    .prepare(
      `SELECT n.*, u.display_name as author_name, u.username as author_username, u.avatar_emoji as author_avatar
       FROM parent_notes n
       JOIN users u ON u.id = n.author_id
       WHERE n.id = ?`
    )
    .get(Number(info.lastInsertRowid));

  if (!row) {
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
  }

  const note = mapParentNoteRow(row);
  const settings = getSettings();
  // Fire optional phone notification (ntfy / Telegram / Discord) without blocking failure
  await sendParentWebhookNotification(settings.parent_notify_webhook, note);

  return NextResponse.json({ note }, { status: 201 });
}
