import type { Metadata } from "next";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import { buildFlowTactStructuredData } from "@/lib/seo-schema";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.APP_URL ||
  "https://flowtact.visiontact.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: "/images/flowtact-logo.jpg",
    apple: "/images/flowtact-logo.jpg",
  },
  title: {
    default: "FlowTact Islamabad – AI Traffic Prediction by VisionTact",
    template: "%s | FlowTact Islamabad by VisionTact",
  },
  description:
    "Predict Islamabad & Rawalpindi traffic bottlenecks across Faizabad, Zero Point, Srinagar Highway, and Expressway. A VisionTact product conceptualized by Saqib Masood.",
  keywords: [
    "Islamabad traffic prediction",
    "Islamabad live traffic map",
    "Faizabad interchange traffic",
    "Zero Point Islamabad traffic",
    "Srinagar Highway traffic alerts",
    "Islamabad Expressway congestion",
    "Red Zone Islamabad road closures",
    "ITP diversion routes Islamabad",
    "FlowTact Islamabad",
    "VisionTact",
    "visiontact.com",
    "Saqib Masood",
    "saqibmasood.com",
    "smart city mobility Pakistan",
  ],
  authors: [
    { name: "Saqib Masood", url: "https://saqibmasood.com" },
    { name: "VisionTact", url: "https://visiontact.com" },
  ],
  creator: "Saqib Masood (saqibmasood.com)",
  publisher: "VisionTact (visiontact.com)",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: SITE_URL,
    siteName: "FlowTact Islamabad by VisionTact",
    title: "FlowTact Islamabad – AI Traffic Pattern Prediction by VisionTact",
    description:
      "Real-time Islamabad traffic forecasting, Google Maps detour routing, and VIP diversion intelligence for twin-city commuters and analysts. Built by VisionTact & Saqib Masood.",
    images: [
      {
        url: "/images/islamabad-hero-corridor.jpg",
        width: 1408,
        height: 768,
        alt: "FlowTact Islamabad — Srinagar Highway and Margalla Hills corridor intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FlowTact Islamabad – AI Traffic Prediction by VisionTact",
    description:
      "Anticipate Faizabad, Zero Point, and Srinagar Highway gridlock before leaving. Conceptualized by Saqib Masood (saqibmasood.com) at VisionTact (visiontact.com).",
    images: ["/images/islamabad-hero-corridor.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "geo.region": "PK-IS",
    "geo.placename": "Islamabad, Pakistan",
    "geo.position": "33.6844;73.0479",
    ICBM: "33.6844, 73.0479",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const structuredData = buildFlowTactStructuredData(SITE_URL);

  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
