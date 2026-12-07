import React from "react";

export const initialsOf = (name?: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

/** Round avatar. Uses the image when there is one, otherwise initials. */
export const Avatar = ({
  name,
  src,
  className = "h-8 w-8 text-xs",
}: {
  name?: string;
  src?: string;
  className?: string;
}) =>
  src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name || "Profile"}
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-[#2a2f3d] font-semibold text-ink ${className}`}
    >
      {initialsOf(name)}
    </span>
  );

export default Avatar;
