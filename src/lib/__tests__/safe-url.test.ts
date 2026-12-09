import { describe, expect, it } from "vitest";
import { directionsHref, isValidEmail, mailtoHref, normalisePhone, prettyUrl, telHref, toSafeWebUrl, whatsappHref } from "@/lib/safe-url";

describe("safe-url helpers", () => {
  it("normalises safe http/https URLs and rejects unsafe schemes", () => {
    expect(toSafeWebUrl("northstargrowth.in")).toBe("https://northstargrowth.in/");
    expect(toSafeWebUrl("https://skinwise.in/book")).toBe("https://skinwise.in/book");
    expect(toSafeWebUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeWebUrl("data:text/html,<script>")).toBeNull();
    expect(toSafeWebUrl("vbscript:msgbox(1)")).toBeNull();
    expect(toSafeWebUrl("not-a-domain")).toBeNull();
  });

  it("formats phone, whatsapp, email and maps links safely", () => {
    expect(normalisePhone("+91 98450 12345")).toBe("+919845012345");
    expect(normalisePhone("123")).toBeNull();
    expect(telHref("+91 98450 12345")).toBe("tel:+919845012345");
    expect(whatsappHref("+91 98450 12345", "Hi")).toBe("https://wa.me/919845012345?text=Hi");
    expect(isValidEmail("aditi@northstargrowth.in")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);
    expect(mailtoHref("aditi@northstargrowth.in")).toBe("mailto:aditi@northstargrowth.in");
    expect(directionsHref("Indiranagar Bengaluru")).toContain("https://www.google.com/maps/dir/");
    expect(prettyUrl("https://www.example.in/about/")).toBe("example.in/about");
  });
});
