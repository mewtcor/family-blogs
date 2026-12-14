export interface WritingStats {
  totalWords: number;
  entryCount: number;
  reviewCount: number;
  top5Count: number;
  doodleCount: number;
  photoCount: number;
  videoCount: number;
}

export interface BadgeInfo {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  current: number;
  goal: number;
  unlocked: boolean;
}

export function computeBadges(stats: WritingStats): BadgeInfo[] {
  const mediaTotal = stats.photoCount + stats.videoCount + stats.doodleCount;
  const raw = [
    {
      id: "first",
      emoji: "🌱",
      title: "First Entry",
      desc: "Published your very first post",
      current: stats.entryCount,
      goal: 1,
    },
    {
      id: "storyteller",
      emoji: "📚",
      title: "Storyteller",
      desc: "Write 5 entries",
      current: stats.entryCount,
      goal: 5,
    },
    {
      id: "words500",
      emoji: "✍️",
      title: "500 Words Club",
      desc: "Write 500 total words across your space",
      current: stats.totalWords,
      goal: 500,
    },
    {
      id: "words2000",
      emoji: "🏆",
      title: "Author Mode",
      desc: "Reach 2,000 total words written",
      current: stats.totalWords,
      goal: 2000,
    },
    {
      id: "doodle",
      emoji: "🎨",
      title: "Doodle Artist",
      desc: "Create 2 drawings on the Doodle Studio",
      current: stats.doodleCount,
      goal: 2,
    },
    {
      id: "critic",
      emoji: "⭐",
      title: "Star Critic",
      desc: "Write 3 Review Cards",
      current: stats.reviewCount,
      goal: 3,
    },
    {
      id: "top5",
      emoji: "🏅",
      title: "Ranking Master",
      desc: "Create a Top 5 Ranking list",
      current: stats.top5Count,
      goal: 1,
    },
    {
      id: "media",
      emoji: "📸",
      title: "Memory Collector",
      desc: "Upload 5 photos, videos, or doodles",
      current: mediaTotal,
      goal: 5,
    },
  ];
  return raw.map((b) => ({ ...b, unlocked: b.current >= b.goal }));
}

export const ALL_BADGE_IDS = [
  "first",
  "storyteller",
  "words500",
  "words2000",
  "doodle",
  "critic",
  "top5",
  "media",
] as const;

export type TitleStyleId = "clean" | "gradient" | "neon" | "comic" | "pixel";

export const TITLE_STYLES: Record<
  TitleStyleId,
  { id: TitleStyleId; name: string; emoji: string; className: string }
> = {
  clean: {
    id: "clean",
    name: "Classic Crisp",
    emoji: "✨",
    className: "",
  },
  gradient: {
    id: "gradient",
    name: "Sunset Gradient",
    emoji: "🌅",
    className: "title-style-gradient",
  },
  neon: {
    id: "neon",
    name: "Neon Glow",
    emoji: "⚡",
    className: "title-style-neon",
  },
  comic: {
    id: "comic",
    name: "Comic Pop",
    emoji: "💥",
    className: "title-style-comic",
  },
  pixel: {
    id: "pixel",
    name: "Pixel Shadow",
    emoji: "🕹️",
    className: "title-style-pixel",
  },
};

export type SidebarWidgetId =
  | "companion"
  | "launchpad"
  | "countdowns"
  | "pinboard"
  | "parent_notes"
  | "currently"
  | "favorites"
  | "bucket_list";

export const DEFAULT_WIDGET_ORDER: SidebarWidgetId[] = [
  "companion",
  "launchpad",
  "countdowns",
  "pinboard",
  "parent_notes",
  "currently",
  "favorites",
  "bucket_list",
];

export const WIDGET_META: Record<
  SidebarWidgetId,
  { id: SidebarWidgetId; name: string; emoji: string; desc: string }
