import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getSettings } from "@/lib/db";
import AppShell from "@/components/AppShell";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/");

  const db = getDb();
  const settings = getSettings();

  const posts = db
    .prepare(
      `SELECT p.id, p.title, p.visibility, p.public_status, p.created_at,
              u.display_name as author_name, u.username as author_username,
              u.pen_name as author_pen_name, u.avatar_emoji as author_avatar
       FROM posts p
       JOIN users u ON u.id = p.author_id
       ORDER BY p.created_at DESC`
    )
    .all()
    .map((r) => ({
      id: Number(r.id),
      title: String(r.title),
      author_name: String(r.author_name),
      author_username: String(r.author_username),
      author_pen_name: String(r.author_pen_name),
      author_avatar: String(r.author_avatar || "✨"),
      visibility: String(r.visibility),
      public_status: String(r.public_status),
      created_at: String(r.created_at),
    }));

  const users = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.pen_name, u.role, u.avatar_emoji,
        (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id) as post_count,
        (SELECT COALESCE(SUM(m.size_bytes), 0) FROM media m WHERE m.uploader_id = u.id) as storage_bytes
       FROM users u
       ORDER BY u.id ASC`
    )
    .all()
    .map((u) => ({
      id: Number(u.id),
      username: String(u.username),
      display_name: String(u.display_name),
      pen_name: String(u.pen_name),
      role: String(u.role),
      avatar_emoji: String(u.avatar_emoji || "✨"),
      post_count: Number(u.post_count || 0),
      storage_bytes: Number(u.storage_bytes || 0),
    }));

  return (
    <AppShell
      user={user}
      siteName={settings.site_name || "Our Family Space"}
      overrideTheme="cozy"
    >
      <AdminDashboard
        initialPosts={posts}
        initialUsers={users}
        initialSettings={settings}
      />
    </AppShell>
  );
}
