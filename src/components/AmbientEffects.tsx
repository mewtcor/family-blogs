"use client";

import React from "react";
import type { AmbientEffectId } from "@/lib/themes";

interface ParticleSpec {
  left: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
  spin: number;
  opacity: number;
  glyph: string;
}

const EFFECT_GLYPHS: Record<Exclude<AmbientEffectId, "none">, string[]> = {
  sparkles: ["✨", "✦", "✧", "⋆"],
  stars: ["⭐", "🌟", "✦", "★"],
  petals: ["🌸", "✿", "❀", "🌸"],
  snow: ["❄️", "❅", "❆", "•"],
  anime: ["⚡", "✦", "★", "💢", "✨"],
};

// Deterministic pseudo-random particle layout so SSR and client match cleanly
function buildParticles(effect: Exclude<AmbientEffectId, "none">): ParticleSpec[] {
  const glyphs = EFFECT_GLYPHS[effect];
  const count = 18;
  const out: ParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    const seed = (i * 37 + 13) % 97;
    const seed2 = (i * 53 + 7) % 89;
    out.push({
      left: ((i * 100) / count + (seed % 7)) % 98,
      delay: -((seed * 0.65) % 14),
      duration: effect === "anime" ? 6 + (seed2 % 6) : 10 + (seed2 % 9),
      size: effect === "snow" ? 12 + (seed % 10) : 13 + (seed % 11),
      drift: (seed % 2 === 0 ? 1 : -1) * (18 + (seed2 % 42)),
      spin: (seed2 % 2 === 0 ? 1 : -1) * (140 + (seed % 220)),
      opacity: 0.45 + ((seed % 4) * 0.1),
      glyph: glyphs[i % glyphs.length],
    });
  }
  return out;
}

export default function AmbientEffects({
  effect,
  isDark,
}: {
  effect?: string | null;
  isDark: boolean;
}) {
  if (!effect || effect === "none" || !(effect in EFFECT_GLYPHS)) {
    return null;
  }

  const typedEffect = effect as Exclude<AmbientEffectId, "none">;
  const particles = buildParticles(typedEffect);
  const isRising = typedEffect === "sparkles" || typedEffect === "anime";

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[1] overflow-hidden pointer-events-none select-none print:hidden"
    >
      {particles.map((p, idx) => (
        <span
          key={`${typedEffect}-${idx}`}
          className={`absolute top-0 ${
            isRising ? "ambient-particle-rise" : "ambient-particle-fall"
          }`}
          style={
            {
              left: `${p.left}%`,
              fontSize: `${p.size}px`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              color:
                typedEffect === "snow"
                  ? isDark
                    ? "#e2e8f0"
                    : "#60a5fa"
                  : typedEffect === "anime"
                    ? "#fbbf24"
                    : undefined,
              textShadow: isDark
                ? "0 0 8px rgba(255,255,255,0.28)"
                : "0 1px 4px rgba(15,23,42,0.12)",
              "--ambient-drift": `${p.drift}px`,
              "--ambient-spin": `${p.spin}deg`,
              "--ambient-opacity": String(p.opacity),
            } as React.CSSProperties
          }
        >
          {p.glyph}
        </span>
      ))}
    </div>
  );
}
