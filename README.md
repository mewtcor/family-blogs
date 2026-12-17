# Family Space

A custom, self-hosted personal blogging & creative journal app designed for **home LAN** (and private Tailscale) use — giving each young writer their own private, deeply customizable **Space** while offering quiet parent oversight and an optional **anonymous static public site** export.

## Features
- **Private Personal Spaces:** Each author sees only their own Space and entries — no shared feed or cross-account access.
- **Deep Personalization Studio (`/settings`):**
  - **9 Live-Preview Themes:** *Midnight Neon*, *Cozy Notebook*, *Pixel Arcade*, *Sunny Scrapbook*, *Anime Pop*, *Sakura Pastel*, *Ocean Breeze*, *Forest Camp*, and *Galaxy Purple*.
  - **Custom Wallpapers & Visual Polish:** Upload or hand-draw full-page wallpapers (Cover / Tiled / Fixed + tint & blur sliders), 10 custom accent color swatches, 4 card styles (*Soft Rounded*, *Frosted Glass*, *Comic/Manga*, *Crisp Flat*), 4 font styles, 5 background patterns (including *Manga Dots*), and 5 toggleable floating ambient effects (*Sparkles*, *Stars*, *Sakura Petals*, *Snow*, *Anime Sparks*).
  - **Identity & Banner Effects:** Custom uploaded or hand-drawn banners, custom photo/doodle avatars with 6 frames, 5 **Space Title Effects** (*Classic Crisp*, *Sunset Gradient*, *Neon Glow*, *Comic Pop*, *Pixel Shadow*), pinned motto bubble, up to 5 banner stickers, and up to 3 **Featured Banner Badges**.
  - **Saved Vibe Presets:** Save up to 6 named theme/wallpaper/accent/title combos and switch between them in one click.
  - **Room Layout & Custom Labels:** Flip the sidebar left or right, reorder or hide any sidebar widget, rename *"Currently..."* and *"All-Time Favorites"* slots, and customize the main *"My Entries"* heading.
- **Interactive Space Widgets:**
  - **Space Companion (Virtual Pet):** Adopt a pet (6 species, 7 accessories, custom name) with a gentle time-decaying **Food, Hygiene, and Grooming** care system (snacks, baths, brushing, patting, and XP leveling).
  - **Countdowns & Mini Pinboard:** Count down to birthdays, holidays, or big days, and pin colorful sticky notes, photos, or quick doodles onto a sidebar corkboard.
  - **Kids' Launchpad & Notes for Mom & Dad:** SafeSearch bar, family shortcuts, Audiobookshelf *"Continue Listening"*, Spotify *"My Soundtrack"* mini-player, Goals & Bucket List, and quick reminders/replies with parents.
- **Interactive Creative Studio:**
  - Tiptap rich block editor with starter templates (*Daily Log*, *Photo/Video Dump*, *Star-Rating Review*, *Top 5 Ranking*), **Spark Me** prompts, **YouTube embeds**, **Callout boxes**, **Spoiler boxes**, **Voice Note audio recorder**, auto-save drafts, and an offline **Writing Helper**.
  - **Doodle Studio:** 4-panel comic grid, notebook & graph paper templates, shapes, flood-fill bucket, and emoji stamps.
- **Rich Browsing & Keepsakes:** Magazine Grid vs. List view with **6-per-page pagination** (*Newer / Older* & page numbers), Pin-to-Top, Story Series with Previous/Next Chapter links, **Mood & Entry Calendar**, **Gallery** wall with lightbox, **Badges & Stats** trophy shelf, Random Memory button, and **Yearbook PDF** printable book view.
- **Wi-Fi Pass (Blog-to-Unlock Internet):**
  - Require a daily journal post before kids' devices unlock internet access, powered by **Pi-hole v6 DNS Lock** (recommended — blocks all internet domains via a `WifiPassLocked` `.*` regex group while keeping the local LAN blog URL reachable) or **Tollgate (eero) Pause**.
  - Uses Tollgate's device list (with `/proc/net/arp` IPv4 fallback & multi-IP unlock tracking) to map each kid to their devices.
  - Configurable per-kid **minimum word count** + anti-gibberish/anti-spam quality gate, **Auto-Unlock** vs. **1-Tap Parent Approval** mode, daily **streaks**, and **Free Pass / Revoke / Lock Now** parent overrides.
  - High-emphasis **Internet Locked** alert banner at the top of locked kids' Spaces and a live word-count progress bar inside the editor.
