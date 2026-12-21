import { describe, expect, it } from "vitest";
import { canResetIdentity, identityResetFields, needsIdentityUpload } from "../../supabase/functions/_shared/identityReset";

describe("Identity reset", () => {
  it("clears the uploaded identity and every previous verification decision", () => {
    expect(identityResetFields()).toEqual({
      id_type: null, id_image_path: null, kyc_status: "pending", verified_at: null,
      reviewed_at: null, submitted_at: null, rejection_reason: null, id_extracted: {},
      auto_decision: null, auto_confidence: null, id_expiry_date: null,
    });
  });
  it("preserves customer details and booking references", () => {
    const fields = identityResetFields();
    for (const preserved of ["id", "phone", "full_name", "email", "email_verified_at", "created_at"]) {
      expect(fields).not.toHaveProperty(preserved);
    }
  });
  it("asks for and checks a fresh upload on the same customer after reset", () => {
    expect(needsIdentityUpload({ id_image_path: null })).toBe(true);
    expect(needsIdentityUpload({ id_image_path: "customer/new-id.jpg" })).toBe(false);
    expect(needsIdentityUpload(null)).toBe(true);
  });
  it("allows only active rental admins or super admins, not rental partners", () => {
    expect(canResetIdentity({ status: "active", is_super: true, sections: [] })).toBe(true);
    expect(canResetIdentity({ status: "active", is_super: false, sections: ["rentals"] })).toBe(true);
    expect(canResetIdentity({ status: "active", is_super: false, sections: ["rentals_partner"] })).toBe(false);
    expect(canResetIdentity({ status: "inactive", is_super: true, sections: ["rentals"] })).toBe(false);
    expect(canResetIdentity(null)).toBe(false);
  });
});