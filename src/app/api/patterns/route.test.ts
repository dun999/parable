// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PRESET_BY_ID as COSTUMES } from "@/lib/costume/catalog";
import { PRESET_BY_ID as KNICKKNACKS } from "@/lib/knickknack/catalog";
import { LED_RULE } from "@/lib/knickknack/look";
import { POST } from "./route";

function post(body: unknown) {
  return POST(new NextRequest("http://localhost/api/patterns", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }));
}

describe("POST /api/patterns", () => {
  it("prints a knick-knack sheet sized from its size, with the LED rule", async () => {
    const res = await post({ kind: "knickknack", look: KNICKKNACKS.manor.look, size: { preset: "showpiece", place: "windowsill" }, costumeName: "Box Manor" });
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Box house");
    expect(html).toContain("Roof");
    expect(html).toContain("A recycled Halloween knick-knack");
    expect(html).toContain(LED_RULE);
    expect(html).toContain("windowsill");
    expect(res.headers.get("content-disposition")).toContain("box-manor-pattern.html");
  });

  it("names an unnamed knick-knack sheet for its kind", async () => {
    const html = await (await post({ kind: "knickknack", look: KNICKKNACKS.lantern.look })).text();
    expect(html).toContain("<h1>My Parable knick-knack</h1>");
  });

  it("keeps printing costumes when no kind is sent", async () => {
    const res = await post({ look: COSTUMES.knight.look, measurements: { heightCm: 180 } });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("A recycled Halloween costume");
  });

  it("rejects a look that doesn't belong to the kind", async () => {
    expect((await post({ kind: "knickknack", look: COSTUMES.knight.look })).status).toBe(400);
    expect((await post({ look: KNICKKNACKS.manor.look })).status).toBe(400);
  });
});
