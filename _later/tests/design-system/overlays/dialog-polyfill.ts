/**
 * jsdom has HTMLDialogElement but no showModal()/close(). Minimal polyfill, installed per test
 * file (not globally): toggles the `open` attribute and fires `close` like the browser does.
 */
export function installDialogPolyfill(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { __pvPolyfilled?: boolean };
  if (proto.__pvPolyfilled) return;
  proto.showModal = function showModal(this: HTMLDialogElement) {
    if (this.hasAttribute("open")) throw new DOMException("Already open", "InvalidStateError");
    this.setAttribute("open", "");
  };
  proto.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  proto.__pvPolyfilled = true;
}
