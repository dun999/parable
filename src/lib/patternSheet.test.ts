import { describe, expect, it } from "vitest";
import { escapeHtml, patternFileName, patternSheetHtml } from "./patternSheet";

const attack = `<img src=x onerror="alert('x')">`;

describe("escapeHtml", () => {
  it("escapes all five HTML-significant characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;");
  });

  it("stringifies numbers and blanks out null and undefined", () => {
    expect(escapeHtml(3)).toBe("3");
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
});

describe("patternFileName", () => {
  it("slugs the costume name", () => {
    expect(patternFileName("The Foil Knight!")).toBe("the-foil-knight-pattern.html");
    expect(patternFileName("../../etc/passwd")).toBe("etc-passwd-pattern.html");
    expect(patternFileName("★★★")).toBe("costume-pattern.html");
  });
});

describe("patternSheetHtml", () => {
  const html = patternSheetHtml({
    costumeName: attack,
    components: [{ name: attack, material: attack, dimensions: attack, cuttingInstructions: attack, quantity: 2 }],
    assemblySteps: [{ stepNumber: 1, title: attack, description: attack, tips: [attack] }],
    wasteDivertedKg: 1.234,
    safetyNotes: [attack],
  });

  it("never lets AI or client text become markup", () => {
    expect(html).not.toContain("<img");
    expect(html).not.toContain(`onerror="`);
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;");
  });

  it("includes the cutting list, steps, safety notes and the waste figure", () => {
    expect(html).toContain("Cutting list");
    expect(html).toContain("Assembly");
    expect(html).toContain("<h2>Safety</h2>");
    expect(html).toContain("1.23 kg kept from landfill");
    expect(html).toContain("×2");
  });

  it("omits the safety section when there are no notes", () => {
    const plain = patternSheetHtml({ costumeName: "Boxbot", components: [], assemblySteps: [], wasteDivertedKg: 0 });
    expect(plain).not.toContain("<h2>Safety</h2>");
  });
});
