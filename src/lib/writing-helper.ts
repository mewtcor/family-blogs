export interface WritingTip {
  type: "praise" | "tip";
  message: string;
}

export interface WritingReport {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  uniqueRatio: number;
  tips: WritingTip[];
}

const FILLER_SWAPS: Record<string, string> = {
  really: "try stronger words like 'awesome', 'huge', 'freezing', or 'hilarious'",
  very: "try swapping 'very + word' for one vivid word (e.g. 'very big' → 'massive')",
  stuff: "name the exact things to make your picture clearer",
  things: "be specific about what those things actually were",
  nice: "try 'cozy', 'kind', 'awesome', or 'memorable'",
  good: "try 'epic', 'delicious', 'clever', or 'impressive'",
  like: "trim extra 'like's to make your sentences punchier",
  basically: "you can usually cut 'basically' to sound more confident",
  literally: "save 'literally' for moments that actually happened",
};

export function analyzeWriting(html: string): WritingReport {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      avgWordsPerSentence: 0,
      uniqueRatio: 0,
      tips: [
        {
          type: "tip",
          message:
            "Write a few sentences first, then click Writing Helper for friendly tips!",
        },
      ],
    };
  }

  const words = text.match(/[a-zA-Z0-9']+/g) || [];
  const lowerWords = words.map((w) => w.toLowerCase());
  const wordCount = words.length;
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const sentenceCount = Math.max(1, sentences.length);
  const avgWordsPerSentence = Math.round(wordCount / sentenceCount);
  const uniqueWords = new Set(lowerWords).size;
  const uniqueRatio = wordCount > 0 ? Math.round((uniqueWords / wordCount) * 100) : 0;

  const tips: WritingTip[] = [];

  // 1. Encouraging praise
  if (wordCount >= 120) {
    tips.push({
      type: "praise",
      message: `Awesome detail! You've written ${wordCount} words — that's a proper story!`,
    });
  } else if (wordCount >= 40) {
    tips.push({
      type: "praise",
      message: `Nice start (${wordCount} words)! Adding one sensory detail (what it looked, sounded, or felt like) can make it pop even more.`,
    });
  } else {
    tips.push({
      type: "tip",
      message: `Short and sweet (${wordCount} words). Try adding a 'why' or 'what happened next' to stretch your story!`,
    });
  }

  if (wordCount >= 40 && uniqueRatio >= 62) {
    tips.push({
      type: "praise",
      message: `Great word variety (${uniqueRatio}% unique words) — your writing feels fresh and expressive!`,
    });
  }

  // 2. Check overused filler words
  const counts: Record<string, number> = {};
  for (const w of lowerWords) {
    if (w in FILLER_SWAPS) {
      counts[w] = (counts[w] || 0) + 1;
    }
  }
  const topFillers = Object.entries(counts)
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);

  for (const [word, count] of topFillers) {
    tips.push({
      type: "tip",
      message: `You used "${word}" ${count} times — ${FILLER_SWAPS[word]}.`,
    });
  }

  // 3. Check long run-on sentences
  const longSentence = sentences.find((s) => (s.match(/[a-zA-Z0-9']+/g) || []).length >= 30);
  if (longSentence) {
    const preview = longSentence.slice(0, 58).trim();
    tips.push({
      type: "tip",
      message: `One sentence is pretty long ("${preview}…"). Try splitting it into two shorter sentences so it's easier to read!`,
    });
  }

  // 4. Check repeated sentence starters
  const starters: Record<string, number> = {};
  for (const s of sentences) {
    const first = (s.match(/^[a-zA-Z]+/) || [""])[0].toLowerCase();
    if (first) starters[first] = (starters[first] || 0) + 1;
  }
  const repeatedStarter = Object.entries(starters).find(
    ([, c]) => c >= 4 && c / sentenceCount >= 0.5
  );
  if (repeatedStarter) {
    tips.push({
      type: "tip",
      message: `${repeatedStarter[1]} sentences start with "${repeatedStarter[0]}" — try mixing up a couple of openings (like "Suddenly,", "After that,", or "The best part was…").`,
    });
  }

  if (tips.filter((t) => t.type === "tip").length === 0 && wordCount >= 40) {
    tips.push({
      type: "praise",
      message:
        "Super clean writing! No run-on sentences or overused filler words spotted.",
    });
  }

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence,
    uniqueRatio,
    tips,
  };
}
