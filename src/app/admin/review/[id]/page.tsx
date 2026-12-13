import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import AppShell from "@/components/AppShell";
import ReviewStudio from "@/components/ReviewStudio";

export const dynamic = "force-dynamic";

export default async function AdminReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/");

  const { id } = await params;
  const db = getDb();
  const settings = getSettings();

  const post = db
    .prepare(
      `SELECT p.*, u.display_name as author_name, u.pen_name as author_pen_name
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.id = ?`
    )
    .get(Number(id));

  if (!post) notFound();

  const familyNames = db
    .prepare("SELECT display_name, username FROM users")
    .all()
    .flatMap((u) => [String(u.display_name), String(u.username)])
    .filter((n) => n.length >= 3);

  return (
    <AppShell
      user={user}
      siteName={settings.site_name || "Our Family Space"}
      overrideTheme="cozy"
    >
      <div className="max-w-4xl mx-auto mb-5">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Parent Hub
        </Link>
      </div>

      <ReviewStudio
        familyNames={Array.from(new Set(familyNames))}
        post={{
          id: Number(post.id),
          title: String(post.title),
          content_html: String(post.content_html),
          public_title: post.public_title ? String(post.public_title) : null,
          public_html: post.public_html ? String(post.public_html) : null,
          public_notes: post.public_notes ? String(post.public_notes) : null,
          public_status: String(post.public_status),
          author_name: String(post.author_name),
          author_pen_name: String(post.author_pen_name),
        }}
      />
    </AppShell>
  );
}