> = {
  companion: {
    id: "companion",
    name: "Space Companion",
    emoji: "🐾",
    desc: "Virtual pet with food, bath & grooming care",
  },
  launchpad: {
    id: "launchpad",
    name: "Launchpad & Soundtrack",
    emoji: "🚀",
    desc: "Search bar, family tools, audiobooks & Spotify",
  },
  countdowns: {
    id: "countdowns",
    name: "Countdowns",
    emoji: "⏳",
    desc: "Count down to birthdays, holidays & big days",
  },
  pinboard: {
    id: "pinboard",
    name: "Mini Pinboard",
    emoji: "📌",
    desc: "Quick sticky notes, photos & doodles",
  },
  parent_notes: {
    id: "parent_notes",
    name: "Notes to Mom & Dad",
    emoji: "💌",
    desc: "Quick reminders & replies with parents",
  },
  currently: {
    id: "currently",
    name: "Currently...",
    emoji: "✨",
    desc: "What you are playing, reading & watching",
  },
  favorites: {
    id: "favorites",
    name: "All-Time Favorites",
    emoji: "⭐",
    desc: "Your top picks & favorites",
  },
  bucket_list: {
    id: "bucket_list",
    name: "Goals & Bucket List",
    emoji: "🎯",
    desc: "Fun goals & checklists",
  },
};

export interface WidgetLayoutConfig {
  sidebarPosition: "right" | "left";
  order: SidebarWidgetId[];
  hidden: SidebarWidgetId[];
}

export function sanitizeWidgetLayout(input: unknown): WidgetLayoutConfig {
  const validSet = new Set<string>(DEFAULT_WIDGET_ORDER);
  const obj =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const sidebarPosition: "right" | "left" =
    obj.sidebarPosition === "left" ? "left" : "right";

  const seen = new Set<SidebarWidgetId>();
  const order: SidebarWidgetId[] = [];
  if (Array.isArray(obj.order)) {
    for (const raw of obj.order) {
      const id = String(raw) as SidebarWidgetId;
      if (validSet.has(id) && !seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    }
  }
  for (const id of DEFAULT_WIDGET_ORDER) {
    if (!seen.has(id)) order.push(id);
  }

  const hiddenSet = new Set<SidebarWidgetId>();
  if (Array.isArray(obj.hidden)) {
    for (const raw of obj.hidden) {
      const id = String(raw) as SidebarWidgetId;
      if (validSet.has(id)) hiddenSet.add(id);
    }
  }

  return {
    sidebarPosition,
    order,
    hidden: Array.from(hiddenSet),
  };
}

export interface WidgetLabelsConfig {
  entriesHeading: string;
  currently: {
    mood: string;
    playing: string;
    reading: string;
    watching: string;
  };
  favorites: {
    game: string;
    movie: string;
    song: string;
    food: string;
  };
}

export const DEFAULT_WIDGET_LABELS: WidgetLabelsConfig = {
  entriesHeading: "",
  currently: {
    mood: "Mood",
    playing: "Playing",
    reading: "Reading",
    watching: "Watching",
  },
  favorites: {
    game: "Game",
    movie: "Movie / Show",
    song: "Song / Artist",
    food: "Food",
  },
};

export function sanitizeWidgetLabels(input: unknown): WidgetLabelsConfig {
  const obj =
    input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const cur =
    obj.currently && typeof obj.currently === "object"
      ? (obj.currently as Record<string, unknown>)
      : {};
  const fav =
    obj.favorites && typeof obj.favorites === "object"
      ? (obj.favorites as Record<string, unknown>)
      : {};

  const clean = (val: unknown, fallback: string, max = 28) => {
    const s = typeof val === "string" ? val.trim().slice(0, max) : "";
    return s || fallback;
  };

  return {
    entriesHeading:
      typeof obj.entriesHeading === "string"
        ? obj.entriesHeading.trim().slice(0, 40)
        : "",
    currently: {
      mood: clean(cur.mood, DEFAULT_WIDGET_LABELS.currently.mood),
      playing: clean(cur.playing, DEFAULT_WIDGET_LABELS.currently.playing),
      reading: clean(cur.reading, DEFAULT_WIDGET_LABELS.currently.reading),
      watching: clean(cur.watching, DEFAULT_WIDGET_LABELS.currently.watching),
    },
    favorites: {
      game: clean(fav.game, DEFAULT_WIDGET_LABELS.favorites.game),
      movie: clean(fav.movie, DEFAULT_WIDGET_LABELS.favorites.movie),
      song: clean(fav.song, DEFAULT_WIDGET_LABELS.favorites.song),
      food: clean(fav.food, DEFAULT_WIDGET_LABELS.favorites.food),
    },
  };
}

export interface CountdownItem {
  id: string;
  title: string;
  emoji: string;
  targetDate: string; // YYYY-MM-DD
  color: "indigo" | "pink" | "amber" | "emerald" | "sky";
}

export function sanitizeCountdowns(input: unknown): CountdownItem[] {
  if (!Array.isArray(input)) return [];
  const colors = new Set(["indigo", "pink", "amber", "emerald", "sky"]);
  const out: CountdownItem[] = [];
  for (let i = 0; i < input.length && out.length < 8; i++) {
    const raw = input[i];
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const title = String(item.title || "").trim().slice(0, 48);
    const targetDate = String(item.targetDate || "").trim();
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) continue;
    const emoji = String(item.emoji || "🎉").trim().slice(0, 8) || "🎉";
    const color = colors.has(String(item.color))
      ? (String(item.color) as CountdownItem["color"])
      : "indigo";
    out.push({
      id: String(item.id || `cd_${i}_${Date.now()}`).slice(0, 40),
      title,
      emoji,
      targetDate,
      color,
    });
  }
  return out;
}

