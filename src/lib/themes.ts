export type ThemeId =
  | "neon"
  | "cozy"
  | "arcade"
  | "scrapbook"
  | "anime"
  | "sakura"
  | "ocean"
  | "forest"
  | "galaxy";

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  vibe: string;
  emoji: string;
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  accentBg: string;
  accentText: string;
  badgeBg: string;
  bannerGradient: string;
  isDark: boolean;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  neon: {
    id: "neon",
    name: "Midnight Neon",
    vibe: "Sleek dark mode with electric cyan & violet",
    emoji: "🌌",
    pageBg: "bg-[#0b0e17]",
    cardBg: "bg-[#131829]/95",
    cardBorder: "border-indigo-500/25",
    textPrimary: "text-slate-100",
    textMuted: "text-slate-400",
    accentBg: "bg-indigo-500 hover:bg-indigo-400 text-white",
    accentText: "text-cyan-400",
    badgeBg: "bg-indigo-500/20 text-cyan-300 border border-indigo-400/30",
    bannerGradient: "from-indigo-600 via-fuchsia-600 to-cyan-500",
    isDark: true,
  },
  cozy: {
    id: "cozy",
    name: "Cozy Notebook",
    vibe: "Warm cream paper with forest ink & amber highlights",
    emoji: "📔",
    pageBg: "bg-[#faf6ef]",
    cardBg: "bg-white",
    cardBorder: "border-amber-200/80",
    textPrimary: "text-stone-800",
    textMuted: "text-stone-500",
    accentBg: "bg-emerald-700 hover:bg-emerald-600 text-white",
    accentText: "text-emerald-700",
    badgeBg: "bg-amber-100 text-amber-900 border border-amber-200",
    bannerGradient: "from-emerald-600 via-teal-500 to-amber-400",
    isDark: false,
  },
  arcade: {
    id: "arcade",
    name: "Pixel Arcade",
    vibe: "Bold retro gamer dark theme with lime & orange",
    emoji: "🎮",
    pageBg: "bg-[#111119]",
    cardBg: "bg-[#1b1b29]",
    cardBorder: "border-lime-400/30",
    textPrimary: "text-zinc-100",
    textMuted: "text-zinc-400",
    accentBg: "bg-lime-400 hover:bg-lime-300 text-zinc-950 font-semibold",
    accentText: "text-lime-400",
    badgeBg: "bg-lime-400/15 text-lime-300 border border-lime-400/30",
    bannerGradient: "from-lime-500 via-emerald-500 to-orange-500",
    isDark: true,
  },
  scrapbook: {
    id: "scrapbook",
    name: "Sunny Scrapbook",
    vibe: "Playful pastel sky, strawberry & buttercup stickers",
    emoji: "🎨",
    pageBg: "bg-[#fff7fb]",
    cardBg: "bg-white",
    cardBorder: "border-pink-200",
    textPrimary: "text-slate-800",
    textMuted: "text-slate-500",
    accentBg: "bg-pink-500 hover:bg-pink-400 text-white",
    accentText: "text-pink-600",
    badgeBg: "bg-pink-100 text-pink-700 border border-pink-200",
    bannerGradient: "from-pink-500 via-rose-400 to-amber-300",
    isDark: false,
  },
  anime: {
    id: "anime",
    name: "Anime Pop",
    vibe: "Shonen midnight indigo with sakura pink & electric gold",
    emoji: "⚡",
    pageBg: "bg-[#0d0f24]",
    cardBg: "bg-[#171a36]/95",
    cardBorder: "border-rose-500/35",
    textPrimary: "text-slate-100",
    textMuted: "text-indigo-200/75",
    accentBg: "bg-rose-500 hover:bg-rose-400 text-white",
    accentText: "text-amber-300",
    badgeBg: "bg-rose-500/20 text-amber-200 border border-rose-400/40",
    bannerGradient: "from-rose-500 via-fuchsia-600 to-indigo-600",
    isDark: true,
  },
  sakura: {
    id: "sakura",
    name: "Sakura Pastel",
    vibe: "Soft cherry-blossom blush with warm berry ink",
    emoji: "🌸",
    pageBg: "bg-[#fff5f8]",
    cardBg: "bg-white",
    cardBorder: "border-rose-200/90",
    textPrimary: "text-rose-950",
    textMuted: "text-rose-700/70",
    accentBg: "bg-rose-500 hover:bg-rose-400 text-white",
    accentText: "text-rose-600",
    badgeBg: "bg-rose-100 text-rose-800 border border-rose-200",
    bannerGradient: "from-rose-400 via-pink-300 to-fuchsia-400",
    isDark: false,
  },
  ocean: {
    id: "ocean",
    name: "Ocean Breeze",
    vibe: "Fresh sea-mist blue with turquoise & coral highlights",
    emoji: "🌊",
    pageBg: "bg-[#f0f9ff]",
    cardBg: "bg-white",
    cardBorder: "border-sky-200/90",
    textPrimary: "text-slate-800",
    textMuted: "text-slate-500",
    accentBg: "bg-sky-600 hover:bg-sky-500 text-white",
    accentText: "text-sky-600",
    badgeBg: "bg-sky-100 text-sky-800 border border-sky-200",
    bannerGradient: "from-cyan-500 via-sky-500 to-blue-600",
    isDark: false,
  },
  forest: {
    id: "forest",
    name: "Forest Camp",
    vibe: "Cozy pine-night dark mode with campfire amber & sage",
    emoji: "🌲",
    pageBg: "bg-[#0c1713]",
    cardBg: "bg-[#14241e]/95",
    cardBorder: "border-emerald-500/30",
    textPrimary: "text-emerald-50",
    textMuted: "text-emerald-200/70",
    accentBg: "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold",
    accentText: "text-amber-300",
    badgeBg: "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30",
    bannerGradient: "from-emerald-600 via-teal-600 to-amber-500",
    isDark: true,
  },
  galaxy: {
    id: "galaxy",
    name: "Galaxy Purple",
    vibe: "Deep cosmic nebula with starlight violet & magenta",
    emoji: "🪐",
    pageBg: "bg-[#120b24]",
    cardBg: "bg-[#1d1338]/95",
    cardBorder: "border-purple-400/30",
    textPrimary: "text-purple-50",
    textMuted: "text-purple-200/70",
    accentBg: "bg-purple-500 hover:bg-purple-400 text-white",
    accentText: "text-fuchsia-300",
    badgeBg: "bg-purple-500/20 text-fuchsia-200 border border-purple-400/35",
    bannerGradient: "from-violet-600 via-purple-600 to-pink-500",
    isDark: true,
  },
};

