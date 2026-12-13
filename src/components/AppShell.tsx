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
import AmbientEffects from "./AmbientEffects";
import UserAvatar from "./UserAvatar";

interface AppShellProps {
  user: UserProfile;
  siteName: string;
  overrideTheme?: string;
  overrideAccent?: string;
  overrideCardStyle?: string;
  overrideFont?: string;
  overridePattern?: string;
  overrideBgImage?: string | null;
  overrideBgFit?: string;
  overrideBgDim?: number;
  overrideBgBlur?: number;
  overrideAmbient?: string;
  overrideAvatarImage?: string | null;
  overrideAvatarEmoji?: string;
  overrideAvatarFrame?: string;
  children: React.ReactNode;
}

export default function AppShell({
  user,
  siteName,
  overrideTheme,
  overrideAccent,
  overrideCardStyle,
  overrideFont,
  overridePattern,
  overrideBgImage,
  overrideBgFit,
  overrideBgDim,
  overrideBgBlur,
  overrideAmbient,
  overrideAvatarImage,
  overrideAvatarEmoji,
  overrideAvatarFrame,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const theme = getTheme(overrideTheme ?? user.theme, {
    accentColor: overrideAccent ?? user.accent_color,
    cardStyle: overrideCardStyle ?? user.card_style,
  });
  const font = getFontStyle(overrideFont ?? user.font_style);
  const patternClass = getBgPatternClass(
    overridePattern ?? user.bg_pattern,
    theme.isDark
  );

  const bgImage =
    overrideBgImage !== undefined ? overrideBgImage : user.bg_image;
  const bgFit = overrideBgFit ?? user.bg_image_fit ?? "cover";
  const bgDim =
    overrideBgDim !== undefined ? overrideBgDim : (user.bg_dim ?? 35);
  const bgBlur =
    overrideBgBlur !== undefined ? overrideBgBlur : (user.bg_blur ?? 0);
  const ambientEffect = overrideAmbient ?? user.ambient_effect ?? "none";

  const navAvatarImage =
    overrideAvatarImage !== undefined ? overrideAvatarImage : user.avatar_image;
  const navAvatarEmoji = overrideAvatarEmoji ?? user.avatar_emoji;
  const navAvatarFrame = overrideAvatarFrame ?? user.avatar_frame;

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

  const bgLayerPositionClass =
    bgFit === "fixed" ? "fixed inset-0" : "absolute inset-0";

  const bgImageStyle: React.CSSProperties = bgImage
    ? {
        backgroundImage: `url(${bgImage})`,
        backgroundRepeat: bgFit === "tile" ? "repeat" : "no-repeat",
        backgroundSize: bgFit === "tile" ? "260px auto" : "cover",
        backgroundPosition: "center",
        filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
        transform: bgBlur > 0 ? "scale(1.04)" : undefined,
      }
    : {};

  return (
    <div
      className={`relative min-h-screen overflow-x-clip ${theme.pageBg} ${
        bgImage ? "" : patternClass
      } ${font.className} ${theme.textPrimary} transition-colors duration-200`}
    >
      {/* Custom Page Wallpaper Layer */}
      {bgImage && (
        <div
          aria-hidden="true"
          className={`${bgLayerPositionClass} z-0 overflow-hidden pointer-events-none print:hidden`}
        >
          <div className="absolute inset-0" style={bgImageStyle} />
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              backgroundColor: theme.isDark
                ? `rgba(9, 11, 22, ${bgDim / 100})`
                : `rgba(255, 255, 255, ${bgDim / 100})`,
            }}
          />
        </div>
      )}

      {/* Optional Ambient Floating Effects */}
      <AmbientEffects effect={ambientEffect} isDark={theme.isDark} />

      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-200 ${
          theme.isDark
            ? "bg-slate-950/80 border-white/10 text-slate-100"
            : "bg-white/85 border-black/10 text-slate-900"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight"
          >
            {isParent ? (
              <span className="text-2xl">✨</span>
            ) : (
              <UserAvatar
                emoji={navAvatarEmoji}
                image={navAvatarImage}
                frame={navAvatarFrame}
                size="sm"
                alt={user.display_name}
              />
            )}
            <span>
              {isParent
                ? siteName
                : user.blog_title || `${user.display_name}'s Space`}
            </span>
          </Link>

          <nav className="flex items-center gap-1.5">
            {isParent && (
              <Link href="/" className={navLink(pathname === "/")}>
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">All Spaces</span>
              </Link>
            )}

            {!isParent && (
              <Link
                href={`/blog/${user.username}`}
                className={navLink(pathname === `/blog/${user.username}`)}
              >
                <BookOpen className="w-4 h-4" />
                <span className="hidden sm:inline">My Space</span>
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
              {navAvatarImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={navAvatarImage}
                  alt={user.display_name}
                  className="w-4 h-4 rounded-full object-cover"
                />
              ) : (
                <span>{navAvatarEmoji}</span>
              )}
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

      <main className="relative z-10 max-w-6xl mx-auto px-4 py-7">
        {children}
      </main>
    </div>
  );
}
