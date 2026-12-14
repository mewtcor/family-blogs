"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Check,
  ImagePlus,
  Palette,
  Trash2,
  Loader2,
  Sparkles,
  Wallpaper,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  BookmarkPlus,
} from "lucide-react";
import type { UserProfile } from "@/lib/auth";
import {
  computeBadges,
  PET_ACCESSORIES,
  PET_SPECIES,
  TITLE_STYLES,
  WIDGET_META,
  type PetAccessoryId,
  type PetSpeciesId,
  type PetState,
  type SidebarWidgetId,
  type TitleStyleId,
  type VibePreset,
  type WidgetLabelsConfig,
  type WidgetLayoutConfig,
  type WritingStats,
} from "@/lib/space-widgets";
import {
  ACCENT_COLORS,
  AMBIENT_EFFECTS,
  AVATAR_FRAMES,
  BG_IMAGE_FITS,
  BG_PATTERNS,
  CARD_STYLES,
  FONT_STYLES,
  getTheme,
  MOOD_OPTIONS,
  THEMES,
  type AccentColorId,
  type AmbientEffectId,
  type AvatarFrameId,
  type BgImageFitId,
  type BgPatternId,
  type CardStyleId,
  type FontStyleId,
  type ThemeId,
} from "@/lib/themes";
import { parseSpotifyEmbedUrl } from "@/lib/launchpad";
import AppShell from "./AppShell";
import DoodlePadModal from "./DoodlePadModal";
import UserAvatar from "./UserAvatar";

const AVATAR_PICKS = [
  "🚀", "🎮", "🌈", "🎨", "🦊", "🐉", "⚡", "🎸",
  "📸", "🐱", "🌟", "🛠️", "💐", "📚", "🏀", "🌸",
  "👾", "🦄", "🐼", "🎧", "🍜", "⚔️", "🦋", "👑",
  "🌙", "🔥", "💎", "🍓", "🧸", "🛸", "🐾", "🎯",
];

const STICKER_PICKS = [
  "⚡", "🌸", "⭐", "🔥", "🎮", "🎨", "🐾", "💫",
  "🍜", "🎵", "🦋", "👑", "🚀", "🌈", "💎", "🍓",
  "🎧", "⚔️", "✨", "🌙", "🐉", "👾", "💖", "🍀",
];

type DoodleTarget = "banner" | "wallpaper" | "avatar" | null;

