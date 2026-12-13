import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { getAbsBaseUrl } from "@/lib/launchpad";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const username = (searchParams.get("username") || viewer.username).trim();
  const itemId = (searchParams.get("itemId") || "").trim();

  if (!itemId || !/^[a-zA-Z0-9_-]+$/.test(itemId)) {
    return new NextResponse("Bad Request", { status: 400 });
  }

  if (
    viewer.role === "author" &&
    viewer.username.toLowerCase() !== username.toLowerCase()
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const db = getDb();
  const row = db
    .prepare("SELECT abs_api_token FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username) as { abs_api_token?: string | null } | undefined;

  const token = row?.abs_api_token?.trim();
  const baseUrl = getAbsBaseUrl(getSettings());
  if (!token || !baseUrl) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const res = await fetch(
      `${baseUrl}/api/items/${encodeURIComponent(itemId)}/cover?width=200`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) {
      return new NextResponse("Not Found", { status: 404 });
    }
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const buf = await res.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
