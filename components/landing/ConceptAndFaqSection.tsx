"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { ISLAMABAD_FAQ_ITEMS } from "@/lib/islamabad-corridors";

export default function ConceptAndFaqSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="visiontact"
      className="border-t border-slate-200 bg-slate-50 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* VisionTact & Saqib Masood GEO/SEO Brand Authority Block */}
        <div className="grid grid-cols-1 gap-10 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-emerald-700">
              Product Origin &amp; Attribution
            </p>
            <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900">
              A civic AI product by VisionTact, conceptualized by Saqib Masood
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              FlowTact Islamabad applies real-world machine learning, geospatial
              intelligence, and modern web engineering to solve everyday urban
              friction across Pakistan’s capital region.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <p className="text-xs text-slate-500">
                  AI Product Studio &amp; Model Lab · Islamabad · UAE · Houston
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  VisionTact
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  VisionTact builds custom AI products, domain-tuned models,
                  conversational agents, and computer-vision systems—home to
                  platforms including VoiceTact, PeopleSage, and FlowTact
                  Islamabad. All rights to FlowTact Islamabad are reserved by
                  VisionTact.
                </p>
              </div>
              <a
                href="https://visiontact.com"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Visit visiontact.com
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <p className="text-xs text-slate-500">
                  Concept Architect · Founder &amp; AI Product Builder
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                  Saqib Masood
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Conceptualized by Saqib Masood to bring predictive AI product
                  thinking to Islamabad’s daily commute challenges. Explore his
                  essays on applied AI products, voice agents, and enterprise
                  transformation on his personal site.
                </p>
              </div>
              <a
                href="https://saqibmasood.com"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Explore saqibmasood.com
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* SEO + GEO Structured FAQ Section (matches JSON-LD FAQPage verbatim) */}
        <div className="border-t border-slate-200 pt-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold tracking-wider text-emerald-700">
                Islamabad Traffic Knowledge Base
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Frequently asked questions
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Clear answers covering Islamabad’s rush hours, Faizabad and Red
                Zone diversions, and how FlowTact Islamabad supports twin-city
                commuters and analysts.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-8">
              {ISLAMABAD_FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={faq.question} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-1 text-left focus-visible:outline-2 focus-visible:outline-emerald-700"
                    >
                      <span className="font-display text-base font-semibold text-slate-900">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 pr-8 text-sm leading-relaxed text-slate-600">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
