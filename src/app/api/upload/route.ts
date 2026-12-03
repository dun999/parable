import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { env } from "@/lib/env";
import type { ApiResponse } from "@/lib/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface UploadResult {
  url: string;
  filename: string;
  size: number;
}

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<UploadResult[]>>> {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files.length) {
      return NextResponse.json(
        { error: { code: "NO_FILES", message: "No files provided" } },
        { status: 400 }
      );
    }

    if (files.length > 10) {
      return NextResponse.json(
        { error: { code: "TOO_MANY_FILES", message: "Maximum 10 files allowed" } },
        { status: 400 }
      );
    }

    const results: UploadResult[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return NextResponse.json(
          { error: { code: "INVALID_TYPE", message: `File type ${file.type} not allowed. Use JPEG, PNG, or WebP.` } },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: { code: "FILE_TOO_LARGE", message: `File ${file.name} exceeds 10MB limit` } },
          { status: 400 }
        );
      }

      // Shrink to what the vision model needs and drop EXIF (phone photos carry GPS location).
      const original = Buffer.from(await file.arrayBuffer());
      let bytes: Buffer;
      try {
        bytes = await sharp(original).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      } catch {
        return NextResponse.json(
          { error: { code: "INVALID_IMAGE", message: `${file.name} couldn't be read as an image.` } },
          { status: 400 }
        );
      }

      // Use Vercel Blob if token available, otherwise store as data URL for dev
      const blobToken = env.BLOB_READ_WRITE_TOKEN;
      let url: string;

      if (blobToken) {
        const { put } = await import("@vercel/blob");
        const blob = await put(`materials/${Date.now()}-${crypto.randomUUID()}.jpg`, bytes, {
          access: "public",
          contentType: "image/jpeg",
          token: blobToken,
        });
        url = blob.url;
      } else {
        // Dev fallback: inline data URL
        url = `data:image/jpeg;base64,${bytes.toString("base64")}`;
      }

      results.push({ url, filename: file.name, size: bytes.length });
    }

    return NextResponse.json({ data: results });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: { code: "UPLOAD_FAILED", message: "Failed to upload files" } },
      { status: 500 }
    );
  }
}
