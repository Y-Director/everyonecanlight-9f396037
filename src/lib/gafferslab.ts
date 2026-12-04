import type { Tables } from "@/integrations/supabase/types";

export type GlMember = Tables<"gafferslab_members">;
export type GlModule = Tables<"gafferslab_modules">;
export type GlLesson = Pick<Tables<"gafferslab_lessons">, "id" | "module_id" | "position" | "kind" | "title" | "summary" | "video_url">;
export type GlAttempt = Pick<
  Tables<"gafferslab_attempts">,
  "id" | "module_id" | "status" | "score" | "passed" | "correct_count" | "total" | "submitted_at"
>;

export const PASS_MARK = 85;

/** While false, GaffersLab shows as "coming soon": no applications, sign-in or dashboard. */
export const GAFFERSLAB_OPEN = false;

export const modulePassed = (attempts: GlAttempt[], moduleId: string) =>
  attempts.some((a) => a.module_id === moduleId && a.passed);

/** A module opens once every module before it has been passed. */
export const moduleUnlocked = (modules: GlModule[], attempts: GlAttempt[], position: number) =>
  modules.filter((m) => m.position < position).every((m) => modulePassed(attempts, m.id));

/** Lessons plus the assessment each count as one step of a module. */
export const moduleProgress = (lessons: GlLesson[], done: Set<string>, passed: boolean) => {
  const steps = lessons.length + 1;
  const complete = lessons.filter((l) => done.has(l.id)).length + (passed ? 1 : 0);
  return Math.round((complete / steps) * 100);
};
