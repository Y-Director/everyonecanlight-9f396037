import { describe, expect, it } from "vitest";
import { getRentalItem } from "@/data/rentalCatalog";
import photo from "@/assets/rental/50metres_Industrial_Extension.png.asset.json";
import { PRICES } from "../../supabase/functions/_shared/rentalPrices";

describe("50metres Industrial Extension rental", () => {
  it("is rentable with the supplied photo", () => {
    const item = getRentalItem("50metresindustrialextension");
    expect(item).toBeDefined();
    expect(item!.name).toBe("50metres Industrial Extension");
    expect(item!.category).toBe("Accessories");
    expect(item!.comingSoon).toBe(false);
    expect(item!.stock).toBe(1);
    expect(item!.image).toBe(photo.url);
  });

  it("charges ₦4,000 per day for checkout and booking changes", () => {
    expect(getRentalItem("50metresindustrialextension")!.price).toBe(4000);
    expect(PRICES["50metresindustrialextension"]).toBe(4000);
    expect(PRICES["50metresindustrialextension"] * 3).toBe(12000);
  });
});