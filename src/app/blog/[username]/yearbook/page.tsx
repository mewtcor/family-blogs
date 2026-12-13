import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser, mapUserRow } from "@/lib/auth";
import { getDb } from "@/lib/db";
import PrintYearbookButton from "@/components/PrintYearbookButton";

export const dynamic = "force-dynamic";

export default async function YearbookPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ postId?: string }>;
}) {
  const viewer = await getCurrentUser();
  if (!viewer) redirect("/");

  const { username } = await params;
  const { postId } = await searchParams;
  const db = getDb();

  const ownerRow = db
    .prepare("SELECT * FROM users WHERE LOWER(username) = LOWER(?)")
    .get(username);
  if (!ownerRow) notFound();
  const owner = mapUserRow(ownerRow);

  // Strict kid isolation
  if (viewer.role === "author" && viewer.id !== owner.id) {
    redirect(`/blog/${viewer.username}`);
  }

  const singleId = postId ? Number(postId) : null;
  const posts = singleId
    ? db
        .prepare("SELECT * FROM posts WHERE author_id = ? AND id = ?")
        .all(owner.id, singleId)
    : db
        .prepare("SELECT * FROM posts WHERE author_id = ? ORDER BY created_at ASC")
        .all(owner.id);

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 py-8 px-4 print:bg-white print:p-0">
      {/* Top Action Bar (hidden when printing) */}
      <div className="max-w-3xl mx-auto mb-6 flex items-center justify-between gap-3 print:hidden">
        <Link
          href={singleId ? `/post/${singleId}` : `/blog/${owner.username}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <PrintYearbookButton />
      </div>

      {/* Book Container */}
      <div className="max-w-3xl mx-auto bg-white shadow-xl rounded-3xl overflow-hidden border border-stone-200 print:shadow-none print:border-0 print:rounded-none">
        {/* Cover Page (for full yearbook) */}
        {!singleId && (
          <section
            className="p-12 sm:p-16 text-center border-b border-stone-200 flex flex-col items-center justify-center min-h-[75vh] print:min-h-[92vh]"
            style={{ breakAfter: "page" }}
          >
            <div className="text-7xl mb-6">{owner.avatar_emoji}</div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-600 mb-3">
              Personal Yearbook · {year}
            </p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
              {owner.blog_title || `${owner.display_name}'s Space`}
            </h1>
            {owner.blog_bio && (
              <p className="mt-4 text-base text-stone-500 max-w-md">
                {owner.blog_bio}
              </p>
            )}
            <div className="mt-10 pt-6 border-t border-stone-200 text-sm font-semibold text-stone-500">
              Written &amp; Illustrated by {owner.display_name} · {posts.length}{" "}
              {posts.length === 1 ? "Entry" : "Entries"}
            </div>
          </section>
        )}

        {/* Chapters / Entries */}
        <div className="divide-y divide-stone-200">
          {posts.length === 0 ? (
            <div className="p-12 text-center text-stone-500">
              No entries to print yet!
            </div>
          ) : (
            posts.map((p, idx) => (
              <article
                key={Number(p.id)}
                className="p-8 sm:p-12"
                style={{
                  breakAfter: idx < posts.length - 1 ? "page" : "auto",
                }}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-500 mb-2">
                  <span>
                    {new Date(String(p.created_at)).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                  {p.mood ? <span>· {String(p.mood)}</span> : null}
                  {p.rating ? (
                    <span>· {"⭐".repeat(Number(p.rating))}</span>
                  ) : null}
                </div>

                <h2 className="text-3xl font-extrabold tracking-tight text-stone-900 mb-5">
                  {String(p.title)}
                </h2>

                {p.cover_image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={String(p.cover_image)}
                    alt={String(p.title)}
                    className="w-full max-h-[340px] object-cover rounded-2xl mb-6"
                  />
                ) : null}

                <div
                  className="blog-prose text-stone-800"
                  dangerouslySetInnerHTML={{ __html: String(p.content_html) }}
                />
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
