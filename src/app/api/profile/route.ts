import { NextResponse } from "next/server";
import { getCurrentUser, hashPassword, mapUserRow } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { parseSpotifyEmbedUrl, sanitizeLaunchpadTools } from "@/lib/launchpad";
import { BG_PATTERNS, FONT_STYLES, THEMES } from "@/lib/themes";

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const db = getDb();

  const theme =
    typeof body.theme === "string" && body.theme in THEMES
      ? body.theme
      : user.theme;
  const font_style =
    typeof body.font_style === "string" && body.font_style in FONT_STYLES
      ? body.font_style
      : user.font_style;
  const bg_pattern =
    typeof body.bg_pattern === "string" && body.bg_pattern in BG_PATTERNS
      ? body.bg_pattern
      : user.bg_pattern;
  const banner_image =
    body.banner_image === null
      ? null
      : typeof body.banner_image === "string" && body.banner_image.startsWith("/api/media/")
        ? body.banner_image
        : user.banner_image;
  const avatar_emoji =
    typeof body.avatar_emoji === "string" && body.avatar_emoji.trim()
      ? body.avatar_emoji.trim().slice(0, 8)
      : user.avatar_emoji;
  const blog_title =
    typeof body.blog_title === "string"
      ? body.blog_title.trim().slice(0, 80)
      : user.blog_title;
  const blog_bio =
    typeof body.blog_bio === "string"
      ? body.blog_bio.trim().slice(0, 240)
      : user.blog_bio;
  const pen_name =
    typeof body.pen_name === "string" && body.pen_name.trim()
      ? body.pen_name.trim().slice(0, 40)
      : user.pen_name;

  const currently =
    body.currently && typeof body.currently === "object"
      ? {
          playing: String(body.currently.playing || "").slice(0, 60),
          reading: String(body.currently.reading || "").slice(0, 60),
          watching: String(body.currently.watching || "").slice(0, 60),
          mood: String(body.currently.mood || "").slice(0, 40),
        }
      : user.currently;

  const favorites =
    body.favorites && typeof body.favorites === "object"
      ? {
          game: String(body.favorites.game || "").slice(0, 60),
          movie: String(body.favorites.movie || "").slice(0, 60),
          song: String(body.favorites.song || "").slice(0, 60),
          food: String(body.favorites.food || "").slice(0, 60),
        }
      : user.favorites;

  const bucket_list = Array.isArray(body.bucket_list)
    ? body.bucket_list
        .slice(0, 20)
        .map((item: Record<string, unknown>, idx: number) => ({
          id: String(item.id || `goal_${idx}`),
          text: String(item.text || "").trim().slice(0, 100),
          done: Boolean(item.done),
        }))
        .filter((i: { text: string }) => i.text.length > 0)
    : user.bucket_list;

  let spotify_embed_url = user.spotify_embed_url;
  if (body.spotify_embed_url !== undefined) {
    if (body.spotify_embed_url === null || String(body.spotify_embed_url).trim() === "") {
      spotify_embed_url = null;
    } else {
      const parsed = parseSpotifyEmbedUrl(String(body.spotify_embed_url));
      if (!parsed) {
        return NextResponse.json(
          { error: "Please paste a valid Spotify playlist, album, or track link." },
          { status: 400 }
        );
      }
      spotify_embed_url = parsed;
    }
  }

  let launchpad_custom = user.launchpad_custom;
  if (Array.isArray(body.launchpad_custom)) {
    if (!user.allow_custom_shortcuts && user.role === "author") {
      return NextResponse.json(
        { error: "Custom shortcuts are currently disabled by Parent Admin." },
        { status: 403 }
      );
    }
    launchpad_custom = sanitizeLaunchpadTools(body.launchpad_custom, 6);
  }

  db.prepare(
    `UPDATE users
     SET theme = ?, font_style = ?, bg_pattern = ?, banner_image = ?,
         avatar_emoji = ?, blog_title = ?, blog_bio = ?, pen_name = ?,
         currently_json = ?, favorites_json = ?, bucket_list_json = ?,
         spotify_embed_url = ?, launchpad_custom_json = ?
     WHERE id = ?`
  ).run(
    theme,
    font_style,
    bg_pattern,
    banner_image,
    avatar_emoji,
    blog_title,
    blog_bio,
    pen_name,
    JSON.stringify(currently),
    JSON.stringify(favorites),
    JSON.stringify(bucket_list),
    spotify_embed_url,
    JSON.stringify(launchpad_custom),
    user.id
  );

  if (typeof body.new_password === "string" && body.new_password.length >= 4) {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hashPassword(body.new_password),
      user.id
    );
  }

  const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id);
  return NextResponse.json({ user: updated ? mapUserRow(updated) : user });
}
