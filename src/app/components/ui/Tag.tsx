import React from "react";

export type TagTone = "ok" | "warn" | "bad" | "info" | "neutral" | "active";

const TONE: Record<TagTone, string> = {
  ok: "tag-ok",
  warn: "tag-warn",
  bad: "tag-bad",
  info: "tag-info",
  neutral: "tag-neutral",
  active: "tag-active",
};

export const Tag = ({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: TagTone;
  children: React.ReactNode;
  className?: string;
}) => <span className={`tag ${TONE[tone]} ${className}`}>{children}</span>;

/** Interview status: Active or Closed. */
export const InterviewStatusTag = ({ status }: { status?: string }) => (
  <Tag tone={status === "active" ? "active" : "neutral"}>
    {status === "active" ? "Active" : status === "closed" ? "Closed" : status || "—"}
  </Tag>
);

export default Tag;

/** Question types share one colour mapping everywhere they appear. */
export const TYPE_TONE: Record<string, TagTone> = {
  Technical: "info",
  "Problem Solving": "active",
  Behavioural: "warn",
  Experience: "ok",
  Managerial: "neutral",
};

export const TypeTag = ({ type }: { type?: string }) => (
  <Tag tone={TYPE_TONE[type || ""] || "neutral"}>{type || "—"}</Tag>
);
