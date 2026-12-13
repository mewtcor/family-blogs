import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getExportDir } from "@/lib/db";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug?: string[] }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { slug } = await context.params;
  const exportDir = path.resolve(getExportDir());
  const relPath = slug && slug.length > 0 ? slug.join("/") : "index.html";
  const target = path.resolve(exportDir, relPath);

  // Prevent directory traversal outside public-export
  if (!target.startsWith(exportDir)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:sans-serif;padding:2rem;text-align:center;"><h2>No Static Export Built Yet</h2><p>Click <strong>Build Static Public Site</strong> in Parent Hub first to generate the preview.</p></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const ext = path.extname(target).toLowerCase();
  const data = fs.readFileSync(target);
  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    },
  });
}
