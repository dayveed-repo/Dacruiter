import React from "react";
import Link from "next/link";
import { Skeleton } from "../ui/Skeleton";

const DashboardCard = ({
  title,
  value,
  caption,
  accent,
  href,
  hrefLabel,
  loading,
}: {
  title: string;
  value?: string;
  caption?: string;
  /** Lime number for the tile that deserves attention. */
  accent?: boolean;
  href?: string;
  hrefLabel?: string;
  loading?: boolean;
}) => {
  return (
    <div className="panel p-[18px]">
      <span className="cap">{title}</span>

      {loading ? (
        <Skeleton className="mt-3 h-9 w-16" />
      ) : (
        <p className={`num mt-2.5 text-[34px] leading-none ${accent ? "text-signal" : "text-white"}`}>
          {value}
        </p>
      )}

      {loading ? (
        <Skeleton className="mt-3 h-3 w-28" />
      ) : href ? (
        <Link href={href} className="mt-2 block text-[13px] font-medium text-signal hover:underline">
          {hrefLabel}
        </Link>
      ) : (
        <p className="mt-2 text-[13px] text-mute">{caption}</p>
      )}
    </div>
  );
};

export default DashboardCard;
