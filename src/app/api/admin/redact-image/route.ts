import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { processRedactedImage } from "@/lib/media";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await processRedactedImage(buffer);

    return NextResponse.json({
      url: `/api/media/redacted/${saved.filename}`,
      sizeBytes: saved.sizeBytes,
    });
  } catch (err) {
    console.error("Redacted image save error:", err);
    return NextResponse.json(
      { error: "Failed to save redacted image." },
      { status: 500 }
    );
  }
}
