export interface LaunchpadTool {
  id: string;
  label: string;
  url: string;
  icon: string;
}

export const DEFAULT_LAUNCHPAD_TOOLS: LaunchpadTool[] = [
  {
    id: "audiobookshelf",
    label: "Audiobookshelf",
    url: "http://192.168.4.20:13378",
    icon: "🎧",
  },
  {
    id: "mewtplay",
    label: "MewtPlay",
    url: "http://192.168.4.20:11480",
    icon: "🎬",
  },
  {
    id: "spotify",
    label: "Spotify",
    url: "https://open.spotify.com",
    icon: "🎵",
  },
  {
    id: "canva",
    label: "Canva",
    url: "https://www.canva.com",
    icon: "🎨",
  },
  {
    id: "monkeytype",
    label: "Monkeytype",
    url: "https://monkeytype.com",
    icon: "⌨️",
  },
];

export const KID_LAUNCHPAD_TOOLS: Record<string, LaunchpadTool[]> = {
  gaile: [
    {
      id: "koobits",
      label: "KooBits",
      url: "https://www.koobits.com/",
      icon: "🧮",
    },
  ],
};

export function getKidLaunchpadTools(username: string): LaunchpadTool[] {
  const key = username.trim().toLowerCase();
  return KID_LAUNCHPAD_TOOLS[key] || [];
}

export const SHORTCUT_EMOJIS = [
  "🌐",
  "🎧",
  "🎬",
  "🎵",
  "🎨",
  "⌨️",
  "📚",
  "🎮",
  "🧩",
  "✏️",
  "🔬",
  "🏀",
  "🎸",
  "💻",
  "🌟",
  "🚀",
  "📝",
  "🎬",
];

export function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;

  // If the user typed a bare domain like "scratch.mit.edu", prepend https://
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeLaunchpadTools(
  input: unknown,
  max = 12
): LaunchpadTool[] {
  if (!Array.isArray(input)) return [];
  const out: LaunchpadTool[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < input.length && out.length < max; i++) {
    const item = input[i];
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const label = String(rec.label || "").trim().slice(0, 32);
    const url = sanitizeHttpUrl(rec.url);
    const icon = String(rec.icon || "🌐").trim().slice(0, 8) || "🌐";
    let id = String(rec.id || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 32);
    if (!id) {
      id = `tool_${Date.now().toString(36)}_${i}`;
    }
    if (!label || !url || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, label, url, icon });
  }
  return out;
}

export function parseLaunchpadTools(
  json: string | undefined,
  fallbackToDefaults = true
): LaunchpadTool[] {
  if (!json) return fallbackToDefaults ? DEFAULT_LAUNCHPAD_TOOLS : [];
  try {
    const parsed = JSON.parse(json);
    const cleaned = sanitizeLaunchpadTools(parsed, 20);
    if (cleaned.length === 0 && fallbackToDefaults) {
      return DEFAULT_LAUNCHPAD_TOOLS;
    }
    return cleaned;
  } catch {
    return fallbackToDefaults ? DEFAULT_LAUNCHPAD_TOOLS : [];
  }
}

export function parseSpotifyEmbedUrl(
  raw: string | null | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support spotify:playlist:ID / spotify:track:ID / etc.
  const uriMatch =
    /^spotify:(track|album|playlist|artist|episode|show):([a-zA-Z0-9]+)$/i.exec(
      trimmed
    );
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase();
    const id = uriMatch[2];
    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname !== "open.spotify.com" &&
      parsed.hostname !== "play.spotify.com"
    ) {
      return null;
    }
    // Strip optional /embed and /intl-xx prefixes
    const parts = parsed.pathname
      .split("/")
      .filter(Boolean)
      .filter((p) => p !== "embed" && !/^intl-[a-z-]+$/i.test(p));
    if (parts.length < 2) return null;
    const type = parts[0].toLowerCase();
    const id = parts[1];
    if (
      !["track", "album", "playlist", "artist", "episode", "show"].includes(type)
    ) {
      return null;
    }
    if (!/^[a-zA-Z0-9]+$/.test(id)) return null;
    return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator`;
  } catch {
    return null;
  }
}

export function getAbsBaseUrl(settings: Record<string, string>): string | null {
  const explicit = sanitizeHttpUrl(settings.abs_base_url);
  if (explicit) return explicit.replace(/\/+$/, "");

  const tools = parseLaunchpadTools(settings.launchpad_tools_json);
  const absTool = tools.find(
    (t) =>
      t.id === "audiobookshelf" ||
      t.label.toLowerCase().includes("audiobookshelf")
  );
  if (absTool) {
    return absTool.url.replace(/\/+$/, "");
  }
  return null;
}
