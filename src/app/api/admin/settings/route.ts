import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, setSetting } from "@/lib/db";

const ALLOWED_KEYS = [
  "site_name",
  "site_tagline",
  "public_site_name",
  "public_site_tagline",
];

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  for (const key of ALLOWED_KEYS) {
    if (typeof body[key] === "string") {
      setSetting(key, body[key].trim().slice(0, 120));
    }
  }

  return NextResponse.json({ settings: getSettings() });
}
