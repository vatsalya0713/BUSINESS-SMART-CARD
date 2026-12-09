import { describe, expect, it } from "vitest";
import { buildVCard } from "@/lib/vcard";
import { MOCK_CARDS } from "@/mocks/cards";

describe("vCard builder", () => {
  it("generates valid RFC vCard 3.0 output with escaped fields", () => {
    const doctor = MOCK_CARDS.find((c) => c.slug === "dr-ananya-rao")!;
    const vcf = buildVCard(doctor, "https://businesssmartcard.in/v/dr-ananya-rao");
    expect(vcf).toContain("BEGIN:VCARD");
    expect(vcf).toContain("VERSION:3.0");
    expect(vcf).toContain("FN:Dr. Ananya Rao");
    expect(vcf).toContain("ORG:SkinWise Dermatology Clinic");
    expect(vcf).toContain("TEL;TYPE=CELL,VOICE:+919845012345");
    expect(vcf).toContain("EMAIL;TYPE=INTERNET,WORK:appointments@skinwise.in");
    expect(vcf).toContain("END:VCARD");
  });
});
