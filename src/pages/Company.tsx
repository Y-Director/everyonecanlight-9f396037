import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import Seo from "@/components/Seo";
import SiteFooter from "@/components/SiteFooter";
import SiteNav from "@/components/SiteNav";
import { companyProjects, type CompanyProject } from "@/data/companyProjects";

const ProjectCard = ({ project }: { project: CompanyProject }) => {
  const cardClassName =
    "group relative block aspect-[4/3] overflow-hidden rounded-xl bg-[hsl(var(--surface))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--action))] focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:aspect-[16/11]";

  const contents = (
    <>
      {project.image ? (
        <img
          src={project.image}
          alt={project.imageAlt ?? project.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(120% 90% at 18% 8%, hsl(var(--accent-lime) / 0.34), transparent 62%), linear-gradient(158deg, hsl(var(--surface)) 18%, hsl(var(--background)) 92%)",
          }}
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/5 to-background/95"
        aria-hidden="true"
      />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5">
        <span className="rounded-full border border-foreground/20 bg-background/55 px-3 py-1.5 text-[11px] font-medium tracking-wide text-foreground backdrop-blur-md">
          {project.category}
        </span>
        {project.href ? (
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 bg-background/55 text-foreground backdrop-blur-md transition-colors group-hover:border-[hsl(var(--action))] group-hover:bg-[hsl(var(--action))] group-hover:text-[hsl(var(--action-foreground))]">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : (
          <span className="h-9 w-9" aria-hidden="true" />
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="text-2xl font-medium leading-tight tracking-tight text-foreground sm:text-[28px]">
              {project.title}
            </h3>
            <p className="mt-2 text-sm text-foreground/70">{project.contribution}</p>
          </div>
          {project.year ? (
            <span className="shrink-0 pb-0.5 text-xs tabular-nums text-foreground/60">{project.year}</span>
          ) : (
            <span className="shrink-0" aria-hidden="true" />
          )}
        </div>
      </div>
    </>
  );

  if (!project.href) {
    return (
      <div className={cardClassName} aria-label={project.title}>
        {contents}
      </div>
    );
  }

  if (project.external) {
    return (
      <a
        href={project.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cardClassName}
        aria-label={`${project.title} — opens on YouTube`}
      >
        {contents}
      </a>
    );
  }

  return (
    <Link to={project.href} className={cardClassName} aria-label={`View ${project.title}`}>
      {contents}
    </Link>
  );
};

const Company = () => (
  <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
    <div
      className="pointer-events-none absolute inset-0 opacity-25"
      style={{
        backgroundImage:
          "linear-gradient(hsl(var(--grid-line)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--grid-line)) 1px, transparent 1px)",
        backgroundSize: "120px 120px",
      }}
      aria-hidden="true"
    />

    <div className="relative z-10 flex min-h-screen flex-col">
      <Seo
        title="Our Work and Creative Partnerships | Everyone Can Light"
        description="Explore Everyone Can Light's portfolio: production lighting, original creator stories, lighting education and creative industry partnerships in Lagos and beyond."
        path="/company"
        image={companyProjects.find((project) => project.image)?.image}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Everyone Can Light — Company and Selected Work",
          url: "https://everyonecanlight.co/company",
          description: "Selected productions, educational projects and creative partnerships from Everyone Can Light.",
        }}
      />
      <SiteNav />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 sm:px-8">
        <header className="grid gap-10 border-b border-foreground/10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[hsl(var(--accent-lime))]">
              Company / Selected work
            </p>
            <h1 className="mt-6 max-w-[720px] text-5xl font-medium leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Work that brings stories to light.
            </h1>
          </div>
          <div className="flex max-w-lg flex-col justify-end lg:ml-auto">
            <p className="text-base leading-relaxed text-foreground/65 sm:text-lg">
              We collaborate with creators, productions and communities to shape images, share knowledge and move African storytelling forward.
            </p>
            <a
              href="mailto:hello@everyonecanlight.co?subject=Project%20collaboration"
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-medium text-foreground underline decoration-[hsl(var(--cta))] decoration-2 underline-offset-4 transition-opacity hover:opacity-75"
            >
              Start a project with us
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </header>

        <section aria-labelledby="selected-work" className="py-12 sm:py-16">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <h2 id="selected-work" className="text-2xl font-medium tracking-tight sm:text-3xl">
                Selected projects
              </h2>
              <p className="mt-2 text-sm text-foreground/50">Productions, partnerships and ideas we have helped bring to life.</p>
            </div>
            <span className="shrink-0 text-xs tabular-nums text-foreground/45">
              {String(companyProjects.length).padStart(2, "0")} projects
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {companyProjects.map((project) => (
              <ProjectCard key={project.title} project={project} />
            ))}
          </div>
        </section>

        <section className="mb-16 rounded-2xl border border-foreground/10 bg-[hsl(var(--surface))] px-6 py-10 sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-12">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[hsl(var(--accent-lime))]">Your next production</p>
            <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">Let’s make it look its best.</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/55 sm:text-base">
              From a focused creator setup to a full production, we can help you find and shape the right light.
            </p>
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
            <Link
              to="/light-house"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[hsl(var(--action))] px-5 py-3 text-sm font-semibold text-[hsl(var(--action-foreground))] transition-opacity hover:opacity-90"
            >
              Explore Light House
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="mailto:hello@everyonecanlight.co?subject=Production%20enquiry"
              className="inline-flex items-center justify-center rounded-md border border-foreground/20 px-5 py-3 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5"
            >
              Talk to our team
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  </div>
);

export default Company;
