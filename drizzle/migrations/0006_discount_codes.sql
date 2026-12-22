CREATE TABLE public.discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{2,29}$'),
  percent integer NOT NULL CHECK (percent BETWEEN 1 AND 100),
  active boolean NOT NULL DEFAULT true,
  once_per_customer boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated;
GRANT ALL ON public.discount_codes TO service_role;

ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Rental admins manage discount codes" ON public.discount_codes
  FOR ALL TO authenticated
  USING ((select app_private.is_super_admin((select auth.uid()))) OR (select app_private.admin_has_section((select auth.uid()), 'rentals'::text)))
  WITH CHECK ((select app_private.is_super_admin((select auth.uid()))) OR (select app_private.admin_has_section((select auth.uid()), 'rentals'::text)));

CREATE TRIGGER discount_codes_touch_updated_at
  BEFORE UPDATE ON public.discount_codes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.discount_codes (code, percent) VALUES ('AYOBAMI-10', 10);

ALTER TABLE public.rental_reservations
  ADD COLUMN discount_code text,
  ADD COLUMN discount_percent integer NOT NULL DEFAULT 0,
  ADD COLUMN discount_amount integer NOT NULL DEFAULT 0;

CREATE INDEX rental_reservations_discount_code_idx
  ON public.rental_reservations (discount_code, created_at DESC)
  WHERE discount_code IS NOT NULL;