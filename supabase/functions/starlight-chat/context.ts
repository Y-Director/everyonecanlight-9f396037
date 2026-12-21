// Pure helpers for Starlight: what it is told about the catalogue and the
// visitor's gear list, and which message parts are allowed through.
import { PRICES } from "../_shared/rentalPrices.ts";

export type StarlightKnowledge = {
  catalogue: { id: string; name: string; category: string; watts?: number; stock?: number }[];
  kits: { slug: string; name: string; items: { id: string; name: string; qty: number }[] }[];
  lessons: { slug: string; title: string; access: string }[];
  articles: { slug: string; title: string }[];
};

export type StarlightMode = "planner" | "production" | "look" | "audit";

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Day rate charged at checkout; items the checkout cannot price are left out. */
export const checkoutPrice = (id: string, prices: Record<string, number> = PRICES) => {
  const price = prices[id];
  return typeof price === "number" && price > 0 ? price : undefined;
};

export const catalogueLines = (
  knowledge: StarlightKnowledge,
  prices: Record<string, number> = PRICES,
) =>
  knowledge.catalogue.flatMap((item) => {
    const price = checkoutPrice(item.id, prices);
    if (!price) return [];
    const watts = item.watts ? ` | ${item.watts}W` : "";
    const stock = item.stock ? ` | ${item.stock} owned` : "";
    return [`${item.id} | ${item.name} | ${item.category}${watts} | ${naira(price)}/day${stock}`];
  });

export const gearListSummary = (
  gearList: Record<string, number>,
  knowledge: StarlightKnowledge,
  prices: Record<string, number> = PRICES,
) => {
  const names = new Map(knowledge.catalogue.map((i) => [i.id, i]));
  let total = 0;
  const lines = Object.entries(gearList).flatMap(([id, qty]) => {
    const item = names.get(id);
    const price = checkoutPrice(id, prices);
    if (!item || !price || qty <= 0) return [];
    total += price * qty;
    return [`${qty} x ${item.name} (${item.category}) at ${naira(price)}/day each`];
  });
  return { lines, total };
};

const MODE_NOTES: Record<StarlightMode, string> = {
  planner:
    "The visitor used the Setup Planner. Reply with the SETUP PLAN format.",
  production:
    "The visitor tapped an on-set quick fix. Use PRODUCTION mode: no greeting, at most 3 short numbered actions to try right now, then one line on what to check on camera.",
  look:
    "The visitor shared a reference frame. Use the LOOK BREAKDOWN format.",
  audit:
    "The visitor asked for a gear list check. Use the GEAR LIST CHECK format.",
};

export const buildStarlightContext = (input: {
  knowledge?: StarlightKnowledge;
  gearList?: Record<string, number>;
  pageContext?: string;
  mode?: StarlightMode;
  prices?: Record<string, number>;
}) => {
  const { knowledge, gearList = {}, pageContext, mode, prices = PRICES } = input;
  const sections: string[] = [];

  if (pageContext) {
    sections.push(
      `## CURRENT USER CONTEXT\nThe user is currently on this part of the website: ${pageContext}. Use it to make your guidance feel situated, and suggest what they could do next there when relevant.`,
    );
  }

  if (knowledge) {
    const lines = catalogueLines(knowledge, prices);
    if (lines.length) {
      sections.push(
        `## LIGHT HOUSE CATALOGUE (live, rentable now)\nFormat: id | name | category | watts | day rate | units owned.\nThese day rates are the exact rates charged at checkout, so you may quote them. Recommend only gear from this list when suggesting a rental. "Units owned" is how many ECL has in total; whether they are free on a given date is confirmed when the visitor picks dates in the Gear List, so never promise a date.\n${lines.join("\n")}`,
      );
    }

    const kits = knowledge.kits.flatMap((kit) => {
      let total = 0;
      let pieces = 0;
      for (const item of kit.items) {
        const price = checkoutPrice(item.id, prices);
        if (!price) return [];
        total += price * item.qty;
        pieces += item.qty;
      }
      const items = kit.items.map((i) => `${i.qty} x ${i.name}`).join(", ");
      return [`${kit.name} | ${pieces} pieces | ${naira(total)}/day | link: /light-house?go=${kit.slug} | ${items}`];
    });
    if (kits.length) {
      sections.push(
        `## ECL GO KITS (ready-made, one tap to book)\n${kits.join("\n")}\nWhen a kit fits the shoot, recommend it with its markdown link before listing single items. Opening a kit link replaces the visitor's current gear list, so say so if they already have gear in it.`,
      );
    }

    if (knowledge.lessons.length) {
      sections.push(
        `## STUDIO VIDEO LESSONS\n${knowledge.lessons
          .map((l) => `${l.title} (${l.access === "paid" ? "premium" : "free"}) | /courses/${l.slug}`)
          .join("\n")}`,
      );
    }
    if (knowledge.articles.length) {
      sections.push(
        `## ARTICLES\n${knowledge.articles.map((a) => `${a.title} | /articles/${a.slug}`).join("\n")}\nWhen a lesson or article matches the question, link to it once with markdown. Never invent a lesson or article that is not listed.`,
      );
    }

    const { lines: cart, total } = gearListSummary(gearList, knowledge, prices);
    sections.push(
      cart.length
        ? `## THE VISITOR'S GEAR LIST RIGHT NOW\n${cart.join("\n")}\nTotal: ${naira(total)} per day.\nYou can see this list, so never ask what is in it. Do not suggest gear they already have in it.`
        : `## THE VISITOR'S GEAR LIST RIGHT NOW\nEmpty. Nothing has been added yet.`,
    );
  }

  if (mode) sections.push(`## THIS MESSAGE\n${MODE_NOTES[mode]}`);
  return sections.join("\n\n");
};

type Part = { type?: string; text?: string; mediaType?: string; url?: string; filename?: string };
type IncomingMessage = { id?: string; role?: string; parts?: Part[] };

const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_IMAGE_CHARS = 2_000_000;
export const MAX_TEXT_CHARS = 6_000;
/** Only the most recent reference frames are sent on to the model. */
export const IMAGES_KEPT = 2;

/** Keeps user and assistant text, plus inline images the visitor attached. */
export const sanitizeMessages = (messages: IncomingMessage[]) => {
  const cleaned = messages.flatMap((message, index) => {
    if (message.role !== "user" && message.role !== "assistant") return [];
    const parts = (message.parts ?? []).flatMap((part): Part[] => {
      if (part.type === "text" && typeof part.text === "string" && part.text.trim()) {
        return [{ type: "text", text: part.text.slice(0, MAX_TEXT_CHARS) }];
      }
      if (
        part.type === "file" &&
        message.role === "user" &&
        typeof part.url === "string" &&
        part.url.length <= MAX_IMAGE_CHARS &&
        IMAGE_DATA_URL.test(part.url)
      ) {
        const mediaType = part.url.slice(5, part.url.indexOf(";"));
        return [{ type: "file", mediaType, url: part.url }];
      }
      return [];
    });
    if (!parts.length) return [];
    return [{ id: message.id ?? `m${index}`, role: message.role, parts }];
  });

  let kept = 0;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const hasImage = cleaned[i].parts.some((p) => p.type === "file");
    if (!hasImage) continue;
    if (kept < IMAGES_KEPT) {
      kept++;
      continue;
    }
    const text = cleaned[i].parts.filter((p) => p.type === "text");
    cleaned[i].parts = [...text, { type: "text", text: "(An earlier reference image was shared here.)" }];
  }
  return cleaned;
};
