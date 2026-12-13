import { sanitizeHttpUrl } from "./launchpad";

export type NoteCategory = "school" | "fee" | "event" | "other";
export type NoteStatus = "sent" | "seen" | "done";

export interface ParentNoteItem {
  id: number;
  author_id: number;
  author_name: string;
  author_username: string;
  author_avatar: string;
  category: NoteCategory;
  message: string;
  due_date: string | null;
  status: NoteStatus;
  parent_reply: string | null;
  responded_by: string | null;
  created_at: string;
  updated_at: string;
}

export const NOTE_CATEGORIES: {
  id: NoteCategory;
  label: string;
  emoji: string;
}[] = [
  { id: "school", label: "School", emoji: "🏫" },
  { id: "fee", label: "Fee / Money", emoji: "💵" },
  { id: "event", label: "Event / Date", emoji: "📅" },
  { id: "other", label: "Other", emoji: "💬" },
];

export function getCategoryMeta(cat: string) {
  return (
    NOTE_CATEGORIES.find((c) => c.id === cat) ||
    NOTE_CATEGORIES[NOTE_CATEGORIES.length - 1]
  );
}

export function mapParentNoteRow(row: Record<string, unknown>): ParentNoteItem {
  const rawCat = String(row.category || "other");
  const category: NoteCategory =
    rawCat === "school" || rawCat === "fee" || rawCat === "event"
      ? rawCat
      : "other";
  const rawStatus = String(row.status || "sent");
  const status: NoteStatus =
    rawStatus === "seen" || rawStatus === "done" ? rawStatus : "sent";

  return {
    id: Number(row.id),
    author_id: Number(row.author_id),
    author_name: String(row.author_name || ""),
    author_username: String(row.author_username || ""),
    author_avatar: String(row.author_avatar || "✨"),
    category,
    message: String(row.message || ""),
    due_date: row.due_date ? String(row.due_date) : null,
    status,
    parent_reply: row.parent_reply ? String(row.parent_reply) : null,
    responded_by: row.responded_by ? String(row.responded_by) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function sendParentWebhookNotification(
  rawWebhookUrl: string | undefined,
  note: ParentNoteItem
): Promise<void> {
  const url = sanitizeHttpUrl(rawWebhookUrl);
  if (!url) return;

  const cat = getCategoryMeta(note.category);
  const duePart = note.due_date ? ` (Due: ${note.due_date})` : "";
  const title = `Note from ${note.author_name} (${cat.label})`;
  const text = `${cat.emoji} ${note.author_name}: ${note.message}${duePart}`;

  try {
    if (
      url.includes("discord.com/api/webhooks/") ||
      url.includes("discordapp.com/api/webhooks/")
    ) {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `**${title}**\n${text}` }),
        signal: AbortSignal.timeout(3000),
      });
      return;
    }

    if (url.includes("api.telegram.org/bot")) {
      const tgUrl = new URL(url);
      if (!tgUrl.searchParams.has("text")) {
        tgUrl.searchParams.set("text", `${title}\n${text}`);
      }
      await fetch(tgUrl.toString(), {
        method: "POST",
        signal: AbortSignal.timeout(3000),
      });
      return;
    }

    // Default: ntfy.sh / self-hosted ntfy / plain-text webhook
    await fetch(url, {
      method: "POST",
      headers: {
        Title: title,
        Tags: "envelope",
        "Content-Type": "text/plain; charset=utf-8",
      },
      body: text,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Non-blocking: never fail note creation if webhook is unreachable
  }
}
