import Link from "next/link";
import Image from "next/image";
import flowtactLogo from "@/public/images/flowtact-logo.jpg";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Image
              src={flowtactLogo}
              alt="FlowTact Islamabad emblem"
              width={28}
              height={28}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-md object-contain"
            />
            <div>
              <p className="font-display text-base font-bold text-slate-900">
                FlowTact Islamabad
              </p>
              <p className="text-xs text-slate-500">
                flowtact.visiontact.com · Islamabad Capital Territory, Pakistan
              </p>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-sm text-slate-600"
          >
            <a href="#interactive-map" className="hover:text-slate-950">
              Corridor Map
            </a>
            <a href="#research" className="hover:text-slate-950">
              Research
            </a>
            <a href="#modules" className="hover:text-slate-950">
              Platform
            </a>
            <Link href="/dashboard" className="hover:text-slate-950">
              Workspace
            </Link>
            <a
              href="https://visiontact.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-800 hover:text-emerald-700"
            >
              visiontact.com
            </a>
            <a
              href="https://saqibmasood.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-800 hover:text-emerald-700"
            >
              saqibmasood.com
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()}{" "}
            <a
              href="https://visiontact.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-700 hover:underline"
            >
              VisionTact
            </a>{" "}
            (visiontact.com). All Rights Reserved.
          </p>
          <p>
            Concept by{" "}
            <a
              href="https://saqibmasood.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-700 hover:underline"
            >
              Saqib Masood
            </a>{" "}
            (saqibmasood.com) · Engineered for Islamabad &amp; Rawalpindi
          </p>
        </div>
      </div>
    </footer>
  );
}
