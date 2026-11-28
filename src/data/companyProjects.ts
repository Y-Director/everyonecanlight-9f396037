import madamImage from "@/assets/madam/madam-episode-1.jpg.asset.json";
import shiftTheLightImage from "@/assets/masterclass/g-IMG_4093.jpg.asset.json";
import framexpoImage from "@/assets/articles/framexpo/cover.webp.asset.json";
import shuttlersImage from "@/assets/company/shuttlers.webp.asset.json";
import tradegridImage from "@/assets/company/tradegrid.webp.asset.json";
import leafAfricaImage from "@/assets/company/leaf-africa.webp.asset.json";
import shuttlersBts1 from "@/assets/company/shuttlers-bts-1.webp.asset.json";
import shuttlersBts2 from "@/assets/company/shuttlers-bts-2.webp.asset.json";
import shuttlersBts3 from "@/assets/company/shuttlers-bts-3.webp.asset.json";
import shuttlersBts4 from "@/assets/company/shuttlers-bts-4.webp.asset.json";
import shuttlersBts5 from "@/assets/company/shuttlers-bts-5.webp.asset.json";
import tradegridBts1 from "@/assets/company/tradegrid-bts-1.webp.asset.json";
import tradegridBts2 from "@/assets/company/tradegrid-bts-2.webp.asset.json";
import tradegridBts3 from "@/assets/company/tradegrid-bts-3.webp.asset.json";
import tradegridBts4 from "@/assets/company/tradegrid-bts-4.webp.asset.json";
import tradegridBts5 from "@/assets/company/tradegrid-bts-5.webp.asset.json";
import tradegridBts6 from "@/assets/company/tradegrid-bts-6.webp.asset.json";
import leafAfricaBts1 from "@/assets/company/leaf-africa-bts-1.webp.asset.json";
import leafAfricaBts2 from "@/assets/company/leaf-africa-bts-2.webp.asset.json";
import leafAfricaBts3 from "@/assets/company/leaf-africa-bts-3.webp.asset.json";
import leafAfricaBts4 from "@/assets/company/leaf-africa-bts-4.webp.asset.json";
import leafAfricaBts5 from "@/assets/company/leaf-africa-bts-5.webp.asset.json";

export type CompanyProject = {
  slug: string;
  title: string;
  category: string;
  contribution: string;
  year?: string;
  image?: string;
  imageAlt?: string;
  href?: string;
  external?: boolean;
  summary: string;
  clients: string[];
  productionCompany?: string;
  collaborators: { name: string; role?: string }[];
  behindTheScenes: { image: string; alt: string; caption?: string; orientation?: "landscape" | "portrait" }[];
};

