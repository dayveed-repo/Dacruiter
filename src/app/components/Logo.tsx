import React from "react";
import Link from "next/link";

const Logo = ({
  pathname = "/",
  size = "md",
}: {
  pathname?: string;
  size?: "sm" | "md" | "lg";
}) => {
  const box = size === "lg" ? "h-[26px] w-[26px] text-sm" : size === "sm" ? "h-5 w-5 text-[11px]" : "h-6 w-6 text-[13px]";
  const text = size === "lg" ? "text-lg" : size === "sm" ? "text-sm" : "text-base";

  return (
    <Link
      href={pathname}
      className={`inline-flex items-center gap-2.5 font-bold text-ink ${text}`}
    >
      <span
        aria-hidden
        className={`grid place-items-center rounded-[7px] bg-signal font-extrabold text-canvas ${box}`}
      >
        D
      </span>
      Danq
    </Link>
  );
};

export default Logo;
