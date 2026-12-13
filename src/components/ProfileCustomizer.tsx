"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Check, ImagePlus, Palette, Trash2, Loader2 } from "lucide-react";
import type { UserProfile } from "@/lib/auth";
import {
  BG_PATTERNS,
  FONT_STYLES,
  getTheme,
  MOOD_OPTIONS,
  THEMES,
  type BgPatternId,
  type FontStyleId,
  type ThemeId,
} from "@/lib/themes";
import { parseSpotifyEmbedUrl } from "@/lib/launchpad";
import AppShell from "./AppShell";
import DoodlePadModal from "./DoodlePadModal";

const AVATAR_PICKS = ["🚀", "🎮", "🌈", "🎨", "🦊", "🐉", "⚡", "🎸", "📸", "🐱", "🌟", "🛠️", "💐", "📚", "🏀"];

export default function ProfileCustomizer({
  user,
  siteName,
}: {
  user: UserProfile;
  siteName: string;
}) {
  const router = useRouter();
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const [themeId, setThemeId] = useState<ThemeId>(
    (user.theme in THEMES ? user.theme : "cozy") as ThemeId
  );
  const [fontStyle, setFontStyle] = useState<FontStyleId>(
    (user.font_style in FONT_STYLES ? user.font_style : "modern") as FontStyleId
  );
  const [bgPattern, setBgPattern] = useState<BgPatternId>(
    (user.bg_pattern in BG_PATTERNS ? user.bg_pattern : "clean") as BgPatternId
  );
  const [bannerImage, setBannerImage] = useState<string | null>(
    user.banner_image || null
  );
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [doodleBannerOpen, setDoodleBannerOpen] = useState(false);

  const [avatar, setAvatar] = useState(user.avatar_emoji || "✨");
  const [blogTitle, setBlogTitle] = useState(user.blog_title || "");
  const [blogBio, setBlogBio] = useState(user.blog_bio || "");
  const [penName, setPenName] = useState(user.pen_name || "");
  const [playing, setPlaying] = useState(user.currently?.playing || "");
  const [reading, setReading] = useState(user.currently?.reading || "");
  const [watching, setWatching] = useState(user.currently?.watching || "");
  const [mood, setMood] = useState(user.currently?.mood || "");
  const [favGame, setFavGame] = useState(user.favorites?.game || "");
  const [favMovie, setFavMovie] = useState(user.favorites?.movie || "");
  const [favSong, setFavSong] = useState(user.favorites?.song || "");
  const [favFood, setFavFood] = useState(user.favorites?.food || "");
  const [spotifyUrl, setSpotifyUrl] = useState(user.spotify_embed_url || "");
  const [spotifyError, setSpotifyError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const theme = getTheme(themeId);

  async function uploadBannerFile(file: File | Blob, isDoodle = false) {
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file instanceof File ? file.name : "banner.png");
      if (isDoodle) fd.append("isDoodle", "1");
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Banner upload failed");
        return;
      }
      setBannerImage(data.url);
      setSavedMsg(false);
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    setSpotifyError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: themeId,
          font_style: fontStyle,
          bg_pattern: bgPattern,
          banner_image: bannerImage,
          avatar_emoji: avatar,
          blog_title: blogTitle,
          blog_bio: blogBio,
          pen_name: penName,
          currently: { playing, reading, watching, mood },
          favorites: {
            game: favGame,
            movie: favMovie,
            song: favSong,
            food: favFood,
          },
          spotify_embed_url: spotifyUrl.trim() || null,
          new_password: newPassword.length >= 4 ? newPassword : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.user) {
          setSpotifyUrl(data.user.spotify_embed_url || "");
        }
        setNewPassword("");
        setSavedMsg(true);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.error) setSpotifyError(data.error);
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass = theme.isDark
    ? "w-full rounded-xl bg-slate-900/80 border border-slate-700 px-3.5 py-2.5 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
    : "w-full rounded-xl bg-white border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400";

  return (
    <AppShell
      user={user}
      siteName={siteName}
      overrideTheme={themeId}
      overrideFont={fontStyle}
      overridePattern={bgPattern}
    >
      <div className="max-w-3xl mx-auto mb-6">
        <h1 className="text-3xl font-extrabold">Customize Your Space ✨</h1>
        <p className={`text-sm mt-1 ${theme.textMuted}`}>
          Every change below previews live — mix & match themes, banners, fonts, and paper patterns!
        </p>
      </div>

      {/* Live Banner Preview */}
      <div className="max-w-3xl mx-auto mb-6">
        <div
          className={`relative rounded-3xl overflow-hidden shadow-xl min-h-[170px] flex items-end p-6 text-white ${
            bannerImage ? "" : `bg-gradient-to-r ${theme.bannerGradient}`
          }`}
          style={
            bannerImage
              ? {
                  backgroundImage: `url(${bannerImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {bannerImage && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/15" />
          )}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-4xl shadow-inner">
                {avatar}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider bg-black/30 inline-block px-2.5 py-0.5 rounded-full">
                  Live Header Preview
                </div>
                <h2 className="text-2xl font-extrabold mt-1">
                  {blogTitle || `${user.display_name}'s Blog`}
                </h2>
                {blogBio && <p className="text-xs opacity-90 mt-0.5">{blogBio}</p>}
              </div>
            </div>

            {user.role !== "reader" && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={uploadingBanner}
                  className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 font-bold text-xs shadow inline-flex items-center gap-1.5 hover:bg-white"
                >
                  {uploadingBanner ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  Upload Banner
                </button>
                <button
                  type="button"
                  onClick={() => setDoodleBannerOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/55 text-white font-bold text-xs inline-flex items-center gap-1.5 backdrop-blur-sm"
                >
                  <Palette className="w-3.5 h-3.5" /> Draw Banner
                </button>
                {bannerImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setBannerImage(null);
                      setSavedMsg(false);
                    }}
                    className="p-1.5 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-white"
                    title="Reset to theme gradient"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadBannerFile(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <form onSubmit={handleSave} className="max-w-3xl mx-auto space-y-6">
        {/* Theme Picker */}
        <section className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}>
          <h2 className="font-extrabold text-lg mb-3">1. Pick Your Color Theme</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.values(THEMES).map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setThemeId(t.id);
                    setSavedMsg(false);
                  }}
                  className={`text-left rounded-2xl border p-4 transition ${
                    active
                      ? "border-indigo-500 ring-2 ring-indigo-500/40"
                      : "border-current/15 opacity-85 hover:opacity-100"
                  }`}
                >
                  <div
                    className={`h-6 rounded-xl bg-gradient-to-r ${t.bannerGradient} mb-2.5`}
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm">
                      {t.emoji} {t.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <p className={`text-xs mt-0.5 ${theme.textMuted}`}>{t.vibe}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Font Style & Background Pattern */}
        <section className={`rounded-2xl border p-5 space-y-5 ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <h2 className="font-extrabold text-lg mb-3">2. Font Style & Background Pattern</h2>
            <p className={`text-xs font-bold uppercase opacity-70 mb-2`}>Font Style</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.values(FONT_STYLES).map((f) => {
                const active = f.id === fontStyle;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFontStyle(f.id);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${f.className} ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-500/10"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div className="text-lg font-extrabold">Aa</div>
                    <div className="text-xs font-bold mt-1">{f.name}</div>
                    <div className={`text-[11px] ${theme.textMuted}`}>{f.sample}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase opacity-70 mb-2">
              Background Paper Pattern
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.values(BG_PATTERNS).map((p) => {
                const active = p.id === bgPattern;
                const swatchPat = theme.isDark ? p.darkClass : p.lightClass;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setBgPattern(p.id);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div
                      className={`h-10 rounded-lg border border-current/10 mb-2 ${theme.pageBg} ${swatchPat}`}
                    />
                    <div className="text-xs font-bold flex items-center gap-1">
                      <span>{p.emoji}</span>
                      <span>{p.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Profile & Avatar */}
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}>
          <h2 className="font-extrabold text-lg">3. Your Blog Identity</h2>

          <div>
            <label className="block text-xs font-bold uppercase opacity-70 mb-2">
              Avatar Emoji
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_PICKS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setAvatar(e)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border transition ${
                    avatar === e
                      ? "border-indigo-500 bg-indigo-500/20 scale-110"
                      : "border-current/15 hover:scale-105"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className={user.role === "admin" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : ""}>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Blog Title
              </label>
              <input
                type="text"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                className={inputClass}
                placeholder="e.g. Alex's Hub"
              />
            </div>

            {user.role === "admin" && (
              <div>
                <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                  Anonymous Public Pen Name
                </label>
                <input
                  type="text"
                  value={penName}
                  onChange={(e) => setPenName(e.target.value)}
                  className={inputClass}
                  placeholder="Used only on the public web"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase opacity-70 mb-1">
              Short Bio
            </label>
            <textarea
              rows={2}
              value={blogBio}
              onChange={(e) => setBlogBio(e.target.value)}
              className={inputClass}
              placeholder="Tell everyone what your blog is about..."
            />
          </div>
        </section>

        {/* Currently... Status */}
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}>
          <h2 className="font-extrabold text-lg">4. &ldquo;Currently...&rdquo; Profile Cards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Current Mood
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className={inputClass}
              >
                <option value="">None</option>
                {MOOD_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Currently Playing
              </label>
              <input
                type="text"
                value={playing}
                onChange={(e) => setPlaying(e.target.value)}
                className={inputClass}
                placeholder="Game or hobby..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Currently Reading
              </label>
              <input
                type="text"
                value={reading}
                onChange={(e) => setReading(e.target.value)}
                className={inputClass}
                placeholder="Book, comic, or manga..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Currently Watching
              </label>
              <input
                type="text"
                value={watching}
                onChange={(e) => setWatching(e.target.value)}
                className={inputClass}
                placeholder="Show, anime, or YouTube channel..."
              />
            </div>
          </div>
        </section>

        {/* All-Time Favorites */}
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}>
          <h2 className="font-extrabold text-lg">5. All-Time Favorites ⭐</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                🎮 Favorite Game
              </label>
              <input
                type="text"
                value={favGame}
                onChange={(e) => setFavGame(e.target.value)}
                className={inputClass}
                placeholder="e.g. Minecraft, Zelda, Roblox..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                🎬 Favorite Movie / Show
              </label>
              <input
                type="text"
                value={favMovie}
                onChange={(e) => setFavMovie(e.target.value)}
                className={inputClass}
                placeholder="Your #1 movie or show..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                🎵 Favorite Song / Artist
              </label>
              <input
                type="text"
                value={favSong}
                onChange={(e) => setFavSong(e.target.value)}
                className={inputClass}
                placeholder="Song on repeat..."
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                🍕 Favorite Food / Snack
              </label>
              <input
                type="text"
                value={favFood}
                onChange={(e) => setFavFood(e.target.value)}
                className={inputClass}
                placeholder="Best snack ever..."
              />
            </div>
          </div>
        </section>

        {/* My Soundtrack (Spotify Embed) */}
        <section className={`rounded-2xl border p-5 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-lg">6. My Soundtrack (Spotify) 🎵</h2>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Paste any Spotify playlist, album, or song link to pin a mini-player on your homepage.
              </p>
            </div>
            {spotifyUrl && (
              <button
                type="button"
                onClick={() => {
                  setSpotifyUrl("");
                  setSpotifyError("");
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 text-xs font-bold"
              >
                Clear
              </button>
            )}
          </div>
          <input
            type="text"
            value={spotifyUrl}
            onChange={(e) => {
              setSpotifyUrl(e.target.value);
              setSpotifyError("");
            }}
            className={inputClass}
            placeholder="https://open.spotify.com/playlist/... or track link"
          />
          {spotifyError && (
            <p className="text-xs font-bold text-rose-500">{spotifyError}</p>
          )}
          {parseSpotifyEmbedUrl(spotifyUrl) && (
            <iframe
              src={parseSpotifyEmbedUrl(spotifyUrl)!}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl border-0"
              title="Spotify Soundtrack Preview"
            />
          )}
        </section>

        {/* Optional Password Change */}
        <section className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}>
          <h2 className="font-extrabold text-lg mb-2">7. Change Password (Optional)</h2>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
            placeholder="Leave blank to keep current password (min 4 chars)"
          />
        </section>

        <div className="flex items-center justify-end gap-3">
          {savedMsg && (
            <span className="text-sm font-bold text-emerald-500">
              ✓ Saved your space!
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-2xl text-sm font-extrabold shadow-lg inline-flex items-center gap-2 transition hover:scale-105 disabled:opacity-50 ${theme.accentBg}`}
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Customizations"}
          </button>
        </div>
      </form>

      <DoodlePadModal
        open={doodleBannerOpen}
        onClose={() => setDoodleBannerOpen(false)}
        onSave={async (blob) => {
          await uploadBannerFile(blob, true);
        }}
      />
    </AppShell>
  );
}
