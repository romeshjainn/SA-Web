// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uploadAttachment } from "@/lib/files/attachments";
import type { AttachmentRef } from "@/lib/files/types";
import {
  useAttachmentPreview,
  useAttachmentUpload,
  type AttachmentPreviewState,
  type AttachmentUploadState,
} from "@/lib/files/use-attachment";
import { createFakeBackend, createFakeTransport, pngFile, testVaultKey, USER_ID, type FakeBackend, type FakeTransport } from "./fixtures";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let backend: FakeBackend;
let transport: FakeTransport;
let vaultKey: CryptoKey;
let container: HTMLDivElement;
let root: Root;
const created: string[] = [];
const revoked: string[] = [];

beforeEach(async () => {
  backend = createFakeBackend();
  transport = createFakeTransport(backend);
  vaultKey = await testVaultKey();
  created.length = 0;
  revoked.length = 0;
  let n = 0;
  URL.createObjectURL = vi.fn(() => {
    const url = `blob:test/${++n}`;
    created.push(url);
    return url;
  });
  URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
});

async function flush() {
  for (let i = 0; i < 20; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
  }
}

function Preview(props: { attachment: AttachmentRef | null; onState: (s: AttachmentPreviewState, retry: () => void) => void }) {
  const { state, retry } = useAttachmentPreview({
    attachment: props.attachment,
    userId: USER_ID,
    vaultKey,
    supabase: backend.supabase,
    transport,
  });
  useEffect(() => props.onState(state, retry));
  return null;
}

describe("useAttachmentPreview", () => {
  it("loads, exposes an object URL and revokes it on change and unmount", async () => {
    const a = await uploadAttachment({ userId: USER_ID, supabase: backend.supabase, transport, file: pngFile(), vaultKey });
    const b = await uploadAttachment({ userId: USER_ID, supabase: backend.supabase, transport, file: pngFile(), vaultKey });
    let state: AttachmentPreviewState = { status: "idle" };
    const onState = (s: AttachmentPreviewState) => {
      state = s;
    };

    act(() => root.render(<Preview attachment={a} onState={onState} />));
    expect(state.status).toBe("loading");
    await flush();
    expect(state).toMatchObject({ status: "ready", url: "blob:test/1", mime: "image/png", previewable: true });

    act(() => root.render(<Preview attachment={b} onState={onState} />));
    await flush();
    expect(revoked).toContain("blob:test/1");
    expect(state).toMatchObject({ status: "ready", url: "blob:test/2" });

    act(() => root.render(<Preview attachment={null} onState={onState} />));
    expect(state.status).toBe("idle");
    expect(revoked).toContain("blob:test/2");
  });

  it("surfaces IntegrityError and can retry", async () => {
    const a = await uploadAttachment({ userId: USER_ID, supabase: backend.supabase, transport, file: pngFile(), vaultKey });
    transport.tamper = (bytes) => {
      bytes[20] ^= 1;
      return bytes;
    };
    let state: AttachmentPreviewState = { status: "idle" };
    let retry = () => {};
    act(() =>
      root.render(
        <Preview
          attachment={a}
          onState={(s, r) => {
            state = s;
            retry = r;
          }}
        />,
      ),
    );
    await flush();
    expect(state).toMatchObject({ status: "error", error: { name: "IntegrityError" } });
    expect(created).toHaveLength(0);

    transport.tamper = undefined;
    act(() => retry());
    await flush();
    expect(state.status).toBe("ready");
  });
});

function Uploader(props: { onApi: (api: ReturnType<typeof useAttachmentUpload>) => void }) {
  const api = useAttachmentUpload({ userId: USER_ID, vaultKey, supabase: backend.supabase, transport });
  useEffect(() => props.onApi(api));
  return null;
}

describe("useAttachmentUpload", () => {
  it("tracks progress through to done", async () => {
    let api!: ReturnType<typeof useAttachmentUpload>;
    const seen: AttachmentUploadState["status"][] = [];
    act(() =>
      root.render(
        <Uploader
          onApi={(a) => {
            api = a;
            seen.push(a.state.status);
          }}
        />,
      ),
    );
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const put = transport.put;
    transport.put = async (url, body, options) => {
      await gate;
      return put(url, body, options);
    };
    let pending!: Promise<AttachmentRef | null>;
    act(() => {
      pending = api.upload(pngFile());
    });
    await flush();
    expect(api.state).toMatchObject({ status: "uploading", fileName: "scan.png" });
    let result: AttachmentRef | null = null;
    await act(async () => {
      release();
      result = await pending;
    });
    expect(result).not.toBeNull();
    expect(seen).toContain("uploading");
    expect(api.state).toMatchObject({ status: "done", attachment: { mime: "image/png" } });
  });

  it("reports typed errors", async () => {
    let api!: ReturnType<typeof useAttachmentUpload>;
    act(() =>
      root.render(
        <Uploader
          onApi={(a) => {
            api = a;
          }}
        />,
      ),
    );
    backend.insertFailures = [{ error: { message: "VAULT_QUOTA_EXCEEDED", code: "P0001" }, status: 400 }];
    await act(async () => {
      await api.upload(pngFile());
    });
    expect(api.state).toMatchObject({ status: "error", error: { name: "StorageFullError" } });
    act(() => api.reset());
    expect(api.state.status).toBe("idle");
  });
});
