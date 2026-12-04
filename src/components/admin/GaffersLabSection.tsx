import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Module = Tables<"gafferslab_modules">;
type Lesson = Tables<"gafferslab_lessons">;
type Question = Tables<"gafferslab_questions">;

const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const fmt = (d: string) => new Date(d).toLocaleDateString("en-NG", { day: "2-digit", month: "short", year: "numeric" });

const Interns = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-gafferslab-interns"],
    queryFn: async () => {
      const [members, attempts, modules] = await Promise.all([
        supabase.from("gafferslab_members").select("*").order("created_at", { ascending: false }),
        supabase.from("gafferslab_attempts").select("user_id, module_id, passed, score, status"),
        supabase.from("gafferslab_modules").select("id"),
      ]);
      const failed = [members, attempts, modules].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return { members: members.data ?? [], attempts: attempts.data ?? [], moduleCount: modules.data?.length ?? 0 };
    },
  });

  const review = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: "approved" | "rejected" }) => {
      const { error } = await supabase
        .from("gafferslab_members")
        .update({ status, reviewed_at: new Date().toISOString() })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-gafferslab-interns"] }),
    onError: () => toast.error("Could not update this application"),
  });

  if (isLoading) return <Loader2 className="h-5 w-5 animate-spin text-foreground/50" />;
  if (isError || !data) return <p className="text-sm text-foreground/60">Could not load GaffersLab applications.</p>;
  if (!data.members.length) return <p className="text-sm text-foreground/60">No applications yet.</p>;

  return (
    <div className="overflow-x-auto rounded-xl border border-foreground/10">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wider text-foreground/50">
          <tr>
            {["Applicant", "Applied", "Why they want to join", "Status", "Progress", ""].map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.members.map((m) => {
            const mine = data.attempts.filter((a) => a.user_id === m.user_id);
            const passed = new Set(mine.filter((a) => a.passed).map((a) => a.module_id)).size;
            const tries = mine.filter((a) => a.status === "submitted").length;
            return (
              <tr key={m.user_id} className="border-t border-foreground/10 align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{m.full_name}</p>
                  <p className="text-foreground/60">{m.email}</p>
                  <p className="text-foreground/60">{m.phone}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground/70">{fmt(m.created_at)}</td>
                <td className="max-w-xs px-4 py-3 text-foreground/70">{m.motivation || "—"}</td>
                <td className="px-4 py-3 capitalize">{m.status}</td>
                <td className="whitespace-nowrap px-4 py-3 text-foreground/70">
                  {m.status === "approved" ? `${passed} of ${data.moduleCount} modules · ${tries} assessment${tries === 1 ? "" : "s"} taken` : "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {m.status !== "approved" && (
                      <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ userId: m.user_id, status: "approved" })}>Approve</Button>
                    )}
                    {m.status !== "rejected" && (
                      <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ userId: m.user_id, status: "rejected" })}>
                        {m.status === "approved" ? "Remove access" : "Reject"}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const LessonDialog = ({ lesson, moduleId, nextPosition, onClose }: { lesson: Lesson | null; moduleId: string; nextPosition: number; onClose: (saved: boolean) => void }) => {
  const [form, setForm] = useState({
    kind: lesson?.kind ?? "article",
    title: lesson?.title ?? "",
    summary: lesson?.summary ?? "",
    body: lesson?.body ?? "",
    video_url: lesson?.video_url ?? "",
    position: lesson?.position ?? nextPosition,
  });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    if (!form.title.trim()) return toast.error("Give the lesson a title");
    setBusy(true);
    const row = { ...form, title: form.title.trim(), video_url: form.video_url.trim() || null, module_id: moduleId };
    const { error } = lesson
      ? await supabase.from("gafferslab_lessons").update(row).eq("id", lesson.id)
      : await supabase.from("gafferslab_lessons").insert(row);
    setBusy(false);
    if (error) return toast.error("Could not save the lesson");
    onClose(true);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{lesson ? "Edit lesson" : "New lesson"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="gl-kind">Type</Label>
              <select id="gl-kind" className={selectClass} value={form.kind} onChange={(e) => set({ kind: e.target.value })}>
                <option value="course">Course</option>
                <option value="article">Article</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="gl-pos">Order in module</Label>
              <Input id="gl-pos" type="number" min={1} value={form.position} onChange={(e) => set({ position: Number(e.target.value) || 1 })} />
            </div>
          </div>
          <div className="space-y-2"><Label htmlFor="gl-title">Title</Label><Input id="gl-title" value={form.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="gl-summary">One-line summary</Label><Input id="gl-summary" value={form.summary} onChange={(e) => set({ summary: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="gl-video">Video link (optional)</Label><Input id="gl-video" placeholder="https://youtu.be/…" value={form.video_url} onChange={(e) => set({ video_url: e.target.value })} /></div>
          <div className="space-y-2">
            <Label htmlFor="gl-body">Lesson text</Label>
            <Textarea id="gl-body" rows={14} value={form.body} onChange={(e) => set({ body: e.target.value })} />
            <p className="text-xs text-foreground/50">Leave a blank line between paragraphs. Start a line with ## for a heading or - for a bullet point.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save lesson"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const QuestionDialog = ({ question, moduleId, onClose }: { question: Question | null; moduleId: string; onClose: (saved: boolean) => void }) => {
  const [kind, setKind] = useState(question?.kind ?? "objective");
  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const existing = ((question?.options ?? []) as string[]);
  const [options, setOptions] = useState<string[]>([0, 1, 2, 3].map((i) => existing[i] ?? ""));
  const [correct, setCorrect] = useState(question?.correct_index ?? 0);
  const [accepted, setAccepted] = useState(((question?.accepted_answers ?? []) as string[]).join("\n"));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const answers = accepted.split("\n").map((a) => a.trim()).filter(Boolean);
    if (!prompt.trim()) return toast.error("Write the question");
    if (kind === "objective" && options.some((o) => !o.trim())) return toast.error("Fill in all four options");
    if (kind === "typed" && !answers.length) return toast.error("Add at least one accepted answer");
    setBusy(true);
    const row = {
      module_id: moduleId,
      kind,
      prompt: prompt.trim(),
      options: kind === "objective" ? options.map((o) => o.trim()) : [],
      correct_index: kind === "objective" ? correct : null,
      accepted_answers: kind === "typed" ? answers : [],
    };
    const { error } = question
      ? await supabase.from("gafferslab_questions").update(row).eq("id", question.id)
      : await supabase.from("gafferslab_questions").insert(row);
    setBusy(false);
    if (error) return toast.error("Could not save the question");
    onClose(true);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle>{question ? "Edit question" : "New question"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="gq-kind">Type</Label>
            <select id="gq-kind" className={selectClass} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="objective">Objective (pick one option)</option>
              <option value="typed">Typed answer</option>
            </select>
          </div>
          <div className="space-y-2"><Label htmlFor="gq-prompt">Question</Label><Textarea id="gq-prompt" rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} /></div>
          {kind === "objective" ? (
            <div className="space-y-2">
              <Label>Options — select the correct one</Label>
              {options.map((option, i) => (
                <div key={i} className="flex items-center gap-3">
                  <input type="radio" name="gq-correct" aria-label={`Option ${i + 1} is correct`} checked={correct === i} onChange={() => setCorrect(i)} />
                  <Input aria-label={`Option ${i + 1}`} value={option} onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))} />
                </div>
              ))}
              <p className="text-xs text-foreground/50">Students see the options in a random order.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="gq-accepted">Accepted answers (one per line)</Label>
              <Textarea id="gq-accepted" rows={4} value={accepted} onChange={(e) => setAccepted(e.target.value)} />
              <p className="text-xs text-foreground/50">Keep answers short. Capital letters, punctuation and small typos are ignored, and an answer counts if it contains one of these.</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save question"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const Content = () => {
  const queryClient = useQueryClient();
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [lessonEdit, setLessonEdit] = useState<Lesson | "new" | null>(null);
  const [questionEdit, setQuestionEdit] = useState<Question | "new" | null>(null);
  const [draft, setDraft] = useState<{ id: string; title: string; summary: string } | null>(null);

  const modules = useQuery({
    queryKey: ["admin-gafferslab-modules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gafferslab_modules").select("*").order("position");
      if (error) throw error;
      return data as Module[];
    },
  });
  const active = modules.data?.find((m) => m.id === moduleId) ?? modules.data?.[0];
  const content = useQuery({
    queryKey: ["admin-gafferslab-content", active?.id],
    enabled: !!active,
    queryFn: async () => {
      const [lessons, questions] = await Promise.all([
        supabase.from("gafferslab_lessons").select("*").eq("module_id", active!.id).order("position"),
        supabase.from("gafferslab_questions").select("*").eq("module_id", active!.id).order("kind").order("created_at"),
      ]);
      if (lessons.error || questions.error) throw lessons.error ?? questions.error;
      return { lessons: lessons.data as Lesson[], questions: questions.data as Question[] };
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-gafferslab-content", active?.id] });

  const remove = async (table: "gafferslab_lessons" | "gafferslab_questions", id: string) => {
    if (!window.confirm("Delete this permanently?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return toast.error("Could not delete it");
    void refresh();
  };

  const saveModule = async () => {
    if (!draft) return;
    const { error } = await supabase.from("gafferslab_modules").update({ title: draft.title.trim(), summary: draft.summary.trim() }).eq("id", draft.id);
    if (error) return toast.error("Could not save the module");
    toast.success("Module saved");
    setDraft(null);
    void queryClient.invalidateQueries({ queryKey: ["admin-gafferslab-modules"] });
  };

  if (modules.isLoading) return <Loader2 className="h-5 w-5 animate-spin text-foreground/50" />;
  if (modules.isError || !active) return <p className="text-sm text-foreground/60">Could not load the modules.</p>;

  const fields = draft?.id === active.id ? draft : { id: active.id, title: active.title, summary: active.summary };
  const objective = content.data?.questions.filter((q) => q.kind === "objective").length ?? 0;
  const typed = content.data?.questions.filter((q) => q.kind === "typed").length ?? 0;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {modules.data!.map((m) => (
          <button
            key={m.id}
            onClick={() => { setModuleId(m.id); setDraft(null); }}
            className={`rounded-full border px-4 py-1.5 text-sm ${m.id === active.id ? "border-[hsl(var(--cta))] text-foreground" : "border-foreground/15 text-foreground/60 hover:text-foreground"}`}
          >
            Module {m.position}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 rounded-xl border border-foreground/10 p-5 md:grid-cols-[1fr_2fr_auto] md:items-end">
        <div className="space-y-2"><Label htmlFor="gm-title">Module title</Label><Input id="gm-title" value={fields.title} onChange={(e) => setDraft({ ...fields, title: e.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="gm-summary">Summary</Label><Input id="gm-summary" value={fields.summary} onChange={(e) => setDraft({ ...fields, summary: e.target.value })} /></div>
        <Button onClick={saveModule} disabled={!draft}>Save</Button>
      </div>

      {content.isLoading || !content.data ? (
        <Loader2 className="mt-6 h-5 w-5 animate-spin text-foreground/50" />
      ) : (
        <>
          <div className="mt-8 flex items-center justify-between">
            <h3 className="font-semibold">Lessons ({content.data.lessons.length})</h3>
            <Button size="sm" variant="outline" onClick={() => setLessonEdit("new")}><Plus className="mr-1 h-4 w-4" />Add lesson</Button>
          </div>
          <ul className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10">
            {content.data.lessons.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-16 shrink-0 text-xs capitalize text-foreground/50">{l.kind}</span>
                <span className="min-w-0 flex-1 truncate">{l.title}</span>
                <span className="hidden text-xs text-foreground/50 sm:inline">{l.video_url ? "Has video" : "No video"}</span>
                <Button size="icon" variant="ghost" aria-label={`Edit ${l.title}`} onClick={() => setLessonEdit(l)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${l.title}`} onClick={() => remove("gafferslab_lessons", l.id)}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Question bank ({objective} objective · {typed} typed)</h3>
              <p className="mt-1 text-xs text-foreground/50">Each assessment draws 10 of each type, so keep more than 10 of each for retakes to bring in new questions.</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setQuestionEdit("new")}><Plus className="mr-1 h-4 w-4" />Add question</Button>
          </div>
          <ul className="mt-3 divide-y divide-foreground/10 rounded-xl border border-foreground/10">
            {content.data.questions.map((q) => (
              <li key={q.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-16 shrink-0 text-xs capitalize text-foreground/50">{q.kind}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{q.prompt}</span>
                  <span className="block truncate text-xs text-foreground/50">
                    Answer: {q.kind === "objective" ? (q.options as string[])[q.correct_index ?? 0] : (q.accepted_answers as string[]).join(" / ")}
                  </span>
                </span>
                <Button size="icon" variant="ghost" aria-label="Edit question" onClick={() => setQuestionEdit(q)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Delete question" onClick={() => remove("gafferslab_questions", q.id)}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        </>
      )}

      {lessonEdit && (
        <LessonDialog
          lesson={lessonEdit === "new" ? null : lessonEdit}
          moduleId={active.id}
          nextPosition={(content.data?.lessons.length ?? 0) + 1}
          onClose={(saved) => { setLessonEdit(null); if (saved) void refresh(); }}
        />
      )}
      {questionEdit && (
        <QuestionDialog
          question={questionEdit === "new" ? null : questionEdit}
          moduleId={active.id}
          onClose={(saved) => { setQuestionEdit(null); if (saved) void refresh(); }}
        />
      )}
    </div>
  );
};

const GaffersLabSection = () => {
  const [view, setView] = useState<"interns" | "content">("interns");
  return (
    <div>
      <div className="mb-6 flex gap-2">
        {(["interns", "content"] as const).map((v) => (
          <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => setView(v)}>
            {v === "interns" ? "Interns and applications" : "Modules and questions"}
          </Button>
        ))}
      </div>
      {view === "interns" ? <Interns /> : <Content />}
    </div>
  );
};

export default GaffersLabSection;
