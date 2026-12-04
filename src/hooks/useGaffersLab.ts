import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { GlAttempt, GlLesson, GlMember, GlModule } from "@/lib/gafferslab";

export const useGaffersLabMember = (userId?: string) =>
  useQuery({
    queryKey: ["gafferslab-member", userId],
    enabled: !!userId,
    queryFn: async (): Promise<GlMember | null> => {
      const { data, error } = await supabase.from("gafferslab_members").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export type GaffersLabData = {
  modules: GlModule[];
  lessons: GlLesson[];
  done: Set<string>;
  attempts: GlAttempt[];
};

export const useGaffersLabData = (userId?: string, enabled = true) =>
  useQuery({
    queryKey: ["gafferslab-data", userId],
    enabled: !!userId && enabled,
    queryFn: async (): Promise<GaffersLabData> => {
      const [modules, lessons, progress, attempts] = await Promise.all([
        supabase.from("gafferslab_modules").select("*").order("position"),
        supabase.from("gafferslab_lessons").select("id, module_id, position, kind, title, summary, video_url").order("position"),
        supabase.from("gafferslab_lesson_progress").select("lesson_id").eq("user_id", userId),
        supabase
          .from("gafferslab_attempts")
          .select("id, module_id, status, score, passed, correct_count, total, submitted_at")
          .eq("user_id", userId)
          .order("started_at"),
      ]);
      const failed = [modules, lessons, progress, attempts].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return {
        modules: modules.data ?? [],
        lessons: lessons.data ?? [],
        done: new Set((progress.data ?? []).map((p) => p.lesson_id)),
        attempts: attempts.data ?? [],
      };
    },
  });
