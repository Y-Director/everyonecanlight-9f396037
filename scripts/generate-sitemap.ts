// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.

import { writeFileSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://everyonecanlight.co";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const articleSlugs = [
  "framexpo-west-africa-2026-future-of-lighting-technology",
  "softbox-vs-umbrella-which-should-i-buy-first",
  "how-to-light-a-small-room-for-video-with-just-2-lights",
  "best-lights-for-content-creators-in-2026",
  "why-your-videos-look-dark-and-how-to-fix-it",
  "different-types-of-lights-and-their-usage-for-beginners",
  "how-to-light-a-talking-head-video-with-1-single-light",
  "what-is-wattage-in-lighting",
];

const courseSlugs = [
  "how-to-stand-out-from-background",
  "lighting-placement-mistakes-to-avoid",
];

const entries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/light-house", changefreq: "weekly", priority: "0.9" },
  { path: "/lighting-equipment", changefreq: "weekly", priority: "0.9" },
  { path: "/learn", changefreq: "monthly", priority: "0.8" },
  { path: "/courses", changefreq: "weekly", priority: "0.8" },
  { path: "/articles", changefreq: "weekly", priority: "0.8" },
  { path: "/company", changefreq: "monthly", priority: "0.8" },
  ...["shuttlers-tenacity", "tradegrid-5-year-anniversary", "leaf-africa-documentary-storytelling", "madam", "shift-the-light-2025", "framexpo-west-africa-2026"].map((slug) => ({
    path: `/company/${slug}`,
    changefreq: "monthly" as const,
    priority: "0.7",
  })),
  { path: "/control-apps", changefreq: "monthly", priority: "0.7" },
  { path: "/masterclass", changefreq: "monthly", priority: "0.7" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/rental-terms", changefreq: "yearly", priority: "0.3" },

  ...articleSlugs.map((slug) => ({
    path: `/articles/${slug}`,
    changefreq: "monthly" as const,
    priority: "0.6",
  })),
  ...courseSlugs.map((slug) => ({
    path: `/courses/${slug}`,
    changefreq: "monthly" as const,
    priority: "0.6",
  })),
];

function generateSitemap(list: SitemapEntry[]) {
  const urls = list.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries));
console.log(`sitemap.xml written (${entries.length} entries)`);
