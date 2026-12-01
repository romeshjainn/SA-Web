import { argon2id } from "hash-wasm";
import { fromBase64Url, toBase64Url, utf8Encode } from "@/lib/crypto/encoding";
import { assertKdfParams, defaultKdfParams } from "@/lib/crypto/kdf";
import type { KdfParams } from "@/lib/crypto/types";
import { AUTH_MESSAGES } from "@/lib/auth/messages";

const VERIFIER_INFO = "vault-login-v1";
const VERIFIER_PREFIX = "Vk1";
const DERIVED_FLAG = "vault-login-derived";

export const LOGIN_VERIFIER_RE = /^Vk1[A-Za-z0-9_-]{43}$/;

export type LoginParams =
  | { mode: "initial" }
  | { mode: "legacy" }
  | { mode: "derived"; kdf: KdfParams }
  | { mode: "error"; message: string };

export type LoginSecret = { ok: true; secret: string; derived: boolean } | { ok: false; message: string };

export async function deriveLoginVerifier(password: string, kdf: KdfParams): Promise<string> {
  assertKdfParams(kdf);
  const passwordBytes = utf8Encode(password.normalize("NFKC"));
  let raw: Uint8Array<ArrayBuffer> | undefined;
  try {
    raw = new Uint8Array(
      await argon2id({
        password: passwordBytes,
        salt: fromBase64Url(kdf.salt),
        parallelism: kdf.parallelism,
        iterations: kdf.iterations,
        memorySize: kdf.memoryKiB,
        hashLength: 32,
        outputType: "binary",
      }),
    );
    const base = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: utf8Encode(VERIFIER_INFO) },
      base,
      256,
    );
    return `${VERIFIER_PREFIX}${toBase64Url(new Uint8Array(bits))}`;
  } finally {
    passwordBytes.fill(0);
    raw?.fill(0);
  }
}

export async function createLoginVerifier(password: string): Promise<{ verifier: string; kdf: KdfParams }> {
  const kdf = defaultKdfParams();
  return { verifier: await deriveLoginVerifier(password, kdf), kdf };
}

export function rememberDerivedLogin(derived = true) {
  try {
    if (derived) localStorage.setItem(DERIVED_FLAG, "1");
    else localStorage.removeItem(DERIVED_FLAG);
  } catch {}
}

function expectsDerivedLogin() {
  try {
    return localStorage.getItem(DERIVED_FLAG) === "1";
  } catch {
    return false;
  }
}

export async function resolveLoginSecret(params: LoginParams, password: string): Promise<LoginSecret> {
  if (params.mode === "error") return { ok: false, message: params.message };
  if (params.mode === "derived") {
    const secret = await deriveLoginVerifier(password, params.kdf);
    rememberDerivedLogin();
    return { ok: true, secret, derived: true };
  }
  if (expectsDerivedLogin()) {
    rememberDerivedLogin(false);
    return { ok: false, message: AUTH_MESSAGES.signInReset };
  }
  return { ok: true, secret: password, derived: false };
}
