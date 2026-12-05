import fsSync from "fs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { ensureEnvLoaded } from "@/lib/mysql-pool";

let cachedUploadRoot: string | null = null;

export function getUploadRoot(): string {
  if (cachedUploadRoot && fsSync.existsSync(cachedUploadRoot)) {
    return cachedUploadRoot;
  }
  ensureEnvLoaded();

  const candidates: string[] = [];
  if (process.env.UPLOAD_DIR && process.env.UPLOAD_DIR.trim()) {
    candidates.push(path.resolve(process.env.UPLOAD_DIR.trim()));
  }

  // Detect Hostinger account home directory (e.g. /home/u965540789)
  const cwdMatch = process.cwd().match(/^(\/home\/[^/]+)/);
  const homeDir = cwdMatch ? cwdMatch[1] : os.homedir();

  if (homeDir) {
    candidates.push(path.join(homeDir, "public_html", "rph-uploads"));
    candidates.push(path.join(homeDir, "domains", "alrakib.com", "public_html", "rph-uploads"));
    candidates.push(path.join(homeDir, "rph-uploads"));

    // Also scan any domain folder under /home/u.../domains/*/public_html/rph-uploads
    try {
      const domainsDir = path.join(homeDir, "domains");
      if (fsSync.existsSync(domainsDir)) {
        for (const dom of fsSync.readdirSync(domainsDir)) {
          candidates.push(path.join(domainsDir, dom, "public_html", "rph-uploads"));
          candidates.push(path.join(domainsDir, dom, "rph-uploads"));
        }
      }
    } catch {
      // Ignore directory read errors
    }
  }

  candidates.push(path.join(process.cwd(), "rph-uploads"));
  candidates.push(path.join(process.cwd(), "public", "uploads"));

  for (const dir of candidates) {
    try {
      if (fsSync.existsSync(dir) && fsSync.statSync(dir).isDirectory()) {
        cachedUploadRoot = dir;
        return dir;
      }
    } catch {
      // Continue searching
    }
  }

  return candidates[0] || path.join(process.cwd(), "public", "uploads");
}

function safeResolve(root: string, relPath: string): string {
  const cleaned = relPath.replace(/^\/+/, "").replace(/\\/g, "/");
  const full = path.resolve(root, cleaned);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new Error("Invalid file path");
  }
  return full;
}

export function createLocalStorage() {
  return {
    async createBucket(_name: string, _options?: any) {
      try {
        await fs.mkdir(getUploadRoot(), { recursive: true });
        return { data: { name: _name }, error: null };
      } catch (e: any) {
        return { data: null, error: { message: e?.message || "Failed to create upload folder" } };
      }
    },

    from(_bucket: string) {
      return {
        async upload(
          filePath: string,
          fileBody: File | Blob | ArrayBuffer | Uint8Array | Buffer,
          _options?: any
        ) {
          try {
            const root = getUploadRoot();
            const dest = safeResolve(root, filePath);
            await fs.mkdir(path.dirname(dest), { recursive: true });

            let buf: Buffer;
            if (Buffer.isBuffer(fileBody)) {
              buf = fileBody;
            } else if (fileBody instanceof Uint8Array) {
              buf = Buffer.from(fileBody);
            } else if (fileBody instanceof ArrayBuffer) {
              buf = Buffer.from(fileBody);
            } else if (typeof (fileBody as Blob).arrayBuffer === "function") {
              buf = Buffer.from(await (fileBody as Blob).arrayBuffer());
            } else {
              throw new Error("Unsupported file payload");
            }

            await fs.writeFile(dest, buf);
            return { data: { path: filePath }, error: null };
          } catch (e: any) {
            return {
              data: null,
              error: { message: e?.message || "Upload failed" },
            };
          }
        },

        getPublicUrl(filePath: string) {
          const cleaned = filePath.replace(/^\/+/, "").replace(/\\/g, "/");
          return {
            data: {
              publicUrl: `/api/uploads/${cleaned}`,
            },
          };
        },

        async list(
          folder: string = "",
          options?: { limit?: number; sortBy?: { column?: string; order?: string } }
        ) {
          try {
            const root = getUploadRoot();
            const dir = folder ? safeResolve(root, folder) : root;
            let entries;
            try {
              entries = await fs.readdir(dir, { withFileTypes: true });
            } catch (err: any) {
              if (err?.code === "ENOENT") {
                return { data: [], error: null };
              }
              throw err;
            }

            const results: Array<{
              id: string | null;
              name: string;
              created_at: string;
              metadata?: { size?: number };
            }> = [];

            for (const ent of entries) {
              if (ent.name.startsWith(".")) continue;
              const full = path.join(dir, ent.name);
              const stat = await fs.stat(full);
              if (ent.isDirectory()) {
                results.push({
                  id: null,
                  name: ent.name,
                  created_at: stat.mtime.toISOString(),
                });
              } else if (ent.isFile()) {
                results.push({
                  id: ent.name,
                  name: ent.name,
                  created_at: stat.mtime.toISOString(),
                  metadata: { size: stat.size },
                });
              }
            }

            if (options?.sortBy?.column === "created_at") {
              const desc = options.sortBy.order !== "asc";
              results.sort((a, b) =>
                desc
                  ? b.created_at.localeCompare(a.created_at)
                  : a.created_at.localeCompare(b.created_at)
              );
            }

            const limited =
              options?.limit && options.limit > 0
                ? results.slice(0, options.limit)
                : results;

            return { data: limited, error: null };
          } catch (e: any) {
            return {
              data: null,
              error: { message: e?.message || "Failed to list files" },
            };
          }
        },

        async remove(paths: string[]) {
          try {
            const root = getUploadRoot();
            for (const p of paths) {
              const full = safeResolve(root, p);
              await fs.unlink(full).catch((err: any) => {
                if (err?.code !== "ENOENT") throw err;
              });
            }
            return { data: paths.map((name) => ({ name })), error: null };
          } catch (e: any) {
            return {
              data: null,
              error: { message: e?.message || "Failed to delete file" },
            };
          }
        },
      };
    },
  };
}
