import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import IslamabadAnimatedMap from "@/components/landing/IslamabadAnimatedMap";
import CorridorEvidenceBento from "@/components/landing/CorridorEvidenceBento";
import PlatformModulesShowcase from "@/components/landing/PlatformModulesShowcase";
import ConceptAndFaqSection from "@/components/landing/ConceptAndFaqSection";
import Footer from "@/components/landing/Footer";
import heroCorridorImg from "@/public/images/islamabad-hero-corridor.jpg";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main>
        {/* Editorial Daylight Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy Column */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium text-slate-600">
                A{" "}
                <a
                  href="https://visiontact.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  VisionTact
                </a>{" "}
                Product · Concept by{" "}
                <a
                  href="https://saqibmasood.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Saqib Masood
                </a>{" "}
                · Islamabad, Pakistan
              </p>

              <h1 className="mt-4 text-balance font-display text-[clamp(2.25rem,4vw,3.6rem)] font-extrabold leading-[1.08] tracking-tight text-slate-950">
                Predict Islamabad traffic before gridlock forms.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                FlowTact Islamabad combines Google Maps corridor intelligence,
                24-hour sequence forecasting, and crowd-verified VIP diversion
                alerts across Faizabad, Zero Point, Srinagar Highway, and
                Islamabad Expressway.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link
                  href="/dashboard"
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  Open Command Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#interactive-map"
                  className="shrink-0 whitespace-nowrap text-sm font-semibold text-slate-800 underline-offset-4 transition-colors hover:text-emerald-700 hover:underline"
                >
                  Explore Islamabad Corridor Map
                </a>
              </div>
            </div>

            {/* Right Dominant 16:9 Architectural Focal Image */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 lg:h-full lg:min-h-[400px]">
                <Image
                  src={heroCorridorImg}
                  alt="Golden twilight view of an Islamabad boulevard leading toward Faisal Mosque and the Margalla Hills with flowing evening traffic"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-6">
                  <p className="font-mono text-xs tabular-nums text-emerald-300">
                    33.6844° N, 73.0479° E · Islamabad Capital Territory
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">
                    Srinagar Highway &amp; Faisal Avenue approach toward the
                    Margalla Foothills
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Quantitative Proof Strip Below Hero Split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 lg:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-950 sm:text-3xl">
                6 Arterials
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Faizabad, Zero Point, Expressway, Srinagar Hwy, Blue Area &amp;
                IJP/H-8
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-950 sm:text-3xl">
                150,000+
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Daily twin-city Metro &amp; CDA electric feeder riders modeled
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-950 sm:text-3xl">
                24-Hour
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Sliding-window sequence forecasting for peak rush lookahead
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-950 sm:text-3xl">
                FM 92.4
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Diversion playbooks aligned with ITP &amp; Red Zone protocols
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Animated Islamabad Corridor Map */}
        <IslamabadAnimatedMap />

        {/* Field Research & Asymmetric Corridor Bento */}
        <CorridorEvidenceBento />

        {/* Five-Module Platform Showcase */}
        <PlatformModulesShowcase />

        {/* VisionTact / Saqib Masood Attribution & GEO/SEO FAQ */}
        <ConceptAndFaqSection />

        {/* Pre-Footer Conversion Band */}
        <section className="border-t border-slate-200 bg-slate-950 py-16 text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs tracking-wider text-emerald-400">
                flowtact.visiontact.com · Live Twin-City Command Workspace
              </p>
              <h2 className="mt-2 text-balance font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Ready for a calmer Islamabad &amp; Rawalpindi commute?
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                Sign in with Google to unlock live Google Maps traffic layers,
                traffic-aware bypass routing, 24-hour AI rush forecasts, and
                real-time crowd-verified ITP alerts synced to your profile.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-500"
              >
                Launch Command Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors duration-150 hover:border-slate-500 hover:text-white"
              >
                Sign in with Google
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
