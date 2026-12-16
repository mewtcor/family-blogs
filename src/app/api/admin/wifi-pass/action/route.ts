import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { performParentWifiAction } from "@/lib/wifi-pass";

const ALLOWED_ACTIONS = new Set([
  "approve",
  "free_pass",
  "revoke",
  "lock_now",
  "lock_all_enabled",
]);

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action || "");
  if (!ALLOWED_ACTIONS.has(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const userId = body.user_id !== undefined ? Number(body.user_id) : undefined;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 200) : undefined;

  const result = await performParentWifiAction(
    action as "approve" | "free_pass" | "revoke" | "lock_now" | "lock_all_enabled",
    userId,
    note
  );

  return NextResponse.json(result, { status: result.ok ? 200 : 207 });
}
