CREATE TABLE public.gafferslab_members (
  user_id uuid PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  motivation text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.gafferslab_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.gafferslab_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.gafferslab_modules(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 1,
  kind text NOT NULL DEFAULT 'article' CHECK (kind IN ('course','article')),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  video_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gafferslab_lessons_module_idx ON public.gafferslab_lessons (module_id, position);

CREATE TABLE public.gafferslab_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.gafferslab_modules(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('objective','typed')),
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer,
  accepted_answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gafferslab_questions_module_idx ON public.gafferslab_questions (module_id, kind);

CREATE TABLE public.gafferslab_lesson_progress (
  user_id uuid NOT NULL,
  lesson_id uuid NOT NULL REFERENCES public.gafferslab_lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX gafferslab_lesson_progress_lesson_idx ON public.gafferslab_lesson_progress (lesson_id);

CREATE TABLE public.gafferslab_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module_id uuid NOT NULL REFERENCES public.gafferslab_modules(id) ON DELETE CASCADE,
  question_ids uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted')),
  correct_count integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  score integer NOT NULL DEFAULT 0,
  passed boolean NOT NULL DEFAULT false,
  results jsonb NOT NULL DEFAULT '[]'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz
);
CREATE INDEX gafferslab_attempts_user_module_idx ON public.gafferslab_attempts (user_id, module_id);
CREATE INDEX gafferslab_attempts_module_idx ON public.gafferslab_attempts (module_id);
CREATE UNIQUE INDEX gafferslab_attempts_one_open_idx ON public.gafferslab_attempts (user_id, module_id) WHERE status = 'in_progress';

GRANT SELECT, INSERT, UPDATE, DELETE ON public.gafferslab_members, public.gafferslab_modules, public.gafferslab_lessons, public.gafferslab_questions TO authenticated;
GRANT SELECT, INSERT ON public.gafferslab_lesson_progress TO authenticated;
GRANT SELECT ON public.gafferslab_attempts TO authenticated;
GRANT ALL ON public.gafferslab_members, public.gafferslab_modules, public.gafferslab_lessons, public.gafferslab_questions, public.gafferslab_lesson_progress, public.gafferslab_attempts TO service_role;

ALTER TABLE public.gafferslab_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gafferslab_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gafferslab_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gafferslab_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gafferslab_lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gafferslab_attempts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.gafferslab_is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_accounts
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND status = 'active'
      AND (is_super OR 'gafferslab' = ANY(sections))
  )
$$;

CREATE OR REPLACE FUNCTION public.gafferslab_is_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.gafferslab_members WHERE user_id = _user_id AND status = 'approved'
  )
$$;

CREATE OR REPLACE FUNCTION public.gafferslab_module_unlocked(_user_id uuid, _module_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.gafferslab_is_member(_user_id) AND EXISTS (
    SELECT 1 FROM public.gafferslab_modules m
    WHERE m.id = _module_id
      AND NOT EXISTS (
        SELECT 1 FROM public.gafferslab_modules prev
        WHERE prev.position < m.position
          AND NOT EXISTS (
            SELECT 1 FROM public.gafferslab_attempts a
            WHERE a.user_id = _user_id AND a.module_id = prev.id AND a.passed
          )
      )
  )
$$;

REVOKE EXECUTE ON FUNCTION public.gafferslab_is_admin() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.gafferslab_is_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.gafferslab_module_unlocked(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.gafferslab_is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.gafferslab_is_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.gafferslab_module_unlocked(uuid, uuid) TO authenticated, service_role;

CREATE POLICY "Members read own application" ON public.gafferslab_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.gafferslab_is_admin());
CREATE POLICY "People apply for themselves" ON public.gafferslab_members FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending' AND reviewed_at IS NULL
    AND lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
CREATE POLICY "Admins review applications" ON public.gafferslab_members FOR UPDATE TO authenticated
  USING (public.gafferslab_is_admin()) WITH CHECK (public.gafferslab_is_admin());
CREATE POLICY "Admins remove applications" ON public.gafferslab_members FOR DELETE TO authenticated
  USING (public.gafferslab_is_admin());

CREATE POLICY "Members read modules" ON public.gafferslab_modules FOR SELECT TO authenticated
  USING (public.gafferslab_is_member(auth.uid()) OR public.gafferslab_is_admin());
CREATE POLICY "Admins manage modules" ON public.gafferslab_modules FOR ALL TO authenticated
  USING (public.gafferslab_is_admin()) WITH CHECK (public.gafferslab_is_admin());

CREATE POLICY "Members read unlocked lessons" ON public.gafferslab_lessons FOR SELECT TO authenticated
  USING (public.gafferslab_module_unlocked(auth.uid(), module_id) OR public.gafferslab_is_admin());
CREATE POLICY "Admins manage lessons" ON public.gafferslab_lessons FOR ALL TO authenticated
  USING (public.gafferslab_is_admin()) WITH CHECK (public.gafferslab_is_admin());

CREATE POLICY "Admins manage questions" ON public.gafferslab_questions FOR ALL TO authenticated
  USING (public.gafferslab_is_admin()) WITH CHECK (public.gafferslab_is_admin());

CREATE POLICY "Members read own progress" ON public.gafferslab_lesson_progress FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.gafferslab_is_admin());
CREATE POLICY "Members complete unlocked lessons" ON public.gafferslab_lesson_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.gafferslab_lessons l
    WHERE l.id = lesson_id AND public.gafferslab_module_unlocked(auth.uid(), l.module_id)
  ));

CREATE POLICY "Members read own attempts" ON public.gafferslab_attempts FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.gafferslab_is_admin());

CREATE TRIGGER gafferslab_members_touch BEFORE UPDATE ON public.gafferslab_members FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER gafferslab_modules_touch BEFORE UPDATE ON public.gafferslab_modules FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER gafferslab_lessons_touch BEFORE UPDATE ON public.gafferslab_lessons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER gafferslab_questions_touch BEFORE UPDATE ON public.gafferslab_questions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.gafferslab_modules (position, title, summary) VALUES
  (1, 'Foundations of Light', 'How light behaves: quality, direction, intensity and the inverse square law.'),
  (2, 'Lighting Fixtures and the ECL Inventory', 'The lights we own, what each one is for and how to handle them.'),
  (3, 'Power, Electricity and Set Safety', 'Calculating load, running cables and keeping everyone on set safe.'),
  (4, 'Grip, Stands and Rigging', 'C-stands, light stands, sandbags and rigging lights securely.'),
  (5, 'Modifiers and Shaping Light', 'Softboxes, domes, lanterns, grids, flags and bounce.'),
  (6, 'Colour and Colour Temperature', 'Kelvin, white balance, CRI, RGB fixtures and mixing sources.'),
  (7, 'Control: Dimming, DMX and Apps', 'Controlling lights from the fixture, from apps and over DMX.'),
  (8, 'Lighting Setups for Real Productions', 'Interview, podcast, talking head and product lighting step by step.'),
  (9, 'On-Set Workflow and Team Collaboration', 'Roles, call sheets, communication and set etiquette.'),
  (10, 'The ECL Way', 'Rentals, equipment care, client service and joining the ECL team.');