export type ThemeId = "neon" | "cozy" | "arcade" | "scrapbook";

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
};

export function getTheme(id?: string | null): ThemeConfig {
  if (id && id in THEMES) {
    return THEMES[id as ThemeId];
  }
  return THEMES.cozy;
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

export type BgPatternId = "clean" | "dots" | "grid" | "stars";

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
