"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Chrome, ShieldCheck, Check, Loader2 } from "lucide-react";
import { useFirebase } from "@/components/providers/FirebaseProvider";
import flowtactLogo from "@/public/images/flowtact-logo.jpg";
import heroCorridorImg from "@/public/images/islamabad-hero-corridor.jpg";

interface LoginViewProps {
  redirectOnAuth?: boolean;
}

export default function LoginView({ redirectOnAuth = false }: LoginViewProps) {
  const router = useRouter();
  const { user, authReady, authError, signInWithGoogle } = useFirebase();
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (redirectOnAuth && authReady && user) {
      router.replace("/dashboard");
    }
  }, [redirectOnAuth, authReady, user, router]);

  async function handleGoogleLogin() {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 text-slate-900 lg:grid-cols-12">
      {/* Left Architectural Islamabad Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        <Image
          src={heroCorridorImg}
          alt="Islamabad boulevard leading toward Faisal Mosque and Margalla Hills at dusk"
          fill
          priority
          sizes="50vw"
          referrerPolicy="no-referrer"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/45" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src={flowtactLogo}
              alt="FlowTact Islamabad emblem"
              width={36}
              height={36}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg object-contain"
            />
            <span className="font-display text-xl font-bold tracking-tight text-white">
              FlowTact Islamabad
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Overview
          </Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-emerald-300">
            VisionTact Civic Mobility Platform · Islamabad &amp; Rawalpindi
          </p>
          <h1 className="mt-3 text-balance font-display text-4xl font-extrabold leading-tight tracking-tight text-white">
            Your twin-city traffic command workspace.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Sign in with your Google account to save daily Islamabad–Rawalpindi
            commutes, verify live VIP and Faizabad roadblock alerts, and run
            24-hour corridor forecasting calibrations.
          </p>

          <ul className="mt-7 space-y-3 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Cloud-synced personal commutes &amp; sector preferences</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Crowd-verified Red Zone, Serena &amp; Faizabad alerts</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Switchable Dark &amp; Daylight Command Center interface</span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-5 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()}{" "}
            <a
              href="https://visiontact.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-200 hover:underline"
            >
              VisionTact
            </a>
            . All Rights Reserved.
          </span>
          <span>
            Concept by{" "}
            <a
              href="https://saqibmasood.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-200 hover:underline"
            >
              Saqib Masood
            </a>
          </span>
        </div>
      </div>

      {/* Right Authentication Card */}
      <div className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src={flowtactLogo}
              alt="FlowTact Islamabad emblem"
              width={32}
              height={32}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-md object-contain"
            />
            <span className="font-display text-lg font-bold text-slate-900">
              FlowTact Islamabad
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-slate-600 hover:text-slate-950"
          >
            Back
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <Image
                src={flowtactLogo}
                alt="FlowTact Islamabad logo"
                width={40}
                height={40}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg object-contain"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-950">
                  Sign in to FlowTact
                </h2>
                <p className="text-xs text-slate-500">
                  Islamabad Traffic Intelligence · VisionTact
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600">
              Continue with your verified Google account to enter the live
              command workspace. Your commute routes and theme preferences sync
              securely with Cloud Firestore.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || !authReady}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {signingIn || !authReady ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Chrome className="h-4 w-4" />
              )}
              <span>
                {signingIn ? "Connecting to Google..." : "Continue with Google"}
              </span>
            </button>

            <div className="mt-6 flex items-start gap-2.5 border-t border-slate-100 pt-5 text-xs text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p className="leading-relaxed">
                Protected by Firebase Authentication and owner-isolated
                Firestore security rules. Private profile data is never exposed
                to other commuters.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Looking for public corridor research?{" "}
            <Link
              href="/"
              className="font-semibold text-emerald-700 hover:underline"
            >
              Explore the Islamabad overview
            </Link>
          </p>
        </div>

        <div className="text-center text-xs text-slate-500 lg:text-left">
          A product of{" "}
          <a
            href="https://visiontact.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-700 hover:underline"
          >
            visiontact.com
          </a>{" "}
          · Conceptualized by{" "}
          <a
            href="https://saqibmasood.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-slate-700 hover:underline"
          >
            saqibmasood.com
          </a>
        </div>
      </div>
    </div>
  );
}
