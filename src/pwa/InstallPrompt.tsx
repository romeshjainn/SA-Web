"use client";

import { useId, useSyncExternalStore } from "react";
import { cx } from "@/design-system/utils/cx";
import {
  getInstallDismissed,
  subscribeInstallDismissed,
  writeInstallDismissed,
} from "./install-dismissal";
import { useInstallPrompt } from "./use-install-prompt";

export interface InstallPromptProps {
  className?: string;
}

const getTrue = () => true;

const BUTTON_BASE =
  "inline-flex min-h-touch items-center justify-center rounded-md px-4 text-sm font-medium transition-colors duration-[var(--pv-dur-fast)] ease-pv";

/**
 * Subtle, dismissible install card (A03). Renders nothing when already installed, dismissed, or
 * the platform offers no install path. Chromium: "Install" opens the native prompt. iOS Safari:
 * shows Share → Add to Home Screen guidance.
 *
 * States: hidden (default on server/first render), prompt (Chromium), iOS guidance; buttons have
 * hover and focus-visible styles; no loading/error state (the native prompt owns that UI).
 */
export function InstallPrompt({ className }: InstallPromptProps) {
  const titleId = useId();
  const { canPrompt, isStandalone, isIosSafari, promptInstall } = useInstallPrompt();
  // Server snapshot "dismissed" keeps the card out of SSR HTML (no flash, no mismatch).
  const dismissed = useSyncExternalStore(subscribeInstallDismissed, getInstallDismissed, getTrue);

  if (isStandalone || dismissed || (!canPrompt && !isIosSafari)) return null;

  const onInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === "dismissed") writeInstallDismissed();
  };

  return (
    <section
      aria-labelledby={titleId}
      className={cx(
        "rounded-lg border border-border bg-raised p-4 text-text shadow-1 sm:p-5",
        className,
      )}
    >
      <h2 id={titleId} className="text-base font-semibold">
        Install Personal Vault
      </h2>
      {canPrompt ? (
        <p className="mt-1 text-sm text-muted">
          Add it to your device for quick, full-screen access.
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted">
          In Safari, tap <ShareIcon /> <span className="font-medium text-text">Share</span>, then{" "}
          <span className="font-medium text-text">Add to Home Screen</span>.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {canPrompt ? (
          <button
            type="button"
            onClick={onInstall}
            className={cx(BUTTON_BASE, "bg-accent text-accent-contrast hover:bg-accent-hover")}
          >
            Install
          </button>
        ) : null}
        <button
          type="button"
          onClick={writeInstallDismissed}
          className={cx(BUTTON_BASE, "text-muted hover:bg-sunken hover:text-text")}
        >
          Not now
        </button>
      </div>
    </section>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="inline-block align-[-3px]"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}
