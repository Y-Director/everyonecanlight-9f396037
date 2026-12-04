import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, CheckCircle2, Circle, PlayCircle } from "lucide-react";
import { useGaffersLab } from "@/components/gafferslab/GaffersLabLayout";
import { modulePassed, moduleUnlocked, PASS_MARK } from "@/lib/gafferslab";
import { Button } from "@/components/ui/button";

const GaffersLabModule = () => {
  const { position } = useParams();
  const { modules, lessons, done, attempts } = useGaffersLab();
  const module = modules.find((m) => String(m.position) === position);

  if (!module || !moduleUnlocked(modules, attempts, module.position)) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-8">
        <h1 className="text-2xl font-medium">{module ? "This module is still locked" : "Module not found"}</h1>
        {module && <p className="mt-2 text-foreground/60">Pass the assessment of the module before it to open this one.</p>}
        <Button asChild variant="outline" className="mt-6 rounded-full"><Link to="/gafferslab">Back to modules</Link></Button>
      </main>
    );
  }

  const moduleLessons = lessons.filter((l) => l.module_id === module.id);
  const allDone = moduleLessons.every((l) => done.has(l.id));
  const passed = modulePassed(attempts, module.id);
  const submitted = attempts.filter((a) => a.module_id === module.id && a.status === "submitted");
  const last = submitted[submitted.length - 1];
  const next = modules.find((m) => m.position === module.position + 1);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
      <Link to="/gafferslab" className="inline-flex items-center gap-1.5 text-sm text-foreground/60 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All modules
      </Link>
      <p className="mt-6 text-xs uppercase tracking-[0.15em] text-foreground/50">Module {module.position}</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight sm:text-4xl">{module.title}</h1>
      <p className="mt-3 text-foreground/65">{module.summary}</p>

      <h2 className="mt-10 text-lg font-medium">Lessons</h2>
      <ul className="mt-4 space-y-2">
        {moduleLessons.map((lesson) => (
          <li key={lesson.id}>
            <Link to={`/gafferslab/lessons/${lesson.id}`} className="flex items-center gap-4 rounded-xl border border-foreground/10 bg-[hsl(var(--surface))] p-4 transition hover:border-foreground/30">
              {done.has(lesson.id)
                ? <CheckCircle2 className="h-5 w-5 shrink-0 text-[hsl(var(--cta))]" aria-label="Completed" />
                : <Circle className="h-5 w-5 shrink-0 text-foreground/30" aria-label="Not completed" />}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{lesson.title}</p>
                <p className="mt-0.5 text-sm text-foreground/60">{lesson.summary}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs capitalize text-foreground/50">
                {lesson.kind === "course" ? <PlayCircle className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                {lesson.kind}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-2xl border border-foreground/10 p-6">
        <h2 className="text-lg font-medium">Module assessment</h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground/65">
          20 questions on this module: 10 objective and 10 typed answers. You need {PASS_MARK}% to unlock the next module.
        </p>
        {last && (
          <p className="mt-3 text-sm">
            Last score: <span className="font-medium">{last.score}%</span> ({last.correct_count} of {last.total})
            {passed ? " — passed" : " — not yet passed"}
          </p>
        )}
        {passed ? (
          next ? (
            <Button asChild className="mt-5 rounded-full"><Link to={`/gafferslab/modules/${next.position}`}>Continue to Module {next.position}</Link></Button>
          ) : (
            <p className="mt-4 font-medium">You have completed every GaffersLab module. Well done.</p>
          )
        ) : allDone ? (
          <Button asChild className="mt-5 rounded-full">
            <Link to={`/gafferslab/modules/${module.position}/assessment`}>{last ? "Retake assessment" : "Take assessment"}</Link>
          </Button>
        ) : (
          <p className="mt-4 text-sm text-foreground/50">Complete every lesson above to open the assessment.</p>
        )}
      </section>
    </main>
  );
};

export default GaffersLabModule;