export type AccentColorId =
  | "default"
  | "sky"
  | "mint"
  | "lavender"
  | "coral"
  | "gold"
  | "pink"
  | "crimson"
  | "indigo"
  | "lime"
  | "teal";

export interface AccentColorConfig {
  id: AccentColorId;
  name: string;
  swatch: string;
  accentBg: string;
  accentTextDark: string;
  accentTextLight: string;
  badgeBgDark: string;
  badgeBgLight: string;
  borderDark: string;
  borderLight: string;
}

export const ACCENT_COLORS: Record<AccentColorId, AccentColorConfig> = {
  default: {
    id: "default",
    name: "Theme Default",
    swatch: "bg-gradient-to-tr from-indigo-500 via-pink-500 to-amber-400",
    accentBg: "",
    accentTextDark: "",
    accentTextLight: "",
    badgeBgDark: "",
    badgeBgLight: "",
    borderDark: "",
    borderLight: "",
  },
  sky: {
    id: "sky",
    name: "Sky Blue",
    swatch: "bg-sky-500",
    accentBg: "bg-sky-500 hover:bg-sky-400 text-white",
    accentTextDark: "text-sky-400",
    accentTextLight: "text-sky-600",
    badgeBgDark: "bg-sky-500/20 text-sky-200 border border-sky-400/35",
    badgeBgLight: "bg-sky-100 text-sky-800 border border-sky-200",
    borderDark: "border-sky-400/35",
    borderLight: "border-sky-200",
  },
  mint: {
    id: "mint",
    name: "Mint",
    swatch: "bg-emerald-400",
    accentBg: "bg-emerald-500 hover:bg-emerald-400 text-white",
    accentTextDark: "text-emerald-300",
    accentTextLight: "text-emerald-700",
    badgeBgDark: "bg-emerald-500/20 text-emerald-200 border border-emerald-400/35",
    badgeBgLight: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    borderDark: "border-emerald-400/35",
    borderLight: "border-emerald-200",
  },
  lavender: {
    id: "lavender",
    name: "Lavender",
    swatch: "bg-purple-500",
    accentBg: "bg-purple-500 hover:bg-purple-400 text-white",
    accentTextDark: "text-purple-300",
    accentTextLight: "text-purple-700",
    badgeBgDark: "bg-purple-500/20 text-purple-200 border border-purple-400/35",
    badgeBgLight: "bg-purple-100 text-purple-800 border border-purple-200",
    borderDark: "border-purple-400/35",
    borderLight: "border-purple-200",
  },
  coral: {
    id: "coral",
    name: "Coral",
    swatch: "bg-orange-500",
    accentBg: "bg-orange-500 hover:bg-orange-400 text-white",
    accentTextDark: "text-orange-300",
    accentTextLight: "text-orange-600",
    badgeBgDark: "bg-orange-500/20 text-orange-200 border border-orange-400/35",
    badgeBgLight: "bg-orange-100 text-orange-800 border border-orange-200",
    borderDark: "border-orange-400/35",
    borderLight: "border-orange-200",
  },
  gold: {
    id: "gold",
    name: "Gold",
    swatch: "bg-amber-400",
    accentBg: "bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold",
    accentTextDark: "text-amber-300",
    accentTextLight: "text-amber-700",
    badgeBgDark: "bg-amber-400/20 text-amber-200 border border-amber-400/35",
    badgeBgLight: "bg-amber-100 text-amber-900 border border-amber-200",
    borderDark: "border-amber-400/35",
    borderLight: "border-amber-200",
  },
  pink: {
    id: "pink",
    name: "Hot Pink",
    swatch: "bg-pink-500",
    accentBg: "bg-pink-500 hover:bg-pink-400 text-white",
    accentTextDark: "text-pink-300",
    accentTextLight: "text-pink-600",
    badgeBgDark: "bg-pink-500/20 text-pink-200 border border-pink-400/35",
    badgeBgLight: "bg-pink-100 text-pink-800 border border-pink-200",
    borderDark: "border-pink-400/35",
    borderLight: "border-pink-200",
  },
  crimson: {
    id: "crimson",
    name: "Crimson",
    swatch: "bg-rose-600",
    accentBg: "bg-rose-600 hover:bg-rose-500 text-white",
    accentTextDark: "text-rose-400",
    accentTextLight: "text-rose-600",
    badgeBgDark: "bg-rose-500/20 text-rose-200 border border-rose-400/35",
    badgeBgLight: "bg-rose-100 text-rose-800 border border-rose-200",
    borderDark: "border-rose-400/35",
    borderLight: "border-rose-200",
  },
  indigo: {
    id: "indigo",
    name: "Indigo",
    swatch: "bg-indigo-500",
    accentBg: "bg-indigo-500 hover:bg-indigo-400 text-white",
    accentTextDark: "text-indigo-300",
    accentTextLight: "text-indigo-600",
    badgeBgDark: "bg-indigo-500/20 text-indigo-200 border border-indigo-400/35",
    badgeBgLight: "bg-indigo-100 text-indigo-800 border border-indigo-200",
    borderDark: "border-indigo-400/35",
    borderLight: "border-indigo-200",
  },
  lime: {
    id: "lime",
    name: "Neon Lime",
    swatch: "bg-lime-400",
    accentBg: "bg-lime-400 hover:bg-lime-300 text-slate-950 font-semibold",
    accentTextDark: "text-lime-300",
    accentTextLight: "text-lime-700",
    badgeBgDark: "bg-lime-400/20 text-lime-200 border border-lime-400/35",
    badgeBgLight: "bg-lime-100 text-lime-800 border border-lime-300",
    borderDark: "border-lime-400/35",
    borderLight: "border-lime-300",
  },
  teal: {
    id: "teal",
    name: "Teal",
    swatch: "bg-teal-500",
    accentBg: "bg-teal-500 hover:bg-teal-400 text-white",
    accentTextDark: "text-teal-300",
    accentTextLight: "text-teal-700",
    badgeBgDark: "bg-teal-500/20 text-teal-200 border border-teal-400/35",
    badgeBgLight: "bg-teal-100 text-teal-800 border border-teal-200",
    borderDark: "border-teal-400/35",
    borderLight: "border-teal-200",
  },
};

