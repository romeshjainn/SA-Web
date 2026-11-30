import { abortError } from "./retry";

export type TransferCallback = (loaded: number, total: number) => void;

export type PutOptions = {
  headers: Record<string, string>;
  onProgress?: TransferCallback;
  signal?: AbortSignal;
};

export type GetOptions = {
  expectedBytes: number;
  onProgress?: TransferCallback;
  signal?: AbortSignal;
};

export type GetResult = { status: number; body: Uint8Array<ArrayBuffer> | null };

export type AttachmentTransport = {
  put(url: string, body: Uint8Array<ArrayBuffer>, options: PutOptions): Promise<number>;
  get(url: string, options: GetOptions): Promise<GetResult>;
};

export class TransportError extends Error {
  readonly kind: "network" | "too_large";
  constructor(kind: "network" | "too_large") {
    super(kind === "network" ? "Network request failed." : "Response exceeded the expected size.");
    this.name = "TransportError";
    this.kind = kind;
  }
}

export function xhrPut(url: string, body: Uint8Array<ArrayBuffer>, options: PutOptions): Promise<number> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(abortError());
      return;
    }
    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    const done = () => options.signal?.removeEventListener("abort", onAbort);
    xhr.open("PUT", url, true);
    for (const [name, value] of Object.entries(options.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => {
      options.onProgress?.(event.loaded, event.lengthComputable ? event.total : body.byteLength);
    };
    xhr.onload = () => {
      done();
      if (xhr.status >= 200 && xhr.status < 300) options.onProgress?.(body.byteLength, body.byteLength);
      resolve(xhr.status);
    };
    xhr.onerror = () => {
      done();
      reject(new TransportError("network"));
    };
    xhr.ontimeout = xhr.onerror;
    xhr.onabort = () => {
      done();
      reject(abortError());
    };
    options.signal?.addEventListener("abort", onAbort, { once: true });
    xhr.send(new Blob([body], { type: "application/octet-stream" }));
  });
}

export async function fetchGet(url: string, options: GetOptions): Promise<GetResult> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw abortError();
    throw error instanceof DOMException && error.name === "AbortError" ? error : new TransportError("network");
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    return { status: response.status, body: null };
  }
  const total = options.expectedBytes;
  const limit = total + 1;
  const out = new Uint8Array(limit);
  let loaded = 0;
  try {
    if (!response.body) {
      const buffer = new Uint8Array(await response.arrayBuffer());
      if (buffer.length > total) throw new TransportError("too_large");
      out.set(buffer, 0);
      loaded = buffer.length;
    } else {
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (loaded + value.length > total) {
          await reader.cancel().catch(() => undefined);
          throw new TransportError("too_large");
        }
        out.set(value, loaded);
        loaded += value.length;
        options.onProgress?.(loaded, total);
      }
    }
  } catch (error) {
    if (options.signal?.aborted) throw abortError();
    if (error instanceof TransportError) throw error;
    throw new TransportError("network");
  }
  options.onProgress?.(loaded, total);
  return { status: response.status, body: out.slice(0, loaded) };
}

export const defaultTransport: AttachmentTransport = { put: xhrPut, get: fetchGet };
