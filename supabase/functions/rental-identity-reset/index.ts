import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { logActivity } from '../_shared/activity.ts'
import { canResetIdentity, identityResetFields } from '../_shared/identityReset.ts'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const authorization = req.headers.get('Authorization') ?? ''
    const token = authorization.replace(/^Bearer\s+/i, '').trim()
    if (!token) return json({ error: 'Sign in to continue.' }, 401)
    const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authorization } },
    })
    const { data: userData, error: authError } = await caller.auth.getUser(token)
    if (authError || !userData.user?.email) return json({ error: 'Sign in to continue.' }, 401)
    const { data: account, error: accountError } = await caller.from('admin_accounts')
      .select('status, is_super, sections').ilike('email', userData.user.email).maybeSingle()
    if (accountError || !canResetIdentity(account)) return json({ error: 'Rental admin access is required.' }, 403)
    const parsed = z.object({ customerId: z.string().uuid() }).strict().safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'Select a valid customer.', fields: parsed.error.flatten() }, 400)
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: customer, error: readError } = await admin.from('rental_customers')
      .select('id, full_name, id_image_path, updated_at').eq('id', parsed.data.customerId).maybeSingle()
    if (readError) throw readError
    if (!customer) return json({ error: 'Customer not found.' }, 404)
    const { data: cleared, error: resetError } = await admin.from('rental_customers')
      .update(identityResetFields()).eq('id', customer.id).eq('updated_at', customer.updated_at)
      .select('id').maybeSingle()
    if (resetError) throw resetError
    if (!cleared) return json({ error: 'This identity changed. Refresh and try again.' }, 409)
    let fileDeleted = true
    if (customer.id_image_path) {
      const { error } = await admin.storage.from('kyc-ids').remove([customer.id_image_path])
      fileDeleted = !error
      if (error) console.error('Identity file removal failed', error.message)
    }
    await logActivity(admin, {
      category: 'identity', event: 'identity_reset',
      title: `Identity cleared — ${customer.full_name}`,
      summary: fileDeleted ? 'Customer can upload a new ID and verify again. Bookings are unchanged.'
        : 'Verification reset; old file removal failed. Customer can still submit a new ID.',
      severity: fileDeleted ? 'info' : 'warning', actorEmail: userData.user.email,
      entityType: 'rental_customer', entityId: customer.id,
    }).catch(() => null)
    return json({ ok: true, fileDeleted })
  } catch (error) {
    console.error('Identity reset failed', error)
    return json({ error: 'Could not clear this identity. Please try again.' }, 500)
  }
})