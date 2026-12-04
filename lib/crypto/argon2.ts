import { argon2id } from "hash-wasm";
import type { Argon2Reply, Argon2Request } from "./argon2.worker";

function hashInline(input: Argon2Request): Promise<Uint8Array> {
  return argon2id({
    password: input.password,
    salt: input.salt,
    memorySize: input.memoryKiB,
    iterations: input.iterations,
    parallelism: input.parallelism,
    hashLength: input.hashLength,
    outputType: "binary",
  });
}

function hashInWorker(input: Argon2Request): Promise<Uint8Array> | null {
  if (typeof Worker === "undefined") return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL("./argon2.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
  const password = input.password.slice();
  return new Promise<Uint8Array>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Argon2Reply>) => {
      worker.terminate();
      if (data.ok) resolve(data.hash);
      else reject(new Error("argon2_worker_failed"));
    };
    worker.onerror = (event) => {
      event.preventDefault();
      worker.terminate();
      reject(new Error("argon2_worker_failed"));
    };
    try {
      worker.postMessage({ ...input, password }, [password.buffer]);
    } catch (error) {
      worker.terminate();
      password.fill(0);
      reject(error);
    }
  });
}

export async function hashArgon2id(input: Argon2Request): Promise<Uint8Array> {
  const running = hashInWorker(input);
  if (!running) return hashInline(input);
  try {
    return await running;
  } catch {
    return hashInline(input);
  }
}
