// @vitest-environment jsdom
import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DocumentFile } from "@/lib/types";
import { documentFileFromAttachment, storedFileRef } from "@/components/files/attachment-ref";
import { FileDropzone } from "@/components/documents/file-dropzone";
import { useUploadQueue, type UploadEntry } from "@/components/files/use-upload-queue";
import {
  bytesWith,
  createFakeBackend,
  createFakeTransport,
  makeFile,
  PDF_HEADER,
  pngFile,
  testVaultKey,
  USER_ID,
  type FakeBackend,
  type FakeTransport,
} from "../files/fixtures";
import { buttonByLabel, click, flush, holder, setInputFiles, toastCalls, waitUntil } from "./harness";

vi.mock("@/components/files/use-files-context", async () => {
  const { holder: h } = await import("./harness");
  return { useFilesContext: () => h.context };
});

vi.mock("@/lib/files/transport", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/files/transport")>();
  const { holder: h } = await import("./harness");
  return {
    ...original,
    defaultTransport: {
      put: (...args: Parameters<typeof original.defaultTransport.put>) => h.transport!.put(...args),
      get: (...args: Parameters<typeof original.defaultTransport.get>) => h.transport!.get(...args),
    },
  };
});

vi.mock("sonner", async () => {
  const { toastMock } = await import("./harness");
  return { toast: toastMock };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let backend: FakeBackend;
let transport: FakeTransport;
let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  backend = createFakeBackend();
  transport = createFakeTransport(backend);
  holder.transport = transport;
  holder.context = { userId: USER_ID, vaultKey: await testVaultKey(), supabase: backend.supabase };
  toastCalls.length = 0;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

type QueueApi = ReturnType<typeof useUploadQueue>;

function QueueProbe({ onApi, onUploaded }: { onApi: (api: QueueApi) => void; onUploaded: (file: DocumentFile) => void }) {
  const api = useUploadQueue({ itemId: "doc-1", onUploaded });
  useEffect(() => onApi(api));
  return null;
}

function renderQueue() {
  const uploaded: DocumentFile[] = [];
  let api!: QueueApi;
  act(() =>
    root.render(
      <QueueProbe
        onApi={(value) => {
          api = value;
        }}
        onUploaded={(file) => uploaded.push(file)}
      />,
    ),
  );
  return { uploaded, api: () => api };
}

function entries(api: () => QueueApi): UploadEntry[] {
  return api().entries;
}

describe("attachment refs", () => {
  it("maps an AttachmentRef into a DocumentFile that references the attachment id", () => {
    const file = documentFileFromAttachment({
      id: "0b0c2f1e-1d7a-4c1e-9a55-0d6b7c1a2b3c",
      name: "scan.png",
      mime: "image/png",
      kind: "image",
      sizeBytes: 4096,
      sha256: "a".repeat(64),
      wrappedKey: { v: 1, iv: "iv", ct: "ct" },
      itemId: null,
    });
    expect(file).toMatchObject({ id: "0b0c2f1e-1d7a-4c1e-9a55-0d6b7c1a2b3c", sizeKb: 4, kind: "image", sizeBytes: 4096 });
    expect(storedFileRef(file)).toEqual({
      id: file.id,
      sha256: "a".repeat(64),
      sizeBytes: 4096,
      wrappedKey: { v: 1, iv: "iv", ct: "ct" },
    });
    expect(storedFileRef({ id: "f1", name: "old.pdf", kind: "pdf", sizeKb: 10 })).toBeNull();
  });
});

describe("useUploadQueue", () => {
  it("encrypts and uploads files, then reports DocumentFiles with attachment refs", async () => {
    const { uploaded, api } = renderQueue();
    act(() => api().add([pngFile(4096, "front.png"), makeFile(bytesWith(PDF_HEADER, 3000), "back.pdf", "application/pdf")]));
    expect(entries(api)).toHaveLength(2);
    await waitUntil(() => uploaded.length === 2);
    expect(entries(api)).toHaveLength(0);
    expect(uploaded.map((file) => file.name).sort()).toEqual(["back.pdf", "front.png"]);
    for (const file of uploaded) {
      expect(storedFileRef(file)).not.toBeNull();
      expect(backend.rows.get(file.id)).toMatchObject({ user_id: USER_ID, item_id: "doc-1", deleted: false });
      expect(backend.objects.has(`${USER_ID}/${file.id}`)).toBe(true);
    }
  });

  it("rejects files whose contents are not a supported type without retry", async () => {
    const { uploaded, api } = renderQueue();
    act(() => api().add([makeFile(new TextEncoder().encode("<html>hi</html>") as Uint8Array<ArrayBuffer>, "fake.pdf", "application/pdf")]));
    await waitUntil(() => entries(api)[0]?.status === "failed");
    expect(entries(api)[0]).toMatchObject({ retryable: false, message: "Only PDF, PNG, JPEG, WEBP, GIF and HEIC files are supported." });
    expect(uploaded).toHaveLength(0);
    expect(backend.signedUploads).toHaveLength(0);
  });

  it("reports storage full when the quota is exceeded and removes the uploaded object", async () => {
    backend.insertFailures.push({ error: { message: "VAULT_QUOTA_EXCEEDED", code: "P0001" }, status: 400 });
    const { uploaded, api } = renderQueue();
    act(() => api().add([pngFile(2048)]));
    await waitUntil(() => entries(api)[0]?.status === "failed");
    expect(entries(api)[0]).toMatchObject({ retryable: false, message: "Your Vault storage is full. Delete some files to add more." });
    expect(uploaded).toHaveLength(0);
    expect(backend.objects.size).toBe(0);
  });

  it("keeps a failed network upload for retry and succeeds on retry", async () => {
    transport.putScript.push("network", "network", "network", "network");
    const { uploaded, api } = renderQueue();
    act(() => api().add([pngFile(2048, "receipt.png")]));
    await waitUntil(() => entries(api)[0]?.status === "failed", 30_000);
    expect(entries(api)[0]).toMatchObject({ retryable: true, name: "receipt.png" });
    const id = entries(api)[0].id;
    act(() => api().retry(id));
    await waitUntil(() => uploaded.length === 1);
    expect(uploaded[0].name).toBe("receipt.png");
    expect(entries(api)).toHaveLength(0);
  });

  it("asks the user to unlock when no vault key is available", async () => {
    holder.context = { ...holder.context!, vaultKey: null };
    const { api } = renderQueue();
    act(() => api().add([pngFile()]));
    await flush();
    expect(entries(api)[0]).toMatchObject({ status: "failed", message: "Unlock your vault to work with files.", retryable: true });
  });

  it("cancels an in-flight upload and leaves nothing behind", async () => {
    let releasePut: () => void = () => undefined;
    const realPut = transport.put.bind(transport);
    transport.put = async (url, body, options) => {
      await new Promise<void>((resolve) => {
        releasePut = resolve;
        options.signal?.addEventListener("abort", () => resolve());
      });
      return realPut(url, body, options);
    };
    const { uploaded, api } = renderQueue();
    act(() => api().add([pngFile()]));
    await waitUntil(() => backend.signedUploads.length === 1);
    const id = entries(api)[0].id;
    act(() => api().cancel(id));
    releasePut();
    await flush();
    expect(entries(api)).toHaveLength(0);
    expect(uploaded).toHaveLength(0);
    expect(backend.rows.size).toBe(0);
    expect(backend.objects.size).toBe(0);
  });
});

function DropzoneHost({ initial, onFiles }: { initial: DocumentFile[]; onFiles: (files: DocumentFile[]) => void }) {
  const [files, setFiles] = useState(initial);
  return (
    <FileDropzone
      files={files}
      onChange={(next) => {
        setFiles(next);
        onFiles(next);
      }}
    />
  );
}

describe("FileDropzone", () => {
  it("shows upload progress rows, adds uploaded files and deletes session uploads on remove", async () => {
    const saved: DocumentFile = { id: "legacy-1", name: "old.pdf", kind: "pdf", sizeKb: 12 };
    let latest: DocumentFile[] = [saved];
    act(() => root.render(<DropzoneHost initial={[saved]} onFiles={(files) => (latest = files)} />));

    const input = container.querySelector<HTMLInputElement>('input[type="file"]:not([capture]):not([accept="image/*"])')!;
    expect(input.accept).toContain("application/pdf");
    expect(container.textContent).toContain("up to 25 MB");

    setInputFiles(input, [pngFile(4096, "front.png")]);
    expect(container.textContent).toContain("front.png");
    await waitUntil(() => latest.length === 2);
    const added = latest[1];
    expect(storedFileRef(added)).not.toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();

    click(buttonByLabel(container, "Remove front.png"));
    expect(latest.map((file) => file.id)).toEqual(["legacy-1"]);
    await waitUntil(() => backend.rows.get(added.id)?.deleted === true);
    expect(backend.objects.has(`${USER_ID}/${added.id}`)).toBe(false);

    click(buttonByLabel(container, "Remove old.pdf"));
    expect(latest).toEqual([]);
  });

  it("shows a designed error with dismiss for rejected files", async () => {
    act(() => root.render(<DropzoneHost initial={[]} onFiles={() => undefined} />));
    const input = container.querySelector<HTMLInputElement>('input[type="file"]:not([capture]):not([accept="image/*"])')!;
    setInputFiles(input, [makeFile(new Uint8Array(0), "empty.png", "image/png")]);
    await waitUntil(() => container.querySelector('[role="alert"]') !== null);
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("This file is empty.");
    expect(() => buttonByLabel(container, "Retry uploading empty.png")).toThrow();
    click(buttonByLabel(container, "Dismiss empty.png"));
    expect(container.textContent).not.toContain("empty.png");
  });
});
