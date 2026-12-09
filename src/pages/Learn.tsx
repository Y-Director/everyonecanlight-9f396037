import { useSearchParams } from "react-router-dom";
import { FileText, Clapperboard, MonitorPlay, Lightbulb } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Articles from "@/pages/Articles";
import Masterclass from "@/pages/Masterclass";
import Courses from "@/pages/Courses";
import { STUDIO_NAME } from "@/data/courses";
import { GAFFERSLAB_OPEN } from "@/lib/gafferslab";
import GaffersLabOverview from "@/pages/gafferslab/GaffersLabOverview";

const learnTabs = [
  { value: "articles", label: "Articles", icon: FileText },
  { value: "courses", label: STUDIO_NAME, icon: MonitorPlay },
  { value: "masterclass", label: "Masterclass", icon: Clapperboard },
  { value: "gafferslab", label: "GaffersLab", icon: Lightbulb },
];

const Learn = () => {
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get("tab");
  const activeTab = learnTabs.some((tab) => tab.value === requestedTab)
    ? requestedTab ?? "articles"
    : "articles";

  const changeTab = (value: string) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value === "articles") next.delete("tab");
      else next.set("tab", value);
      return next;
    }, { preventScrollReset: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Seo
        title={`Learn Lighting — Articles, ${STUDIO_NAME}, Masterclass & GaffersLab`}
        description={`Explore lighting articles, practical guides, ${STUDIO_NAME} video lessons and setups, and Shift The Light Masterclass 2027 for filmmakers and content creators. Exact dates coming soon.`}
        path="/learn"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Learn Lighting",
          url: "https://everyonecanlight.co/learn",
          about: "Lighting articles, video lessons, setups and masterclasses for creators",
        }}
      />
      <SiteNav />
      <header className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-10 sm:px-8 sm:pt-12">
        <h1 className="text-4xl font-medium sm:text-5xl">Learn</h1>
      </header>
      <Tabs value={activeTab} onValueChange={changeTab} className="flex-1">
        <div className="sticky top-0 z-20 border-b border-foreground/15 bg-background">
          <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-8">
            <TabsList
              aria-label="Learn sections"
              className="grid h-auto w-full max-w-3xl grid-cols-4 items-end justify-start gap-1 rounded-none bg-transparent p-0 text-foreground/60 sm:gap-2"
            >
              {learnTabs.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="relative -mb-px h-14 min-w-0 gap-2 rounded-b-none rounded-t-lg border border-transparent px-1 py-3 text-xs tracking-normal shadow-none transition-colors hover:bg-foreground/5 hover:text-foreground data-[state=active]:border-foreground/15 data-[state=active]:border-b-background data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-none sm:px-6 sm:text-sm"
                >
                  <Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
                  {label}
                  {value === "gafferslab" && !GAFFERSLAB_OPEN && (
                    <span className="hidden rounded-full bg-foreground/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide lg:inline">Soon</span>
                  )}
                  <span className="absolute inset-x-5 top-0 h-0.5 bg-action opacity-0 [[data-state=active]_&]:opacity-100" aria-hidden="true" />
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </div>
        <TabsContent value="articles" className="mt-0"><Articles embedded /></TabsContent>
        <TabsContent value="courses" className="mt-0"><Courses embedded /></TabsContent>
        <TabsContent value="masterclass" className="mt-0"><Masterclass embedded /></TabsContent>
        <TabsContent value="gafferslab" className="mt-0"><GaffersLabOverview /></TabsContent>
      </Tabs>
      <SiteFooter />
    </div>
  );
};

export default Learn;
