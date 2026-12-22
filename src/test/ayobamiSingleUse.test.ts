// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { resolveDiscount } from "../../supabase/functions/_shared/discount";

describe("AYOBAMI-10 one confirmed use per activation", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE TABLE discount_codes (code text PRIMARY KEY, percent integer, active boolean, once_per_customer boolean);
      CREATE TABLE rental_reservations (id integer PRIMARY KEY, discount_code text, status text, paid_at timestamptz);
    `);
    await db.exec(readFileSync("drizzle/migrations/0007_ayobami_single_confirmed_use.sql", "utf8"));
  });
  afterAll(async () => { await db?.close(); });
  beforeEach(async () => {
    await db.exec(`TRUNCATE rental_reservations, discount_codes;
      INSERT INTO discount_codes VALUES ('AYOBAMI-10',10,true,false), ('OTHER-10',10,true,false);
      INSERT INTO rental_reservations VALUES (1,'AYOBAMI-10','pending',NULL);`);
  });
  const active = async (code = "AYOBAMI-10") =>
    (await db.query<{ active: boolean }>("SELECT active FROM discount_codes WHERE code=$1", [code])).rows[0].active;

  it("does not consume the code when entered or on a failed payment", async () => {
    expect(await active()).toBe(true);
    await db.exec("UPDATE rental_reservations SET status='failed' WHERE id=1");
    expect(await active()).toBe(true);
  });

  it("disables it when a payment is confirmed by the normal return path", async () => {
    await db.exec("UPDATE rental_reservations SET status='confirmed',paid_at=now() WHERE id=1");
    expect(await active()).toBe(false);
    const row = (await db.query("SELECT * FROM discount_codes WHERE code='AYOBAMI-10'")).rows[0];
    const fakeDb = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }) }) };
    expect((await resolveDiscount(fakeDb, "AYOBAMI-10", "another@example.com")).valid).toBe(false);
  });

  it("disables it when Payment issues recovers a failed booking", async () => {
    await db.exec(`UPDATE rental_reservations SET status='failed' WHERE id=1;
      UPDATE rental_reservations SET status='confirmed',paid_at=now() WHERE id=1`);
    expect(await active()).toBe(false);
  });

  it("allows one more use after reactivation, without consuming it on a duplicate confirmation", async () => {
    await db.exec(`UPDATE rental_reservations SET status='confirmed',paid_at=now() WHERE id=1;
      UPDATE discount_codes SET active=true WHERE code='AYOBAMI-10';
      UPDATE rental_reservations SET status='confirmed',paid_at=now() WHERE id=1`);
    expect(await active()).toBe(true);
    await db.exec(`INSERT INTO rental_reservations VALUES (2,'AYOBAMI-10','pending',NULL);
      UPDATE rental_reservations SET status='confirmed',paid_at=now() WHERE id=2`);
    expect(await active()).toBe(false);
  });

  it("leaves other codes active", async () => {
    await db.exec("INSERT INTO rental_reservations VALUES (2,'OTHER-10','confirmed',now())");
    expect(await active("OTHER-10")).toBe(true);
    expect(await active()).toBe(true);
  });

  it("requires payment confirmation even if the status is already confirmed", async () => {
    await db.exec("UPDATE rental_reservations SET status='confirmed' WHERE id=1");
    expect(await active()).toBe(true);
    await db.exec("UPDATE rental_reservations SET paid_at=now() WHERE id=1");
    expect(await active()).toBe(false);
  });

  it("also consumes a newly inserted paid booking", async () => {
    await db.exec("INSERT INTO rental_reservations VALUES (2,'AYOBAMI-10','confirmed',now())");
    expect(await active()).toBe(false);
  });
});