import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, setSetting } from "@/lib/db";
import { sanitizeHttpUrl, sanitizeLaunchpadTools } from "@/lib/launchpad";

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
  const s = { ...getSettings() };
  delete s.tollgate_password;
  delete s.pihole_password;
  return NextResponse.json({ settings: s });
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

  if (Array.isArray(body.launchpad_tools)) {
    const cleaned = sanitizeLaunchpadTools(body.launchpad_tools, 12);
    setSetting("launchpad_tools_json", JSON.stringify(cleaned));
  }

  if (typeof body.abs_base_url === "string") {
    const trimmed = body.abs_base_url.trim();
    if (!trimmed) {
      setSetting("abs_base_url", "");
    } else {
      const valid = sanitizeHttpUrl(trimmed);
      if (valid) {
        setSetting("abs_base_url", valid.replace(/\/+$/, ""));
      }
    }
  }

  if (typeof body.parent_notify_webhook === "string") {
    const trimmed = body.parent_notify_webhook.trim();
    if (!trimmed) {
      setSetting("parent_notify_webhook", "");
    } else {
      const valid = sanitizeHttpUrl(trimmed);
      if (valid) {
        setSetting("parent_notify_webhook", valid);
      }
    }
  }

  const s = { ...getSettings() };
  delete s.tollgate_password;
  delete s.pihole_password;
  return NextResponse.json({ settings: s });
}