export default function ProfileCustomizer({
  user,
  siteName,
  stats,
}: {
  user: UserProfile;
  siteName: string;
  stats: WritingStats;
}) {
  const router = useRouter();
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [themeId, setThemeId] = useState<ThemeId>(
    (user.theme in THEMES ? user.theme : "cozy") as ThemeId
  );
  const [accentColor, setAccentColor] = useState<AccentColorId>(
    (user.accent_color in ACCENT_COLORS ? user.accent_color : "default") as AccentColorId
  );
  const [cardStyle, setCardStyle] = useState<CardStyleId>(
    (user.card_style in CARD_STYLES ? user.card_style : "rounded") as CardStyleId
  );
  const [fontStyle, setFontStyle] = useState<FontStyleId>(
    (user.font_style in FONT_STYLES ? user.font_style : "modern") as FontStyleId
  );
  const [bgPattern, setBgPattern] = useState<BgPatternId>(
    (user.bg_pattern in BG_PATTERNS ? user.bg_pattern : "clean") as BgPatternId
  );
  const [bgImage, setBgImage] = useState<string | null>(user.bg_image || null);
  const [bgImageFit, setBgImageFit] = useState<BgImageFitId>(
    (user.bg_image_fit in BG_IMAGE_FITS ? user.bg_image_fit : "cover") as BgImageFitId
  );
  const [bgDim, setBgDim] = useState<number>(
    typeof user.bg_dim === "number" ? user.bg_dim : 35
  );
  const [bgBlur, setBgBlur] = useState<number>(
    typeof user.bg_blur === "number" ? user.bg_blur : 0
  );
  const [ambientEffect, setAmbientEffect] = useState<AmbientEffectId>(
    (user.ambient_effect in AMBIENT_EFFECTS
      ? user.ambient_effect
      : "none") as AmbientEffectId
  );

  const [bannerImage, setBannerImage] = useState<string | null>(
    user.banner_image || null
  );
  const [avatar, setAvatar] = useState(user.avatar_emoji || "✨");
  const [avatarImage, setAvatarImage] = useState<string | null>(
    user.avatar_image || null
  );
  const [avatarFrame, setAvatarFrame] = useState<AvatarFrameId>(
    (user.avatar_frame in AVATAR_FRAMES ? user.avatar_frame : "none") as AvatarFrameId
  );
  const [motto, setMotto] = useState(user.motto || "");
  const [bannerStickers, setBannerStickers] = useState<string[]>(
    Array.isArray(user.banner_stickers) ? user.banner_stickers : []
  );
  const [titleStyle, setTitleStyle] = useState<TitleStyleId>(
    user.title_style in TITLE_STYLES ? user.title_style : "clean"
  );
  const [featuredBadges, setFeaturedBadges] = useState<string[]>(
    Array.isArray(user.featured_badges) ? user.featured_badges : []
  );
  const [vibePresets, setVibePresets] = useState<VibePreset[]>(
    Array.isArray(user.vibe_presets) ? user.vibe_presets : []
  );
  const [presetName, setPresetName] = useState("");
  const [presetEmoji, setPresetEmoji] = useState("✨");
  const [widgetLayout, setWidgetLayout] = useState<WidgetLayoutConfig>(
    user.widget_layout
  );
  const [widgetLabels, setWidgetLabels] = useState<WidgetLabelsConfig>(
    user.widget_labels
  );
  const [pet, setPet] = useState<PetState>(user.pet);

  const allBadges = computeBadges(stats);
  const unlockedBadgeMap = new Map(
    allBadges.filter((b) => b.unlocked).map((b) => [b.id, b])
  );
  const featuredBadgeItems = featuredBadges
    .map((id) => unlockedBadgeMap.get(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const [uploadingTarget, setUploadingTarget] = useState<DoodleTarget>(null);
  const [doodleTarget, setDoodleTarget] = useState<DoodleTarget>(null);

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

  const theme = getTheme(themeId, { accentColor, cardStyle });

  async function uploadImageFor(
    target: Exclude<DoodleTarget, null>,
    file: File | Blob,
    isDoodle = false
  ) {
    setUploadingTarget(target);
    try {
      const fd = new FormData();
      fd.append(
        "file",
        file,
        file instanceof File ? file.name : `${target}.png`
      );
      if (isDoodle) fd.append("isDoodle", "1");
      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Image upload failed");
        return;
      }
      if (target === "banner") setBannerImage(data.url);
      if (target === "wallpaper") setBgImage(data.url);
      if (target === "avatar") setAvatarImage(data.url);
      setSavedMsg(false);
    } finally {
      setUploadingTarget(null);
    }
  }

  function toggleSticker(emoji: string) {
    setSavedMsg(false);
    setBannerStickers((prev) => {
      if (prev.includes(emoji)) {
        return prev.filter((s) => s !== emoji);
      }
      if (prev.length >= 5) return prev;
      return [...prev, emoji];
    });
  }

  function toggleFeaturedBadge(id: string) {
    setSavedMsg(false);
    setFeaturedBadges((prev) => {
      if (prev.includes(id)) return prev.filter((b) => b !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  function handleSaveVibePreset() {
    const name = presetName.trim().slice(0, 32);
    if (!name || vibePresets.length >= 6) return;
    const next: VibePreset = {
      id: `vibe_${Date.now()}`,
      name,
      emoji: presetEmoji.trim().slice(0, 8) || "✨",
      theme: themeId,
      accent_color: accentColor,
      card_style: cardStyle,
      font_style: fontStyle,
      bg_pattern: bgPattern,
      bg_image: bgImage,
      bg_image_fit: bgImageFit,
      bg_dim: bgDim,
      bg_blur: bgBlur,
      ambient_effect: ambientEffect,
      title_style: titleStyle,
    };
    setVibePresets((prev) => [...prev, next].slice(0, 6));
    setPresetName("");
    setSavedMsg(false);
  }

  function applyVibePreset(p: VibePreset) {
    if (p.theme in THEMES) setThemeId(p.theme as ThemeId);
    if (p.accent_color in ACCENT_COLORS)
      setAccentColor(p.accent_color as AccentColorId);
    if (p.card_style in CARD_STYLES) setCardStyle(p.card_style as CardStyleId);
    if (p.font_style in FONT_STYLES) setFontStyle(p.font_style as FontStyleId);
    if (p.bg_pattern in BG_PATTERNS) setBgPattern(p.bg_pattern as BgPatternId);
    setBgImage(p.bg_image);
    if (p.bg_image_fit in BG_IMAGE_FITS)
      setBgImageFit(p.bg_image_fit as BgImageFitId);
    setBgDim(p.bg_dim);
    setBgBlur(p.bg_blur);
    if (p.ambient_effect in AMBIENT_EFFECTS)
      setAmbientEffect(p.ambient_effect as AmbientEffectId);
    if (p.title_style in TITLE_STYLES) setTitleStyle(p.title_style);
    setSavedMsg(false);
  }

  function moveWidget(id: SidebarWidgetId, dir: -1 | 1) {
    setSavedMsg(false);
    setWidgetLayout((prev) => {
      const idx = prev.order.indexOf(id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.order.length) return prev;
      const order = [...prev.order];
      [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
      return { ...prev, order };
    });
  }

  function toggleWidgetHidden(id: SidebarWidgetId) {
    setSavedMsg(false);
    setWidgetLayout((prev) => {
      const hidden = prev.hidden.includes(id)
        ? prev.hidden.filter((h) => h !== id)
        : [...prev.hidden, id];
      return { ...prev, hidden };
    });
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
          accent_color: accentColor,
          card_style: cardStyle,
          font_style: fontStyle,
          bg_pattern: bgPattern,
          bg_image: bgImage,
          bg_image_fit: bgImageFit,
          bg_dim: bgDim,
          bg_blur: bgBlur,
          ambient_effect: ambientEffect,
          banner_image: bannerImage,
          avatar_emoji: avatar,
          avatar_image: avatarImage,
          avatar_frame: avatarFrame,
          motto,
          banner_stickers: bannerStickers,
          title_style: titleStyle,
          featured_badges: featuredBadges,
          vibe_presets: vibePresets,
          widget_layout: widgetLayout,
          widget_labels: widgetLabels,
          pet,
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
      overrideAccent={accentColor}
      overrideCardStyle={cardStyle}
      overrideFont={fontStyle}
      overridePattern={bgPattern}
      overrideBgImage={bgImage}
      overrideBgFit={bgImageFit}
      overrideBgDim={bgDim}
      overrideBgBlur={bgBlur}
      overrideAmbient={ambientEffect}
      overrideAvatarImage={avatarImage}
      overrideAvatarEmoji={avatar}
      overrideAvatarFrame={avatarFrame}
    >
      <div className="max-w-3xl mx-auto mb-6">
        <h1 className="text-3xl font-extrabold">Customize Your Space ✨</h1>
        <p className={`text-sm mt-1 ${theme.textMuted}`}>
          Every change below previews live — mix &amp; match themes, wallpapers,
          accent colors, card styles, avatars, stickers, and ambient effects!
        </p>
      </div>

      {/* Live Banner Preview */}
      <div className="max-w-3xl mx-auto mb-6">
        <div
          className={`relative rounded-3xl overflow-hidden shadow-xl min-h-[180px] flex items-end p-6 text-white ${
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
          {bannerStickers.length > 0 && (
            <div
              aria-hidden="true"
              className="absolute top-3 right-4 z-10 flex items-center gap-1.5 select-none pointer-events-none"
            >
              {bannerStickers.map((s, idx) => (
                <span
                  key={`${s}-${idx}`}
                  className="text-xl sm:text-2xl drop-shadow-md inline-block"
                  style={{
                    transform: `rotate(${idx % 2 === 0 ? -8 : 8}deg)`,
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          )}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
            <div className="flex items-center gap-3.5">
              <UserAvatar
                emoji={avatar}
                image={avatarImage}
                frame={avatarFrame}
                size="md"
                alt={user.display_name}
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider bg-black/30 inline-block px-2.5 py-0.5 rounded-full">
                  Live Header Preview · {theme.emoji} {theme.name}
                </div>
                <h2
                  className={`text-2xl font-extrabold mt-1 ${
                    TITLE_STYLES[titleStyle]?.className || ""
                  }`}
                >
                  {blogTitle || `${user.display_name}'s Space`}
                </h2>
                {featuredBadgeItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                    {featuredBadgeItems.map((b) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/35 border border-white/25 text-[11px] font-bold"
                      >
                        <span>{b.emoji}</span>
                        <span>{b.title}</span>
                      </span>
                    ))}
                  </div>
                )}
                {motto && (
                  <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold">
                    <span>💬</span>
                    <span>&ldquo;{motto}&rdquo;</span>
                  </div>
                )}
                {blogBio && (
                  <p className="text-xs opacity-90 mt-1">{blogBio}</p>
                )}
              </div>
            </div>

            {user.role !== "reader" && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={uploadingTarget === "banner"}
                  className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 font-bold text-xs shadow inline-flex items-center gap-1.5 hover:bg-white"
                >
                  {uploadingTarget === "banner" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  Upload Banner
                </button>
                <button
                  type="button"
                  onClick={() => setDoodleTarget("banner")}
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
              if (f) void uploadImageFor("banner", f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <form onSubmit={handleSave} className="max-w-3xl mx-auto space-y-6">
        {/* Saved Vibe Presets */}
        <section
          className={`rounded-2xl border p-5 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-base flex items-center gap-1.5">
                <BookmarkPlus className="w-4 h-4 text-indigo-400" />
                Saved Vibe Presets ({vibePresets.length}/6)
              </h2>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Save your favorite theme + wallpaper + accent + title effect combos and switch in one click!
              </p>
            </div>
          </div>

          {vibePresets.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {vibePresets.map((p) => (
                <div
                  key={p.id}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    theme.isDark
                      ? "bg-slate-900/70 border-slate-700"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => applyVibePreset(p)}
                    className="inline-flex items-center gap-1.5 hover:underline"
                    title="Load this vibe into live preview"
                  >
                    <span>{p.emoji}</span>
                    <span>{p.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVibePresets((prev) => prev.filter((x) => x.id !== p.id));
                      setSavedMsg(false);
                    }}
                    className="text-rose-500 hover:text-rose-400 ml-1"
                    title="Delete preset"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {vibePresets.length < 6 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={presetEmoji}
                onChange={(e) => setPresetEmoji(e.target.value)}
                maxLength={4}
                aria-label="Preset emoji"
                className={`w-12 text-center rounded-xl border px-2 py-2 text-sm ${
                  theme.isDark
                    ? "bg-slate-900/80 border-slate-700 text-white"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                maxLength={32}
                placeholder='Name current look (e.g. "Rainy Day", "Gaming Mode")...'
                className={`flex-1 min-w-[200px] rounded-xl border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                  theme.isDark
                    ? "bg-slate-900/80 border-slate-700 text-white placeholder-slate-400"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />
              <button
                type="button"
                onClick={handleSaveVibePreset}
                disabled={!presetName.trim()}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold disabled:opacity-40 ${theme.accentBg}`}
              >
                Save Current Vibe
              </button>
            </div>
          )}
        </section>

        {/* 1. Theme, Accent Color & Card Style */}
        <section
          className={`rounded-2xl border p-5 space-y-5 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div>
            <h2 className="font-extrabold text-lg mb-3">
              1. Color Theme, Accent &amp; Card Vibe 🎨
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                    className={`text-left rounded-2xl border p-3.5 transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/40"
                        : "border-current/15 opacity-85 hover:opacity-100"
                    }`}
                  >
                    <div
                      className={`h-5 rounded-lg bg-gradient-to-r ${t.bannerGradient} mb-2`}
                    />
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-sm">
                        {t.emoji} {t.name}
                      </span>
                      {active && (
                        <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                      )}
                    </div>
                    <p className={`text-[11px] mt-0.5 leading-snug ${theme.textMuted}`}>
                      {t.vibe}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Swatches */}
          <div>
            <p className="text-xs font-bold uppercase opacity-70 mb-2">
              Custom Accent Color
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.values(ACCENT_COLORS).map((c) => {
                const active = c.id === accentColor;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setAccentColor(c.id);
                      setSavedMsg(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/40"
                        : "border-current/15 hover:border-current/35"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full ${c.swatch} shadow-sm`}
                    />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Style */}
          <div>
            <p className="text-xs font-bold uppercase opacity-70 mb-2">
              Card Style
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.values(CARD_STYLES).map((cs) => {
                const active = cs.id === cardStyle;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => {
                      setCardStyle(cs.id);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-500/10"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div className="text-lg">{cs.emoji}</div>
                    <div className="text-xs font-bold mt-1">{cs.name}</div>
                    <div className={`text-[11px] ${theme.textMuted}`}>
                      {cs.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Page Wallpaper, Paper Pattern & Ambient Effects */}
        <section
          className={`rounded-2xl border p-5 space-y-5 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div>
            <h2 className="font-extrabold text-lg flex items-center gap-2">
              <Wallpaper className="w-5 h-5" />
              2. Page Background, Patterns &amp; Effects ✨
            </h2>
            <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
              Add a custom wallpaper behind your whole space, or pick a paper
              pattern and floating effects.
            </p>
          </div>

          {/* Custom Page Wallpaper */}
          <div className="rounded-xl border border-current/15 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase opacity-75">
                  Custom Page Wallpaper
                </div>
                <div className={`text-xs ${theme.textMuted}`}>
                  Upload any photo/art or draw your own background!
                </div>
              </div>
              {user.role !== "reader" && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => wallpaperInputRef.current?.click()}
                    disabled={uploadingTarget === "wallpaper"}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-sm ${theme.accentBg}`}
                  >
                    {uploadingTarget === "wallpaper" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    Upload Wallpaper
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoodleTarget("wallpaper")}
                    className="px-3 py-1.5 rounded-xl border border-current/20 hover:bg-current/5 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Palette className="w-3.5 h-3.5" /> Draw Wallpaper
                  </button>
                  {bgImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setBgImage(null);
                        setSavedMsg(false);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
              )}
              <input
                ref={wallpaperInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadImageFor("wallpaper", f);
                  e.target.value = "";
                }}
              />
            </div>

            {bgImage && (
              <div className="space-y-4 pt-2 border-t border-current/10">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {Object.values(BG_IMAGE_FITS).map((fit) => {
                    const active = fit.id === bgImageFit;
                    return (
                      <button
                        key={fit.id}
                        type="button"
                        onClick={() => {
                          setBgImageFit(fit.id);
                          setSavedMsg(false);
                        }}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-500/10"
                            : "border-current/15 hover:border-indigo-400/50"
                        }`}
                      >
                        <div className="text-xs font-bold">
                          {fit.emoji} {fit.name}
                        </div>
                        <div className={`text-[11px] ${theme.textMuted}`}>
                          {fit.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span>Readability Tint</span>
                      <span className={theme.textMuted}>{bgDim}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={5}
                      value={bgDim}
                      onChange={(e) => {
                        setBgDim(Number(e.target.value));
                        setSavedMsg(false);
                      }}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span>Wallpaper Soft Blur</span>
                      <span className={theme.textMuted}>{bgBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      step={1}
                      value={bgBlur}
                      onChange={(e) => {
                        setBgBlur(Number(e.target.value));
                        setSavedMsg(false);
                      }}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>

                {cardStyle !== "glass" && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-indigo-500/10 border border-indigo-400/25 px-3 py-2 text-xs">
                    <span>
                      🧊 Want your wallpaper to shine through your cards?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCardStyle("glass");
                        setSavedMsg(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-500 text-white font-bold shrink-0 hover:bg-indigo-400"
                    >
                      Try Frosted Glass
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Paper Pattern */}
          <div>
            <p className="text-xs font-bold uppercase opacity-70 mb-2">
              Background Paper Pattern{" "}
              {bgImage && (
                <span className="normal-case font-normal opacity-75">
                  (shown when no wallpaper is set)
                </span>
              )}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
                    className={`rounded-xl border p-2 text-left transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div
                      className={`h-9 rounded-lg border border-current/10 mb-1.5 ${theme.pageBg} ${swatchPat}`}
                    />
                    <div className="text-[11px] font-bold flex items-center gap-1 truncate">
                      <span>{p.emoji}</span>
                      <span className="truncate">{p.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floating Ambient Effects */}
          <div>
            <p className="text-xs font-bold uppercase opacity-70 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Floating Ambient Effect
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.values(AMBIENT_EFFECTS).map((ef) => {
                const active = ef.id === ambientEffect;
                return (
                  <button
                    key={ef.id}
                    type="button"
                    onClick={() => {
                      setAmbientEffect(ef.id);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-bold flex items-center gap-2 transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-500/10"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <span className="text-base">{ef.emoji}</span>
                    <span>{ef.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Font Style */}
        <section
          className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <h2 className="font-extrabold text-lg mb-3">3. Font Style ✍️</h2>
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
                  <div className={`text-[11px] ${theme.textMuted}`}>
                    {f.sample}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Avatar, Frame, Stickers & Identity */}
        <section
          className={`rounded-2xl border p-5 space-y-5 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <h2 className="font-extrabold text-lg">
            4. Avatar, Stickers &amp; Space Identity 🌟
          </h2>

          {/* Avatar Photo / Doodle + Frame */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl border border-current/15 p-4">
            <UserAvatar
              emoji={avatar}
              image={avatarImage}
              frame={avatarFrame}
              size="md"
              alt={user.display_name}
            />
            <div className="flex-1 space-y-2.5">
              <div className="text-xs font-bold uppercase opacity-75">
                Custom Avatar Picture (Optional)
              </div>
              {user.role !== "reader" && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingTarget === "avatar"}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${theme.accentBg}`}
                  >
                    {uploadingTarget === "avatar" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    Upload Avatar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoodleTarget("avatar")}
                    className="px-3 py-1.5 rounded-xl border border-current/20 hover:bg-current/5 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Palette className="w-3.5 h-3.5" /> Draw Avatar
                  </button>
                  {avatarImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarImage(null);
                        setSavedMsg(false);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Use Emoji Instead
                    </button>
                  )}
                </div>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadImageFor("avatar", f);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          {/* Avatar Frame */}
          <div>
            <label className="block text-xs font-bold uppercase opacity-70 mb-2">
              Avatar Frame
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {Object.values(AVATAR_FRAMES).map((fr) => {
                const active = fr.id === avatarFrame;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => {
                      setAvatarFrame(fr.id);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/35 bg-indigo-500/10"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div className="text-base">{fr.emoji}</div>
                    <div className="text-[11px] mt-0.5 truncate">{fr.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Avatar Emoji */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-bold uppercase opacity-70">
                Avatar Emoji
              </label>
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] ${theme.textMuted}`}>
                  Or type any emoji:
                </span>
                <input
                  type="text"
                  value={avatar}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 8);
                    if (val) setAvatar(val);
                    setSavedMsg(false);
                  }}
                  className={`w-16 text-center rounded-lg border px-2 py-1 text-base ${
                    theme.isDark
                      ? "bg-slate-900 border-slate-700 text-white"
                      : "bg-white border-slate-300 text-slate-900"
                  }`}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_PICKS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    setAvatar(e);
                    setSavedMsg(false);
                  }}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border transition ${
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

          {/* Banner Stickers */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-bold uppercase opacity-70">
                Banner Stickers ({bannerStickers.length}/5)
              </label>
              {bannerStickers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setBannerStickers([]);
                    setSavedMsg(false);
                  }}
                  className="text-xs font-bold text-rose-500 hover:underline"
                >
                  Clear Stickers
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STICKER_PICKS.map((s) => {
                const active = bannerStickers.includes(s);
                const disabled = !active && bannerStickers.length >= 5;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleSticker(s)}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border transition ${
                      active
                        ? "border-indigo-500 bg-indigo-500/20 scale-110"
                        : "border-current/15 hover:scale-105 disabled:opacity-35"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={
              user.role === "admin"
                ? "grid grid-cols-1 sm:grid-cols-2 gap-4"
                : ""
            }
          >
            <div>
              <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                Space Title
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
              Pinned Motto / Quote Bubble
            </label>
            <input
              type="text"
              maxLength={100}
              value={motto}
              onChange={(e) => {
                setMotto(e.target.value);
                setSavedMsg(false);
              }}
              className={inputClass}
              placeholder='e.g. "Plus Ultra!" or "Building a mega base in Minecraft"'
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase opacity-70 mb-2">
              Space Title Effect ✨
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Object.keys(TITLE_STYLES) as TitleStyleId[]).map((tsId) => {
                const ts = TITLE_STYLES[tsId];
                const active = titleStyle === tsId;
                return (
                  <button
                    key={tsId}
                    type="button"
                    onClick={() => {
                      setTitleStyle(tsId);
                      setSavedMsg(false);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold text-center transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-500/15"
                        : "border-current/15 hover:border-indigo-400/50"
                    }`}
                  >
                    <div className="text-base">{ts.emoji}</div>
                    <div className="mt-0.5 truncate">{ts.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase opacity-70 mb-1">
              Custom Entries Section Name (Optional)
            </label>
            <input
              type="text"
              maxLength={40}
              value={widgetLabels.entriesHeading}
              onChange={(e) => {
                setWidgetLabels((prev) => ({
                  ...prev,
                  entriesHeading: e.target.value,
                }));
                setSavedMsg(false);
              }}
              className={inputClass}
              placeholder='Default: "My Entries" — try "Quest Log", "Sketchbook", "Brain Dump"...'
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-bold uppercase opacity-70">
                Featured Banner Badges ({featuredBadges.length}/3)
              </label>
              {featuredBadges.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedBadges([]);
                    setSavedMsg(false);
                  }}
                  className="text-xs font-bold text-rose-500 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allBadges.map((b) => {
                const active = featuredBadges.includes(b.id);
                const disabled = !b.unlocked || (!active && featuredBadges.length >= 3);
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleFeaturedBadge(b.id)}
                    title={b.unlocked ? b.desc : `Locked (${b.current}/${b.goal}): ${b.desc}`}
                    className={`rounded-xl border p-2 text-left text-xs transition ${
                      active
                        ? "border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-500/15"
                        : b.unlocked
                          ? "border-current/15 hover:border-indigo-400/50"
                          : "border-current/10 opacity-45 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      <span>{b.emoji}</span>
                      <span className="truncate">{b.title}</span>
                    </div>
                    <div className={`text-[10px] mt-0.5 ${theme.textMuted}`}>
                      {b.unlocked ? "Unlocked ✓" : `${b.current}/${b.goal}`}
                    </div>
                  </button>
                );
              })}
            </div>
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
              placeholder="Tell everyone what your space is about..."
            />
          </div>
        </section>

        {/* 5. Currently... Status */}
        <section
          className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div>
            <h2 className="font-extrabold text-lg">
              5. &ldquo;Currently...&rdquo; Profile Cards
            </h2>
            <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
              You can also rename any label below (e.g. change &ldquo;Playing&rdquo; to &ldquo;Drawing&rdquo; or &ldquo;Obsessed With&rdquo;).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.currently.mood}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    currently: { ...p.currently, mood: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Mood label"
                className={`text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full`}
              />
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
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.currently.playing}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    currently: { ...p.currently, playing: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Playing label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
              <input
                type="text"
                value={playing}
                onChange={(e) => setPlaying(e.target.value)}
                className={inputClass}
                placeholder="Game or hobby..."
              />
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.currently.reading}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    currently: { ...p.currently, reading: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Reading label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
              <input
                type="text"
                value={reading}
                onChange={(e) => setReading(e.target.value)}
                className={inputClass}
                placeholder="Book, comic, or manga..."
              />
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.currently.watching}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    currently: { ...p.currently, watching: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Watching label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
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

        {/* 6. All-Time Favorites */}
        <section
          className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div>
            <h2 className="font-extrabold text-lg">6. All-Time Favorites ⭐</h2>
            <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
              Click any label to rename it (e.g. &ldquo;Favorite Anime&rdquo;, &ldquo;Best Character&rdquo;, &ldquo;Dream Trip&rdquo;).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.favorites.game}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    favorites: { ...p.favorites, game: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Favorite 1 label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
              <input
                type="text"
                value={favGame}
                onChange={(e) => setFavGame(e.target.value)}
                className={inputClass}
                placeholder="e.g. Minecraft, Zelda, Roblox..."
              />
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.favorites.movie}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    favorites: { ...p.favorites, movie: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Favorite 2 label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
              <input
                type="text"
                value={favMovie}
                onChange={(e) => setFavMovie(e.target.value)}
                className={inputClass}
                placeholder="Your #1 movie, show, or anime..."
              />
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.favorites.song}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    favorites: { ...p.favorites, song: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Favorite 3 label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
              <input
                type="text"
                value={favSong}
                onChange={(e) => setFavSong(e.target.value)}
                className={inputClass}
                placeholder="Song on repeat..."
              />
            </div>
            <div className="space-y-1.5">
              <input
                type="text"
                value={widgetLabels.favorites.food}
                maxLength={28}
                onChange={(e) => {
                  setWidgetLabels((p) => ({
                    ...p,
                    favorites: { ...p.favorites, food: e.target.value },
                  }));
                  setSavedMsg(false);
                }}
                aria-label="Favorite 4 label"
                className="text-xs font-bold uppercase tracking-wide bg-transparent border-b border-dashed border-current/25 focus:border-indigo-400 focus:outline-none pb-0.5 w-full"
              />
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

        {/* 7. My Soundtrack (Spotify Embed) */}
        <section
          className={`rounded-2xl border p-5 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-lg">
                7. My Soundtrack (Spotify) 🎵
              </h2>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Paste any Spotify playlist, album, or song link to pin a
                mini-player on your homepage.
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

        {/* 8. Space Companion (Pet) */}
        <section
          className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-lg">8. Space Companion (Pet) 🐾</h2>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Adopt a virtual buddy for your space — feed, bathe, brush, and level them up!
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={pet.enabled}
                onChange={(e) => {
                  setPet((p) => ({ ...p, enabled: e.target.checked }));
                  setSavedMsg(false);
                }}
                className="w-4 h-4 rounded accent-indigo-500"
              />
              Show Pet
            </label>
          </div>

          {pet.enabled && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase opacity-70 mb-1">
                  Pet Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={pet.name}
                  onChange={(e) => {
                    setPet((p) => ({ ...p, name: e.target.value }));
                    setSavedMsg(false);
                  }}
                  className={inputClass}
                  placeholder="e.g. Mochi, Pixel, Sparky..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase opacity-70 mb-1.5">
                  Species
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(PET_SPECIES) as PetSpeciesId[]).map((spId) => {
                    const sp = PET_SPECIES[spId];
                    const active = pet.species === spId;
                    return (
                      <button
                        key={spId}
                        type="button"
                        onClick={() => {
                          setPet((p) => ({ ...p, species: spId }));
                          setSavedMsg(false);
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-2 transition ${
                          active
                            ? "border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-500/15"
                            : "border-current/15 hover:border-indigo-400/50"
                        }`}
                      >
                        <span className="text-xl">{sp.emoji}</span>
                        <span>{sp.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase opacity-70 mb-1.5">
                  Accessory
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PET_ACCESSORIES) as PetAccessoryId[]).map((accId) => {
                    const acc = PET_ACCESSORIES[accId];
                    const active = pet.accessory === accId;
                    return (
                      <button
                        key={accId}
                        type="button"
                        onClick={() => {
                          setPet((p) => ({ ...p, accessory: accId }));
                          setSavedMsg(false);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                          active
                            ? "border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-500/15"
                            : "border-current/15 hover:border-indigo-400/50"
                        }`}
                      >
                        <span>{acc.emoji}</span>
                        <span>{acc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 9. Sidebar Layout & Widgets */}
        <section
          className={`rounded-2xl border p-5 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-lg">
                9. Sidebar Layout &amp; Widgets 🧩
              </h2>
              <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                Arrange your room! Put the sidebar on the left or right, reorder widgets, or hide ones you don&apos;t need.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-current/15 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setWidgetLayout((p) => ({ ...p, sidebarPosition: "left" }));
                  setSavedMsg(false);
                }}
                className={`px-3 py-1 rounded-lg transition ${
                  widgetLayout.sidebarPosition === "left" ? theme.accentBg : ""
                }`}
              >
                Sidebar Left
              </button>
              <button
                type="button"
                onClick={() => {
                  setWidgetLayout((p) => ({ ...p, sidebarPosition: "right" }));
                  setSavedMsg(false);
                }}
                className={`px-3 py-1 rounded-lg transition ${
                  widgetLayout.sidebarPosition === "right" ? theme.accentBg : ""
                }`}
              >
                Sidebar Right
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            {widgetLayout.order.map((wId, idx) => {
              const meta = WIDGET_META[wId];
              const isHidden = widgetLayout.hidden.includes(wId);
              return (
                <div
                  key={wId}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs transition ${
                    isHidden ? "opacity-55" : ""
                  } ${
                    theme.isDark
                      ? "bg-slate-900/55 border-slate-700/80"
                      : "bg-slate-50/80 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base">{meta.emoji}</span>
                    <div className="min-w-0">
                      <div className="font-bold truncate">{meta.name}</div>
                      <div className={`text-[11px] truncate ${theme.textMuted}`}>
                        {meta.desc}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWidget(wId, -1)}
                      className="p-1.5 rounded-lg border border-current/15 disabled:opacity-30 hover:bg-indigo-500/15"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === widgetLayout.order.length - 1}
                      onClick={() => moveWidget(wId, 1)}
                      className="p-1.5 rounded-lg border border-current/15 disabled:opacity-30 hover:bg-indigo-500/15"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWidgetHidden(wId)}
                      className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${
                        isHidden
                          ? "border-rose-400/40 text-rose-500 bg-rose-500/10"
                          : "border-emerald-400/40 text-emerald-600 bg-emerald-500/10"
                      }`}
                      title={isHidden ? "Show widget" : "Hide widget"}
                    >
                      {isHidden ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Hidden
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Shown
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 10. Optional Password Change */}
        <section
          className={`rounded-2xl border p-5 ${theme.cardBg} ${theme.cardBorder}`}
        >
          <h2 className="font-extrabold text-lg mb-2">
            10. Change Password (Optional)
          </h2>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
            placeholder="Leave blank to keep current password (min 4 chars)"
          />
        </section>

        <div className="flex items-center justify-end gap-3 sticky bottom-4 z-20">
          {savedMsg && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/95 text-white text-sm font-bold shadow">
              ✓ Saved your space!
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-3 rounded-2xl text-sm font-extrabold shadow-xl inline-flex items-center gap-2 transition hover:scale-105 disabled:opacity-50 ${theme.accentBg}`}
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Customizations"}
          </button>
        </div>
      </form>

      <DoodlePadModal
        open={doodleTarget !== null}
        onClose={() => setDoodleTarget(null)}
        onSave={async (blob) => {
          if (doodleTarget) {
            await uploadImageFor(doodleTarget, blob, true);
          }
        }}
      />
    </AppShell>
  );
}
