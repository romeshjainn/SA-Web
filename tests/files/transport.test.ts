import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGet, TransportError } from "@/lib/files/transport";

function streamResponse(chunks: Uint8Array[], status = 200) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const c of chunks) controller.enqueue(c);
      controller.close();
    },
  });
  return new Response(body, { status });
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchGet", () => {
  it("streams the body with progress and no-store/no-credentials", async () => {
    const fetchMock = vi.fn(async () => streamResponse([new Uint8Array([1, 2]), new Uint8Array([3, 4, 5])]));
    vi.stubGlobal("fetch", fetchMock);
    const progress: number[] = [];
    const result = await fetchGet("https://x.test/a", { expectedBytes: 5, onProgress: (l) => progress.push(l) });
    expect(result.body).toEqual(new Uint8Array([1, 2, 3, 4, 5]));
    expect(progress).toEqual([2, 5, 5]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://x.test/a",
      expect.objectContaining({ cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }),
    );
  });

  it("stops reading once the body exceeds the expected size", async () => {
    vi.stubGlobal("fetch", async () => streamResponse([new Uint8Array(4), new Uint8Array(4)]));
    await expect(fetchGet("https://x.test/a", { expectedBytes: 5 })).rejects.toMatchObject({ kind: "too_large" });
  });

  it("returns the status without a body for HTTP errors", async () => {
    vi.stubGlobal("fetch", async () => new Response("nope", { status: 503 }));
    expect(await fetchGet("https://x.test/a", { expectedBytes: 5 })).toEqual({ status: 503, body: null });
  });

  it("maps fetch failures to TransportError(network)", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("fetch failed");
    });
    await expect(fetchGet("https://x.test/a", { expectedBytes: 5 })).rejects.toBeInstanceOf(TransportError);
  });
});