export type CardStyleId = "rounded" | "glass" | "comic" | "minimal";

export interface CardStyleConfig {
  id: CardStyleId;
  name: string;
  emoji: string;
  desc: string;
}

export const CARD_STYLES: Record<CardStyleId, CardStyleConfig> = {
  rounded: {
    id: "rounded",
    name: "Soft Rounded",
    emoji: "🫧",
    desc: "Clean modern cards",
  },
  glass: {
    id: "glass",
    name: "Frosted Glass",
    emoji: "🧊",
    desc: "Translucent over wallpaper",
  },
  comic: {
    id: "comic",
    name: "Comic / Manga",
    emoji: "💥",
    desc: "Bold borders & retro shadow",
  },
  minimal: {
    id: "minimal",
    name: "Crisp Flat",
    emoji: "📐",
    desc: "Subtle clean outline",
  },
};

export type BgImageFitId = "cover" | "tile" | "fixed";

export const BG_IMAGE_FITS: Record<
  BgImageFitId,
  { id: BgImageFitId; name: string; emoji: string; desc: string }
> = {
  cover: {
    id: "cover",
    name: "Full Screen",
    emoji: "🖼️",
    desc: "Fills the whole page",
  },
  tile: {
    id: "tile",
    name: "Tiled Pattern",
    emoji: "🧩",
    desc: "Repeats like wallpaper",
  },
  fixed: {
    id: "fixed",
    name: "Fixed Parallax",
    emoji: "📌",
    desc: "Stays still while scrolling",
  },
};

