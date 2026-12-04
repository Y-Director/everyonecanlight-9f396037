import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { markAnswer, pickQuestions, scoreAttempt, shuffle } from "./marking.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), module_id: z.string().uuid() }),
  z.object({
    action: z.literal("submit"),
    attempt_id: z.string().uuid(),
    answers: z.record(z.string().uuid(), z.union([z.number().int().min(0).max(20), z.string().max(500)])),
  }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: userData } = await userClient.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return json({ error: "Please sign in again." }, 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (parsed.data.action === "start") {
    const moduleId = parsed.data.module_id;
    const { data: unlocked } = await db.rpc("gafferslab_module_unlocked", { _user_id: userId, _module_id: moduleId });
    if (!unlocked) return json({ error: "This module is still locked." }, 403);

    const [{ data: lessons }, { data: progress }, { data: attempts }] = await Promise.all([
      db.from("gafferslab_lessons").select("id").eq("module_id", moduleId),
      db.from("gafferslab_lesson_progress").select("lesson_id").eq("user_id", userId),
      db.from("gafferslab_attempts").select("id, question_ids, status, passed").eq("user_id", userId).eq("module_id", moduleId),
    ]);
    const done = new Set((progress ?? []).map((p) => p.lesson_id));
    if ((lessons ?? []).some((l) => !done.has(l.id))) {
      return json({ error: "Finish every lesson in this module before the assessment." }, 400);
    }
    if ((attempts ?? []).some((a) => a.passed)) return json({ error: "You have already passed this module." }, 400);

    let attempt = (attempts ?? []).find((a) => a.status === "in_progress");
    if (!attempt) {
      const { data: bank } = await db.from("gafferslab_questions").select("id, kind").eq("module_id", moduleId).eq("active", true);
      if (!bank?.length) return json({ error: "This assessment is not ready yet." }, 400);
      const seen: Record<string, number> = {};
      for (const a of attempts ?? []) for (const id of a.question_ids) seen[id] = (seen[id] ?? 0) + 1;
      const questionIds = pickQuestions(bank as { id: string; kind: "objective" | "typed" }[], seen);
      const { data: created, error } = await db
        .from("gafferslab_attempts")
        .insert({ user_id: userId, module_id: moduleId, question_ids: questionIds, total: questionIds.length })
        .select("id, question_ids, status, passed")
        .single();
      if (error || !created) return json({ error: "Could not start the assessment. Please try again." }, 500);
      attempt = created;
    }

    const { data: rows } = await db.from("gafferslab_questions").select("id, kind, prompt, options").in("id", attempt.question_ids);
    const byId = new Map((rows ?? []).map((q) => [q.id, q]));
    const questions = attempt.question_ids.flatMap((id: string) => {
      const q = byId.get(id);
      if (!q) return [];
      const options = q.kind === "objective"
        ? shuffle((q.options as string[]).map((text, index) => ({ index, text })))
        : [];
      return [{ id: q.id, kind: q.kind, prompt: q.prompt, options }];
    });
    return json({ attempt_id: attempt.id, questions });
  }

  const { attempt_id, answers } = parsed.data;
  const { data: attempt } = await db
    .from("gafferslab_attempts")
    .select("id, user_id, module_id, question_ids, status")
    .eq("id", attempt_id)
    .maybeSingle();
  if (!attempt || attempt.user_id !== userId) return json({ error: "Assessment not found." }, 404);
  if (attempt.status !== "in_progress") return json({ error: "This assessment was already submitted." }, 400);

  const { data: rows } = await db
    .from("gafferslab_questions")
    .select("id, kind, correct_index, accepted_answers")
    .in("id", attempt.question_ids);
  const byId = new Map((rows ?? []).map((q) => [q.id, q]));
  const results = attempt.question_ids.map((id: string) => {
    const q = byId.get(id);
    const correct = !!q && markAnswer(
      { kind: q.kind, correct_index: q.correct_index, accepted_answers: (q.accepted_answers ?? []) as string[] },
      answers[id],
    );
    return { question_id: id, correct };
  });
  const correctCount = results.filter((r) => r.correct).length;
  const total = attempt.question_ids.length;
  const { score, passed } = scoreAttempt(correctCount, total);

  const { data: saved, error } = await db
    .from("gafferslab_attempts")
    .update({ status: "submitted", correct_count: correctCount, total, score, passed, results, submitted_at: new Date().toISOString() })
    .eq("id", attempt.id)
    .eq("status", "in_progress")
    .select("id");
  if (error || !saved?.length) return json({ error: "Could not save your score. Please try again." }, 500);

  return json({ score, passed, correct_count: correctCount, total, results });
});
