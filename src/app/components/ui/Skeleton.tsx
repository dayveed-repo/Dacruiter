import React from "react";

/** Placeholder block. Size it with Tailwind classes, e.g. <Skeleton className="h-4 w-1/2" />. */
export const Skeleton = ({ className = "" }: { className?: string }) => (
  <div aria-hidden className={`skeleton ${className}`} />
);

/** A few text-line placeholders. */
export const SkeletonLines = ({
  lines = 3,
  className = "",
}: {
  lines?: number;
  className?: string;
}) => (
  <div role="status" aria-label="Loading" className={`space-y-2.5 ${className}`}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={`h-3 ${i === lines - 1 ? "w-1/2" : i % 2 ? "w-11/12" : "w-full"}`}
      />
    ))}
  </div>
);

export default Skeleton;
