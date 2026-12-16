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
  const rawSettings = getSettings();
  const settings = { ...rawSettings };
  delete settings.tollgate_password;
  delete settings.pihole_password;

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
        u.launchpad_hidden_json, u.launchpad_custom_json, u.allow_custom_shortcuts, u.abs_api_token,
        (SELECT COUNT(*) FROM posts p WHERE p.author_id = u.id) as post_count,
        (SELECT COALESCE(SUM(m.size_bytes), 0) FROM media m WHERE m.uploader_id = u.id) as storage_bytes
       FROM users u
       ORDER BY u.id ASC`
    )
    .all()
    .map((u) => {
      let launchpad_hidden: string[] = [];
      try {
        const parsed = JSON.parse(String(u.launchpad_hidden_json || "[]"));
        if (Array.isArray(parsed)) launchpad_hidden = parsed.map((x) => String(x));
      } catch {
        launchpad_hidden = [];
      }
      let launchpad_custom: { id: string; label: string; url: string; icon: string }[] = [];
      try {
        const parsed = JSON.parse(String(u.launchpad_custom_json || "[]"));
        if (Array.isArray(parsed)) launchpad_custom = parsed;
      } catch {
        launchpad_custom = [];
      }
      return {
        id: Number(u.id),
        username: String(u.username),
        display_name: String(u.display_name),
        pen_name: String(u.pen_name),
        role: String(u.role),
        avatar_emoji: String(u.avatar_emoji || "✨"),
        post_count: Number(u.post_count || 0),
        storage_bytes: Number(u.storage_bytes || 0),
        launchpad_hidden,
        launchpad_custom,
        allow_custom_shortcuts:
          u.allow_custom_shortcuts === undefined
            ? true
            : Boolean(Number(u.allow_custom_shortcuts)),
        has_abs_token: Boolean(
          typeof u.abs_api_token === "string" && u.abs_api_token.trim().length > 0
        ),
      };
    });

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
