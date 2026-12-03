import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

/**
 * Hash of every source file that shapes the engraved SVGs. It versions the /art URLs
 * (see src/lib/art/url.ts), so browsers fetch a drawing again only when it changed.
 */
function artVersion() {
  const hash = createHash("sha256");
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) hash.update(relative(root, path)).update(readFileSync(path));
    }
  };
  for (const dir of ["src/lib/art", "src/lib/costume", "src/lib/knickknack", "src/lib/make", "src/app/art"]) walk(join(root, dir));
  return hash.digest("hex").slice(0, 10);
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_ART_VERSION: artVersion(),
  },
  images: {
    remotePatterns: [
      // Vercel Blob storage
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      // GitHub avatars
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      // Google profile images
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  experimental: {
    serverActions: {
      allowedOrigins: ["useparable.xyz", "localhost:3000"],
    },
  },
};

export default nextConfig;
