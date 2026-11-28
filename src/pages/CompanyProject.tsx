import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Seo from "@/components/Seo";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { companyProjects } from "@/data/companyProjects";
import NotFound from "@/pages/NotFound";

export default function CompanyProject() {
  const { slug } = useParams();
  const project = companyProjects.find((item) => item.slug === slug);
  if (!project) return <NotFound />;
  const nextProject = companyProjects[(companyProjects.indexOf(project) + 1) % companyProjects.length];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={`${project.title} | Everyone Can Light`} description={project.summary} path={`/company/${project.slug}`} image={project.image} />
      <SiteNav />
      <main>
        <header className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 sm:py-14">
          <Button asChild variant="ghost" className="mb-8 -ml-3">
            <Link to="/company"><ArrowLeft />All projects</Link>
          </Button>
          <p className="text-sm text-muted-foreground">{project.category}{project.year ? ` / ${project.year}` : ""}</p>
          <h1 className="mt-4 max-w-5xl break-words text-4xl font-medium leading-tight sm:text-6xl">{project.title}</h1>
          <p className="mt-5 text-base text-muted-foreground">{project.contribution}</p>
        </header>

        {project.image && (
          <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
            <img src={project.image} alt={project.imageAlt ?? project.title} className="aspect-video w-full object-cover" fetchPriority="high" />
          </div>
        )}

        <section aria-labelledby="our-part" className="mx-auto grid max-w-[1600px] gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[2fr_1fr] lg:gap-24">
          <div>
            <h2 id="our-part" className="text-2xl font-medium sm:text-3xl">Our part in the story</h2>
            <p className="mt-6 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{project.summary}</p>
            {project.href && (
              <Button asChild variant="outline" className="mt-8">
                {project.external ? (
                  <a href={project.href} target="_blank" rel="noopener noreferrer"><Play />Watch the project<ArrowUpRight /></a>
                ) : (
                  <Link to={project.href}>Explore the project<ArrowRight /></Link>
                )}
              </Button>
            )}
          </div>
          <aside aria-labelledby="project-credits" className="space-y-6 border-t border-border pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <h2 id="project-credits" className="text-2xl font-medium">Credits</h2>
            <div>
              <p className="text-sm text-muted-foreground">{project.contribution}</p>
              <p className="mt-2 text-lg">Everyone Can Light</p>
            </div>
            {project.productionCompany && (
              <div><h3 className="text-sm font-medium text-muted-foreground">Production Company</h3><p className="mt-2 text-lg">{project.productionCompany}</p></div>
            )}
            {project.clients.length > 0 && (
              <div><h3 className="text-sm font-medium text-muted-foreground">Client</h3><ul className="mt-2 space-y-2">{project.clients.map((client) => <li key={client} className="text-lg">{client}</li>)}</ul></div>
            )}
            {project.collaborators.length > 0 && (
              <div><h3 className="text-sm font-medium text-muted-foreground">Collaborators</h3><ul className="mt-3 space-y-4">{project.collaborators.map((person) => <li key={`${person.name}-${person.role}`}>{person.role && <p className="mb-2 text-sm text-muted-foreground">{person.role}</p>}<p className="text-lg">{person.name}</p></li>)}</ul></div>
            )}
          </aside>
        </section>

        {project.behindTheScenes.length > 0 && (
          <section aria-labelledby="behind-the-scenes" className="mx-auto max-w-[1600px] border-t border-border px-5 py-12 sm:px-8 sm:py-16">
            <Carousel opts={{ align: "start" }} aria-label={`${project.title} behind the scenes`}>
              <div className="mb-8 flex items-center justify-between gap-4">
                <h2 id="behind-the-scenes" className="text-2xl font-medium sm:text-3xl">Behind the scenes</h2>
                <div className="flex shrink-0 gap-2">
                  <CarouselPrevious className="static translate-x-0 translate-y-0" title="Previous photo" />
                  <CarouselNext className="static translate-x-0 translate-y-0" title="Next photo" />
                </div>
              </div>
              <CarouselContent>
                {project.behindTheScenes.map((photo, index) => (
                  <CarouselItem
                    key={`${photo.image}-${index}`}
                    className={photo.orientation === "portrait" ? "basis-[70%] sm:basis-1/2 lg:basis-[30%]" : "basis-[88%] sm:basis-2/3 lg:basis-[45%]"}
                  >
                    <figure>
                      <img src={photo.image} alt={photo.alt} loading="lazy" className="h-[300px] w-full object-cover sm:h-[380px] lg:h-[440px]" />
                      {photo.caption && <figcaption className="mt-3 text-sm text-muted-foreground">{photo.caption}</figcaption>}
                    </figure>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          </section>
        )}

        {nextProject && (
          <section className="border-t border-border">
            <Link to={`/company/${nextProject.slug}`} className="mx-auto flex max-w-[1600px] items-center justify-between gap-6 px-5 py-12 sm:px-8 sm:py-16">
              <div><p className="text-sm text-muted-foreground">Next project</p><h2 className="mt-3 text-2xl font-medium sm:text-4xl">{nextProject.title}</h2></div>
              <ArrowRight className="h-8 w-8 shrink-0" />
            </Link>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}