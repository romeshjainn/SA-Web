import type { z } from "zod";
import { AppError } from "@/core/errors";
import { zodIssuesToAppIssues } from "./issues";

export const DEFAULT_MAX_JSON_BYTES = 64 * 1024;

const JSON_CONTENT_TYPE = /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i;

export interface ParseJsonBodyOptions {
  /** Maximum body size in bytes (default 64 KiB). */
  maxBytes?: number;
}

function tooLarge(): AppError {
  return new AppError("payload_too_large");
}

async function readBodyLimited(request: Request, maxBytes: number): Promise<Uint8Array> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw tooLarge();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/** Throws a `validation` AppError built from a zod failure (paths + safe messages only). */
export function validationError(error: z.ZodError): AppError {
  return new AppError("validation", undefined, { issues: zodIssuesToAppIssues(error.issues) });
}

/**
 * Reads and validates a JSON request body.
 * - non-JSON content type → `unsupported_media_type` (HTTP 415)
 * - body larger than `maxBytes` (declared or actual) → `payload_too_large`
 * - malformed UTF-8 / JSON → `validation` (parser messages are never exposed: they echo input)
 * - schema failure → `validation` with issues (no input values)
 */
export async function parseJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  options: ParseJsonBodyOptions = {},
): Promise<z.output<S>> {
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_JSON_BYTES;
  const contentType = request.headers.get("content-type") ?? "";
  if (!JSON_CONTENT_TYPE.test(contentType)) {
    throw new AppError("unsupported_media_type", "Expected a JSON request body.");
  }
  const declared = request.headers.get("content-length");
  if (declared !== null && /^\d+$/.test(declared) && Number(declared) > maxBytes) throw tooLarge();

  const bytes = await readBodyLimited(request, maxBytes);
  let data: unknown;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    data = JSON.parse(text);
  } catch {
    throw new AppError("validation", "Request body must be valid JSON.");
  }
  const result = await schema.safeParseAsync(data);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export type SearchParamsSource = URLSearchParams | URL | Request | string;

function toSearchParams(source: SearchParamsSource): URLSearchParams {
  if (source instanceof URLSearchParams) return source;
  if (source instanceof URL) return source.searchParams;
  if (typeof source === "string") return new URLSearchParams(source);
  return new URL(source.url).searchParams;
}

/**
 * Validates query parameters. Single values become strings; repeated keys become string arrays.
 * Use `z.coerce.*` in the schema for numbers/booleans.
 */
export function parseSearchParams<S extends z.ZodType>(source: SearchParamsSource, schema: S): z.output<S> {
  const params = toSearchParams(source);
  const obj: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const all = params.getAll(key);
    obj[key] = all.length === 1 ? (all[0] as string) : all;
  }
  const result = schema.safeParse(obj);
  if (!result.success) throw validationError(result.error);
  return result.data;
}
