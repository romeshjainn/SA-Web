import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline" };

/**
 * Offline fallback (precached by public/sw.js and served for navigations when the network is
 * unavailable). Static, contains no user data, and renders without client JavaScript.
 */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-16">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="32"
        height="32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted"
      >
        <path d="M2 8.5a15 15 0 0 1 4.2-2.7M9.8 4.6A15 15 0 0 1 22 8.5" />
        <path d="M5.5 12a10 10 0 0 1 3.3-1.9M14.6 10.4a10 10 0 0 1 3.9 1.6" />
        <path d="M9 15.5a5 5 0 0 1 6 0" />
        <path d="M12 19h.01" />
        <path d="M3 3l18 18" />
      </svg>
      <h1 className="mt-6 font-display text-2xl font-semibold tracking-tight text-text">
        You&rsquo;re offline.
      </h1>
      <p className="mt-3 text-base text-muted">Your vault stays encrypted on this device.</p>
      <p className="mt-2 text-sm text-subtle">
        This page will work again as soon as your connection returns.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-touch items-center justify-center self-start rounded-md bg-accent px-5 text-sm font-medium text-accent-contrast transition-colors duration-[var(--pv-dur-base)] ease-pv hover:bg-accent-hover"
      >
        Try again
      </Link>
    </main>
  );
}
