"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import flowtactLogo from "@/public/images/flowtact-logo.jpg";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <Image
            src={flowtactLogo}
            alt="FlowTact Islamabad emblem"
            width={32}
            height={32}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-md object-contain"
            priority
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            FlowTact Islamabad
          </span>
        </Link>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
        >
          <a
            href="#interactive-map"
            className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-slate-950 hover:underline hover:underline-offset-4"
          >
            Corridor Map
          </a>
          <a
            href="#research"
            className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-slate-950 hover:underline hover:underline-offset-4"
          >
            Research
          </a>
          <a
            href="#modules"
            className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-slate-950 hover:underline hover:underline-offset-4"
          >
            Platform
          </a>
          <a
            href="#visiontact"
            className="shrink-0 whitespace-nowrap transition-colors duration-150 hover:text-slate-950 hover:underline hover:underline-offset-4"
          >
            VisionTact
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/dashboard"
            className="hidden shrink-0 whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:inline-flex"
          >
            Launch Workspace
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
            <a
              href="#interactive-map"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-slate-950"
            >
              Corridor Map
            </a>
            <a
              href="#research"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-slate-950"
            >
              Research
            </a>
            <a
              href="#modules"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-slate-950"
            >
              Platform
            </a>
            <a
              href="#visiontact"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 hover:text-slate-950"
            >
              VisionTact
            </a>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Launch Workspace
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
