import type { RentalItem } from "@/data/rentalCatalog";

/** Where Light House keeps the visitor's Gear List (item id -> quantity). */
export const GEAR_LIST_KEY = "ecl-gear-list";
/** Fired by Starlight so the open Light House page adds one unit itself. */
export const STARLIGHT_ADD_GEAR_EVENT = "starlight:add-gear";

export type StarlightMode = "planner" | "production" | "look" | "audit";

const GEAR_TOKEN = /\[\[gear:([a-z0-9]+)\]\]/g;

/**
 * Starlight marks gear she recommends as [[gear:id]]. This removes the marks
 * from the text (including one still being typed) and returns the ids in order.
 */
export const splitGearTokens = (raw: string) => {
  const ids: string[] = [];
  const text = raw
    .replace(GEAR_TOKEN, (_, id: string) => {
      if (!ids.includes(id)) ids.push(id);
      return "";
    })
    .replace(/\[\[?(g(e(a(r(:[a-z0-9]*\]?)?)?)?)?)?$/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
  return { text, ids };
};

export const readGearList = (): Record<string, number> => {
  try {
    const saved = JSON.parse(localStorage.getItem(GEAR_LIST_KEY) ?? "{}");
    const list: Record<string, number> = {};
    for (const [id, qty] of Object.entries(saved ?? {})) {
      const n = Math.floor(Number(qty));
      if (id.length <= 120 && n >= 1) list[id] = Math.min(n, 99);
    }
    return list;
  } catch {
    return {};
  }
};

/** Adds one unit while Light House is closed. False when every unit owned is already listed. */
export const addToStoredGearList = (id: string, stock?: number) => {
  const list = readGearList();
  const next = (list[id] ?? 0) + 1;
  if (stock !== undefined && next > stock) return false;
  try {
    localStorage.setItem(GEAR_LIST_KEY, JSON.stringify({ ...list, [id]: next }));
    return true;
  } catch {
    return false;
  }
};

export type StarlightData = {
  items: Map<string, RentalItem>;
  knowledge: {
    catalogue: { id: string; name: string; category: string; watts?: number; stock?: number }[];
    kits: { slug: string; name: string; items: { id: string; name: string; qty: number }[] }[];
    lessons: { slug: string; title: string; access: string }[];
    articles: { slug: string; title: string }[];
  };
};

let dataPromise: Promise<StarlightData> | null = null;

/** What Starlight is told about the site, loaded only when the chat is used. */
export const loadStarlightData = () => {
  dataPromise ??= Promise.all([
    import("@/data/rentalCatalog"),
    import("@/data/eclGo"),
    import("@/data/courses"),
    import("@/data/articles"),
  ])
    .then(([rental, go, courses, art]) => {
      const rentable = rental.rentalCatalog.filter((i) => !i.comingSoon);
      const allArticles = [
        ...art.articles,
        art.fixDarkVideosArticle,
        art.differentTypesArticle,
        art.talkingHead1LightArticle,
        art.whatIsWattageArticle,
      ];
      return {
        items: new Map(rentable.map((i) => [i.id, i])),
        knowledge: {
          catalogue: rentable.map((i) => ({
            id: i.id,
            name: i.name,
            category: i.category,
            ...(i.watts ? { watts: i.watts } : {}),
            ...(i.stock ? { stock: i.stock } : {}),
          })),
          kits: go.ECL_GO_KITS.map((kit) => ({
            slug: kit.slug,
            name: kit.name,
            items: Object.entries(go.kitCart(kit)).map(([id, qty]) => ({
              id,
              name: rental.getRentalItem(id)?.name ?? id,
              qty,
            })),
          })),
          lessons: courses.courseVideos.map((v) => ({ slug: v.slug, title: v.title, access: v.access })),
          articles: allArticles.map((a) => ({ slug: a.slug, title: a.title })),
        },
      };
    })
    .catch((error) => {
      dataPromise = null;
      throw error;
    });
  return dataPromise;
};

/** Shrinks a photo in the browser so a reference frame is quick to send. */
export const imageToDataUrl = async (file: File, maxSide = 1280) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that image.");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", 0.82);
};