- **Media Pipeline:** Automatic WebP optimization & EXIF/GPS stripping (`sharp` with automatic `ffmpeg` `libwebp` fallback for older x86-64-v1 CPUs) for photos, and `ffmpeg` H.264 MP4 compression + poster thumbnails for videos.
- **Parent Hub & Anonymous Static Export:**
  - Quiet read oversight of all entries, editable LAN & public site names, Kids' Launchpad configuration, and account/password management.
  - **Redaction Studio** with a **Smart Privacy Scanner** and built-in **Photo Blur Tool** (pixelates sensitive areas onto a separate public copy without modifying originals).
  - One-click **Build Static Public Site** into `./public-export` with **Live Preview** — ready to deploy to Cloudflare Pages, Netlify, or GitHub Pages.

## Screenshots

Captured from a fresh demo database (built-in demo accounts and placeholder `home.local` URLs only).

| | |
|---|---|
| **Sign in**<br>![Sign in](docs/screenshots/01-login.png) | **Kid's Space home** — Wi-Fi Pass locked alert, Space Companion pet, Launchpad, Countdowns, Mini Pinboard & 6-per-page entries<br>![Kid home](docs/screenshots/02-kid-home.png) |
| **Reading a post**<br>![Post](docs/screenshots/03-post.png) | **Writing** — live Wi-Fi Pass word-count goal bar, templates, rich editor, mood & tags<br>![Write](docs/screenshots/04-write-editor.png) |
| **Customize Space** — live banner preview, Vibe Presets, 9 themes & accents<br>![Customize](docs/screenshots/05-customize.png) | **Mood calendar**<br>![Mood calendar](docs/screenshots/06-mood-calendar.png) |
| **Badges & stats**<br>![Badges](docs/screenshots/07-badges.png) | **Yearbook (print / PDF)**<br>![Yearbook](docs/screenshots/08-yearbook.png) |
| **Parent Hub — public review queue**<br>![Parent hub](docs/screenshots/09-parent-dashboard.png) | **Parent Hub — all family posts**<br>![All posts](docs/screenshots/10-parent-all-posts.png) |
| **Parent Hub — kids' launchpad**<br>![Launchpad](docs/screenshots/11-parent-launchpad.png) | **Parent Hub — site names & accounts**<br>![Accounts](docs/screenshots/12-parent-accounts.png) |
| **Parent Hub — Wi-Fi Pass (Pi-hole DNS Lock & Tollgate)**<br>![Wi-Fi Pass](docs/screenshots/13-parent-wifi-pass.png) | |

## Default Demo Accounts (Change Passwords & Names in Parent Hub)
| Demo User | Username | Default Password | Role |
| :--- | :--- | :--- | :--- |
| Parent Admin | `admin` | `changeme-admin` | Parent Admin |
| Parent Reader | `parent` | `changeme-parent` | Silent Reader |
| Alex | `alex` | `changeme` | Author |
| Sam | `sam` | `changeme` | Author |
| Riley | `riley` | `changeme` | Author |

## Run Locally
Requires **Node.js 24+** (uses built-in `node:sqlite`) and optionally `ffmpeg` for video compression.
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

## Run with Docker
```bash
docker compose up -d --build
```
The app runs with `network_mode: host` on port `3080` (`http://<lan-ip>:3080`) so it can communicate directly with local Tollgate and Pi-hole services on the same host. Persistent data is stored in `./data` and static exports are written to `./public-export`.
