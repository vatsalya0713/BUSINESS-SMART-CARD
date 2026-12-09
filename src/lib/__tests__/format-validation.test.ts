import { describe, expect, it } from "vitest";
import { formatCurrency, initials, slugify } from "@/lib/format";
import { passwordSchema, passwordStrength, slugSchema } from "@/lib/validation";

describe("format & validation helpers", () => {
  it("formats INR and USD currencies cleanly", () => {
    expect(formatCurrency(299, "INR")).toContain("299");
    expect(formatCurrency(19, "USD")).toContain("$19");
  });

  it("slugifies and computes initials", () => {
    expect(slugify("Dr. Ananya Rao!")).toBe("dr-ananya-rao");
    expect(initials("Aditi Sharma")).toBe("AS");
  });

  it("validates password strength and slug schema", () => {
    expect(passwordStrength("abc")).toBeLessThan(2);
    expect(passwordStrength("StrongPass99!")).toBe(4);
    expect(passwordSchema.safeParse("StrongPass9").success).toBe(true);
    expect(passwordSchema.safeParse("weak").success).toBe(false);
    expect(slugSchema.safeParse("aditi-sharma").success).toBe(true);
    expect(slugSchema.safeParse("Bad Slug!").success).toBe(false);
  });
});
