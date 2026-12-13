import { NextResponse } from "next/server";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  const settings = getSettings();
  const db = getDb();
  const isParent = user && (user.role === "admin" || user.role === "reader");
  const familyRows = isParent
    ? db.prepare("SELECT * FROM users ORDER BY id ASC").all()
    : [];

  return NextResponse.json({
    user,
    settings,
    family: familyRows.map(mapUserRow),
  });
}
