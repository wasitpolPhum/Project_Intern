"use client";

import React from "react";

type Props = {
  size?: number;
  variant?: "tile" | "plain";
  className?: string;
};

/** WORKSPACE mascot-on-ribbon "W" brand logo. */
export function BrandMark({ size = 36, className = "rounded-xl" }: Props) {
  return (
    <img
      src="/logo-tile.png?v=2"
      alt="WORKSPACE"
      width={size}
      height={size}
      draggable={false}
      className={`${className} bg-white`}
      style={{
        width: size,
        height: size,
        objectFit: "cover",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}
