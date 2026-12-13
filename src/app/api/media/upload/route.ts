import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  processAudioUpload,
  processImageUpload,
  processVideoUpload,
} from "@/lib/media";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role === "reader") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const isDoodle = formData.get("isDoodle") === "1";

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const originalName =
      "name" in file && typeof file.name === "string" ? file.name : "upload";
    const mime = file.type || "";
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let saved;
    if (mime.startsWith("video/")) {
      saved = await processVideoUpload(buffer, originalName);
    } else if (mime.startsWith("audio/")) {
      saved = await processAudioUpload(buffer, originalName, mime);
    } else if (mime.startsWith("image/") || isDoodle) {
      saved = await processImageUpload(buffer, isDoodle);
    } else {
      return NextResponse.json(
        { error: "Only images, videos, and audio voice notes are supported." },
        { status: 400 }
      );
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO media (uploader_id, filename, original_name, mime_type, kind, size_bytes, poster_filename, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        user.id,
        saved.filename,
        originalName,
        saved.mimeType,
        saved.kind,
        saved.sizeBytes,
        saved.posterFilename || null,
        new Date().toISOString()
      );

    return NextResponse.json({
      id: Number(info.lastInsertRowid),
      kind: saved.kind,
      url: `/api/media/uploads/${saved.filename}`,
      posterUrl: saved.posterFilename
        ? `/api/media/uploads/${saved.posterFilename}`
        : null,
      sizeBytes: saved.sizeBytes,
    });
  } catch (err) {
    console.error("Media upload error:", err);
    return NextResponse.json(
      { error: "Failed to process media upload." },
      { status: 500 }
    );
  }
}
