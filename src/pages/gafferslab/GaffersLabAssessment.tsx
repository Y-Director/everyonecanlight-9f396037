import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useGaffersLab } from "@/components/gafferslab/GaffersLabLayout";
import { modulePassed, moduleUnlocked, PASS_MARK } from "@/lib/gafferslab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Question = { id: string; kind: "objective" | "typed"; prompt: string; options: { index: number; text: string }[] };
type Result = { score: number; passed: boolean; correct_count: number; total: number; results: { question_id: string; correct: boolean }[] };

const callAssessment = async <T,>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke("gafferslab-assessment", { body });
  if (error) {
    const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? "Something went wrong. Please try again.");
  }
  return data as T;
};

const GaffersLabAssessment = () => {
  const { position } = useParams();
  const queryClient = useQueryClient();
  const { userId, modules, lessons, done, attempts } = useGaffersLab();
  const module = modules.find((m) => String(m.position) === position);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const moduleLessons = lessons.filter((l) => l.module_id === module?.id);
  const ready = !!module && moduleUnlocked(modules, attempts, module.position) && moduleLessons.every((l) => done.has(l.id));

  if (!module || (!ready && !result)) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-8">
        <h1 className="text-2xl font-medium">This assessment is not open yet</h1>
        <p className="mt-2 text-foreground/60">Complete every lesson in the module first.</p>
        <Button asChild variant="outline" className="mt-6 rounded-full"><Link to="/gafferslab">Back to modules</Link></Button>
      </main>
    );
  }

  const start = async () => {
    setBusy(true);
    try {
      const data = await callAssessment<{ attempt_id: string; questions: Question[] }>({ action: "start", module_id: module.id });
      setAttemptId(data.attempt_id);
      setQuestions(data.questions);
      setAnswers({});
      setResult(null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error((e as Error).message);
    }
    setBusy(false);
  };

  const submit = async () => {
    setBusy(true);
    try {
      const data = await callAssessment<Result>({ action: "submit", attempt_id: attemptId, answers });
      setResult(data);
      await queryClient.invalidateQueries({ queryKey: ["gafferslab-data", userId] });
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error((e as Error).message);
    }
    setBusy(false);
  };

  const answered = questions.filter((q) => (typeof answers[q.id] === "string" ? (answers[q.id] as string).trim() : answers[q.id] !== undefined)).length;
  const next = modules.find((m) => m.position === module.position + 1);
  const back = (
    <Link to={`/gafferslab/modules/${module.position}`} className="inline-flex items-center gap-1.5 text-sm text-foreground/60 hover:text-foreground">
      <ArrowLeft className="h-4 w-4" /> Module {module.position}: {module.title}
    </Link>
  );

  if (result) {
    const correctOf = (kind: Question["kind"]) =>
      questions.filter((q) => q.kind === kind && result.results.find((r) => r.question_id === q.id)?.correct).length;
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
        {back}
        <div className="mt-8 rounded-2xl border border-foreground/10 bg-[hsl(var(--surface))] p-8 text-center">
          {result.passed
            ? <CheckCircle2 className="mx-auto h-10 w-10 text-[hsl(var(--cta))]" aria-hidden="true" />
            : <XCircle className="mx-auto h-10 w-10 text-foreground/50" aria-hidden="true" />}
          <p className="mt-4 text-sm uppercase tracking-[0.15em] text-foreground/50">Your score</p>
          <p className="mt-1 text-6xl font-medium tracking-tight" data-testid="gl-score">{result.score}%</p>
          <p className="mt-2 text-foreground/65">
            {result.correct_count} of {result.total} correct · Objective {correctOf("objective")}/{questions.filter((q) => q.kind === "objective").length} · Typed {correctOf("typed")}/{questions.filter((q) => q.kind === "typed").length}
          </p>
          <h1 className="mt-6 text-2xl font-medium">
            {result.passed ? "You passed" : `You need ${PASS_MARK}% to pass`}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-foreground/60">
            {result.passed
              ? next ? `Module ${next.position} is now unlocked.` : "You have completed every GaffersLab module."
              : "Review the lessons and try again. The questions will be reshuffled and new ones added."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {result.passed ? (
              <Button asChild className="rounded-full">
                <Link to={next ? `/gafferslab/modules/${next.position}` : "/gafferslab"}>{next ? `Continue to Module ${next.position}` : "Back to modules"}</Link>
              </Button>
            ) : (
              <>
                <Button onClick={start} disabled={busy} className="rounded-full">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Retake assessment"}
                </Button>
                <Button asChild variant="outline" className="rounded-full"><Link to={`/gafferslab/modules/${module.position}`}>Review lessons</Link></Button>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (!attemptId) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
        {back}
        <h1 className="mt-6 text-3xl font-medium tracking-tight">Module {module.position} assessment</h1>
        <ul className="mt-6 list-disc space-y-2 pl-5 text-foreground/70">
          <li>20 questions drawn at random from this module.</li>
          <li>10 objective questions and 10 where you type the answer.</li>
          <li>Marked out of 100%. You need {PASS_MARK}% to unlock the next module.</li>
          <li>If you do not pass, you can retake it with reshuffled and new questions.</li>
        </ul>
        {modulePassed(attempts, module.id) ? (
          <p className="mt-8 font-medium">You have already passed this module.</p>
        ) : (
          <Button onClick={start} disabled={busy} className="mt-8 rounded-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start assessment"}
          </Button>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="text-2xl font-medium tracking-tight">Module {module.position} assessment</h1>
      <p className="mt-1 text-sm text-foreground/60">{answered} of {questions.length} answered</p>
      <ol className="mt-8 space-y-6">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-foreground/10 bg-[hsl(var(--surface))] p-5">
            <fieldset>
              <legend className="font-medium"><span className="mr-2 text-foreground/50">{i + 1}.</span>{q.prompt}</legend>
              {q.kind === "objective" ? (
                <div className="mt-4 space-y-2">
                  {q.options.map((o) => (
                    <label key={o.index} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${answers[q.id] === o.index ? "border-[hsl(var(--cta))] bg-foreground/5" : "border-foreground/10 hover:border-foreground/30"}`}>
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === o.index}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: o.index }))}
                        className="accent-[hsl(var(--cta))]"
                      />
                      {o.text}
                    </label>
                  ))}
                </div>
              ) : (
                <Input
                  aria-label={`Answer to question ${i + 1}`}
                  placeholder="Type your answer"
                  maxLength={200}
                  className="mt-4"
                  value={(answers[q.id] as string) ?? ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                />
              )}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex items-center gap-4">
        <Button onClick={submit} disabled={busy || answered < questions.length} className="rounded-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit answers"}
        </Button>
        {answered < questions.length && <p className="text-sm text-foreground/50">Answer every question to submit.</p>}
      </div>
    </main>
  );
};

export default GaffersLabAssessment;
