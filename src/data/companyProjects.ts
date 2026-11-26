import madamImage from "@/assets/madam/madam-episode-1.jpg.asset.json";
import shiftTheLightImage from "@/assets/masterclass/g-IMG_4093.jpg.asset.json";
import framexpoImage from "@/assets/articles/framexpo/cover.webp.asset.json";
import shuttlersImage from "@/assets/company/shuttlers.webp.asset.json";
import tradegridImage from "@/assets/company/tradegrid.webp.asset.json";
import leafAfricaImage from "@/assets/company/leaf-africa.webp.asset.json";

export type CompanyProject = {
  title: string;
  category: string;
  contribution: string;
  year?: string;
  image?: string;
  imageAlt?: string;
  href?: string;
  external?: boolean;
};

export const companyProjects: CompanyProject[] = [
  {
    title: "Shuttlers' TENacity",
    category: "Documentary",
    contribution: "Documentary lighting",
    image: shuttlersImage.url,
    imageAlt: "A scene from the Shuttlers' TENacity documentary",
    href: "https://youtu.be/dgVlMhpmh8g",
    external: true,
  },
  {
    title: "TradeGrid 5 Year Anniversary",
    category: "Documentary",
    contribution: "Documentary lighting",
    image: tradegridImage.url,
    imageAlt: "A scene from the TradeGrid 5 Year Anniversary documentary",
    href: "https://youtu.be/KcgzzB8Sh88",
    external: true,
  },
  {
    title: "LEAF Africa Documentary Storytelling",
    category: "Documentary",
    contribution: "Documentary lighting",
    image: leafAfricaImage.url,
    imageAlt: "A scene from the LEAF Africa documentary storytelling project",
    href: "https://youtu.be/m5kR9BSgwTU",
    external: true,
  },
  {
    title: "MADAM",
    category: "Original series",
    contribution: "Lighting and production",
    year: "2026",
    image: madamImage.url,
    imageAlt: "MADAM Episode 1, an original YouTube series from Everyone Can Light",
    href: "https://youtu.be/5H9CPGe7D6U",
    external: true,
  },
  {
    title: "Shift The Light 2025",
    category: "Lighting education",
    contribution: "Creative direction and training",
    year: "2025",
    image: shiftTheLightImage.url,
    imageAlt: "A practical lighting session during Shift The Light 2025",
    href: "/masterclass",
  },
  {
    title: "FramEXPO West Africa 2026",
    category: "Industry partnership",
    contribution: "Editorial and event coverage",
    year: "2026",
    image: framexpoImage.url,
    imageAlt: "The Everyone Can Light team at FramEXPO West Africa 2026",
    href: "/articles/framexpo-west-africa-2026-future-of-lighting-technology",
  },
];
