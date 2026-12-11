"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PLATFORM_MODULES } from "@/lib/islamabad-corridors";

const MODULE_DEEP_LINKS: Record<string, { href: string; ctaLabel: string }> = {
  "live-map": {
    href: "/dashboard?module=live-map",
    ctaLabel: "Launch Live Islamabad Map",
  },
  "smart-commute": {
    href: "/dashboard?module=smart-commute",
    ctaLabel: "Open Smart Commute Planner",
  },
  "forecasting-studio": {
    href: "/dashboard?module=forecast-studio",
    ctaLabel: "Open Predictive Pattern Studio",
  },
  "community-hub": {
    href: "/dashboard?module=community-hub",
    ctaLabel: "Open Community Alert Hub",
  },
  "twin-city-analytics": {
    href: "/dashboard?module=analytics",
    ctaLabel: "Open Twin-City Analytics",
  },
};

export default function PlatformModulesShowcase() {
  const [activeId, setActiveId] = useState<string>(PLATFORM_MODULES[0].id);

  const activeModule =
    PLATFORM_MODULES.find((m) => m.id === activeId) ?? PLATFORM_MODULES[0];
  const deepLink = MODULE_DEEP_LINKS[activeModule.id] ?? {
    href: "/dashboard",
    ctaLabel: "Launch Command Workspace",
  };

  return (
    <section
      id="modules"
      className="border-t border-slate-200 bg-white py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700">
            Modular Architecture · Commuters &amp; Analysts
          </p>
          <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Five integrated modules engineered for Islamabad mobility
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Inspired by global command systems (INRIX, Waze for Cities, TomTom
            Move) and rebuilt from the ground up with Google Maps Platform and
            Firebase for Islamabad–Rawalpindi commuters and traffic analysts.
          </p>
        </div>

        {/* Interactive Module Selector Tabs */}
        <div
          role="tablist"
          aria-label="FlowTact Islamabad platform modules"
          className="mt-10 flex flex-wrap gap-2 border-b border-slate-200 pb-4"
        >
          {PLATFORM_MODULES.map((mod) => {
            const isActive = mod.id === activeId;
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(mod.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-950"
                }`}
              >
                {mod.phase}: {mod.title.split(" ")[0]} {mod.title.split(" ")[1]}
              </button>
            );
          })}
        </div>

        {/* Active Module Detail Surface */}
        <div className="mt-8 grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-slate-500">
              {activeModule.phase} · {activeModule.audience}
            </p>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {activeModule.title}
            </h3>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600">
              {activeModule.subtitle}
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {activeModule.capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between border-t border-slate-200 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Included Sub-Modules &amp; Workspace Tabs
              </p>
              <div className="mt-4 space-y-3">
                {activeModule.subModules.map((sub, idx) => (
                  <div
                    key={sub}
                    className="flex items-center justify-between border-b border-slate-200 pb-3 text-sm last:border-b-0"
                  >
                    <span className="font-medium text-slate-900">{sub}</span>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      Tab 0{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <Link
                href={deepLink.href}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-800"
              >
                {deepLink.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
