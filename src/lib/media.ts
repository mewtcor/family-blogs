import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { getUploadsDir, getRedactedDir } from "./db";

type SharpFactory = typeof import("sharp");
let sharpLoader: Promise<SharpFactory | null> | null = null;

async function getSharp(): Promise<SharpFactory | null> {
  if (!sharpLoader) {
    sharpLoader = import("sharp")
      .then((mod) => mod.default)
      .catch(() => null);
  }
  return sharpLoader;
}

async function convertImageWithFfmpeg(
  buffer: Buffer,
  outPath: string,
  quality: number
): Promise<boolean> {
  const tmpIn = `${outPath}.tmp_in`;
  fs.writeFileSync(tmpIn, buffer);
  try {
    const ok = await runFfmpeg([
      "-y",
      "-i",
      tmpIn,
      "-map_metadata",
      "-1",
      "-vf",
      "scale='min(1920,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease",
      "-frames:v",
      "1",
      "-c:v",
      "libwebp",
      "-quality",
      String(quality),
      outPath,
    ]);
    return ok && fs.existsSync(outPath) && fs.statSync(outPath).size > 0;
  } finally {
    try {
      fs.unlinkSync(tmpIn);
    } catch {
      // ignore cleanup error
    }
  }
}

export interface SavedMedia {
  filename: string;
  mimeType: string;
  kind: "image" | "video" | "doodle" | "audio";
  sizeBytes: number;
  posterFilename?: string;
}

export async function processAudioUpload(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<SavedMedia> {
  const uploadsDir = getUploadsDir();
  const id = crypto.randomBytes(12).toString("hex");
  const ext = path.extname(originalName).toLowerCase();
  const safeExt = [".webm", ".ogg", ".mp3", ".m4a", ".wav"].includes(ext)
    ? ext
    : mimeType.includes("ogg")
      ? ".ogg"
      : mimeType.includes("mp4") || mimeType.includes("m4a")
        ? ".m4a"
        : ".webm";
  const filename = `${id}${safeExt}`;
  const outPath = path.join(uploadsDir, filename);
  fs.writeFileSync(outPath, buffer);

  return {
    filename,
    mimeType: mimeType || "audio/webm",
    kind: "audio",
    sizeBytes: buffer.length,
  };
}

export async function processImageUpload(
  buffer: Buffer,
  isDoodle = false
): Promise<SavedMedia> {
  const uploadsDir = getUploadsDir();
  const id = crypto.randomBytes(12).toString("hex");
  const filename = `${id}.webp`;
  const outPath = path.join(uploadsDir, filename);
  const quality = isDoodle ? 92 : 82;

  const sharp = await getSharp();
  if (sharp) {
    // sharp strips EXIF/GPS metadata by default when withMetadata() is NOT called
    const outputBuffer = await sharp(buffer)
      .rotate() // honors EXIF orientation before stripping metadata
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();

    fs.writeFileSync(outPath, outputBuffer);
    return {
      filename,
      mimeType: "image/webp",
      kind: isDoodle ? "doodle" : "image",
      sizeBytes: outputBuffer.length,
    };
  }

  const converted = await convertImageWithFfmpeg(buffer, outPath, quality);
  if (!converted) {
    throw new Error("Image processing failed: neither sharp nor ffmpeg could encode WebP");
  }

  return {
    filename,
    mimeType: "image/webp",
    kind: isDoodle ? "doodle" : "image",
    sizeBytes: fs.statSync(outPath).size,
  };
}

export async function processRedactedImage(buffer: Buffer): Promise<{
  filename: string;
  sizeBytes: number;
}> {
  const redactedDir = getRedactedDir();
  const id = crypto.randomBytes(12).toString("hex");
  const filename = `redacted_${id}.webp`;
  const outPath = path.join(redactedDir, filename);

  const sharp = await getSharp();
  if (sharp) {
    // Strip any metadata and encode cleanly as WebP
    const outputBuffer = await sharp(buffer)
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();

    fs.writeFileSync(outPath, outputBuffer);
    return { filename, sizeBytes: outputBuffer.length };
  }

  const converted = await convertImageWithFfmpeg(buffer, outPath, 85);
  if (!converted) {
    throw new Error("Redacted image processing failed: neither sharp nor ffmpeg could encode WebP");
  }

  return { filename, sizeBytes: fs.statSync(outPath).size };
}

function runFfmpeg(args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn("ffmpeg", args, { stdio: "ignore" });
    proc.on("error", () => resolve(false));
    proc.on("close", (code) => resolve(code === 0));
  });
}

export async function processVideoUpload(
  buffer: Buffer,
  originalName: string
): Promise<SavedMedia> {
  const uploadsDir = getUploadsDir();
  const id = crypto.randomBytes(12).toString("hex");
  const ext = path.extname(originalName).toLowerCase() || ".mp4";
  const safeExt = [".mp4", ".webm", ".mov", ".m4v"].includes(ext) ? ext : ".mp4";
  const rawFilename = `${id}_raw${safeExt}`;
  const rawPath = path.join(uploadsDir, rawFilename);
  fs.writeFileSync(rawPath, buffer);

  const mp4Filename = `${id}.mp4`;
  const mp4Path = path.join(uploadsDir, mp4Filename);
  const posterFilename = `${id}_poster.jpg`;
  const posterPath = path.join(uploadsDir, posterFilename);

  // Try transcoding to web-friendly H.264/AAC MP4 (720p max, metadata stripped)
  const transcoded = await runFfmpeg([
    "-y",
    "-i",
    rawPath,
    "-map_metadata",
    "-1",
    "-vf",
    "scale='min(1280,iw)':-2",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "26",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    mp4Path,
  ]);

  let finalFilename = rawFilename;
  let finalMime = safeExt === ".webm" ? "video/webm" : "video/mp4";
  let finalSize = buffer.length;

  if (transcoded && fs.existsSync(mp4Path) && fs.statSync(mp4Path).size > 0) {
    finalFilename = mp4Filename;
    finalMime = "video/mp4";
    finalSize = fs.statSync(mp4Path).size;
    try {
      fs.unlinkSync(rawPath);
    } catch {
      // ignore cleanup error
    }
  }

  // Try generating a poster frame
  const hasPoster = await runFfmpeg([
    "-y",
    "-i",
    path.join(uploadsDir, finalFilename),
    "-ss",
    "00:00:01",
    "-vframes",
    "1",
    "-vf",
    "scale='min(960,iw)':-2",
    posterPath,
  ]);

  return {
    filename: finalFilename,
    mimeType: finalMime,
    kind: "video",
    sizeBytes: finalSize,
    posterFilename: hasPoster && fs.existsSync(posterPath) ? posterFilename : undefined,
  };
}
