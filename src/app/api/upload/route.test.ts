// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { POST } from "./route";

const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

function upload(files: File[]) {
  const form = new FormData();
  for (const f of files) form.append("files", f);
  return POST(new NextRequest("http://localhost/api/upload", { method: "POST", body: form }));
}

async function png(width = 40, height = 30): Promise<File> {
  const bytes = await sharp({ create: { width, height, channels: 3, background: "#8a5a2b" } }).png().toBuffer();
  return new File([new Uint8Array(bytes)], "box.png", { type: "image/png" });
}

describe("POST /api/upload", () => {
  beforeEach(() => {
    // Exercise the local fallback: no Blob store, so images come back inline.
    delete process.env.BLOB_READ_WRITE_TOKEN;
  });

  afterEach(() => {
    if (blobToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = blobToken;
  });

  it("returns each photo as an inline JPEG when no Blob store is set", async () => {
    const res = await upload([await png(), await png(20, 20)]);
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toHaveLength(2);
    expect(data[0].url).toMatch(/^data:image\/jpeg;base64,/);
    expect(data[0].filename).toBe("box.png");
    expect(data[0].size).toBeGreaterThan(0);
  });

  it("re-encodes the photo, which strips EXIF metadata", async () => {
    const withExif = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#fff" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: "secret-location" } } })
      .toBuffer();
    const res = await upload([new File([new Uint8Array(withExif)], "phone.jpg", { type: "image/jpeg" })]);
    const { data } = await res.json();
    const out = Buffer.from(data[0].url.split(",")[1], "base64");
    expect((await sharp(out).metadata()).exif).toBeUndefined();
  });

  it("rejects a request with no files", async () => {
    const res = await upload([]);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("NO_FILES");
  });

  it("rejects more than 10 files", async () => {
    const one = await png();
    const res = await upload(Array(11).fill(one));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("TOO_MANY_FILES");
  });

  it("rejects file types other than JPEG, PNG and WebP", async () => {
    const res = await upload([new File(["hello"], "notes.txt", { type: "text/plain" })]);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_TYPE");
  });

  it("rejects files over 10 MB", async () => {
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "huge.jpg", { type: "image/jpeg" });
    const res = await upload([big]);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("FILE_TOO_LARGE");
  });

  it("rejects a file that claims to be an image but isn't", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await upload([new File(["not really a png"], "fake.png", { type: "image/png" })]);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_IMAGE");
  });
});
