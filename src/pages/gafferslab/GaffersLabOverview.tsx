import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GAFFERSLAB_OPEN } from "@/lib/gafferslab";

const facts = [
  { value: "6 weeks", label: "Intensive programme" },
  { value: "10", label: "Modules" },
  { value: "20", label: "Questions per assessment" },
  { value: "85%", label: "Pass mark to move on" },
];

const steps = [
  { title: "Apply", text: GAFFERSLAB_OPEN ? "Create an account and send a short application. Every place in the lab is reviewed and confirmed." : "Once applications open, you will send a short application. Every place in the lab is reviewed and confirmed." },
  { title: "Learn", text: "Work through 10 modules. Each one has 2 to 3 courses and articles on lighting, technical setups, controls and teamwork." },
  { title: "Get assessed", text: "Every module ends with a 20-question assessment: 10 objective and 10 typed answers, marked instantly." },
  { title: "Move forward", text: "Score 85% or more to unlock the next module. If you miss it, retake with reshuffled and new questions." },
];

/** Public introduction to GaffersLab, shown as a tab on Learn. */
const GaffersLabOverview = () => (
  <section className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-8 sm:py-16">
    {!GAFFERSLAB_OPEN && (
      <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-foreground/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em]">
        <span className="h-1.5 w-1.5 rounded-full bg-action" aria-hidden="true" />
        Coming soon
      </span>
    )}
    <p className="text-xs uppercase tracking-[0.2em] text-foreground/50">Powered by Everyone Can Light</p>
    <h2 className="mt-3 max-w-3xl text-4xl font-medium tracking-tight sm:text-5xl">GaffersLab</h2>
    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/70">
      A 6-week intensive lighting lab that takes complete beginners to set-ready. No technical experience needed: learn the
      full process of lighting, technical setups, controls and working as part of a crew.
    </p>
    {GAFFERSLAB_OPEN ? (
      <Button asChild size="lg" className="mt-8 rounded-full">
        <Link to="/gafferslab">
          Apply or log in
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    ) : (
      <p className="mt-8 max-w-2xl text-sm leading-relaxed text-foreground/60">
        Applications are not open yet. Here is a first look at how the lab will run.
      </p>
    )}

    <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 lg:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="bg-background p-6">
          <dd className="text-3xl font-medium tracking-tight">{fact.value}</dd>
          <dt className="mt-1 text-sm text-foreground/60">{fact.label}</dt>
        </div>
      ))}
    </dl>

    <h3 className="mt-16 text-2xl font-medium tracking-tight">How it works</h3>
    <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li key={step.title} className="rounded-2xl border border-foreground/10 bg-[hsl(var(--surface))] p-6">
          <span className="text-sm text-foreground/50">0{index + 1}</span>
          <p className="mt-3 text-lg font-medium">{step.title}</p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/65">{step.text}</p>
        </li>
      ))}
    </ol>
  </section>
);

export default GaffersLabOverview;
