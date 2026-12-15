"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function PublicHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let active = true;
    supabase.auth.getUser().then(({ data }: { data: { user: unknown } }) => {
      if (active) setIsSignedIn(Boolean(data.user));
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: string, session: { user?: unknown } | null) => {
        if (active) setIsSignedIn(Boolean(session?.user));
      }
    );
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isHome = pathname === "/";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled || !isHome
            ? "border-b border-white/10 bg-[#090A0C]/92 backdrop-blur-md"
            : "border-b border-transparent bg-gradient-to-b from-[#090A0C]/80 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Santarossa Studios Home" className="shrink-0">
            <span className="hidden sm:inline-flex">
              <BrandLogo tone="light" variant="full" />
            </span>
            <span className="inline-flex sm:hidden">
              <BrandLogo tone="light" variant="compact" />
            </span>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-9 md:flex"
          >
            {BRAND_CONFIG.publicNav.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm tracking-[0.02em] transition-colors duration-200 ${
                    active
                      ? "text-[#F7F7F5]"
                      : "text-[#A1A5AC] hover:text-[#F7F7F5]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href={isSignedIn ? "/dashboard" : "/login"}
              className="rounded-full px-4 py-2 text-sm text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]"
            >
              {isSignedIn ? "Dashboard" : "Sign In"}
            </Link>
            <Button
              href="/dashboard/new-project"
              prefetch={false}
              variant="primary-light"
              size="sm"
            >
              Start a Project
            </Button>
          </div>

          <div className="flex items-center gap-2.5 md:hidden">
            <Button
              href="/dashboard/new-project"
              prefetch={false}
              variant="primary-light"
              size="sm"
              className="!h-9 !px-3.5 !text-xs"
            >
              Start Project
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#F7F7F5]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col bg-[#090A0C] px-6 py-5 text-[#F7F7F5] md:hidden"
          >
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <BrandLogo tone="light" variant="compact" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#F7F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="mt-12 flex flex-col gap-6">
              {[
                { label: "Work", href: "/portfolio" },
                { label: "How It Works", href: "/how-it-works" },
                { label: "Pricing", href: "/pricing" },
                { label: "Contact", href: "/contact" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="border-b border-white/10 pb-4 text-2xl font-medium tracking-tight text-[#F7F7F5]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-3 pb-6" onClick={() => setMobileOpen(false)}>
              <Button
                href="/dashboard/new-project"
                prefetch={false}
                variant="primary-light"
                size="lg"
                fullWidth
              >
                Start a Project
              </Button>
              <Button
                href={isSignedIn ? "/dashboard" : "/login"}
                variant="secondary-dark"
                size="lg"
                fullWidth
              >
                {isSignedIn ? "Dashboard" : "Sign In"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
