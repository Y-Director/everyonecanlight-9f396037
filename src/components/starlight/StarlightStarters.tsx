import { useState } from "react";
import { ArrowLeft, ClipboardCheck, ImagePlus, Lightbulb, Wrench } from "lucide-react";
import type { StarlightMode } from "@/lib/starlightGear";

const QUICK_FIXES = [
  "Glare on glasses",
  "Skin looks green or muddy",
  "Light flickers on camera",
  "Subject blends into the background",
  "Harsh shadows on the face",
  "Room is too small for a softbox",
  "Video looks dark and noisy",
];

const PLANNER_STEPS = [
  {
    key: "Shooting",
    question: "What are you shooting?",
    options: ["Podcast", "Talking head", "Interview", "Product video", "Beauty or skincare", "Short film or music video"],
  },
  {
    key: "Space",
    question: "What is the space like?",
    options: ["Bedroom or small room", "Living room with windows", "Open office", "Studio", "Outdoors"],
  },
  {
    key: "Gear and budget",
    question: "What are you working with?",
    options: ["No lights yet, tight budget", "No lights yet, flexible budget", "I own one light", "I own a few lights"],
  },
];

const chip =
  "rounded-full border border-border bg-transparent px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:border-[hsl(var(--action))] hover:bg-[hsl(var(--action)/0.15)]";

type Props = {
  faqs: string[];
  hasGear: boolean;
  onAsk: (text: string, mode?: StarlightMode) => void;
  onPickImage: () => void;
};

/** The empty-chat screen: guided ways into Starlight before any typing. */
export const StarlightStarters = ({ faqs, hasGear, onAsk, onPickImage }: Props) => {
  const [view, setView] = useState<"home" | "planner" | "fixes">("home");
  const [answers, setAnswers] = useState<string[]>([]);

  const back = (
    <button
      type="button"
      onClick={() => {
        setView("home");
        setAnswers([]);
      }}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-3.5" /> Back
    </button>
  );

  if (view === "planner") {
    const step = PLANNER_STEPS[answers.length];
    return (
      <div className="space-y-3">
        {back}
        <p className="text-xs text-muted-foreground">
          Step {answers.length + 1} of {PLANNER_STEPS.length}
        </p>
        <p className="text-sm font-medium text-foreground">{step.question}</p>
        <div className="flex flex-wrap gap-2">
          {step.options.map((option) => (
            <button
              key={option}
              type="button"
              className={chip}
              onClick={() => {
                const next = [...answers, option];
                if (next.length < PLANNER_STEPS.length) return setAnswers(next);
                onAsk(
                  `Plan my lighting setup.\n${next.map((a, i) => `- ${PLANNER_STEPS[i].key}: ${a}`).join("\n")}`,
                  "planner",
                );
              }}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (view === "fixes") {
    return (
      <div className="space-y-3">
        {back}
        <p className="text-sm font-medium text-foreground">What is going wrong on set?</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_FIXES.map((fix) => (
            <button key={fix} type="button" className={chip} onClick={() => onAsk(`Quick fix: ${fix}`, "production")}>
              {fix}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const starters = [
    { icon: Lightbulb, label: "Plan my setup", hint: "3 quick questions", run: () => setView("planner") },
    { icon: Wrench, label: "Fix a problem on set", hint: "Fast, step by step", run: () => setView("fixes") },
    { icon: ImagePlus, label: "Recreate a look", hint: "Share a reference frame", run: onPickImage },
    ...(hasGear
      ? [{
          icon: ClipboardCheck,
          label: "Check my Gear List",
          hint: "See what is missing",
          run: () => onAsk("Check my Gear List. What am I missing for a safe, complete setup?", "audit"),
        }]
      : []),
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Hey creator ✨ Tell me what you are shooting, or pick a place to start.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {starters.map(({ icon: Icon, label, hint, run }) => (
          <button
            key={label}
            type="button"
            onClick={run}
            title={hint}
            className="flex items-center gap-2 rounded-2xl border border-border px-3 py-2.5 text-left transition-colors hover:border-[hsl(var(--action))] hover:bg-[hsl(var(--action)/0.1)]"
          >
            <Icon className="size-4 shrink-0 text-[hsl(var(--action))]" />
            <span className="text-xs font-medium leading-tight text-foreground">{label}</span>
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Or ask a common question</p>
        <div className="flex flex-wrap gap-2">
          {faqs.map((faq) => (
            <button key={faq} type="button" onClick={() => onAsk(faq)} className={chip}>
              {faq}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
