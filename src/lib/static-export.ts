import fs from "node:fs";
import path from "node:path";
import { getDb, getExportDir, getRedactedDir, getSettings, getUploadsDir } from "./db";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export interface ExportResult {
  exportDir: string;
  postCount: number;
  mediaCount: number;
  exportedAt: string;
}

export function buildStaticPublicSite(): ExportResult {
  const db = getDb();
  const settings = getSettings();
  const exportDir = getExportDir();
  const uploadsDir = getUploadsDir();
  const redactedDir = getRedactedDir();

  const publicName = settings.public_site_name || "The InkBox";
  const publicTagline =
    settings.public_site_tagline || "Stories, reviews & sketches from young writers";

  // Clean previous export cleanly
  if (fs.existsSync(exportDir)) {
    fs.rmSync(exportDir, { recursive: true, force: true });
  }
  const assetsDir = path.join(exportDir, "assets");
  const postsDir = path.join(exportDir, "posts");
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(postsDir, { recursive: true });

  const approvedPosts = db
    .prepare(
      `SELECT p.*, u.pen_name, u.avatar_emoji
       FROM posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.public_status = 'approved'
       ORDER BY COALESCE(p.approved_at, p.created_at) DESC`
    )
    .all() as Record<string, unknown>[];

  const copiedFiles = new Set<string>();

  function rewriteMediaUrls(html: string, prefix: string): string {
    // Match /api/media/uploads/<file> or /api/media/redacted/<file>
    return html.replace(
      /\/api\/media\/(uploads|redacted)\/([a-zA-Z0-9._-]+)/g,
      (_match, bucket: string, filename: string) => {
        const srcDir = bucket === "redacted" ? redactedDir : uploadsDir;
        const srcPath = path.join(srcDir, filename);
        if (fs.existsSync(srcPath)) {
          const destName = `${bucket}_${filename}`;
          if (!copiedFiles.has(destName)) {
            fs.copyFileSync(srcPath, path.join(assetsDir, destName));
            copiedFiles.add(destName);
          }
          return `${prefix}assets/${destName}`;
        }
        return "";
      }
    );
  }

  const baseCss = `
    :root {
      --bg: #faf8f5;
      --card: #ffffff;
      --border: #e7e2d9;
      --ink: #1f2421;
      --muted: #666c68;
      --accent: #4f46e5;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.7;
    }
    header {
      background: linear-gradient(135deg, #312e81, #4f46e5 55%, #ec4899);
      color: #fff;
      padding: 3rem 1.5rem;
      text-align: center;
    }
    header h1 { margin: 0 0 0.5rem; font-size: clamp(1.8rem, 4vw, 2.75rem); }
    header p { margin: 0; opacity: 0.9; font-size: 1.05rem; }
    main { max-width: 820px; margin: 2rem auto 4rem; padding: 0 1.25rem; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 1.5rem 1.75rem;
      margin-bottom: 1.25rem;
      box-shadow: 0 2px 10px rgba(0,0,0,0.03);
    }
    .card h2 { margin: 0.25rem 0 0.5rem; font-size: 1.45rem; }
    .card h2 a { color: var(--ink); text-decoration: none; }
    .card h2 a:hover { color: var(--accent); }
    .meta {
      display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;
      font-size: 0.88rem; color: var(--muted);
    }
    .pill {
      display: inline-block; padding: 0.15rem 0.65rem; border-radius: 999px;
      background: #eef2ff; color: #3730a3; font-weight: 600; font-size: 0.82rem;
    }
    .prose img, .prose video {
      max-width: 100%; border-radius: 12px; margin: 1rem 0; display: block;
    }
    .prose blockquote {
      border-left: 4px solid var(--accent); margin: 1rem 0; padding: 0.25rem 1rem;
      background: #f5f3ff; border-radius: 0 8px 8px 0;
    }
    .back { display: inline-block; margin-bottom: 1.25rem; color: var(--accent); text-decoration: none; font-weight: 600; }
    footer { text-align: center; color: var(--muted); font-size: 0.85rem; padding: 2rem 1rem; }
  `;

  fs.writeFileSync(path.join(exportDir, "style.css"), baseCss.trim());

  const cardsHtml: string[] = [];

  for (const post of approvedPosts) {
    const slug = String(post.slug);
    const title = String(post.public_title || post.title);
    const rawHtml = String(post.public_html || post.content_html);
    const safePostHtml = rewriteMediaUrls(rawHtml, "../");
    const penName = String(post.pen_name || "Anonymous Writer");
    const avatar = String(post.avatar_emoji || "✨");
    const dateStr = new Date(String(post.approved_at || post.created_at)).toLocaleDateString(
      "en-US",
      { year: "numeric", month: "long", day: "numeric" }
    );
    const excerpt = stripTags(rawHtml).slice(0, 180);
    const rating = post.rating ? `⭐ ${post.rating}/5` : "";

    const postPage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — ${escapeHtml(publicName)}</title>
  <link rel="stylesheet" href="../style.css" />
</head>
<body>
  <header>
    <h1>${escapeHtml(publicName)}</h1>
    <p>${escapeHtml(publicTagline)}</p>
  </header>
  <main>
    <a class="back" href="../index.html">← Back to all stories</a>
    <article class="card">
      <div class="meta">
        <span class="pill">${escapeHtml(avatar)} ${escapeHtml(penName)}</span>
        <span>${escapeHtml(dateStr)}</span>
        ${rating ? `<span>${escapeHtml(rating)}</span>` : ""}
      </div>
      <h1 style="margin: 0.75rem 0 1rem; font-size: 2rem; line-height: 1.25;">${escapeHtml(title)}</h1>
      <div class="prose">${safePostHtml}</div>
    </article>
  </main>
  <footer>Published anonymously via ${escapeHtml(publicName)} · Reviewed by parent</footer>
</body>
</html>`;

    fs.writeFileSync(path.join(postsDir, `${slug}.html`), postPage);

    cardsHtml.push(`
      <article class="card">
        <div class="meta">
          <span class="pill">${escapeHtml(avatar)} ${escapeHtml(penName)}</span>
          <span>${escapeHtml(dateStr)}</span>
          ${rating ? `<span>${escapeHtml(rating)}</span>` : ""}
        </div>
        <h2><a href="posts/${encodeURIComponent(slug)}.html">${escapeHtml(title)}</a></h2>
        <p style="color: var(--muted); margin: 0.25rem 0 0;">${escapeHtml(excerpt)}${excerpt.length >= 180 ? "…" : ""}</p>
      </article>
    `);
  }

  const indexPage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(publicName)}</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <header>
    <h1>${escapeHtml(publicName)}</h1>
    <p>${escapeHtml(publicTagline)}</p>
  </header>
  <main>
    ${
      cardsHtml.length > 0
        ? cardsHtml.join("\n")
        : `<div class="card"><p style="margin:0; color: var(--muted);">No public posts yet. Check back soon!</p></div>`
    }
  </main>
  <footer>${escapeHtml(publicName)} · Anonymous Static Space Export</footer>
</body>
</html>`;

  fs.writeFileSync(path.join(exportDir, "index.html"), indexPage);

  return {
    exportDir,
    postCount: approvedPosts.length,
    mediaCount: copiedFiles.size,
    exportedAt: new Date().toISOString(),
  };
}
