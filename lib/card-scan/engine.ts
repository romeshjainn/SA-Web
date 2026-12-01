import type { ScanReply, ScanRequest } from "@/lib/card-scan/scan.worker";
import type { Picture, TextRead } from "@/lib/card-scan/text-lines";

let engines = 0;

export class CardScanEngine {
  readonly id = engines++;
  progress = 0;
  private watcher: ((value: number) => void) | null = null;
  private lastRead = 0;
  readonly ready: Promise<void>;
  private worker: Worker;
  private pending = new Map<number, { resolve: (reads: TextRead[]) => void; reject: (error: Error) => void }>();
  private fail: (error: Error) => void = () => undefined;

  constructor() {
    this.worker = new Worker(new URL("./scan.worker.ts", import.meta.url), { type: "module" });
    this.ready = new Promise((resolve, reject) => {
      this.fail = (error) => {
        reject(error);
        for (const read of this.pending.values()) read.reject(error);
        this.pending.clear();
      };
      this.worker.onerror = () => this.fail(new Error("Scanner failed"));
      this.worker.onmessage = ({ data }: MessageEvent<ScanReply>) => {
        if (data.type === "progress") {
          this.progress = data.value;
          this.watcher?.(data.value);
        } else if (data.type === "ready") {
          resolve();
        } else if (data.type === "reads") {
          this.pending.get(data.id)?.resolve(data.reads);
          this.pending.delete(data.id);
        } else {
          this.fail(new Error(data.message));
        }
      };
    });
    this.ready.catch(() => undefined);
    this.send({ type: "load", base: window.location.origin });
  }

  watch(watcher: (value: number) => void) {
    this.watcher = watcher;
    return () => {
      if (this.watcher === watcher) this.watcher = null;
    };
  }

  read(picture: Picture) {
    return new Promise<TextRead[]>((resolve, reject) => {
      const id = ++this.lastRead;
      this.pending.set(id, { resolve, reject });
      this.send({ type: "read", id, picture }, [picture.data.buffer]);
    });
  }

  close() {
    this.worker.terminate();
    this.fail(new Error("Scanner closed"));
  }

  private send(request: ScanRequest, transfer: Transferable[] = []) {
    this.worker.postMessage(request, transfer);
  }
}
