CREATE OR REPLACE FUNCTION public.disable_ayobami_after_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.discount_code = 'AYOBAMI-10' AND NEW.status = 'confirmed' AND NEW.paid_at IS NOT NULL THEN
    IF TG_OP = 'UPDATE' THEN
      IF OLD.status = 'confirmed' AND OLD.paid_at IS NOT NULL THEN
        RETURN NEW;
      END IF;
    END IF;
    UPDATE public.discount_codes SET active = false
      WHERE code = 'AYOBAMI-10' AND active = true;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.disable_ayobami_after_payment() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER disable_ayobami_after_payment
AFTER INSERT OR UPDATE OF status, paid_at ON public.rental_reservations
FOR EACH ROW EXECUTE FUNCTION public.disable_ayobami_after_payment();