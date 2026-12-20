import fs from "node:fs";
import path from "node:path";

export interface PrintableActivity {
  slug: string;
  username: string;
  title: string;
  launchpadLabel: string;
  subtitle: string;
  emoji: string;
  badge: string;
  description: string;
  filePath: string; // relative to activities/
  hasParentAnswerKey: boolean;
  createdAt: string;
  // Set when a newer packet replaces this one: hidden from the kid, listed in
  // the parent homepage's Past Activities history.
  archivedAt?: string;
}

export const PRINTABLE_ACTIVITIES: PrintableActivity[] = [
  {
    slug: "how-to-train-your-ender-dragon",
    username: "nash",
    title: "How to Train Your Ender Dragon",
    launchpadLabel: "Math Mission",
    subtitle: "Minecraft × How to Train Your Dragon",
    emoji: "🐉",
    badge: "Printable Math Mission · 4 Stages",
    description:
      "Toothless found a baby Ender Dragon in the chicken coop! Feed it, teach it to fly, cure its hiccups and decode the runes to open the portal home.",
    filePath: "nash/how-to-train-your-ender-dragon.html",
    hasParentAnswerKey: true,
    createdAt: "2026-12-21",
  },
  {
    slug: "pokecraft-expedition",
    archivedAt: "2026-12-21",
    username: "nash",
    title: "Pokécraft Expedition!",
    launchpadLabel: "Math Mission",
    subtitle: "Minecraft × Pokémon Crossover",
    emoji: "⚡",
    badge: "Printable Math Mission · 4 Stages",
    description:
      "Team Rocket stole Professor Oak's Master Ball and locked it in a Nether Fortress guarded by Mewtwo! Beat all 4 math stages to collect the 4-digit Master Ball Code.",
    filePath: "nash/pokecraft-expedition.html",
    hasParentAnswerKey: true,
    createdAt: "2026-12-18",
  },
  {
    slug: "bikini-bottom-biome",
    username: "nash",
    title: "Bikini Bottom Biome!",
    launchpadLabel: "Math Mission",
    subtitle: "Minecraft × SpongeBob Crossover",
    emoji: "🍔",
    badge: "Printable Math Mission · 4 Stages",
    description:
      "Plankton stole the Krabby Patty Secret Formula and hid it in a Minecraft Ocean Monument! Beat all 4 math stages to collect the 4-digit Formula Code.",
    filePath: "nash/bikini-bottom-biome.html",
    hasParentAnswerKey: true,
    createdAt: "2026-12-16",
    archivedAt: "2026-12-18",
  },
  {
    slug: "trapped-in-a-roblox-server",
    username: "nash",
    title: "Trapped in a Roblox Server!",
    launchpadLabel: "Math Mission",
    subtitle: "Phineas & Ferb × Roblox Crossover",
    emoji: "🎮",
    badge: "Printable Math Mission · 4 Stages",
    description:
      "Dr. Doofenshmirtz zapped Phineas, Ferb, and Agent P into a glitched Roblox Christmas server! Beat all 4 math stages to collect the 4-digit Escape Code.",
    filePath: "nash/trapped-in-a-roblox-server.html",
    hasParentAnswerKey: true,
    createdAt: "2026-12-15",
    archivedAt: "2026-12-16",
  },
];

/** Current (non-archived) activities shown on a kid's page and Launchpad. */
export function getActivitiesForUser(username: string): PrintableActivity[] {
  const lower = username.trim().toLowerCase();
  return PRINTABLE_ACTIVITIES.filter(
    (a) => !a.archivedAt && a.username.toLowerCase() === lower
  );
}

/** Retired activities for every kid, newest archived first (parent history). */
export function getArchivedActivities(): PrintableActivity[] {
  return PRINTABLE_ACTIVITIES.filter((a) => a.archivedAt).sort((a, b) =>
    (b.archivedAt || "").localeCompare(a.archivedAt || "")
  );
}

/** All activities (active first by newest createdAt, then retired by newest archivedAt). */
export function getAllActivities(): PrintableActivity[] {
  return [...PRINTABLE_ACTIVITIES].sort((a, b) => {
    const aArchived = Boolean(a.archivedAt);
    const bArchived = Boolean(b.archivedAt);
    if (aArchived !== bArchived) return aArchived ? 1 : -1;
    if (aArchived && bArchived) {
      return (b.archivedAt || "").localeCompare(a.archivedAt || "");
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function getActivityBySlug(
  username: string,
  slug: string
): PrintableActivity | null {
  const lowerUser = username.trim().toLowerCase();
  const lowerSlug = slug.trim().toLowerCase();
  return (
    PRINTABLE_ACTIVITIES.find(
      (a) =>
        a.username.toLowerCase() === lowerUser &&
        a.slug.toLowerCase() === lowerSlug
    ) || null
  );
}

export function loadActivityHtml(
  activity: PrintableActivity,
  options: {
    includeAnswers: boolean;
    allowPrint: boolean;
    backUrl: string;
  }
): string | null {
  const activitiesRoot = path.resolve(process.cwd(), "activities");
  const fullPath = path.resolve(activitiesRoot, activity.filePath);
  if (!fullPath.startsWith(activitiesRoot + path.sep)) {
    return null;
  }
  if (!fs.existsSync(fullPath)) {
    return null;
  }

  let html = fs.readFileSync(fullPath, "utf8");

  if (!options.includeAnswers && activity.hasParentAnswerKey) {
    // Strip the Parent Answer Key section completely on the server
    html = html.replace(
      /(?:<!--[^>]*ANSWER KEY[^>]*-->\s*)?<section\s+class="page\s+answer-page"[\s\S]*?<\/section>/gi,
      ""
    );
    // Strip the answer-key checkbox toggle from the screen toolbar
    html = html.replace(
      /<label>\s*<input[^>]*id="toggleAnswers"[^>]*>[\s\S]*?<\/label>/gi,
      ""
    );
    // Strip the toggleAnswers script so there are no null-reference errors
    html = html.replace(
      /<script>\s*const toggle = document\.getElementById\(['"]toggleAnswers['"]\);[\s\S]*?<\/script>/gi,
      ""
    );
  }

  if (!options.allowPrint) {
    // Remove the Print Packet button and print wording for kids
    html = html.replace(
      /<button[^>]*class="btn-print"[^>]*>[\s\S]*?<\/button>/gi,
      ""
    );
    html = html.replace(/\s*—\s*Ready to Print\s*\([^)]*\)/gi, "");
    // Also disable browser Ctrl+P printing on kid view
    html = html.replace(
      /<\/style>/i,
      `\n    @media print {\n      body * { display: none !important; }\n      body::before {\n        content: "Ask Mom or Dad to print this activity!";\n        display: block;\n        padding: 24px;\n        font-size: 16px;\n        font-weight: 700;\n      }\n    }\n  </style>`
    );
  }

  // Inject a clean screen-only "Back to Space" link in the toolbar
  const safeBackUrl = options.backUrl.replace(/"/g, "&quot;");
  const backButton = `<a href="${safeBackUrl}" style="color:#e5e7eb;text-decoration:none;font-size:13px;font-weight:700;padding:7px 12px;border-radius:7px;background:rgba(255,255,255,0.12);">← Back to Space</a>`;
  html = html.replace(
    /(<div class="toolbar-controls">)/i,
    `$1\n      ${backButton}`
  );

  return html;
}
