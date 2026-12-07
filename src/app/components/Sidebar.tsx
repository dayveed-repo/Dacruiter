"use client";
import React, { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import {
  LuLayoutDashboard,
  LuList,
  LuCreditCard,
  LuUser,
  LuX,
} from "react-icons/lu";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../config/superbase.config";
import toast from "react-hot-toast";
import useUser from "../hooks/getUser";
import Avatar from "./ui/Avatar";
import { Skeleton } from "./ui/Skeleton";

type SidebarItem = {
  title: string;
  path: string;
  /** Extra path prefixes that should also light this item up. */
  also?: string[];
  icon: React.ReactNode;
};

const sidebarItems: SidebarItem[] = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: <LuLayoutDashboard className="text-lg" />,
  },
  {
    title: "My interviews",
    path: "/interviews",
    also: ["/create-interview", "/manage-interview"],
    icon: <LuList className="text-lg" />,
  },
  {
    title: "Billing",
    path: "/billing",
    icon: <LuCreditCard className="text-lg" />,
  },
  {
    title: "Settings",
    path: "/settings",
    icon: <LuUser className="text-lg" />,
  },
];

const Sidebar = ({
  setOpenSidebar,
  openSidebar,
}: {
  openSidebar: boolean;
  setOpenSidebar: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  const pathname = usePathname();
  const [loading, setloading] = useState(false);
  const router = useRouter();
  const [user] = useUser();
  const userLoaded = !!user.id;

  const isActive = (item: SidebarItem) =>
    [item.path, ...(item.also || [])].some(
      (p) => pathname === p || pathname.startsWith(p + "/")
    );

  const handleLogout = async () => {
    setloading(true);

    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Failed to log out");
    } else {
      router.push("/auth/login");
      toast.success("Logged out");
    }
    setloading(false);
  };

  return (
    <>
      {openSidebar && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setOpenSidebar(false)}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[232px] shrink-0 flex-col gap-[22px] border-r border-hair bg-app px-3 py-[18px] md:static md:z-auto md:flex ${
          openSidebar ? "flex" : "hidden"
        }`}
      >
        <div className="flex items-center justify-between px-1.5">
          <Logo pathname="/dashboard" />

          <button
            className="icon-btn md:hidden"
            onClick={() => setOpenSidebar(false)}
            aria-label="Close menu"
          >
            <LuX className="text-lg" />
          </button>
        </div>

        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {sidebarItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.title}
                href={item.path}
                onClick={() => setOpenSidebar(false)}
                aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-raised text-white"
                    : "text-mute hover:bg-panel hover:text-ink"
                }`}
              >
                {item.icon}
                {item.title}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-3">
          <div className="panel p-3.5">
            <span className="cap">Credits</span>
            {userLoaded ? (
              <p className="num mt-1.5 text-2xl text-white">{user.numOfCredits}</p>
            ) : (
              <Skeleton className="mt-2 h-7 w-12" />
            )}
            <Link
              href="/billing"
              onClick={() => setOpenSidebar(false)}
              className="mt-2 block text-[13px] font-medium text-signal hover:underline"
            >
              Buy credits →
            </Link>
          </div>

          <div className="flex items-center gap-2.5 p-1.5">
            {userLoaded ? (
              <Avatar name={user.name} src={user.profileImage} className="h-8 w-8 text-xs" />
            ) : (
              <Skeleton className="h-8 w-8 rounded-full" />
            )}
            <div className="min-w-0 flex-1">
              {userLoaded ? (
                <p className="truncate text-[13px] font-medium">{user.name || user.email}</p>
              ) : (
                <Skeleton className="h-3.5 w-24" />
              )}
              <button
                onClick={handleLogout}
                disabled={loading}
                className="cursor-pointer text-xs text-mute hover:text-ink disabled:opacity-60"
              >
                {loading ? "Logging out…" : "Log out"}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