export type PinColorId = "amber" | "pink" | "sky" | "mint" | "lavender";

export interface PinboardItem {
  id: string;
  kind: "note" | "image";
  text: string;
  imageUrl: string | null;
  color: PinColorId;
  pinnedAt: string;
}

export function sanitizePinboard(input: unknown): PinboardItem[] {
  if (!Array.isArray(input)) return [];
  const colors = new Set<string>(["amber", "pink", "sky", "mint", "lavender"]);
  const out: PinboardItem[] = [];
  for (let i = 0; i < input.length && out.length < 8; i++) {
    const raw = input[i];
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const kind = item.kind === "image" ? "image" : "note";
    const text = String(item.text || "").trim().slice(0, 140);
    const imageUrl =
      typeof item.imageUrl === "string" && item.imageUrl.startsWith("/api/media/")
        ? item.imageUrl
        : null;
    if (kind === "note" && !text) continue;
    if (kind === "image" && !imageUrl) continue;
    const color = colors.has(String(item.color))
      ? (String(item.color) as PinColorId)
      : "amber";
    out.push({
      id: String(item.id || `pin_${i}_${Date.now()}`).slice(0, 40),
      kind,
      text,
      imageUrl,
      color,
      pinnedAt:
        typeof item.pinnedAt === "string" && item.pinnedAt
          ? item.pinnedAt
          : new Date().toISOString(),
    });
  }
  return out;
}

export interface VibePreset {
  id: string;
  name: string;
  emoji: string;
  theme: string;
  accent_color: string;
  card_style: string;
  font_style: string;
  bg_pattern: string;
  bg_image: string | null;
  bg_image_fit: string;
  bg_dim: number;
  bg_blur: number;
  ambient_effect: string;
  title_style: TitleStyleId;
}

