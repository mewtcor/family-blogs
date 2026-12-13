import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import { getAbsBaseUrl } from "@/lib/launchpad";

export const dynamic = "force-dynamic";

interface AbsMediaMetadata {
  title?: string;
  authorName?: string;
  authors?: { name?: string }[];
}

interface AbsLibraryItem {
  id?: string;
  progressLastUpdate?: number;
  media?: {
    duration?: number;
    metadata?: AbsMediaMetadata;
  };
  userMediaProgress?: {
    progress?: number;
    currentTime?: number;
    duration?: number;
    lastUpdate?: number;
    isFinished?: boolean;
  };
}

export async function GET(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const username = (searchParams.get("username") || viewer.username).trim();

  // Strict kid isolation: authors can only query their own Audiobookshelf progress
  if (
    viewer.role === "author" &&
    viewer.username.toLowerCase() !== username.toLowerCase()
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const row = db
    .prepare("SELECT username, abs_api_token FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username) as { username?: string; abs_api_token?: string | null } | undefined;

  const token = row?.abs_api_token?.trim();
  const settings = getSettings();
  const baseUrl = getAbsBaseUrl(settings);

  if (!token || !baseUrl || !row?.username) {
    return NextResponse.json({ item: null });
  }

  try {
    const res = await fetch(`${baseUrl}/api/me/items-in-progress`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ item: null });
    }

    const data = (await res.json()) as { libraryItems?: AbsLibraryItem[] };
    const items = Array.isArray(data?.libraryItems) ? data.libraryItems : [];
    const active = items.filter(
      (i) => i.id && !i.userMediaProgress?.isFinished
    );

    if (active.length === 0) {
      return NextResponse.json({ item: null });
    }

    active.sort((a, b) => {
      const ta = Number(
        a.userMediaProgress?.lastUpdate || a.progressLastUpdate || 0
      );
      const tb = Number(
        b.userMediaProgress?.lastUpdate || b.progressLastUpdate || 0
      );
      return tb - ta;
    });

    const top = active[0];
    const meta = top.media?.metadata || {};
    const title = meta.title || "Untitled Audiobook";
    const author =
      meta.authorName ||
      (Array.isArray(meta.authors)
        ? meta.authors
            .map((a) => a.name)
            .filter(Boolean)
            .join(", ")
        : "") ||
      "";

    const rawProgress = Number(top.userMediaProgress?.progress ?? 0);
    const currentTime = Number(top.userMediaProgress?.currentTime ?? 0);
    const duration = Number(
      top.userMediaProgress?.duration ?? top.media?.duration ?? 0
    );
    const pct =
      rawProgress > 0
        ? Math.min(100, Math.max(0, Math.round(rawProgress * 100)))
        : duration > 0
          ? Math.min(100, Math.max(0, Math.round((currentTime / duration) * 100)))
          : 0;

    return NextResponse.json({
      item: {
        id: top.id,
        title,
        author,
        progressPct: pct,
        currentTime,
        duration,
        resumeUrl: `${baseUrl}/item/${encodeURIComponent(String(top.id))}`,
        coverUrl: `/api/launchpad/abs/cover?username=${encodeURIComponent(
          row.username
        )}&itemId=${encodeURIComponent(String(top.id))}`,
      },
    });
  } catch {
    return NextResponse.json({ item: null });
  }
}
