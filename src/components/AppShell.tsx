"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  PenSquare,
  Sparkles,
  ShieldCheck,
  LogOut,
  BookOpen,
} from "lucide-react";
import type { UserProfile } from "@/lib/auth";
import { getBgPatternClass, getFontStyle, getTheme } from "@/lib/themes";

interface AppShellProps {
  user: UserProfile;
  siteName: string;
  overrideTheme?: string;
  overrideFont?: string;
  overridePattern?: string;
  children: React.ReactNode;
}

export default function AppShell({
  user,
  siteName,
  overrideTheme,
  overrideFont,
  overridePattern,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = getTheme(overrideTheme || user.theme);
  const font = getFontStyle(overrideFont || user.font_style);
  const patternClass = getBgPatternClass(
    overridePattern || user.bg_pattern,
    theme.isDark
  );
  const isParent = user.role === "admin" || user.role === "reader";
  const homeHref = isParent ? "/" : `/blog/${user.username}`;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navLink = (active: boolean) =>
    `px-3 py-1.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
      active
        ? theme.accentBg
        : theme.isDark
          ? "text-slate-300 hover:bg-white/10 hover:text-white"
          : "text-slate-700 hover:bg-black/5 hover:text-slate-950"
    }`;

  return (
    <div
      className={`min-h-screen ${theme.pageBg} ${patternClass} ${font.className} ${theme.textPrimary} transition-colors duration-200`}
    >
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200 ${
          theme.isDark
            ? "bg-slate-950/85 border-white/10 text-slate-100"
            : "bg-white/90 border-black/10 text-slate-900"
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight"
          >
            <span className="text-2xl">{isParent ? "✨" : user.avatar_emoji}</span>
            <span>
              {isParent
                ? siteName
                : user.blog_title || `${user.display_name}'s Blog`}
            </span>
          </Link>

          <nav className="flex items-center gap-1.5">
            {isParent && (
              <Link href="/" className={navLink(pathname === "/")}>
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">All Blogs</span>
              </Link>
            )}

            {!isParent && (
              <Link
                href={`/blog/${user.username}`}
                className={navLink(pathname === `/blog/${user.username}`)}
              >
                <BookOpen className="w-4 h-4" />
                <span className="hidden sm:inline">My Blog</span>
              </Link>
            )}

            {user.role !== "reader" && (
              <Link
                href="/write"
                className={navLink(pathname.startsWith("/write"))}
              >
                <PenSquare className="w-4 h-4" />
                <span>Write</span>
              </Link>
            )}

            <Link
              href="/settings"
              className={navLink(pathname === "/settings")}
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden md:inline">Customize</span>
            </Link>

            {user.role === "admin" && (
              <Link
                href="/admin"
                className={navLink(pathname.startsWith("/admin"))}
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden sm:inline">Parent Hub</span>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${theme.badgeBg}`}
            >
              <span>{user.avatar_emoji}</span>
              <span>{user.display_name}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className={`p-2 rounded-xl transition ${
                theme.isDark
                  ? "text-slate-400 hover:bg-white/10 hover:text-white"
                  : "text-slate-600 hover:bg-black/5 hover:text-slate-900"
              }`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-7">{children}</main>
    </div>
  );
}
