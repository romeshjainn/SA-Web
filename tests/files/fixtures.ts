import { generateVaultKey } from "@/lib/crypto/keys";
import type { FilesSupabaseClient } from "@/lib/files/attachments";
import type { AttachmentTransport, GetOptions, PutOptions } from "@/lib/files/transport";
import { TransportError } from "@/lib/files/transport";
import type { AttachmentBlobCache } from "@/lib/files/types";

export const USER_ID = "7d1c3a52-5b8e-4c4f-9a0e-2f6b1d3c4e5f";

export const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
export const PDF_HEADER = [...Buffer.from("%PDF-1.7\n")];
export const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46];

export function bytesWith(header: number[], totalLength = 64, fill = 7): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(Math.max(totalLength, header.length)).fill(fill);
  out.set(header, 0);
  return out;
}

export function makeFile(bytes: Uint8Array<ArrayBuffer>, name: string, type = ""): File {
  return new File([bytes], name, { type });
}

export function pngFile(size = 2048, name = "scan.png"): File {
  return makeFile(bytesWith(PNG_HEADER, size), name, "image/png");
}

export async function testVaultKey(): Promise<CryptoKey> {
  return generateVaultKey();
}

export const noSleep = { sleep: async () => undefined, random: () => 0 };

type Row = {
  id: string;
  user_id: string;
  item_id: string | null;
  size_bytes: number;
  sha256: string;
  wrapped_key: unknown;
  deleted: boolean;
};

type DbError = { message: string; code: string; details?: string; hint?: string };
type DbResult = { error: DbError | null; status: number };

export type FakeBackend = {
  objects: Map<string, Uint8Array<ArrayBuffer>>;
  rows: Map<string, Row>;
  removed: string[];
  signedUploads: string[];
  insertFailures: DbResult[];
  updateFailures: DbResult[];
  removeFailures: { message: string; status?: number; statusCode?: string }[];
  signUploadFailures: { message: string; status?: number; statusCode?: string }[];
  calls: { inserts: number; updates: number };
  supabase: FilesSupabaseClient;
};

class UpdateBuilder implements PromiseLike<DbResult> {
  private filters: [string, unknown][] = [];
  constructor(
    private backend: FakeBackend,
    private patch: Partial<Row>,
  ) {}
  eq(column: string, value: unknown) {
    this.filters.push([column, value]);
    return this;
  }
  then<A = DbResult, B = never>(
    onfulfilled?: ((value: DbResult) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
  private run(): DbResult {
    this.backend.calls.updates++;
    const failure = this.backend.updateFailures.shift();
    if (failure) return failure;
    for (const row of this.backend.rows.values()) {
      if (this.filters.every(([c, v]) => (row as Record<string, unknown>)[c] === v)) Object.assign(row, this.patch);
    }
    return { error: null, status: 204 };
  }
}

export function createFakeBackend(): FakeBackend {
  const backend = {
    objects: new Map(),
    rows: new Map(),
    removed: [],
    signedUploads: [],
    insertFailures: [],
    updateFailures: [],
    removeFailures: [],
    signUploadFailures: [],
    calls: { inserts: 0, updates: 0 },
  } as unknown as FakeBackend;

  const bucket = {
    async createSignedUploadUrl(path: string) {
      const failure = backend.signUploadFailures.shift();
      if (failure) return { data: null, error: failure };
      backend.signedUploads.push(path);
      return { data: { signedUrl: `https://storage.test/upload/${path}?token=t`, token: "t", path }, error: null };
    },
    async createSignedUrl(path: string) {
      if (!backend.objects.has(path)) {
        return { data: null, error: { message: "Object not found", status: 400, statusCode: "404" } };
      }
      return { data: { signedUrl: `https://storage.test/get/${path}?token=t` }, error: null };
    },
    async remove(paths: string[]) {
      const failure = backend.removeFailures.shift();
      if (failure) return { data: null, error: failure };
      for (const p of paths) {
        backend.objects.delete(p);
        backend.removed.push(p);
      }
      return { data: [], error: null };
    },
  };

  const table = {
    async insert(row: Row) {
      backend.calls.inserts++;
      const failure = backend.insertFailures.shift();
      if (failure) {
        if (failure.status === 0 && failure.error?.message === "commit-then-fail") {
          backend.rows.set(row.id, { ...row, deleted: false });
          return { error: { message: "TypeError: fetch failed", code: "" }, status: 0 };
        }
        return failure;
      }
      if (backend.rows.has(row.id)) {
        return { error: { message: "duplicate key value", code: "23505" }, status: 409 };
      }
      backend.rows.set(row.id, { ...row, item_id: row.item_id ?? null, deleted: false });
      return { error: null, status: 201 };
    },
    select() {
      return {
        eq(_column: string, value: string) {
          return {
            async maybeSingle() {
              const row = backend.rows.get(value);
              return { data: row ?? null, error: null, status: 200 };
            },
          };
        },
      };
    },
    update(patch: Partial<Row>) {
      return new UpdateBuilder(backend, patch);
    },
  };

  backend.supabase = {
    storage: { from: () => bucket },
    from: () => table,
  } as unknown as FilesSupabaseClient;
  return backend;
}

export type FakeTransport = AttachmentTransport & {
  putCalls: number;
  getCalls: number;
  putScript: ("network" | number)[];
  getScript: ("network" | number)[];
  tamper?: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;
};

function pathFromUrl(url: string): string {
  const { pathname } = new URL(url);
  return decodeURIComponent(pathname.replace(/^\/(upload|get)\//, ""));
}

export function createFakeTransport(backend: FakeBackend): FakeTransport {
  const transport: FakeTransport = {
    putCalls: 0,
    getCalls: 0,
    putScript: [],
    getScript: [],
    async put(url: string, body: Uint8Array<ArrayBuffer>, options: PutOptions) {
      transport.putCalls++;
      if (options.signal?.aborted) throw new DOMException("aborted", "AbortError");
      const step = transport.putScript.shift();
      if (step === "network") throw new TransportError("network");
      if (typeof step === "number") return step;
      options.onProgress?.(Math.floor(body.byteLength / 2), body.byteLength);
      backend.objects.set(pathFromUrl(url), new Uint8Array(body));
      options.onProgress?.(body.byteLength, body.byteLength);
      return 200;
    },
    async get(url: string, options: GetOptions) {
      transport.getCalls++;
      const step = transport.getScript.shift();
      if (step === "network") throw new TransportError("network");
      if (typeof step === "number") return { status: step, body: null };
      const stored = backend.objects.get(pathFromUrl(url));
      if (!stored) return { status: 404, body: null };
      const body = transport.tamper ? transport.tamper(new Uint8Array(stored)) : new Uint8Array(stored);
      if (body.length > options.expectedBytes) throw new TransportError("too_large");
      options.onProgress?.(body.length, options.expectedBytes);
      return { status: 200, body };
    },
  };
  return transport;
}

export function memoryCache(): AttachmentBlobCache & { map: Map<string, Uint8Array> } {
  const map = new Map<string, Uint8Array>();
  return {
    map,
    async get(id) {
      return map.get(id) ?? null;
    },
    async put(id, bytes) {
      map.set(id, new Uint8Array(bytes));
    },
    async delete(id) {
      map.delete(id);
    },
  };
}