export type AvatarFrameId =
  | "none"
  | "rainbow"
  | "neon"
  | "gold"
  | "pixel"
  | "sakura";

export const AVATAR_FRAMES: Record<
  AvatarFrameId,
  { id: AvatarFrameId; name: string; emoji: string; ringClass: string }
> = {
  none: {
    id: "none",
    name: "Clean",
    emoji: "⬜",
    ringClass: "",
  },
  rainbow: {
    id: "rainbow",
    name: "Rainbow",
    emoji: "🌈",
    ringClass: "avatar-frame-rainbow",
  },
  neon: {
    id: "neon",
    name: "Neon Glow",
    emoji: "⚡",
    ringClass: "avatar-frame-neon",
  },
  gold: {
    id: "gold",
    name: "Gold Star",
    emoji: "⭐",
    ringClass: "avatar-frame-gold",
  },
  pixel: {
    id: "pixel",
    name: "Pixel Pop",
    emoji: "👾",
    ringClass: "avatar-frame-pixel",
  },
  sakura: {
    id: "sakura",
    name: "Sakura",
    emoji: "🌸",
    ringClass: "avatar-frame-sakura",
  },
};

export type AmbientEffectId =
  | "none"
  | "sparkles"
  | "stars"
  | "petals"
  | "snow"
  | "anime";

export const AMBIENT_EFFECTS: Record<
  AmbientEffectId,
  { id: AmbientEffectId; name: string; emoji: string }
> = {
  none: { id: "none", name: "Off", emoji: "🚫" },
  sparkles: { id: "sparkles", name: "Sparkles", emoji: "✨" },
  stars: { id: "stars", name: "Floating Stars", emoji: "🌟" },
  petals: { id: "petals", name: "Sakura Petals", emoji: "🌸" },
  snow: { id: "snow", name: "Cozy Snow", emoji: "❄️" },
  anime: { id: "anime", name: "Anime Sparks", emoji: "⚡" },
};

