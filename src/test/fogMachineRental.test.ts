import { describe, expect, it } from "vitest";
import { getRentalItem } from "@/data/rentalCatalog";
import fogMachinePhoto from "@/assets/rental/Fog_Machine_Smoke.png.asset.json";
import { PRICES } from "../../supabase/functions/_shared/rentalPrices";

describe("Fog Machine Smoke rental", () => {
  it("offers one 1500W unit with the supplied photo", () => {
    const fogMachine = getRentalItem("fogmachinesmoke");
    expect(fogMachine).toBeDefined();
    expect(fogMachine!.name).toBe("Fog Machine Smoke");
    expect(fogMachine!.category).toBe("Special Effects");
    expect(fogMachine!.watts).toBe(1500);
    expect(fogMachine!.comingSoon).toBe(false);
    expect(fogMachine!.stock).toBe(1);
    expect(fogMachine!.image).toBe(fogMachinePhoto.url);
  });

  it("charges ₦25,000 per day in the catalogue and payment pricing", () => {
    expect(getRentalItem("fogmachinesmoke")!.price).toBe(25000);
    expect(PRICES.fogmachinesmoke).toBe(25000);
  });
});
