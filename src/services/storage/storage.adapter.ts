import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const ALLOWED_UPLOAD_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export interface StorageAdapter {
  putObject(params: {
    tenantId: string;
    kind: "rx" | "payment_proof";
    mimeType: string;
    bytes: Buffer;
    originalName: string;
  }): Promise<{ key: string }>;
  getObjectBytes(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

export class LocalFsStorageAdapter implements StorageAdapter {
  private readonly baseDir: string;

  constructor(baseDir = process.env.LOCAL_STORAGE_DIR ?? "./storage/uploads") {
    this.baseDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), baseDir);
  }

  private resolveSafePath(key: string): string {
    const resolved = path.resolve(this.baseDir, key);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new Error("INVALID_STORAGE_KEY");
    }
    return resolved;
  }

  async putObject(params: {
    tenantId: string;
    kind: "rx" | "payment_proof";
    mimeType: string;
    bytes: Buffer;
    originalName: string;
  }): Promise<{ key: string }> {
    if (!ALLOWED_UPLOAD_MIMES.has(params.mimeType)) {
      throw new Error(`UNSUPPORTED_MIME_TYPE: ${params.mimeType}`);
    }
    if (params.bytes.byteLength === 0 || params.bytes.byteLength > MAX_UPLOAD_BYTES) {
      throw new Error("FILE_SIZE_OUT_OF_BOUNDS");
    }

    const ext = path.extname(params.originalName).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
    const key = `${params.tenantId}/${params.kind}/${crypto.randomUUID()}${ext}`;
    const targetPath = this.resolveSafePath(key);

    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, params.bytes);
    return { key };
  }

  async getObjectBytes(key: string): Promise<Buffer> {
    return readFile(this.resolveSafePath(key));
  }

  async deleteObject(key: string): Promise<void> {
    await unlink(this.resolveSafePath(key)).catch(() => undefined);
  }
}

export function getStorageAdapter(): StorageAdapter {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "local") {
    return new LocalFsStorageAdapter();
  }
  throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`);
}
