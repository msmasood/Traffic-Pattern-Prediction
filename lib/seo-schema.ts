import { ISLAMABAD_FAQ_ITEMS } from "@/lib/islamabad-corridors";

export function buildFlowTactStructuredData(baseUrl: string) {
  const normalizedUrl = baseUrl.replace(/\/$/, "");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": `${normalizedUrl}/#webapp`,
        name: "FlowTact Islamabad",
        alternateName: "FlowTact Islamabad by VisionTact",
        url: normalizedUrl,
        applicationCategory: "NavigationApplication",
        operatingSystem: "All",
        browserRequirements: "Requires JavaScript and modern web browser",
        inLanguage: "en-PK",
        description:
          "Real-time Islamabad traffic pattern prediction, Google Maps corridor routing, VIP diversion playbooks, and twin-city congestion analytics for Islamabad and Rawalpindi, Pakistan. A product of VisionTact conceptualized by Saqib Masood.",
        featureList: [
          "Live Google Maps traffic monitoring across Islamabad and Rawalpindi corridors",
          "24-hour sequence forecasting for Faizabad, Zero Point, Srinagar Highway, and Islamabad Expressway",
          "Smart detour planning with ITP bypasses (Margalla Road, Ninth Avenue, Park Road)",
          "Firebase-backed crowd-verified VIP closure and roadblock reporting",
          "Twin-city corridor reliability analytics and CSV exports",
        ],
        creator: {
          "@id": "https://saqibmasood.com/#person",
        },
        publisher: {
          "@id": "https://visiontact.com/#organization",
        },
        areaServed: {
          "@id": `${normalizedUrl}/#islamabad-place`,
        },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "PKR",
        },
      },
      {
        "@type": "Organization",
        "@id": "https://visiontact.com/#organization",
        name: "VisionTact",
        url: "https://visiontact.com",
        description:
          "AI product studio, model lab, and enterprise AI engineering practice operating across Islamabad, UAE, and Houston—creators of FlowTact Islamabad, VoiceTact, and PeopleSage.",
        founder: {
          "@id": "https://saqibmasood.com/#person",
        },
        sameAs: ["https://visiontact.com"],
      },
      {
        "@type": "Person",
        "@id": "https://saqibmasood.com/#person",
        name: "Saqib Masood",
        url: "https://saqibmasood.com",
        jobTitle: "Founder & AI Product Builder",
        worksFor: {
          "@id": "https://visiontact.com/#organization",
        },
        description:
          "Founder, entrepreneur, and AI product architect behind VisionTact and the concept creator of FlowTact Islamabad.",
        sameAs: ["https://saqibmasood.com"],
      },
      {
        "@type": "Place",
        "@id": `${normalizedUrl}/#islamabad-place`,
        name: "Islamabad Capital Territory, Pakistan",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Islamabad",
          addressRegion: "Islamabad Capital Territory",
          addressCountry: "PK",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 33.6844,
          longitude: 73.0479,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${normalizedUrl}/#faq`,
        mainEntity: ISLAMABAD_FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };
}
