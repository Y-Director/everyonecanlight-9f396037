import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const facts = [
  { value: "3 months", label: "Learning internship" },
  { value: "10", label: "Modules" },
  { value: "20", label: "Questions per assessment" },
  { value: "85%", label: "Pass mark to move on" },
];

const steps = [
  { title: "Apply", text: "Create an account and send a short application. The ECL team approves each intern." },
  { title: "Learn", text: "Work through 10 modules. Each one has 2 to 3 courses and articles on lighting, technical setups, controls and teamwork." },
  { title: "Get assessed", text: "Every module ends with a 20-question assessment: 10 objective and 10 typed answers, marked instantly." },
  { title: "Move forward", text: "Score 85% or more to unlock the next module. If you miss it, retake with reshuffled and new questions." },
];

/** Public introduction to GaffersLab, shown as a tab on Learn. */
const GaffersLabOverview = () => (
  <section className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-8 sm:py-16">
    <p className="text-xs uppercase tracking-[0.2em] text-foreground/50">ECL incubation programme</p>
    <h2 className="mt-3 max-w-3xl text-4xl font-medium tracking-tight sm:text-5xl">GaffersLab</h2>
    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/70">
      A 3-month learning internship for people with no technical experience who want to join the Everyone Can Light team.
      Learn the full process of lighting, team collaboration, technical setups and controls.
    </p>
    <Button asChild size="lg" className="mt-8 rounded-full">
      <Link to="/gafferslab">
        Apply or log in
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>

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
