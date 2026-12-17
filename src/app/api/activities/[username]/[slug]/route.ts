import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getActivityBySlug, loadActivityHtml } from "@/lib/activities";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ username: string; slug: string }> }
) {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { username, slug } = await context.params;

  // Strict kid isolation: kids can only open their own activities
  if (
    viewer.role === "author" &&
    viewer.username.toLowerCase() !== username.toLowerCase()
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const activity = getActivityBySlug(username, slug);
  if (!activity) {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 });
  }

  const isParent = viewer.role === "admin" || viewer.role === "reader";

  // Retired packets live only in the parent history
  if (activity.archivedAt && !isParent) {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const wantsAnswers = searchParams.get("answers") === "1";

  // Answer key is strictly parent-only AND only shown when explicitly requested via ?answers=1
  if (wantsAnswers && !isParent) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const html = loadActivityHtml(activity, {
    includeAnswers: isParent && wantsAnswers,
    allowPrint: isParent,
    backUrl: `/blog/${activity.username}`,
  });

  if (!html) {
    return NextResponse.json(
      { error: "Activity file missing" },
      { status: 404 }
    );
  }

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