export function getTheme(
  id?: string | null,
  opts?: { accentColor?: string | null; cardStyle?: string | null }
): ThemeConfig {
  const base = id && id in THEMES ? THEMES[id as ThemeId] : THEMES.cozy;
  let result: ThemeConfig = { ...base };

  const accentId = opts?.accentColor;
  if (accentId && accentId !== "default" && accentId in ACCENT_COLORS) {
    const acc = ACCENT_COLORS[accentId as AccentColorId];
    result = {
      ...result,
      accentBg: acc.accentBg,
      accentText: result.isDark ? acc.accentTextDark : acc.accentTextLight,
      badgeBg: result.isDark ? acc.badgeBgDark : acc.badgeBgLight,
      cardBorder: result.isDark ? acc.borderDark : acc.borderLight,
    };
  }

  const cardStyle = opts?.cardStyle;
  if (cardStyle === "glass") {
    result = {
      ...result,
      cardBg: result.isDark
        ? "bg-slate-950/60 backdrop-blur-md"
        : "bg-white/75 backdrop-blur-md",
      cardBorder: result.isDark
        ? "border-white/15 shadow-lg"
        : "border-white/60 shadow-lg",
    };
  } else if (cardStyle === "comic") {
    result = {
      ...result,
      cardBorder: result.isDark
        ? `${result.cardBorder} border-2 shadow-[4px_4px_0_rgba(255,255,255,0.22)]`
        : "border-slate-900 border-2 shadow-[4px_4px_0_rgba(15,23,42,0.85)]",
    };
  } else if (cardStyle === "minimal") {
    result = {
      ...result,
      cardBorder: result.isDark ? "border-white/10" : "border-black/10",
    };
  }

  return result;
}

export type FontStyleId = "modern" | "serif" | "playful" | "mono";

export interface FontStyleConfig {
  id: FontStyleId;
  name: string;
  sample: string;
  className: string;
}

export const FONT_STYLES: Record<FontStyleId, FontStyleConfig> = {
  modern: {
    id: "modern",
    name: "Modern Clean",
    sample: "Crisp & sleek",
    className: "font-style-modern",
  },
  serif: {
    id: "serif",
    name: "Cozy Book",
    sample: "Classic storybook",
    className: "font-style-serif",
  },
  playful: {
    id: "playful",
    name: "Playful Round",
    sample: "Fun & bouncy",
    className: "font-style-playful",
  },
  mono: {
    id: "mono",
    name: "Retro Mono",
    sample: "Gamer terminal",
    className: "font-style-mono",
  },
};

export function getFontStyle(id?: string | null): FontStyleConfig {
  if (id && id in FONT_STYLES) {
    return FONT_STYLES[id as FontStyleId];
  }
  return FONT_STYLES.modern;
}

export type BgPatternId = "clean" | "dots" | "grid" | "stars" | "halftone";

export interface BgPatternConfig {
  id: BgPatternId;
  name: string;
  emoji: string;
  darkClass: string;
  lightClass: string;
}

export const BG_PATTERNS: Record<BgPatternId, BgPatternConfig> = {
  clean: {
    id: "clean",
    name: "Clean Solid",
    emoji: "🧼",
    darkClass: "",
    lightClass: "",
  },
  dots: {
    id: "dots",
    name: "Dot Paper",
    emoji: "🔵",
    darkClass: "bg-pattern-dots-dark",
    lightClass: "bg-pattern-dots-light",
  },
  grid: {
    id: "grid",
    name: "Notebook Grid",
    emoji: "📐",
    darkClass: "bg-pattern-grid-dark",
    lightClass: "bg-pattern-grid-light",
  },
  stars: {
    id: "stars",
    name: "Starry Sky",
    emoji: "✨",
    darkClass: "bg-pattern-stars-dark",
    lightClass: "bg-pattern-stars-light",
  },
  halftone: {
    id: "halftone",
    name: "Manga Dots",
    emoji: "🗯️",
    darkClass: "bg-pattern-halftone-dark",
    lightClass: "bg-pattern-halftone-light",
  },
};

