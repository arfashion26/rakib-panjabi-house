import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getUploadRoot } from "@/lib/file-storage";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".jpe": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".ico": "image/x-icon",
};

async function findFile(segments: string[]): Promise<string | null> {
  const rel = segments.join("/");
  if (!rel || segments.some((s) => s === ".." || s.includes("\\") || s.includes("\0"))) {
    return null;
  }

  const roots = [getUploadRoot()];
  const fallbacks = [
    path.join(process.cwd(), "rph-uploads"),
    path.join(process.cwd(), "..", "public_html", "rph-uploads"),
    path.join(process.cwd(), "public", "uploads"),
  ];
  for (const fb of fallbacks) {
    const resolvedFb = path.resolve(fb);
    if (!roots.includes(resolvedFb)) {
      roots.push(resolvedFb);
    }
  }

  for (const root of roots) {
    const resolved = path.resolve(root, rel);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
      continue;
    }
    try {
      const stat = await fs.stat(resolved);
      if (stat.isFile()) return resolved;
    } catch {
      // Try next root
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const filePath = await findFile(segments);
  if (!filePath) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Error reading file", { status: 500 });
  }
}
