import React from "react";
import { BookOpen, Printer, ExternalLink, KeyRound } from "lucide-react";
import type { PrintableActivity } from "@/lib/activities";
import type { ThemeConfig } from "@/lib/themes";

interface ActivitiesCardProps {
  activities: PrintableActivity[];
  isParent: boolean;
  theme: ThemeConfig;
  heading?: string;
  showOwner?: boolean; // label each card with its kid (parent history spans kids)
}

export default function ActivitiesCard({
  activities,
  isParent,
  theme,
  heading,
  showOwner = false,
}: ActivitiesCardProps) {
  if (activities.length === 0) return null;

  return (
    <section
      className={`rounded-3xl border p-5 shadow-sm mb-6 ${theme.cardBg} ${theme.cardBorder}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg" aria-hidden="true">
            🎯
          </span>
          <h2 className="text-sm font-extrabold uppercase tracking-wider">
            {heading || (isParent ? "Printable Activities" : "My Activities")}
          </h2>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${theme.badgeBg}`}
          >
            {activities.length}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {activities.map((activity) => {
          const baseHref = `/api/activities/${encodeURIComponent(
            activity.username.toLowerCase()
          )}/${encodeURIComponent(activity.slug)}`;
          const answerHref = `${baseHref}?answers=1`;

          return (
            <div
              key={activity.slug}
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                theme.isDark
                  ? "bg-white/5 border-white/10"
                  : "bg-black/[0.025] border-black/10"
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${theme.badgeBg}`}
                  aria-hidden="true"
                >
                  {activity.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${theme.badgeBg}`}
                    >
                      {activity.badge}
                    </span>
                    <span className={`text-xs font-semibold ${theme.textMuted}`}>
                      {activity.subtitle}
                    </span>
                    {showOwner && (
                      <span className={`text-xs font-semibold capitalize ${theme.textMuted}`}>
                        · for {activity.username} · retired {activity.archivedAt}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold mt-1">
                    {activity.title}
                  </h3>
                  <p className={`text-xs mt-1 leading-relaxed ${theme.textMuted}`}>
                    {activity.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                <a
                  href={baseHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm hover:scale-[1.02] transition inline-flex items-center justify-center gap-2 ${theme.accentBg}`}
                >
                  {isParent ? (
                    <>
                      <Printer className="w-4 h-4" />
                      <span>Open &amp; Print</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-4 h-4" />
                      <span>Open Activity</span>
                    </>
                  )}
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                {isParent && activity.hasParentAnswerKey && (
                  <a
                    href={answerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs border transition inline-flex items-center justify-center gap-1.5 ${
                      theme.isDark
                        ? "bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25"
                        : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Parent Answer Key</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
