"use client";

import React, { useMemo, useState } from "react";
import { Heart, Settings2, Sparkles, Utensils, Droplets, Scissors } from "lucide-react";
import type { ThemeConfig } from "@/lib/themes";
import {
  computeLivePetStats,
  getPetLevel,
  PET_ACCESSORIES,
  PET_SPECIES,
  type PetAccessoryId,
  type PetSpeciesId,
  type PetState,
} from "@/lib/space-widgets";

type CareTab = "food" | "hygiene" | "grooming";

interface CareAction {
  id: string;
  label: string;
  emoji: string;
  hunger?: number;
  hygiene?: number;
  grooming?: number;
  happiness: number;
  xp: number;
  fx: string;
  reply: string;
}

const FOOD_ACTIONS: CareAction[] = [
  {
    id: "apple",
    label: "Crunchy Apple",
    emoji: "🍎",
    hunger: 18,
    happiness: 5,
    xp: 5,
    fx: "🍎",
    reply: "Cronch! Fresh and sweet!",
  },
  {
    id: "ramen",
    label: "Warm Ramen",
    emoji: "🍜",
    hunger: 32,
    happiness: 9,
    xp: 8,
    fx: "🍜",
    reply: "Slurp~ So warm and cozy!",
  },
  {
    id: "cake",
    label: "Berry Cake",
    emoji: "🍓",
    hunger: 22,
    happiness: 15,
    xp: 8,
    fx: "🍰",
    reply: "Yum! Best treat ever!",
  },
  {
    id: "star",
    label: "Star Treat",
    emoji: "⭐",
    hunger: 28,
    happiness: 12,
    xp: 10,
    fx: "⭐",
    reply: "Sparkly crunch! Full of energy!",
  },
];

const HYGIENE_ACTIONS: CareAction[] = [
  {
    id: "rinse",
    label: "Quick Rinse",
    emoji: "🚿",
    hygiene: 22,
    happiness: 4,
    xp: 5,
    fx: "💧",
    reply: "Splash splash! Feeling fresh!",
  },
  {
    id: "bubble",
    label: "Bubble Bath",
    emoji: "🫧",
    hygiene: 36,
    happiness: 9,
    xp: 8,
    fx: "🫧",
    reply: "Pop pop! Bubbles everywhere!",
  },
  {
    id: "scrub",
    label: "Sparkle Scrub",
    emoji: "🧼",
    hygiene: 48,
    happiness: 11,
    xp: 10,
    fx: "✨",
    reply: "Squeaky clean and gleaming!",
  },
];

const GROOMING_ACTIONS: CareAction[] = [
  {
    id: "brush",
    label: "Soft Brush",
    emoji: "🪮",
    grooming: 30,
    happiness: 10,
    xp: 8,
    fx: "🪮",
    reply: "Ahhh~ So soft and smooth!",
  },
  {
    id: "fluff",
    label: "Fluff & Shine",
    emoji: "✨",
    grooming: 42,
    happiness: 12,
    xp: 10,
    fx: "🌟",
    reply: "Extra fluffy and ready to shine!",
  },
  {
    id: "style",
    label: "Style & Trim",
    emoji: "🎀",
    grooming: 28,
    happiness: 15,
    xp: 9,
    fx: "🎀",
    reply: "Looking super stylish today!",
  },
];

function meterColor(val: number): string {
  if (val >= 70) return "bg-emerald-500";
  if (val >= 40) return "bg-amber-400";
  return "bg-rose-500";
}

