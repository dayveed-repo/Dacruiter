"use client";
import React, { createContext, useContext, useEffect } from "react";

type ShellCtx = {
  setHeader: (node: React.ReactNode | null) => void;
};

export const ShellContext = createContext<ShellCtx>({ setHeader: () => {} });

/**
 * Put content in the app shell's top bar (breadcrumbs, a stepper, …).
 * While mounted it replaces the default page title.
 */
export const HeaderSlot = ({ children }: { children: React.ReactNode }) => {
  const { setHeader } = useContext(ShellContext);

  // Runs after every render of the page so the slot always shows current state.
  useEffect(() => {
    setHeader(children);
  });

  useEffect(() => {
    return () => setHeader(null);
  }, [setHeader]);

  return null;
};

/** "My interviews / New interview"-style crumbs. The last one is the current page. */
export const Crumbs = ({ items }: { items: string[] }) => (
  <span className="truncate text-sm font-medium">
    {items.map((item, i) => (
      <span key={i} className={i < items.length - 1 ? "text-mute" : "text-ink"}>
        {item}
        {i < items.length - 1 ? <span className="text-mute"> / </span> : null}
      </span>
    ))}
  </span>
);
