import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildStaticPublicSite } from "@/lib/static-export";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = buildStaticPublicSite();
    return NextResponse.json(result);
  } catch (err) {
    console.error("Static export error:", err);
    return NextResponse.json(
      { error: "Failed to export static site." },
      { status: 500 }
    );
  }
}