export function sanitizeVibePresets(input: unknown): VibePreset[] {
  if (!Array.isArray(input)) return [];
  const out: VibePreset[] = [];
  for (let i = 0; i < input.length && out.length < 6; i++) {
    const raw = input[i];
    if (!raw || typeof raw !== "object") continue;
    const p = raw as Record<string, unknown>;
    const name = String(p.name || "").trim().slice(0, 32);
    if (!name) continue;
    const titleStyleRaw = String(p.title_style || "clean");
    const title_style: TitleStyleId =
      titleStyleRaw in TITLE_STYLES ? (titleStyleRaw as TitleStyleId) : "clean";
    out.push({
      id: String(p.id || `vibe_${i}_${Date.now()}`).slice(0, 40),
      name,
      emoji: String(p.emoji || "✨").trim().slice(0, 8) || "✨",
      theme: String(p.theme || "cozy").slice(0, 24),
      accent_color: String(p.accent_color || "default").slice(0, 24),
      card_style: String(p.card_style || "rounded").slice(0, 24),
      font_style: String(p.font_style || "modern").slice(0, 24),
      bg_pattern: String(p.bg_pattern || "clean").slice(0, 24),
      bg_image:
        typeof p.bg_image === "string" && p.bg_image.startsWith("/api/media/")
          ? p.bg_image
          : null,
      bg_image_fit: String(p.bg_image_fit || "cover").slice(0, 16),
      bg_dim: Math.max(0, Math.min(80, Math.round(Number(p.bg_dim) || 0))),
      bg_blur: Math.max(0, Math.min(16, Math.round(Number(p.bg_blur) || 0))),
      ambient_effect: String(p.ambient_effect || "none").slice(0, 24),
      title_style,
    });
  }
  return out;
}

/* ================= Space Companion (Pet) System ================= */

export type PetSpeciesId =
  | "cat"
  | "dragon"
  | "shiba"
  | "frog"
  | "slime"
  | "bunny";

export type PetAccessoryId =
  | "none"
  | "crown"
  | "bow"
  | "shades"
  | "wizard"
  | "headphones"
  | "halo";

export const PET_SPECIES: Record<
  PetSpeciesId,
  {
    id: PetSpeciesId;
    name: string;
    emoji: string;
    favoriteFood: string;
    bgGlow: string;
    sound: string;
  }
> = {
  cat: {
    id: "cat",
    name: "Space Cat",
    emoji: "🐱",
    favoriteFood: "Star Treat",
    bgGlow: "from-indigo-500/20 via-purple-500/15 to-pink-500/20",
    sound: "Purrr~",
  },
  dragon: {
    id: "dragon",
    name: "Mini Dragon",
    emoji: "🐉",
    favoriteFood: "Warm Ramen",
    bgGlow: "from-emerald-500/20 via-teal-500/15 to-amber-500/20",
    sound: "Rawr!",
  },
  shiba: {
    id: "shiba",
    name: "Cozy Shiba",
    emoji: "🐕",
    favoriteFood: "Crunchy Apple",
    bgGlow: "from-amber-500/20 via-orange-500/15 to-yellow-500/20",
    sound: "Woof!",
  },
  frog: {
    id: "frog",
    name: "Sprout Frog",
    emoji: "🐸",
    favoriteFood: "Berry Cake",
    bgGlow: "from-lime-500/20 via-emerald-500/15 to-cyan-500/20",
    sound: "Ribbit!",
  },
  slime: {
    id: "slime",
    name: "Star Slime",
    emoji: "🫧",
    favoriteFood: "Berry Cake",
    bgGlow: "from-sky-500/20 via-cyan-500/15 to-indigo-500/20",
    sound: "Bloop!",
  },
  bunny: {
    id: "bunny",
    name: "Cloud Bunny",
    emoji: "🐰",
    favoriteFood: "Crunchy Apple",
    bgGlow: "from-pink-500/20 via-rose-500/15 to-fuchsia-500/20",
    sound: "Hop hop!",
  },
};

export const PET_ACCESSORIES: Record<
  PetAccessoryId,
  { id: PetAccessoryId; name: string; emoji: string }
> = {
  none: { id: "none", name: "None", emoji: "—" },
  crown: { id: "crown", name: "Crown", emoji: "👑" },
  bow: { id: "bow", name: "Ribbon", emoji: "🎀" },
  shades: { id: "shades", name: "Cool Shades", emoji: "🕶️" },
  wizard: { id: "wizard", name: "Wizard Hat", emoji: "🎩" },
  headphones: { id: "headphones", name: "Headphones", emoji: "🎧" },
  halo: { id: "halo", name: "Star Halo", emoji: "✨" },
};

