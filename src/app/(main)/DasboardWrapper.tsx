"use client";
import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { LuMenu } from "react-icons/lu";
import Sidebar from "../components/Sidebar";
import Logo from "../components/Logo";
import { ShellContext } from "../components/shell/ShellContext";

const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/interviews": "My interviews",
  "/billing": "Billing",
  "/settings": "Settings",
  "/available-interviews": "Available interviews",
};

const DasboardWrapper = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const [openSidebar, setopenSidebar] = useState(false);
  const [header, setHeader] = useState<React.ReactNode | null>(null);
  const pathname = usePathname();

  return (
    <ShellContext.Provider value={{ setHeader }}>
      <Sidebar setOpenSidebar={setopenSidebar} openSidebar={openSidebar} />

      <div className="flex min-w-0 flex-1 flex-col bg-app">
        <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-hair px-4 md:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              className="icon-btn md:hidden"
              onClick={() => setopenSidebar(true)}
              aria-label="Open menu"
            >
              <LuMenu className="text-xl" />
            </button>
            <span className="md:hidden">
              <Logo pathname="/dashboard" size="sm" />
            </span>

            <div className="hidden min-w-0 flex-1 items-center md:flex">
              {header ?? (
                <span className="text-sm font-medium">{TITLES[pathname] || ""}</span>
              )}
            </div>
          </div>
        </div>

        {/* On small screens the slot content sits under the top bar. */}
        {header && (
          <div className="flex min-w-0 items-center border-b border-hair px-4 py-2.5 md:hidden">
            {header}
          </div>
        )}

        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-8">{children}</div>
        </main>
      </div>
    </ShellContext.Provider>
  );
};

export default DasboardWrapper;
