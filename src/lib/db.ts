import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { DEFAULT_LAUNCHPAD_TOOLS } from "./launchpad";

// Load Node 24's built-in node:sqlite without letting webpack try to bundle it
// eslint-disable-next-line @typescript-eslint/no-require-imports
const nodeSqlite = eval("require")("node:sqlite") as {
  DatabaseSync: new (filename: string) => SqliteDb;
};

export interface SqliteStatement {
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Record<string, unknown>[];
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
}

export interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

export function getDataDir(): string {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getUploadsDir(): string {
  const dir = path.join(getDataDir(), "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getRedactedDir(): string {
  const dir = path.join(getDataDir(), "redacted");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getExportDir(): string {
  const dir = process.env.EXPORT_DIR || path.join(process.cwd(), "public-export");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const globalForDb = globalThis as unknown as {
  __familyBlogsDb?: SqliteDb;
};

function initSchema(db: SqliteDb) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      pen_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'reader', 'author')),
      avatar_emoji TEXT NOT NULL DEFAULT '✨',
      banner_color TEXT NOT NULL DEFAULT 'from-indigo-500 via-purple-500 to-pink-500',
      theme TEXT NOT NULL DEFAULT 'cozy',
      blog_title TEXT NOT NULL DEFAULT '',
      blog_bio TEXT NOT NULL DEFAULT '',
      currently_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      content_html TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      cover_image TEXT,
      template_type TEXT NOT NULL DEFAULT 'free',
      mood TEXT,
      rating INTEGER,
      tags_json TEXT NOT NULL DEFAULT '[]',
      visibility TEXT NOT NULL DEFAULT 'family' CHECK(visibility IN ('private', 'family')),
      public_status TEXT NOT NULL DEFAULT 'none' CHECK(public_status IN ('none', 'pending', 'approved', 'rejected')),
      public_title TEXT,
      public_html TEXT,
      public_notes TEXT,
      approved_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uploader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('image', 'video', 'doodle', 'audio')),
      size_bytes INTEGER NOT NULL,
      poster_filename TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(post_id, user_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS parent_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'school' CHECK(category IN ('school', 'fee', 'event', 'other')),
      message TEXT NOT NULL,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent', 'seen', 'done')),
      parent_reply TEXT,
      responded_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kid_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'note' CHECK(category IN ('note', 'reminder', 'chore', 'praise')),
      message TEXT NOT NULL,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent', 'seen', 'done')),
      kid_reply TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wifi_passes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pass_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'unlocked', 'revoked', 'free')),
      post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
      word_count INTEGER NOT NULL DEFAULT 0,
      unlocked_by TEXT NOT NULL DEFAULT 'auto',
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, pass_date)
    );
  `);

  const defaultSettings: Record<string, string> = {
    site_name: "Our Family Space",
    site_tagline: "Stories, sketches, reviews & memories",
    public_site_name: "The InkBox",
    public_site_tagline: "Stories, reviews & sketches from young writers",
    launchpad_tools_json: JSON.stringify(DEFAULT_LAUNCHPAD_TOOLS),
    abs_base_url: "",
    parent_notify_webhook: "",
    tollgate_url: "http://192.168.4.20:8790",
    tollgate_password: "",
    pihole_url: "http://192.168.4.20:8080",
    pihole_password: "",
    wifi_pass_lock_mode: "pihole",
    wifi_pass_timezone: "Pacific/Auckland",
    wifi_pass_config_json: "{}",
  };

  const upsertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    upsertSetting.run(k, v);
  }

  const userCount = Number(
    (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number } | undefined)?.c ?? 0
  );

  // Idempotent schema migrations for existing databases
  const userCols = new Set(
    (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((c) => c.name)
  );
  if (!userCols.has("banner_image")) {
    db.exec("ALTER TABLE users ADD COLUMN banner_image TEXT");
  }
  if (!userCols.has("font_style")) {
    db.exec("ALTER TABLE users ADD COLUMN font_style TEXT NOT NULL DEFAULT 'modern'");
  }
  if (!userCols.has("bg_pattern")) {
    db.exec("ALTER TABLE users ADD COLUMN bg_pattern TEXT NOT NULL DEFAULT 'clean'");
  }
  if (!userCols.has("favorites_json")) {
    db.exec("ALTER TABLE users ADD COLUMN favorites_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!userCols.has("bucket_list_json")) {
    db.exec("ALTER TABLE users ADD COLUMN bucket_list_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("launchpad_hidden_json")) {
    db.exec("ALTER TABLE users ADD COLUMN launchpad_hidden_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("launchpad_custom_json")) {
    db.exec("ALTER TABLE users ADD COLUMN launchpad_custom_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("allow_custom_shortcuts")) {
    db.exec("ALTER TABLE users ADD COLUMN allow_custom_shortcuts INTEGER NOT NULL DEFAULT 1");
  }
  if (!userCols.has("abs_api_token")) {
    db.exec("ALTER TABLE users ADD COLUMN abs_api_token TEXT");
  }
  if (!userCols.has("spotify_embed_url")) {
    db.exec("ALTER TABLE users ADD COLUMN spotify_embed_url TEXT");
  }
  if (!userCols.has("bg_image")) {
    db.exec("ALTER TABLE users ADD COLUMN bg_image TEXT");
  }
  if (!userCols.has("bg_image_fit")) {
    db.exec("ALTER TABLE users ADD COLUMN bg_image_fit TEXT NOT NULL DEFAULT 'cover'");
  }
  if (!userCols.has("bg_dim")) {
    db.exec("ALTER TABLE users ADD COLUMN bg_dim INTEGER NOT NULL DEFAULT 35");
  }
  if (!userCols.has("bg_blur")) {
    db.exec("ALTER TABLE users ADD COLUMN bg_blur INTEGER NOT NULL DEFAULT 0");
  }
  if (!userCols.has("accent_color")) {
    db.exec("ALTER TABLE users ADD COLUMN accent_color TEXT NOT NULL DEFAULT 'default'");
  }
  if (!userCols.has("card_style")) {
    db.exec("ALTER TABLE users ADD COLUMN card_style TEXT NOT NULL DEFAULT 'rounded'");
  }
  if (!userCols.has("avatar_image")) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_image TEXT");
  }
  if (!userCols.has("avatar_frame")) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_frame TEXT NOT NULL DEFAULT 'none'");
  }
  if (!userCols.has("ambient_effect")) {
    db.exec("ALTER TABLE users ADD COLUMN ambient_effect TEXT NOT NULL DEFAULT 'none'");
  }
  if (!userCols.has("motto")) {
    db.exec("ALTER TABLE users ADD COLUMN motto TEXT NOT NULL DEFAULT ''");
  }
  if (!userCols.has("banner_stickers_json")) {
    db.exec("ALTER TABLE users ADD COLUMN banner_stickers_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("title_style")) {
    db.exec("ALTER TABLE users ADD COLUMN title_style TEXT NOT NULL DEFAULT 'clean'");
  }
  if (!userCols.has("featured_badges_json")) {
    db.exec("ALTER TABLE users ADD COLUMN featured_badges_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("vibe_presets_json")) {
    db.exec("ALTER TABLE users ADD COLUMN vibe_presets_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("widget_layout_json")) {
    db.exec("ALTER TABLE users ADD COLUMN widget_layout_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!userCols.has("widget_labels_json")) {
    db.exec("ALTER TABLE users ADD COLUMN widget_labels_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!userCols.has("countdowns_json")) {
    db.exec("ALTER TABLE users ADD COLUMN countdowns_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("pinboard_json")) {
    db.exec("ALTER TABLE users ADD COLUMN pinboard_json TEXT NOT NULL DEFAULT '[]'");
  }
  if (!userCols.has("pet_json")) {
    db.exec("ALTER TABLE users ADD COLUMN pet_json TEXT NOT NULL DEFAULT '{}'");
  }

  const postCols = new Set(
    (db.prepare("PRAGMA table_info(posts)").all() as { name: string }[]).map((c) => c.name)
  );
  if (!postCols.has("pinned")) {
    db.exec("ALTER TABLE posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0");
  }
  if (!postCols.has("series_name")) {
    db.exec("ALTER TABLE posts ADD COLUMN series_name TEXT");
  }

  // Upgrade media CHECK constraint to include 'audio' if needed
  const mediaMaster = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'media'")
    .get() as { sql?: string } | undefined;
  if (mediaMaster?.sql && !mediaMaster.sql.includes("'audio'")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE media_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uploader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        kind TEXT NOT NULL CHECK(kind IN ('image', 'video', 'doodle', 'audio')),
        size_bytes INTEGER NOT NULL,
        poster_filename TEXT,
        created_at TEXT NOT NULL
      );
      INSERT INTO media_new SELECT * FROM media;
      DROP TABLE media;
      ALTER TABLE media_new RENAME TO media;
      PRAGMA foreign_keys = ON;
    `);
  }

  if (userCount === 0) {
    const now = new Date().toISOString();
    const insertUser = db.prepare(`
      INSERT INTO users (
        username, display_name, pen_name, password_hash, role,
        avatar_emoji, theme, blog_title, blog_bio, currently_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedUsers = [
      {
        username: "admin",
        display_name: "Parent Admin",
        pen_name: "Editor",
        password: "changeme-admin",
        role: "admin",
        avatar_emoji: "🛠️",
        theme: "cozy",
        blog_title: "Admin Desk",
        blog_bio: "Parent oversight and publishing desk.",
        currently: { playing: "", reading: "", watching: "", mood: "😄 Happy" },
      },
      {
        username: "parent",
        display_name: "Parent Reader",
        pen_name: "Reader",
        password: "changeme-parent",
        role: "reader",
        avatar_emoji: "💐",
        theme: "cozy",
        blog_title: "Reader Corner",
        blog_bio: "Quietly reading every story.",
        currently: { playing: "", reading: "", watching: "", mood: "😄 Happy" },
      },
      {
        username: "alex",
        display_name: "Alex",
        pen_name: "NightOwl",
        password: "changeme",
        role: "author",
        avatar_emoji: "🚀",
        theme: "neon",
        blog_title: "Alex's Hub",
        blog_bio: "Thoughts, reviews, and random projects.",
        currently: { playing: "Something epic", reading: "", watching: "", mood: "😎 Chill" },
      },
      {
        username: "sam",
        display_name: "Sam",
        pen_name: "PixelQuest",
        password: "changeme",
        role: "author",
        avatar_emoji: "🎮",
        theme: "arcade",
        blog_title: "Sam's Arcade",
        blog_bio: "Top 5 lists, game logs, and photo dumps.",
        currently: { playing: "Leveling up", reading: "", watching: "", mood: "🎮 Gaming" },
      },
      {
        username: "riley",
        display_name: "Riley",
        pen_name: "SunnyDoodle",
        password: "changeme",
        role: "author",
        avatar_emoji: "🌈",
        theme: "scrapbook",
        blog_title: "Riley's Sketchbook",
        blog_bio: "Doodles, stories, and fun stuff!",
        currently: { playing: "", reading: "", watching: "", mood: "🎨 Creative" },
      },
    ];

    const insertWelcome = db.prepare(`
      INSERT INTO posts (
        author_id, title, slug, content_html, excerpt, template_type,
        mood, tags_json, visibility, public_status, pinned, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const u of seedUsers) {
      const info = insertUser.run(
        u.username,
        u.display_name,
        u.pen_name,
        bcrypt.hashSync(u.password, 10),
        u.role,
        u.avatar_emoji,
        u.theme,
        u.blog_title,
        u.blog_bio,
        JSON.stringify(u.currently),
        now
      );

      if (u.role === "author") {
        const welcomeHtml = `<p>Hey ${u.display_name}! 👋</p>
<p>Welcome to your very own private creative space. Everything you write, draw, or upload here is just for you.</p>
<ul>
  <li><p><strong>Make it yours:</strong> Open <em>Customize</em> to pick your theme, upload or draw a custom banner, choose your font &amp; paper pattern, and update your <em>Currently...</em> cards.</p></li>
  <li><p><strong>Write, draw &amp; create:</strong> Try templates like <em>Review Card</em>, <em>Top 5 Ranking</em>, or <em>Photo Dump</em>, drop in photos, videos, or YouTube clips, and sketch comics in the built-in <strong>Doodle Studio</strong>.</p></li>
  <li><p><strong>Collect badges:</strong> Check your <em>Gallery</em> and <em>Badges</em> tabs as you add more stories and drawings!</p></li>
</ul>
<p>Feel free to edit or delete this note anytime — have fun! ✨</p>`;

        insertWelcome.run(
          Number(info.lastInsertRowid),
          `Welcome to Your Space, ${u.display_name}!`,
          `welcome-${u.username}`,
          welcomeHtml,
          `Hey ${u.display_name}! Welcome to your very own private creative space...`,
          "free",
          "🎉 Excited",
          JSON.stringify(["welcome"]),
          "private",
          "none",
          0,
          now,
          now
        );
      }
    }
  }
}

export function getDb(): SqliteDb {
  if (!globalForDb.__familyBlogsDb) {
    const dbPath = path.join(getDataDir(), "blogs.db");
    const db = new nodeSqlite.DatabaseSync(dbPath);
    initSchema(db);
    globalForDb.__familyBlogsDb = db;
  }
  return globalForDb.__familyBlogsDb;
}

export function getSettings(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  const out: Record<string, string> = {};
  for (const r of rows) {
    out[r.key] = r.value;
  }
  return out;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(key, value);
}
