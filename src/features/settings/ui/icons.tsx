import { createIcon } from "@/design-system/icons";

/** Device glyphs missing from the design-system set (local to settings). */
export const PhoneIcon = createIcon(
  "phone-device",
  <>
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 18h2" />
  </>,
);

export const TabletIcon = createIcon(
  "tablet-device",
  <>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M11 18h2" />
  </>,
);

export const FingerprintIcon = createIcon(
  "fingerprint",
  <>
    <path d="M7 11a5 5 0 0 1 10 0v2a9 9 0 0 1-1.5 5" />
    <path d="M12 11v3a6 6 0 0 1-2 4.5" />
    <path d="M4.5 15A11 11 0 0 0 5 11a7 7 0 0 1 12.2-4.7" />
    <path d="M19.5 9.5c.3 1 .5 2 .5 3" />
  </>,
);
