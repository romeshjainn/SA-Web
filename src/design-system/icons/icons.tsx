/* Hand-drawn, original icon set: 24px grid, 1.5 stroke, round caps/joins, currentColor. */
import { createIcon } from "./Icon";

export const SearchIcon = createIcon(
  "Search",
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </>,
);
export const PlusIcon = createIcon("Plus", <path d="M12 5v14M5 12h14" />);
export const LockIcon = createIcon(
  "Lock",
  <>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    <path d="M12 14.5v2" />
  </>,
);
export const UnlockIcon = createIcon(
  "Unlock",
  <>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.75" />
    <path d="M12 14.5v2" />
  </>,
);
export const EyeIcon = createIcon(
  "Eye",
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>,
);
export const EyeOffIcon = createIcon(
  "EyeOff",
  <>
    <path d="M9.9 5.8A9.4 9.4 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4" />
    <path d="M6.3 7.4A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.6-1.3" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <path d="m3.5 3.5 17 17" />
  </>,
);
export const CopyIcon = createIcon(
  "Copy",
  <>
    <rect x="8.5" y="8.5" width="12" height="12" rx="2" />
    <path d="M15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
  </>,
);
export const CheckIcon = createIcon("Check", <path d="m4.5 12.5 5 5 10-11" />);
export const XIcon = createIcon("X", <path d="M6 6l12 12M18 6 6 18" />);
export const ChevronLeftIcon = createIcon("ChevronLeft", <path d="m14.5 6-6 6 6 6" />);
export const ChevronRightIcon = createIcon("ChevronRight", <path d="m9.5 6 6 6-6 6" />);
export const ChevronDownIcon = createIcon("ChevronDown", <path d="m6 9.5 6 6 6-6" />);
export const MoreHorizontalIcon = createIcon(
  "MoreHorizontal",
  <>
    <circle cx="5.5" cy="12" r="1" fill="currentColor" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
    <circle cx="18.5" cy="12" r="1" fill="currentColor" />
  </>,
);
export const MenuIcon = createIcon("Menu", <path d="M4 7h16M4 12h16M4 17h10" />);
export const HomeIcon = createIcon(
  "Home",
  <>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M5.5 9.5v10h13v-10" />
    <path d="M10 19.5v-5h4v5" />
  </>,
);
export const KeyIcon = createIcon(
  "Key",
  <>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" />
  </>,
);
export const CardIcon = createIcon(
  "Card",
  <>
    <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
    <path d="M2.5 9.5h19M6 15h4" />
  </>,
);
export const BankIcon = createIcon(
  "Bank",
  <>
    <path d="M3 9.5 12 4l9 5.5" />
    <path d="M5 10v7.5M9.5 10v7.5M14.5 10v7.5M19 10v7.5" />
    <path d="M3 20h18" />
  </>,
);
export const FileIcon = createIcon(
  "File",
  <>
    <path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9l-5.5-5.5Z" />
    <path d="M13.5 3.5V9H19M9 13h6M9 16.5h4" />
  </>,
);
export const CarIcon = createIcon(
  "Car",
  <>
    <path d="M4.5 12.5l1.8-4.6A2 2 0 0 1 8.2 6.5h7.6a2 2 0 0 1 1.9 1.4l1.8 4.6" />
    <rect x="3.5" y="12.5" width="17" height="4.5" rx="1" />
    <path d="M6 17v2M18 17v2" />
    <circle cx="7.5" cy="14.75" r=".6" fill="currentColor" />
    <circle cx="16.5" cy="14.75" r=".6" fill="currentColor" />
  </>,
);
export const ChartIcon = createIcon(
  "Chart",
  <>
    <path d="M4 4v16h16" />
    <path d="M8 16v-4M12 16V8M16 16v-6" />
  </>,
);
export const BellIcon = createIcon(
  "Bell",
  <>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </>,
);
export const NoteIcon = createIcon(
  "Note",
  <>
    <path d="M5 4.5h14v10l-5 5H5z" />
    <path d="M14 19.5v-5h5M8.5 9h7M8.5 12.5h4" />
  </>,
);
export const SettingsIcon = createIcon(
  "Settings",
  <>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </>,
);
export const SunIcon = createIcon(
  "Sun",
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </>,
);
export const MoonIcon = createIcon("Moon", <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />);
export const MonitorIcon = createIcon(
  "Monitor",
  <>
    <rect x="3" y="4.5" width="18" height="12" rx="2" />
    <path d="M9 20h6M12 16.5V20" />
  </>,
);
export const ScanIcon = createIcon(
  "Scan",
  <>
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
    <path d="M7.5 12h9" />
  </>,
);
export const QrIcon = createIcon(
  "Qr",
  <>
    <rect x="4" y="4" width="6" height="6" rx="1" />
    <rect x="14" y="4" width="6" height="6" rx="1" />
    <rect x="4" y="14" width="6" height="6" rx="1" />
    <path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" />
  </>,
);
export const TrashIcon = createIcon(
  "Trash",
  <>
    <path d="M4 6.5h16M9.5 6.5v-2h5v2" />
    <path d="M6 6.5l1 13a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-13" />
    <path d="M10 10.5v6M14 10.5v6" />
  </>,
);
export const ArchiveIcon = createIcon(
  "Archive",
  <>
    <rect x="3" y="4" width="18" height="4.5" rx="1" />
    <path d="M4.5 8.5v10A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-10M10 12.5h4" />
  </>,
);
const STAR = "M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z";
export const StarIcon = createIcon("Star", <path d={STAR} />);
export const StarFilledIcon = createIcon("StarFilled", <path d={STAR} fill="currentColor" />);
export const AlertIcon = createIcon(
  "Alert",
  <>
    <path d="M10.3 4.3 2.8 17.5a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9.5V14" />
    <circle cx="12" cy="17" r=".6" fill="currentColor" />
  </>,
);
export const InfoIcon = createIcon(
  "Info",
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5" />
    <circle cx="12" cy="8" r=".6" fill="currentColor" />
  </>,
);
export const WifiOffIcon = createIcon(
  "WifiOff",
  <>
    <path d="M3 3l18 18" />
    <path d="M8.5 16a5 5 0 0 1 6.2-.4M5.2 12.6a9.7 9.7 0 0 1 4-2.3M14.2 10.2a9.7 9.7 0 0 1 4.6 2.4M2 9.2a14.5 14.5 0 0 1 3.6-2.4M10.6 5.6A14.6 14.6 0 0 1 22 9.2" />
    <circle cx="12" cy="19" r=".6" fill="currentColor" />
  </>,
);
export const RefreshIcon = createIcon(
  "Refresh",
  <>
    <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1" />
    <path d="M17.5 3.5v3.4h-3.4M6.5 20.5v-3.4h3.4" />
  </>,
);
export const ExternalLinkIcon = createIcon(
  "ExternalLink",
  <>
    <path d="M18 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4.5" />
    <path d="M14 4h6v6M20 4l-9 9" />
  </>,
);
export const UserIcon = createIcon(
  "User",
  <>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
  </>,
);
export const ShieldIcon = createIcon(
  "Shield",
  <>
    <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6l-7-2.5Z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </>,
);
export const CalendarIcon = createIcon(
  "Calendar",
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>,
);
export const FilterIcon = createIcon("Filter", <path d="M4 6h16M7 12h10M10 18h4" />);
export const SortIcon = createIcon(
  "Sort",
  <>
    <path d="M8 4.5v15M4.5 8 8 4.5 11.5 8" />
    <path d="M16 19.5v-15M12.5 16l3.5 3.5 3.5-3.5" />
  </>,
);
export const ArrowUpRightIcon = createIcon("ArrowUpRight", <path d="M7 17 17 7M8.5 7H17v8.5" />);
export const LogOutIcon = createIcon(
  "LogOut",
  <>
    <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" />
    <path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" />
  </>,
);
export const DownloadIcon = createIcon(
  "Download",
  <>
    <path d="M12 3.5v12M7.5 11l4.5 4.5 4.5-4.5" />
    <path d="M4.5 17v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V17" />
  </>,
);
export const UploadIcon = createIcon(
  "Upload",
  <>
    <path d="M12 15.5v-12M7.5 8 12 3.5 16.5 8" />
    <path d="M4.5 17v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V17" />
  </>,
);
export const LinkIcon = createIcon(
  "Link",
  <>
    <path d="M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.2-1.2" />
  </>,
);
/** Small solid dot: a neutral status marker (used instead of decorative sparkles). */
export const DotIcon = createIcon("Dot", <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />);
export const ClockIcon = createIcon(
  "Clock",
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
);
export const InboxIcon = createIcon(
  "Inbox",
  <>
    <path d="M4 13.5 6.5 5h11l2.5 8.5V19H4v-5.5Z" />
    <path d="M4 13.5h4.5l1 2h5l1-2H20" />
  </>,
);
export const BranchIcon = createIcon(
  "Branch",
  <>
    <circle cx="6.5" cy="6" r="2" />
    <circle cx="6.5" cy="18" r="2" />
    <circle cx="17.5" cy="9" r="2" />
    <path d="M6.5 8v8M17.5 11c0 3-4 3.5-9.5 5.5" />
  </>,
);
const CLOUD = "M7 18h10.5a3.5 3.5 0 0 0 1.2-6.8A6 6 0 0 0 8.3 8.4 4.8 4.8 0 0 0 7 18Z";
export const CloudCheckIcon = createIcon(
  "CloudCheck",
  <>
    <path d={CLOUD} />
    <path d="m9.5 13.5 2 2 3.5-3.5" />
  </>,
);
export const CloudOffIcon = createIcon(
  "CloudOff",
  <>
    <path d={CLOUD} />
    <path d="m3.5 3.5 17 17" />
  </>,
);