export default function SpaceCompanionWidget({
  initialPet,
  isOwner,
  theme,
}: {
  initialPet: PetState;
  isOwner: boolean;
  theme: ThemeConfig;
}) {
  const [pet, setPet] = useState<PetState>(() => computeLivePetStats(initialPet));
  const [activeTab, setActiveTab] = useState<CareTab>("food");
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(initialPet.name);
  const [speech, setSpeech] = useState<string | null>(null);
  const [fxBurst, setFxBurst] = useState<{ id: number; emoji: string } | null>(null);
  const [bouncing, setBouncing] = useState(false);

  const species = PET_SPECIES[pet.species] || PET_SPECIES.cat;
  const accessory = PET_ACCESSORIES[pet.accessory] || PET_ACCESSORIES.none;
  const levelInfo = useMemo(() => getPetLevel(pet.xp), [pet.xp]);

  if (!pet.enabled) return null;

  async function savePet(next: PetState) {
    setPet(next);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pet: next }),
    });
  }

  function triggerFeedback(fxEmoji: string, message: string) {
    setSpeech(message);
    setFxBurst({ id: Date.now(), emoji: fxEmoji });
    setBouncing(true);
    setTimeout(() => setBouncing(false), 1300);
    setTimeout(() => {
      setSpeech((cur) => (cur === message ? null : cur));
    }, 3200);
  }

  function performCare(action: CareAction) {
    if (!isOwner) return;
    const live = computeLivePetStats(pet);
    const isFav = action.label === species.favoriteFood;
    const bonusHappy = isFav ? 6 : 0;
    const bonusXp = isFav ? 4 : 0;

    const next: PetState = {
      ...live,
      hunger: Math.min(100, live.hunger + (action.hunger || 0)),
      hygiene: Math.min(100, live.hygiene + (action.hygiene || 0)),
      grooming: Math.min(100, live.grooming + (action.grooming || 0)),
      happiness: Math.min(100, live.happiness + action.happiness + bonusHappy),
      xp: live.xp + action.xp + bonusXp,
      lastUpdatedAt: new Date().toISOString(),
    };

    const msg = isFav
      ? `💖 Favorite! ${action.reply} (+Bonus!)`
      : action.reply;
    triggerFeedback(action.fx, msg);
    void savePet(next);
  }

  function handlePat() {
    if (!isOwner) return;
    const live = computeLivePetStats(pet);
    const next: PetState = {
      ...live,
      happiness: Math.min(100, live.happiness + 10),
      xp: live.xp + 3,
      lastUpdatedAt: new Date().toISOString(),
    };
    triggerFeedback("💖", `${species.sound} ${pet.name} loves the pats!`);
    void savePet(next);
  }

  function handleSaveCustomization(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 24) || pet.name;
    const next: PetState = {
      ...pet,
      name: cleaned,
      lastUpdatedAt: new Date().toISOString(),
    };
    setEditing(false);
    triggerFeedback("✨", `Hi! I'm ${cleaned}!`);
    void savePet(next);
  }

  function pickSpecies(sp: PetSpeciesId) {
    const next: PetState = {
      ...pet,
      species: sp,
      lastUpdatedAt: new Date().toISOString(),
    };
    void savePet(next);
  }

  function pickAccessory(acc: PetAccessoryId) {
    const next: PetState = {
      ...pet,
      accessory: acc,
      lastUpdatedAt: new Date().toISOString(),
    };
    void savePet(next);
  }

  const needsHint =
    pet.hunger < 45
      ? "🍽️ Hungry!"
      : pet.hygiene < 45
        ? "🫧 Needs a bath!"
        : pet.grooming < 45
          ? "🪮 Needs brushing!"
          : pet.hunger >= 80 && pet.hygiene >= 80 && pet.grooming >= 80
            ? "✨ Feeling awesome!"
            : "😊 Doing great!";

  const actions =
    activeTab === "food"
      ? FOOD_ACTIONS
      : activeTab === "hygiene"
        ? HYGIENE_ACTIONS
        : GROOMING_ACTIONS;

  return (
    <div className={`rounded-2xl border p-4 space-y-3 ${theme.cardBg} ${theme.cardBorder}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-sm truncate">{pet.name}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme.badgeBg}`}>
              Lv.{levelInfo.level} · {levelInfo.title}
            </span>
          </div>
          <div className={`text-[11px] ${theme.textMuted}`}>{needsHint}</div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500"
            title="Happiness"
          >
            <Heart className="w-3 h-3 fill-current" />
            {pet.happiness}%
          </span>
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setNameDraft(pet.name);
                setEditing((v) => !v);
              }}
              className={`p-1.5 rounded-lg border transition ${
                theme.isDark
                  ? "border-slate-700 hover:bg-slate-800 text-slate-300"
                  : "border-slate-200 hover:bg-slate-100 text-slate-600"
              }`}
              title="Customize companion"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Pet Stage */}
      <div
        className={`relative rounded-2xl bg-gradient-to-br ${species.bgGlow} border ${theme.cardBorder} px-4 py-4 flex flex-col items-center justify-center overflow-hidden`}
      >
        {pet.hunger >= 80 && pet.hygiene >= 80 && pet.grooming >= 80 && (
          <Sparkles className="w-4 h-4 text-amber-400 absolute top-2.5 right-3 opacity-80" />
        )}
        {pet.hygiene < 45 && (
          <span className="absolute top-2 left-3 text-xs opacity-80" title="Time for a bath!">
            💨💧
          </span>
        )}

        {fxBurst && (
          <span
            key={fxBurst.id}
            className="pet-fx-float absolute top-2 text-xl pointer-events-none select-none z-20"
          >
            {fxBurst.emoji}
          </span>
        )}

        <button
          type="button"
          onClick={handlePat}
          disabled={!isOwner}
          title={isOwner ? `Click to pat ${pet.name}!` : pet.name}
          className={`relative select-none transition focus:outline-none ${
            isOwner ? "cursor-pointer hover:scale-105" : "cursor-default"
          } ${bouncing ? "pet-happy" : "pet-idle"}`}
        >
          {accessory.id !== "none" && (
            <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-xl drop-shadow">
              {accessory.emoji}
            </span>
          )}
          <span className="text-5xl leading-none block drop-shadow-sm">
            {species.emoji}
          </span>
        </button>

        {speech ? (
          <div
            className={`mt-2.5 px-3 py-1 rounded-full text-[11px] font-bold text-center shadow-sm ${
              theme.isDark
                ? "bg-slate-900/90 text-slate-100 border border-slate-700"
                : "bg-white/95 text-slate-800 border border-slate-200"
            }`}
          >
            {speech}
          </div>
        ) : (
          <div className={`mt-2 text-[11px] ${theme.textMuted}`}>
            {isOwner
              ? `Tap ${pet.name} to pat · Loves ${species.favoriteFood}`
              : `${species.name} · Loves ${species.favoriteFood}`}
          </div>
        )}

        {/* Mini XP bar */}
        <div className="w-full max-w-[180px] mt-2">
          <div
            className={`h-1 rounded-full overflow-hidden ${
              theme.isDark ? "bg-slate-800" : "bg-black/10"
            }`}
          >
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Inline Pet Customizer Drawer */}
      {editing && isOwner && (
        <form
          onSubmit={handleSaveCustomization}
          className={`rounded-xl border p-3 space-y-2.5 text-xs ${
            theme.isDark
              ? "bg-slate-900/75 border-slate-700"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={24}
              placeholder="Pet name..."
              className={`flex-1 rounded-lg border px-2.5 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                theme.isDark
                  ? "bg-slate-950 border-slate-700 text-white"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            />
            <button
              type="submit"
              className={`px-3 py-1 rounded-lg font-bold ${theme.accentBg}`}
            >
              Save
            </button>
          </div>

          <div>
            <div className={`text-[10px] font-bold uppercase mb-1 ${theme.textMuted}`}>
              Species
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(PET_SPECIES) as PetSpeciesId[]).map((spId) => {
                const sp = PET_SPECIES[spId];
                const active = pet.species === spId;
                return (
                  <button
                    key={spId}
                    type="button"
                    onClick={() => pickSpecies(spId)}
                    className={`px-1.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                      active
                        ? "border-indigo-500 bg-indigo-500/15"
                        : theme.isDark
                          ? "border-slate-700 hover:bg-slate-800"
                          : "border-slate-200 hover:bg-white"
                    }`}
                  >
                    <span>{sp.emoji}</span>
                    <span className="truncate">{sp.name.split(" ")[1] || sp.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className={`text-[10px] font-bold uppercase mb-1 ${theme.textMuted}`}>
              Accessory
            </div>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(PET_ACCESSORIES) as PetAccessoryId[]).map((accId) => {
                const acc = PET_ACCESSORIES[accId];
                const active = pet.accessory === accId;
                return (
                  <button
                    key={accId}
                    type="button"
                    onClick={() => pickAccessory(accId)}
                    title={acc.name}
                    className={`px-2 py-1 rounded-lg border text-xs transition ${
                      active
                        ? "border-indigo-500 bg-indigo-500/15 font-bold"
                        : theme.isDark
                          ? "border-slate-700 hover:bg-slate-800"
                          : "border-slate-200 hover:bg-white"
                    }`}
                  >
                    {acc.emoji}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      )}

      {/* Care Meters: Food, Hygiene, Grooming */}
      <div className="space-y-1.5 text-[11px]">
        {[
          { label: "🍎 Food", val: pet.hunger },
          { label: "🫧 Hygiene", val: pet.hygiene },
          { label: "🪮 Grooming", val: pet.grooming },
        ].map((m) => (
          <div key={m.label} className="flex items-center gap-2">
            <span className="w-20 font-semibold shrink-0">{m.label}</span>
            <div
              className={`flex-1 h-2 rounded-full overflow-hidden ${
                theme.isDark ? "bg-slate-800" : "bg-slate-200"
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${meterColor(m.val)}`}
                style={{ width: `${m.val}%` }}
              />
            </div>
            <span className={`w-8 text-right font-bold tabular-nums ${theme.textMuted}`}>
              {m.val}%
            </span>
          </div>
        ))}
      </div>

      {/* Interactive Care Station (Owner Only) */}
      {isOwner && (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: "food" as const, label: "Food", icon: Utensils },
              { id: "hygiene" as const, label: "Hygiene", icon: Droplets },
              { id: "grooming" as const, label: "Grooming", icon: Scissors },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition ${
                    active
                      ? theme.accentBg
                      : theme.isDark
                        ? "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className={`grid ${actions.length === 4 ? "grid-cols-2" : "grid-cols-3"} gap-1.5`}>
            {actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => performCare(act)}
                className={`px-2 py-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                  theme.isDark
                    ? "border-slate-700 bg-slate-900/60 hover:bg-slate-800"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <span className="text-base leading-none">{act.emoji}</span>
                <span className="truncate max-w-full">{act.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