export interface PetState {
  enabled: boolean;
  species: PetSpeciesId;
  name: string;
  accessory: PetAccessoryId;
  hunger: number; // 0..100 (100 = full)
  hygiene: number; // 0..100 (100 = sparkling clean)
  grooming: number; // 0..100 (100 = silky & styled)
  happiness: number; // 0..100
  xp: number;
  lastUpdatedAt: string;
}

export function defaultPetState(): PetState {
  return {
    enabled: true,
    species: "cat",
    name: "Mochi",
    accessory: "none",
    hunger: 85,
    hygiene: 85,
    grooming: 85,
    happiness: 90,
    xp: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function sanitizePetState(input: unknown): PetState {
  const base = defaultPetState();
  if (!input || typeof input !== "object") return base;
  const p = input as Record<string, unknown>;
  const species: PetSpeciesId =
    typeof p.species === "string" && p.species in PET_SPECIES
      ? (p.species as PetSpeciesId)
      : base.species;
  const accessory: PetAccessoryId =
    typeof p.accessory === "string" && p.accessory in PET_ACCESSORIES
      ? (p.accessory as PetAccessoryId)
      : base.accessory;
  const clampStat = (v: unknown, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  };
  const name =
    typeof p.name === "string" && p.name.trim()
      ? p.name.trim().slice(0, 24)
      : base.name;
  const xp = Number.isFinite(Number(p.xp))
    ? Math.max(0, Math.min(99999, Math.round(Number(p.xp))))
    : 0;
  const lastUpdatedAt =
    typeof p.lastUpdatedAt === "string" && !Number.isNaN(Date.parse(p.lastUpdatedAt))
      ? p.lastUpdatedAt
      : base.lastUpdatedAt;

  return {
    enabled: p.enabled === undefined ? true : Boolean(p.enabled),
    species,
    name,
    accessory,
    hunger: clampStat(p.hunger, base.hunger),
    hygiene: clampStat(p.hygiene, base.hygiene),
    grooming: clampStat(p.grooming, base.grooming),
    happiness: clampStat(p.happiness, base.happiness),
    xp,
    lastUpdatedAt,
  };
}

/**
 * Applies gentle time-based decay to pet stats without ever killing or punishing the pet.
 * Stats floor at 15 so returning after a break feels welcoming, not stressful.
 */
export function computeLivePetStats(pet: PetState, nowMs = Date.now()): PetState {
  const prevMs = Date.parse(pet.lastUpdatedAt);
  if (Number.isNaN(prevMs) || nowMs <= prevMs) return pet;
  const hours = Math.min(72, (nowMs - prevMs) / (1000 * 60 * 60));
  if (hours < 0.05) return pet;

  const hunger = Math.max(15, Math.round(pet.hunger - hours * 2.2));
  const hygiene = Math.max(15, Math.round(pet.hygiene - hours * 1.6));
  const grooming = Math.max(15, Math.round(pet.grooming - hours * 1.4));
  const careAvg = (hunger + hygiene + grooming) / 3;
  // Happiness drifts gently toward the care average
  const driftFactor = Math.min(1, hours / 18);
  const happiness = Math.max(
    20,
    Math.min(100, Math.round(pet.happiness + (careAvg - pet.happiness) * driftFactor))
  );

  return {
    ...pet,
    hunger,
    hygiene,
    grooming,
    happiness,
  };
}

export function getPetLevel(xp: number): {
  level: number;
  title: string;
  progressPct: number;
} {
  const level = Math.floor(xp / 50) + 1;
  const progressPct = Math.round(((xp % 50) / 50) * 100);
  const titles = [
    "Hatchling",
    "Curious Pal",
    "Cozy Buddy",
    "Desk Bestie",
    "Star Companion",
    "Space Legend",
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return { level, title, progressPct };
}