export function getBgPatternClass(id?: string | null, isDark = false): string {
  const pat = id && id in BG_PATTERNS ? BG_PATTERNS[id as BgPatternId] : BG_PATTERNS.clean;
  return isDark ? pat.darkClass : pat.lightClass;
}

export interface PostTemplate {
  id: "free" | "diary" | "photo-dump" | "review" | "top5";
  name: string;
  emoji: string;
  description: string;
  defaultTitle: string;
  initialHtml: string;
}

export const POST_TEMPLATES: PostTemplate[] = [
  {
    id: "free",
    name: "Blank Canvas",
    emoji: "✨",
    description: "Start fresh and write whatever is on your mind",
    defaultTitle: "",
    initialHtml: "<p></p>",
  },
  {
    id: "diary",
    name: "Daily Log",
    emoji: "🗓️",
    description: "Quick highlights, wins, and random thoughts from today",
    defaultTitle: "Today's Log",
    initialHtml:
      "<h3>🌟 Best part of today</h3><p></p><h3>😂 Funniest or weirdest moment</h3><p></p><h3>🎯 What I want to do next</h3><ul data-type=\"taskList\"><li data-type=\"taskItem\" data-checked=\"false\"><p>First goal...</p></li></ul>",
  },
  {
    id: "photo-dump",
    name: "Photo / Video Dump",
    emoji: "📸",
    description: "Drop in your favorite clips & pics with short captions",
    defaultTitle: "Recent Photo Dump",
    initialHtml:
      "<p>Here are a few moments from lately! (Use the Photo, Video, or Doodle buttons above to drop them in.)</p><blockquote><p>Caption or story behind your favorite shot...</p></blockquote>",
  },
  {
    id: "review",
    name: "Review Card",
    emoji: "⭐",
    description: "Rate a game, movie, book, show, or snack out of 5 stars",
    defaultTitle: "My Review: ",
    initialHtml:
      "<h3>🎬 What is it?</h3><p></p><h3>👍 What I loved</h3><ul><li><p></p></li></ul><h3>👎 What could be better</h3><ul><li><p></p></li></ul><h3>🏆 Final Verdict</h3><p></p>",
  },
  {
    id: "top5",
    name: "Top 5 Ranking",
    emoji: "🏅",
    description: "Rank your favorite things and explain why #1 wins",
    defaultTitle: "My Top 5 ",
    initialHtml:
      "<p>Here is my official ranking — feel free to debate me in the comments!</p><ol><li><p><strong>#1:</strong> </p></li><li><p><strong>#2:</strong> </p></li><li><p><strong>#3:</strong> </p></li><li><p><strong>#4:</strong> </p></li><li><p><strong>#5:</strong> </p></li></ol>",
  },
];

export const WRITING_PROMPTS: string[] = [
  "If you could invent a completely useless superpower, what would it be and how would you use it?",
  "Describe today as if it were the trailer for an epic movie.",
  "What is a skill or trick you learned recently that you could teach someone else in 3 steps?",
  "If our house suddenly turned into a video game level, what would the boss fight be?",
  "Review the last game you played, movie you watched, or book you read — no spoilers!",
  "Design your dream treehouse or secret base. What rooms and gadgets does it have?",
  "Write a Top 5 list of the best snacks, songs, or characters of all time.",
  "What is something you used to believe when you were younger that makes you laugh now?",
  "Draw a quick comic or creature on the Doodle Pad and write its backstory!",
  "If you could teleport anywhere in the world for just 2 hours, where would you go and why?",
];

export const REACTION_EMOJIS = ["❤️", "🔥", "😂", "👏", "🤩", "🎨"];

export const MOOD_OPTIONS = [
  "😄 Happy",
  "😎 Chill",
  "🎮 Gaming",
  "🎨 Creative",
  "🤔 Thinking",
  "😴 Tired",
  "🤯 Mind Blown",
  "🎉 Excited",
];
