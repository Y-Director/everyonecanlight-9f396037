import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useGaffersLab } from "@/components/gafferslab/GaffersLabLayout";
import { Button } from "@/components/ui/button";

const youtubeId = (url: string) => url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];

/** Lesson text uses blank lines between blocks, "## " for headings and "- " for list items. */
const LessonBody = ({ body }: { body: string }) => (
  <div className="space-y-4 leading-relaxed text-foreground/80">
    {body.split(/\n\s*\n/).map((block, i) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return null;
      const heading = lines[0].startsWith("## ") ? lines.shift()!.slice(3) : null;
      const isList = lines.length > 0 && lines.every((l) => l.startsWith("- "));
      return (
        <div key={i} className="space-y-3">
          {heading && <h2 className="pt-4 text-xl font-medium text-foreground">{heading}</h2>}
          {isList ? (
            <ul className="list-disc space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>
          ) : (
            lines.length > 0 && <p>{lines.join(" ")}</p>
          )}
        </div>
      );
    })}
  </div>
);

const GaffersLabLesson = () => {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { userId, modules, lessons, done } = useGaffersLab();
  const meta = lessons.find((l) => l.id === lessonId);
  const module = modules.find((m) => m.id === meta?.module_id);

  const lesson = useQuery({
    queryKey: ["gafferslab-lesson", lessonId],
    enabled: !!meta,
    queryFn: async () => {
      const { data, error } = await supabase.from("gafferslab_lessons").select("id, body").eq("id", lessonId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const complete = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("gafferslab_lesson_progress").insert({ user_id: userId, lesson_id: lessonId! });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["gafferslab-data", userId] });
      navigate(`/gafferslab/modules/${module!.position}`);
    },
    onError: () => toast.error("Could not save your progress. Please try again."),
  });

  if (!meta || !module) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-8">
        <h1 className="text-2xl font-medium">Lesson not found</h1>
        <Button asChild variant="outline" className="mt-6 rounded-full"><Link to="/gafferslab">Back to modules</Link></Button>
      </main>
    );
  }

  const video = meta.video_url ? youtubeId(meta.video_url) : null;
  const isDone = done.has(meta.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
      <Link to={`/gafferslab/modules/${module.position}`} className="inline-flex items-center gap-1.5 text-sm text-foreground/60 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Module {module.position}: {module.title}
      </Link>
      <p className="mt-6 text-xs uppercase tracking-[0.15em] text-foreground/50">{meta.kind}</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight sm:text-4xl">{meta.title}</h1>

      {meta.video_url && (
        <div className="mt-8 aspect-video overflow-hidden rounded-2xl border border-foreground/10 bg-black">
          {video ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video}`}
              title={meta.title}
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : (
            <video src={meta.video_url} controls className="h-full w-full" />
          )}
        </div>
      )}

      <div className="mt-8">
        {lesson.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-foreground/50" />
        ) : lesson.isError || !lesson.data ? (
          <p className="text-foreground/60">We could not load this lesson. Please refresh the page.</p>
        ) : (
          <LessonBody body={lesson.data.body} />
        )}
      </div>

      <div className="mt-12 border-t border-foreground/10 pt-6">
        {isDone ? (
          <p className="inline-flex items-center gap-2 text-sm text-foreground/70">
            <CheckCircle2 className="h-4 w-4 text-[hsl(var(--cta))]" /> You have completed this lesson
          </p>
        ) : (
          <Button onClick={() => complete.mutate()} disabled={complete.isPending || !lesson.data} className="rounded-full">
            {complete.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark as complete"}
          </Button>
        )}
      </div>
    </main>
  );
};

export default GaffersLabLesson;
