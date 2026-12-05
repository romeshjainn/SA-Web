/**
 * Module Web Worker running Argon2id off the main thread. Receives transferred buffers, re-checks
 * the production cost floor, replies with the 32-byte key as a transferred buffer. Never logs.
 * A fresh worker is used per derivation and terminated afterwards, discarding its WASM heap.
 */
import { runArgon2id } from "./argon2";
import { wipe } from "./encoding";
import { assertKdfCostAcceptable } from "./kdf";

interface WorkerScope {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
}

const scope = globalThis as unknown as WorkerScope;

async function handle(data: unknown): Promise<void> {
  let password: Uint8Array | null = null;
  try {
    if (typeof data !== "object" || data === null) throw new Error();
    const d = data as Record<string, unknown>;
    if (!(d.password instanceof ArrayBuffer) || !(d.salt instanceof ArrayBuffer)) throw new Error();
    password = new Uint8Array(d.password);
    const salt = new Uint8Array(d.salt);
    if (password.length === 0 || salt.length !== 32) throw new Error();
    const cost = assertKdfCostAcceptable({ m: d.m, t: d.t, p: d.p });
    const key = await runArgon2id(password, salt, cost);
    scope.postMessage({ ok: true, key: key.buffer }, [key.buffer]);
  } catch {
    scope.postMessage({ ok: false }, []);
  } finally {
    wipe(password);
  }
}

scope.onmessage = (event) => {
  void handle(event.data);
};