export const companyProjects: CompanyProject[] = [
  {
    slug: "shuttlers-tenacity",
    title: "Shuttlers' TENacity",
    summary: "Everyone Can Light handled the documentary lighting for Shuttlers' TENacity.",
    clients: ["Shuttlers"],
    productionCompany: "Patayo Studios",
    collaborators: [],
    behindTheScenes: [
      {
        image: shuttlersBts1.url,
        alt: "Two people seated in armchairs during a Shuttlers interview, camera on a dolly in the foreground",
        orientation: "portrait",
      },
      {
        image: shuttlersBts2.url,
        alt: "A man in an orange agbada seated for his interview while a camera operator works the dolly",
        orientation: "landscape",
      },
      {
        image: shuttlersBts3.url,
        alt: "The crew gathered around a white conference table during a Shuttlers interview setup",
        orientation: "landscape",
      },
      {
        image: shuttlersBts4.url,
        alt: "A woman seated on the Shuttlers set in front of colourful arch backdrops, camera operator in the foreground",
        orientation: "portrait",
      },
      {
        image: shuttlersBts5.url,
        alt: "A woman in a red floral dress performing for camera on a dolly track under a softbox",
        orientation: "landscape",
      },
    ],
    category: "Documentary",
    contribution: "Documentary Lighting",
    image: shuttlersImage.url,
    imageAlt: "A scene from the Shuttlers' TENacity documentary",
    href: "https://youtu.be/dgVlMhpmh8g",
    external: true,
  },
  {
    slug: "tradegrid-5-year-anniversary",
    title: "TradeGrid 5 Year Anniversary",
    summary: "Everyone Can Light handled the documentary lighting for TradeGrid's 5 Year Anniversary documentary.",
    clients: ["TradeGrid"],
    productionCompany: "Fildom",
    collaborators: [],
    behindTheScenes: [
      {
        image: tradegridBts1.url,
        alt: "A crew member standing beside a cabinet in the TradeGrid office, brand posters on the wall and a light on a stand",
        orientation: "portrait",
      },
      {
        image: tradegridBts2.url,
        alt: "A woman seated on a black sofa for her interview, boom mic overhead and a warm lamp behind her",
        orientation: "portrait",
      },
      {
        image: tradegridBts3.url,
        alt: "A woman in pink interviewed at a desk against a red office wall, camera and softbox in the foreground",
        orientation: "portrait",
      },
      {
        image: tradegridBts4.url,
        alt: "Crew filming a seated interview in a glass-walled office with a large light on a stand",
        orientation: "portrait",
      },
      {
        image: tradegridBts5.url,
        alt: "The crew at a long desk with a monitor showing four camera feeds and a softbox overhead",
        orientation: "portrait",
      },
      {
        image: tradegridBts6.url,
        alt: "A large diffused softbox lighting a seated interview against a patterned wall",
        orientation: "portrait",
      },
    ],
    category: "Documentary",
    contribution: "Documentary Lighting",
    image: tradegridImage.url,
    imageAlt: "A scene from the TradeGrid 5 Year Anniversary documentary",
    href: "https://youtu.be/KcgzzB8Sh88",
    external: true,
  },
  {
    slug: "leaf-africa-documentary-storytelling",
    title: "LEAF Africa Documentary Storytelling",
    summary: "Everyone Can Light handled the documentary lighting for LEAF Africa's documentary storytelling project.",
    clients: ["LEAF Africa"],
    productionCompany: "Noir HQ",
    collaborators: [],
    behindTheScenes: [
      {
        image: leafAfricaBts1.url,
        alt: "A man in a patterned shirt in the foreground while a woman in pink works at a white marble desk, boom mic and softbox on the set",
        orientation: "landscape",
      },
      {
        image: leafAfricaBts2.url,
        alt: "Three men seated at a table in a living room set, a large overhead softbox on a stand and a tripod in the foreground",
        orientation: "portrait",
      },
      {
        image: leafAfricaBts3.url,
        alt: "A woman in a cream top seated for her interview under an overhead softbox, camera with teleprompter in the foreground",
        orientation: "portrait",
      },
      {
        image: leafAfricaBts4.url,
        alt: "A man in dark clothing seated by a balcony window being filmed, softbox on a stand and camera on a tripod",
        orientation: "portrait",
      },
      {
        image: leafAfricaBts5.url,
        alt: "A man in glasses seated behind a camera with a teleprompter, a large diffused light at the left and curtains behind",
        orientation: "portrait",
      },
    ],
    category: "Documentary",
    contribution: "Documentary Lighting",
    image: leafAfricaImage.url,
    imageAlt: "A scene from the LEAF Africa documentary storytelling project",
    href: "https://youtu.be/m5kR9BSgwTU",
    external: true,
  },
  {
    slug: "madam",
    title: "MADAM",
    summary: "Everyone Can Light contributed lighting and production to MADAM, an original series.",
    clients: [],
    collaborators: [],
    behindTheScenes: [],
    category: "Original Series",
    contribution: "Lighting and Production",
    year: "2026",
    image: madamImage.url,
    imageAlt: "MADAM Episode 1, an original YouTube series from Everyone Can Light",
    href: "https://youtu.be/5H9CPGe7D6U",
    external: true,
  },
  {
    slug: "shift-the-light-2025",
    title: "Shift The Light 2025",
    summary: "Everyone Can Light led creative direction and training for Shift The Light 2025, a practical lighting education project.",
    clients: [],
    collaborators: [],
    behindTheScenes: [],
    category: "Lighting Education",
    contribution: "Creative Direction and Training",
    year: "2025",
    image: shiftTheLightImage.url,
    imageAlt: "A practical lighting session during Shift The Light 2025",
    href: "/masterclass",
  },
  {
    slug: "framexpo-west-africa-2026",
    title: "FramEXPO West Africa 2026",
    summary: "Everyone Can Light provided editorial coverage of FramEXPO West Africa 2026, exploring lighting technology and the people shaping the industry.",
    clients: [],
    collaborators: [],
    behindTheScenes: [],
    category: "Industry Partnership",
    contribution: "Editorial",
    year: "2026",
    image: framexpoImage.url,
    imageAlt: "The Everyone Can Light team at FramEXPO West Africa 2026",
    href: "/articles/framexpo-west-africa-2026-future-of-lighting-technology",
  },
];
