# Family Blog Space

A custom, self-hosted personal blogging & creative journal app designed for **home LAN** use — giving each young writer their own private, customizable space while offering quiet parent oversight and an optional **anonymous static public blog** export.

## Features
- **Private Personal Spaces:** Each author sees only their own blog and entries — no shared feed or cross-account access.
- **Deep Personalization:** 4 live-preview themes (*Midnight Neon*, *Cozy Notebook*, *Pixel Arcade*, *Sunny Scrapbook*), custom uploaded or hand-drawn banners, 4 font styles, 4 background paper patterns, *"Currently..."* cards, All-Time Favorites, and an interactive Goals & Bucket List widget.
- **Interactive Creative Studio:**
  - Tiptap rich block editor with starter templates (*Daily Log*, *Photo/Video Dump*, *Star-Rating Review*, *Top 5 Ranking*), **Spark Me** prompts, **YouTube embeds**, **Callout boxes**, **Spoiler boxes**, **Voice Note audio recorder**, auto-save drafts, and an offline **Writing Helper**.
  - **Doodle Studio:** 4-panel comic grid, notebook & graph paper templates, shapes, flood-fill bucket, and emoji stamps.
- **Rich Browsing & Keepsakes:** Magazine Grid vs. List view, Pin-to-Top, Story Series with Previous/Next Chapter links, **Mood & Entry Calendar**, **Gallery** wall with lightbox, **Badges & Stats** trophy shelf, Random Memory button, and **Yearbook PDF** printable book view.
- **Media Pipeline:** Automatic WebP optimization & EXIF/GPS stripping (`sharp`) for photos, and `ffmpeg` H.264 MP4 compression + poster thumbnails for videos.
- **Parent Hub & Anonymous Static Export:**
  - Quiet read oversight of all entries, editable LAN & public site names, and account/password management.
  - **Redaction Studio** with a **Smart Privacy Scanner** and built-in **Photo Blur Tool** (pixelates sensitive areas onto a separate public copy without modifying originals).
  - One-click **Build Static Public Site** into `./public-export` with **Live Preview** — ready to deploy to Cloudflare Pages, Netlify, or GitHub Pages.

## Screenshots

Captured from a fresh demo database (built-in demo accounts only). Names, usernames and home-network addresses are blurred.

| | |
|---|---|
| **Sign in**<br>![Sign in](docs/screenshots/01-login.png) | **Kid's blog home** — entries, launchpad, note to parents<br>![Kid home](docs/screenshots/02-kid-home.png) |
| **Reading a post**<br>![Post](docs/screenshots/03-post.png) | **Writing** — templates, rich editor, mood & tags<br>![Write](docs/screenshots/04-write-editor.png) |
| **Customize** — themes, fonts, identity, favourites<br>![Customize](docs/screenshots/05-customize.png) | **Mood calendar**<br>![Mood calendar](docs/screenshots/06-mood-calendar.png) |
| **Badges & stats**<br>![Badges](docs/screenshots/07-badges.png) | **Yearbook (print / PDF)**<br>![Yearbook](docs/screenshots/08-yearbook.png) |
| **Parent Hub — public review queue**<br>![Parent hub](docs/screenshots/09-parent-dashboard.png) | **Parent Hub — all family posts**<br>![All posts](docs/screenshots/10-parent-all-posts.png) |
| **Parent Hub — kids' launchpad**<br>![Launchpad](docs/screenshots/11-parent-launchpad.png) | **Parent Hub — site names & accounts**<br>![Accounts](docs/screenshots/12-parent-accounts.png) |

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
The app listens on port `3080` (`http://<lan-ip>:3080`). Persistent data is stored in `./data` and static exports are written to `./public-export`.
