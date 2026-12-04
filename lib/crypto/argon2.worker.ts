import { argon2id } from "hash-wasm";

export type Argon2Request = {
  password: Uint8Array<ArrayBuffer>;
  salt: Uint8Array<ArrayBuffer>;
  memoryKiB: number;
  iterations: number;
  parallelism: number;
  hashLength: number;
};

export type Argon2Reply = { ok: true; hash: Uint8Array<ArrayBuffer> } | { ok: false };

const scope = self as unknown as {
  postMessage: (reply: Argon2Reply, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent<Argon2Request>) => void) | null;
};

scope.onmessage = async ({ data }) => {
  try {
    const hash = new Uint8Array(
      await argon2id({
        password: data.password,
        salt: data.salt,
        memorySize: data.memoryKiB,
        iterations: data.iterations,
        parallelism: data.parallelism,
        hashLength: data.hashLength,
        outputType: "binary",
      }),
    );
    scope.postMessage({ ok: true, hash }, [hash.buffer]);
  } catch {
    scope.postMessage({ ok: false });
  } finally {
    data.password.fill(0);
  }
};
