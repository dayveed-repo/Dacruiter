"use client";
import React, { useState } from "react";
import Logo from "./Logo";
import Link from "next/link";
import useUser from "../hooks/getUser";
import { LuMenu, LuX } from "react-icons/lu";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "What you get" },
  { href: "/#pricing", label: "Pricing" },
];

const Navbar = () => {
  const [user] = useUser();
  const [isOpen, setisOpen] = useState(false);
  const signedIn = !!user.email;

  return (
    <header className="relative flex h-[76px] items-center gap-8 border-b border-hair">
      <Logo size="lg" />

      <nav aria-label="Primary" className="hidden gap-7 text-sm text-mute md:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="transition-colors hover:text-ink">
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto hidden items-center gap-2.5 md:flex">
        {signedIn ? (
          <Link href="/dashboard" className="btn">
            Dashboard
          </Link>
        ) : (
          <>
            <Link href="/auth/login" className="btn-secondary">
              Log in
            </Link>
            <Link href="/auth/register" className="btn">
              Get started
            </Link>
          </>
        )}
      </div>

      <button
        className="icon-btn ml-auto md:hidden"
        onClick={() => setisOpen((v) => !v)}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
      >
        {isOpen ? <LuX className="text-xl" /> : <LuMenu className="text-xl" />}
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 flex flex-col gap-1 rounded-xl border border-line bg-[#151922] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.55)] md:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setisOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-soft hover:bg-raised"
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-2 flex gap-2">
            {signedIn ? (
              <Link href="/dashboard" onClick={() => setisOpen(false)} className="btn flex-1">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/auth/login" onClick={() => setisOpen(false)} className="btn-secondary flex-1">
                  Log in
                </Link>
                <Link href="/auth/register" onClick={() => setisOpen(false)} className="btn flex-1">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
