"use client";

import React from "react";
import { AVATAR_FRAMES, type AvatarFrameId } from "@/lib/themes";

interface UserAvatarProps {
  emoji: string;
  image?: string | null;
  frame?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  alt?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<UserAvatarProps["size"]>,
  { outer: string; inner: string; text: string }
> = {
  xs: { outer: "w-7 h-7 rounded-lg", inner: "rounded-[6px]", text: "text-base" },
  sm: { outer: "w-9 h-9 rounded-xl", inner: "rounded-[9px]", text: "text-xl" },
  md: { outer: "w-16 h-16 rounded-2xl", inner: "rounded-[13px]", text: "text-4xl" },
  lg: {
    outer: "w-16 h-16 sm:w-20 sm:h-20 rounded-2xl",
    inner: "rounded-[13px]",
    text: "text-4xl sm:text-5xl",
  },
};

export default function UserAvatar({
  emoji,
  image,
  frame,
  size = "md",
  alt = "Avatar",
}: UserAvatarProps) {
  const frameCfg =
    frame && frame in AVATAR_FRAMES
      ? AVATAR_FRAMES[frame as AvatarFrameId]
      : AVATAR_FRAMES.none;
  const sz = SIZE_CLASSES[size];

  return (
    <div
      className={`${sz.outer} ${frameCfg.ringClass} shrink-0 inline-flex items-center justify-center`}
    >
      <div
        className={`w-full h-full ${sz.inner} overflow-hidden bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner`}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={alt} className="w-full h-full object-cover" />
        ) : (
          <span className={`${sz.text} leading-none select-none`}>{emoji}</span>
        )}
      </div>
    </div>
  );
}
