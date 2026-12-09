/** Signed-out visitors may open this many different ECL Studio items per window before sign-in is asked. */
export const GUEST_VIEW_LIMIT = 3;
export const GUEST_VIEW_WINDOW_MS = 24 * 60 * 60 * 1000;
const STORAGE_KEY = "studio-guest-views";

export type GuestView = { slug: string; at: number };

export const recentGuestViews = (views: GuestView[], now: number) =>
  views.filter((v) => now - v.at >= 0 && now - v.at < GUEST_VIEW_WINDOW_MS);

/** Re-opening something already watched in the window never counts again. */
export const canGuestWatch = (views: GuestView[], slug: string, now: number) => {
  const recent = recentGuestViews(views, now);
  return recent.some((v) => v.slug === slug) || recent.length < GUEST_VIEW_LIMIT;
};

export const recordGuestView = (views: GuestView[], slug: string, now: number) => {
  const recent = recentGuestViews(views, now);
  return recent.some((v) => v.slug === slug) ? recent : [...recent, { slug, at: now }];
};

export const readGuestViews = (): GuestView[] => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((v) => typeof v?.slug === "string" && typeof v?.at === "number")
      : [];
  } catch {
    return [];
  }
};

export const writeGuestViews = (views: GuestView[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(views));
  } catch {
    /* storage unavailable: the visitor simply is not counted */
  }
};
