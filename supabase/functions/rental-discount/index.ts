import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { resolveDiscount } from '../_shared/discount.ts'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const BodySchema = z.object({
  code: z.string().min(1).max(60),
  email: z.string().max(255).optional().nullable(),
})

// Checks a discount code for the Gear List. Returns only whether it works and
// its percentage — never the list of codes or who used them.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )
    return json(await resolveDiscount(supabase, parsed.data.code, parsed.data.email))
  } catch (e) {
    console.error('rental-discount error', e)
    return json({ error: 'Unexpected error' }, 500)
  }
})
