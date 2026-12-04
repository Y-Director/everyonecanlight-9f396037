import { Link } from "react-router-dom";
import { CheckCircle2, ChevronRight, Lock } from "lucide-react";
import { useGaffersLab } from "@/components/gafferslab/GaffersLabLayout";
import { moduleProgress, modulePassed, moduleUnlocked } from "@/lib/gafferslab";
import { Progress } from "@/components/ui/progress";

const GaffersLabDashboard = () => {
  const { member, modules, lessons, done, attempts } = useGaffersLab();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Welcome, {member.full_name.split(" ")[0]}</h1>
      <p className="mt-2 text-foreground/60">Pass each module's assessment with 85% or more to unlock the next one.</p>

      <ol className="mt-10 space-y-3">
        {modules.map((module) => {
          const unlocked = moduleUnlocked(modules, attempts, module.position);
          const passed = modulePassed(attempts, module.id);
          const moduleLessons = lessons.filter((l) => l.module_id === module.id);
          const value = moduleProgress(moduleLessons, done, passed);
          const card = (
            <div className={`flex items-center gap-4 rounded-2xl border border-foreground/10 bg-[hsl(var(--surface))] p-5 transition ${unlocked ? "hover:border-foreground/30" : "opacity-55"}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-foreground/15 text-sm font-medium">
                {passed ? <CheckCircle2 className="h-5 w-5 text-[hsl(var(--cta))]" aria-label="Passed" /> : unlocked ? module.position : <Lock className="h-4 w-4" aria-label="Locked" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-[0.15em] text-foreground/50">Module {module.position}</p>
                <p className="mt-0.5 font-medium">{module.title}</p>
                <p className="mt-1 text-sm text-foreground/60">{module.summary}</p>
                {unlocked && (
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={value} aria-label={`Module ${module.position} progress`} className="h-1.5 max-w-xs bg-foreground/15 [&>div]:bg-[hsl(var(--cta))]" />
                    <span className="text-xs text-foreground/60">{value}%</span>
                  </div>
                )}
              </div>
              {unlocked && <ChevronRight className="h-5 w-5 shrink-0 text-foreground/40" aria-hidden="true" />}
            </div>
          );
          return (
            <li key={module.id}>
              {unlocked ? <Link to={`/gafferslab/modules/${module.position}`} className="block">{card}</Link> : card}
            </li>
          );
        })}
      </ol>
    </main>
  );
};

export default GaffersLabDashboard;
