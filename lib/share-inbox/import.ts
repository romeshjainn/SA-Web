import { domainOf, linkify, looksLikeUrl, normalizeUrl, NOTE_LIMITS } from "@/lib/notes";
import type { NoteItem } from "@/lib/types";

export type SharedLink = { title?: string; text?: string; url?: string };

const SHARE_HASH = "#share&";

function clip(value: string, max: number) {
  const chars = [...value];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : value;
}

export function noteFromShare({ title = "", text = "", url = "" }: SharedLink, { id, at }: { id: string; at: string }): NoteItem | null {
  const base = { id, tags: [], pinned: false, createdAt: at, updatedAt: at };
  const found = [text, title].flatMap((value) => linkify(value)).find((segment) => segment.kind === "link");
  const link = normalizeUrl(url) ?? found?.href;
  const rest = (found && found.href === link ? text.replace(found.value, "") : text).replace(/[^\S\n]+/g, " ").trim();
  const firstLine = rest.split("\n")[0].trim();
  const heading = title.trim().replace(/\s+/g, " ");
  const named = heading && !looksLikeUrl(heading) ? heading : "";

  if (!link) {
    const body = [text, url]
      .map((value) => value.trim())
      .filter(Boolean)
      .join("\n");
    if (!body && !heading) return null;
    return {
      ...base,
      type: "note",
      title: clip(heading || body.split("\n")[0].trim(), NOTE_LIMITS.title),
      ...(body ? { content: clip(body, NOTE_LIMITS.content) } : {}),
    };
  }

  const label = clip(named || firstLine || domainOf(link), NOTE_LIMITS.title);
  return {
    ...base,
    type: "link",
    title: label,
    url: link,
    ...(rest && rest !== label ? { content: clip(rest, NOTE_LIMITS.content) } : {}),
  };
}

export function isAlreadySaved(note: NoteItem, notes: NoteItem[]) {
  return notes.some((entry) => entry.id === note.id || (note.url !== undefined && entry.type === "link" && entry.url === note.url));
}

export function readShareHash(hash: string): SharedLink | null {
  if (!hash.startsWith(SHARE_HASH)) return null;
  return Object.fromEntries(new URLSearchParams(hash.slice(SHARE_HASH.length)));
}

export function readLaunchShare(): SharedLink | null {
  const [navigation] = performance.getEntriesByType("navigation");
  for (const href of [window.location.href, navigation?.name]) {
    const shared = href?.includes("#") ? readShareHash(href.slice(href.indexOf("#"))) : null;
    if (shared) return shared;
  }
  return null;
}
