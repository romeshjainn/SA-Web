import { describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/crypto/aead";
import { randomId } from "@/lib/crypto/random";
import { ciphertextSize, decryptAttachment, encryptAttachment, verifyCiphertext } from "@/lib/files/crypto";
import { IntegrityError } from "@/lib/files/errors";
import { bytesWith, PDF_HEADER, testVaultKey, USER_ID } from "./fixtures";

describe("encryptAttachment / decryptAttachment", () => {
  it("round-trips and detects the type from decrypted bytes", async () => {
    const vaultKey = await testVaultKey();
    const id = randomId();
    const plaintext = bytesWith(PDF_HEADER, 4096, 42);
    const original = new Uint8Array(plaintext);
    const enc = await encryptAttachment({ bytes: plaintext, userId: USER_ID, attachmentId: id, vaultKey });
    expect(enc.ciphertext.length).toBe(ciphertextSize(4096));
    expect(enc.sha256).toBe(await sha256Hex(enc.ciphertext));
    expect(Buffer.from(enc.ciphertext).includes(Buffer.from("%PDF"))).toBe(false);

    await verifyCiphertext(enc.ciphertext, { sha256: enc.sha256, sizeBytes: 4096 });
    const dec = await decryptAttachment({ ciphertext: enc.ciphertext, userId: USER_ID, attachmentId: id, wrappedKey: enc.wrappedKey, vaultKey });
    expect(dec.mime).toBe("application/pdf");
    expect(dec.kind).toBe("pdf");
    expect(dec.bytes).toEqual(original);
  });

  it("uses a fresh file key and IV per encryption", async () => {
    const vaultKey = await testVaultKey();
    const id = randomId();
    const bytes = bytesWith(PDF_HEADER, 128);
    const a = await encryptAttachment({ bytes, userId: USER_ID, attachmentId: id, vaultKey });
    const b = await encryptAttachment({ bytes, userId: USER_ID, attachmentId: id, vaultKey });
    expect(a.sha256).not.toBe(b.sha256);
    expect(a.wrappedKey.ct).not.toBe(b.wrappedKey.ct);
  });

  it("fails with IntegrityError on wrong key, user, id or swapped wrapped key", async () => {
    const vaultKey = await testVaultKey();
    const id = randomId();
    const enc = await encryptAttachment({ bytes: bytesWith(PDF_HEADER, 256), userId: USER_ID, attachmentId: id, vaultKey });
    const other = await encryptAttachment({ bytes: bytesWith(PDF_HEADER, 256), userId: USER_ID, attachmentId: randomId(), vaultKey });
    const base = { ciphertext: enc.ciphertext, userId: USER_ID, attachmentId: id, wrappedKey: enc.wrappedKey, vaultKey };
    const cases = [
      { ...base, vaultKey: await testVaultKey() },
      { ...base, userId: "00000000-0000-4000-8000-000000000000" },
      { ...base, attachmentId: randomId() },
      { ...base, wrappedKey: other.wrappedKey },
    ];
    for (const params of cases) {
      await expect(decryptAttachment(params)).rejects.toMatchObject({ name: "IntegrityError", code: "decrypt_failed" });
    }
  });

  it("detects tampering via sha256 and size before decryption", async () => {
    const vaultKey = await testVaultKey();
    const enc = await encryptAttachment({ bytes: bytesWith(PDF_HEADER, 256), userId: USER_ID, attachmentId: randomId(), vaultKey });
    const tampered = new Uint8Array(enc.ciphertext);
    tampered[40] ^= 1;
    await expect(verifyCiphertext(tampered, { sha256: enc.sha256, sizeBytes: 256 })).rejects.toMatchObject({ code: "hash_mismatch" });
    await expect(verifyCiphertext(enc.ciphertext.slice(1), { sha256: enc.sha256, sizeBytes: 256 })).rejects.toBeInstanceOf(IntegrityError);
    await expect(verifyCiphertext(enc.ciphertext, { sha256: enc.sha256, sizeBytes: 255 })).rejects.toMatchObject({ code: "size_mismatch" });
  });

  it("rejects authenticated content that is not an allowed type", async () => {
    const vaultKey = await testVaultKey();
    const id = randomId();
    const enc = await encryptAttachment({ bytes: new Uint8Array(Buffer.from("<html>")), userId: USER_ID, attachmentId: id, vaultKey });
    await expect(
      decryptAttachment({ ciphertext: enc.ciphertext, userId: USER_ID, attachmentId: id, wrappedKey: enc.wrappedKey, vaultKey }),
    ).rejects.toMatchObject({ code: "content_mismatch" });
  });

  it("error messages contain no data", async () => {
    const err = new IntegrityError("hash_mismatch");
    expect(err.message).toBe("This file failed its integrity check.");
  });
});
