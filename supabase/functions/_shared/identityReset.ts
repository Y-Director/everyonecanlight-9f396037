export type RentalAdmin = { status: string; is_super: boolean; sections: string[] }

export const canResetIdentity = (account: RentalAdmin | null) =>
  Boolean(account?.status === 'active' && (account.is_super || account.sections.includes('rentals')))

export const needsIdentityUpload = (customer: { id_image_path: string | null } | null) =>
  !customer?.id_image_path

export const identityResetFields = () => ({
  id_type: null,
  id_image_path: null,
  kyc_status: 'pending',
  verified_at: null,
  reviewed_at: null,
  submitted_at: null,
  rejection_reason: null,
  id_extracted: {},
  auto_decision: null,
  auto_confidence: null,
  id_expiry_date: null,
})