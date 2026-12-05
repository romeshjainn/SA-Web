/**
 * Browser KDF runner: Argon2id in a dedicated module worker (UI stays responsive). Falls back to
 * the main thread only when Worker is unavailable or cannot be constructed. Always enforces the
 * production KDF floor (no test override on this path).
 */
import "client-only";
import { wipe } from "./encoding";
import { CryptoError } from "./errors";
import { assertKdfAcceptable, deriveMasterRootKey, effectiveSalt } from "./kdf";
import type { Bytes, KdfParams, KdfRunner } from "./types";

export async function deriveMasterRootKeyInWorker(passwordUtf8: Bytes, kdf: KdfParams, email: string): Promise<Bytes> {
  assertKdfAcceptable(kdf);
  if (!(passwordUtf8 instanceof Uint8Array) || passwordUtf8.length === 0) throw new CryptoError("invalid_input");
  if (typeof Worker === "undefined") return deriveMasterRootKey(passwordUtf8, kdf, email);

  let worker: Worker;
  try {
    worker = new Worker(new URL("./kdf-worker.ts", import.meta.url), { type: "module", name: "pv-kdf" });
  } catch {
    return deriveMasterRootKey(passwordUtf8, kdf, email);
  }

  const salt = await effectiveSalt(kdf, email);
  const password = passwordUtf8.slice(); // transferred (detached here); the caller wipes the original
  return new Promise<Bytes>((resolve, reject) => {
    const finish = (fn: () => void) => {
      worker.terminate();
      wipe(password, salt);
      fn();
    };
    worker.onmessage = (event: MessageEvent<unknown>) => {
      const d = event.data as { ok?: unknown; key?: unknown } | null;
      if (d && d.ok === true && d.key instanceof ArrayBuffer && d.key.byteLength === 32) {
        const key = new Uint8Array(d.key);
        finish(() => resolve(key));
      } else {
        finish(() => reject(new CryptoError("kdf_failed")));
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish(() => reject(new CryptoError("kdf_failed")));
    };
    worker.onmessageerror = () => finish(() => reject(new CryptoError("kdf_failed")));
    worker.postMessage({ password: password.buffer, salt: salt.buffer, m: kdf.m, t: kdf.t, p: kdf.p }, [
      password.buffer,
      salt.buffer,
    ]);
  });
}

/** Pass as `runner` to createAccountKeys / deriveLoginMaterial / rewrapForNewPassword in the browser. */
export const workerKdfRunner: KdfRunner = deriveMasterRootKeyInWorker;
