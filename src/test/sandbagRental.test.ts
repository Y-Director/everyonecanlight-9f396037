import { describe, expect, it } from "vitest";
import { getRentalItem } from "@/data/rentalCatalog";
import { PRICES } from "../../supabase/functions/_shared/rentalPrices";

describe("Sandbag rental", () => {
  it("offers four units for rental", () => {
    const sandbag = getRentalItem("sandbag10kg");
    expect(sandbag).toBeDefined();
    expect(sandbag!.comingSoon).toBe(false);
    expect(sandbag!.stock).toBe(4);
    expect(sandbag!.name).toBe("Sandbag");
  });
  it("charges ₦500 per unit per day in the catalogue and payment pricing", () => {
    expect(getRentalItem("sandbag10kg")!.price).toBe(500);
    expect(PRICES.sandbag10kg).toBe(500);
    expect(PRICES.sandbag10kg * 4).toBe(2000);
  });
});
