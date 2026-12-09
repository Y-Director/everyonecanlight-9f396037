import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CirclePlay, Play, Search, X } from "lucide-react";
import Seo from "@/components/Seo";
import CoursesTopBar from "@/components/courses/CoursesTopBar";
import crownAsset from "@/assets/courses/course-crown.png.asset.json";
import { courseVideos, posterFor, STUDIO_NAME } from "@/data/courses";
import { useAuthSession } from "@/hooks/useAuthSession";

const progressFor = (userId: string | undefined, slug: string) => {
  if (typeof window === "undefined" || !userId) return 0;
  const stored = Number(window.localStorage.getItem(`course-progress:${userId}:${slug}`));
  return Number.isFinite(stored) ? Math.min(100, Math.max(0, stored)) : 0;
};

const accessFilters = [
  { value: "all", label: "All" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Premium" },
] as const;

/** ECL Studio — open, searchable library of lessons. Sign-in is only asked on the lesson page. */
const Courses = ({ embedded = false }: { embedded?: boolean }) => {
  const { session } = useAuthSession();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const access = accessFilters.some((f) => f.value === params.get("access")) ? params.get("access")! : "all";

  const setParam = (key: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courseVideos.filter(
      (v) =>
        (access === "all" || v.access === access) &&
        (!q || [v.title, v.description, ...v.tags].join(" ").toLowerCase().includes(q)),
    );
  }, [query, access]);

  return (
    <div className={`${embedded ? "" : "min-h-screen"} bg-background text-foreground`}>
      {!embedded && (
        <Seo
          title={`${STUDIO_NAME} — Lighting Video Lessons for Creators`}
          description="Watch practical lighting video lessons from real productions: quick tips, shorts and full lessons for filmmakers, photographers and creators."
          path="/courses"
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: STUDIO_NAME,
            url: "https://everyonecanlight.co/courses",
            hasPart: courseVideos.map((v) => ({
              "@type": "VideoObject",
              name: v.title,
              description: v.description,
              url: `https://everyonecanlight.co/courses/${v.slug}`,
            })),
          }}
        />
      )}
      {!embedded && <CoursesTopBar session={session} />}

      <main className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-8">
        <h1 className="sr-only">{STUDIO_NAME}</h1>
        <div className="relative mx-auto max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setParam("q", e.target.value)}
            placeholder="Search lessons and setups"
            aria-label={`Search ${STUDIO_NAME}`}
            className="h-12 w-full rounded-full border border-foreground/10 bg-[hsl(var(--surface))] pl-11 pr-11 text-sm placeholder:text-foreground/40 focus:border-foreground/30 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setParam("q", "")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by access">
            {accessFilters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={access === f.value}
                onClick={() => setParam("access", f.value === "all" ? "" : f.value)}
                className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm transition-colors ${
                  access === f.value
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/15 text-foreground/70 hover:border-foreground/40 hover:text-foreground"
                }`}
              >
                {f.value === "paid" && <img src={crownAsset.url} alt="" className="h-3 w-3 object-contain" />}
                {f.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-foreground/60" aria-live="polite">
            {results.length} {results.length === 1 ? "result" : "results"}
          </p>
        </div>

        {results.length === 0 ? (
          <div className="grid min-h-[40vh] place-items-center text-center">
            <div>
              <p className="text-lg font-medium">
                {access === "paid" && !query ? "Premium lessons are on the way" : "Nothing matches that yet"}
              </p>
              <p className="mt-2 text-sm text-foreground/60">
                {access === "paid" && !query
                  ? "Everything here is free to watch for now."
                  : "Try a different word, or clear the filters."}
              </p>
            </div>
          </div>
        ) : (
          <section aria-label="Lessons" className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
            {results.map((v) => {
              const progress = progressFor(session?.user.id, v.slug);
              return (
                <Link
                  key={v.slug}
                  to={`/courses/${v.slug}`}
                  className="group mb-6 block break-inside-avoid rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                >
                  <span className="relative block overflow-hidden rounded-xl bg-[hsl(var(--surface))]">
                    <img
                      src={posterFor(v)}
                      alt=""
                      loading="lazy"
                      className="block min-h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-[hsl(var(--cta))] text-[hsl(var(--cta-foreground))]">
                        <Play className="h-4 w-4 translate-x-px fill-current" />
                      </span>
                    </span>
                    <span
                      className="absolute bottom-3 left-3 grid h-7 w-7 place-items-center rounded-full bg-background/85 text-[hsl(var(--cta))] backdrop-blur-sm"
                      title={v.access === "free" ? "Free" : "Premium"}
                      aria-label={v.access === "free" ? "Free" : "Premium"}
                      role="img"
                    >
                      {v.access === "free" ? (
                        <CirclePlay className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <img src={crownAsset.url} alt="" className="h-3 w-3 object-contain" />
                      )}
                    </span>
                    {progress > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20" aria-hidden="true">
                        <span className="block h-full bg-[hsl(var(--cta))]" style={{ width: `${progress}%` }} />
                      </span>
                    )}
                  </span>
                  <span className="mt-3 block text-xs text-foreground/60">
                    {v.tags.join(" · ")}
                  </span>
                  <span className="mt-1 block text-base font-medium leading-snug">{v.title}</span>
                </Link>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
};

export default Courses;
