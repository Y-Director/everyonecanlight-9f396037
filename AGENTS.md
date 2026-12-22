# Architecture rules

- Identity resets run through `rental-identity-reset`, which verifies active rental-admin access and clears only ID fields; missing ID files trigger fresh verification on the existing customer so booking links survive.

- Starlight's seasonal avatar is shared by its launcher, chat header and welcome toast; date and session eligibility live in a tested helper to keep the December window consistent.

- Keep portfolio slugs, summaries, credits, media, and original destination links in `src/data/companyProjects.ts`; the Company grid and individual project pages share this source to prevent mismatched content.
- Render collaborator credits and behind-the-scenes galleries only when supplied; never relabel unrelated production imagery as a project's behind-the-scenes photos.
- Learn embeds the existing Articles, Masterclass, and Courses pages with their standalone chrome disabled; share content and keep standalone links and course sign-in intact.
- ECL Studio browsing is public; sign-in is asked only on the lesson page, for paid items or past the signed-out viewing limit, whose numbers and logic live in `src/lib/studioAccess.ts` (pure, tested) so the rule is defined once.
- GaffersLab question answers never reach the browser: `gafferslab_questions` is admin-only and the `gafferslab-assessment` function picks, serves and marks questions; attempts are written only by that function so scores cannot be forged.
- GaffersLab marking, pass mark and question selection live in `supabase/functions/gafferslab-assessment/marking.ts` (pure, tested from `src/test`); module unlocking is enforced in the database by `gafferslab_module_unlocked`, with `src/lib/gafferslab.ts` mirroring it for display only.
- GaffersLab public access is gated by `GAFFERSLAB_OPEN` in `src/lib/gafferslab.ts`; while false, `/gafferslab/*` redirects to the Learn tab and no apply/sign-in entry is shown, so opening the programme is a one-line change.
- The visitor-facing name of the Courses platform is `STUDIO_NAME` in `src/data/courses.ts`; routes, tab value and file names stay `courses` so links and saved progress keep working when the name changes.
- Starlight quotes rental prices only from the edge-side `rentalPrices` map joined to the catalogue names the browser sends (`starlight-chat/context.ts`, pure and tested), so a quoted rate always equals the checkout rate; gear she recommends is marked `[[gear:id]]` and added through Light House's own quantity rules.
- Rental discount codes are validated and priced only in `supabase/functions/_shared/discount.ts` (tested); a booking stores the code, percent and naira amount, and booking changes keep that naira amount with `total = subtotal - discount_amount`, so new gear is never re-discounted and `amount_paid` stays equal to `total`.
- AYOBAMI-10 auto-deactivation is a reservation confirmation trigger, tested with PostgreSQL via PGlite, so normal payment return and staff recovery agree without duplicate edge-side logic.
