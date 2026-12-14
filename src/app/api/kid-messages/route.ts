import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  mapKidMessageRow,
  type KidMessageCategory,
} from "@/lib/parent-notes";

export const dynamic = "force-dynamic";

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
`;

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  if (user.role === "author") {
    const rows = db
      .prepare(
        `${SELECT_SQL}
         WHERE m.recipient_id = ?
         ORDER BY CASE m.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, m.created_at DESC
         LIMIT 30`
      )
      .all(user.id);
    return NextResponse.json({ messages: rows.map(mapKidMessageRow) });
  }

  const { searchParams } = new URL(req.url);
  const recipientParam = searchParams.get("recipient_id");
  const recipientId = recipientParam ? Number(recipientParam) : null;

  const rows = recipientId
    ? db
        .prepare(
          `${SELECT_SQL}
           WHERE m.recipient_id = ?
           ORDER BY CASE m.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, m.created_at DESC
           LIMIT 30`
        )
        .all(recipientId)
    : db
        .prepare(
          `${SELECT_SQL}
           ORDER BY CASE m.status WHEN 'sent' THEN 0 WHEN 'seen' THEN 1 ELSE 2 END ASC, m.created_at DESC
           LIMIT 60`
        )
        .all();

  return NextResponse.json({ messages: rows.map(mapKidMessageRow) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "reader")) {
    return NextResponse.json(
      { error: "Only Mom & Dad can send messages to kids." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const message = String(body.message || "").trim().slice(0, 280);
  if (!message) {
    return NextResponse.json(
      { error: "Please write a message first." },
      { status: 400 }
    );
  }

  const rawCat = String(body.category || "note");
  const category: KidMessageCategory =
    rawCat === "reminder" || rawCat === "chore" || rawCat === "praise"
      ? rawCat
      : "note";

  const dueDateRaw =
    typeof body.due_date === "string" ? body.due_date.trim().slice(0, 24) : "";
  const due_date = dueDateRaw || null;

  const db = getDb();
  let recipientIds: number[] = [];

  if (body.recipient_id === "all") {
    const kids = db
      .prepare("SELECT id FROM users WHERE role = 'author' ORDER BY id ASC")
      .all() as { id: number }[];
    recipientIds = kids.map((k) => Number(k.id));
  } else {
    const targetId = Number(body.recipient_id);
    const target = db
      .prepare("SELECT id FROM users WHERE id = ? AND role = 'author'")
      .get(targetId) as { id: number } | undefined;
    if (!target) {
      return NextResponse.json(
        { error: "Please pick a kid to message." },
        { status: 400 }
      );
    }
    recipientIds = [Number(target.id)];
  }

  if (recipientIds.length === 0) {
    return NextResponse.json(
      { error: "No kid accounts found." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO kid_messages (sender_id, recipient_id, category, message, due_date, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'sent', ?, ?)`
  );
  const selectOne = db.prepare(`${SELECT_SQL} WHERE m.id = ?`);

  const created = [];
  for (const rid of recipientIds) {
    const info = insert.run(user.id, rid, category, message, due_date, now, now);
    const row = selectOne.get(Number(info.lastInsertRowid));
    if (row) created.push(mapKidMessageRow(row));
  }

  return NextResponse.json({ messages: created }, { status: 201 });
}
