/** A class-name fragment: falsy values are dropped so conditions can be inlined. */
export type ClassValue = string | false | null | undefined | 0;

/** Joins class names, skipping falsy entries. Tiny local replacement for `clsx`. */
export function cx(...values: ClassValue[]): string {
  let out = "";
  for (const value of values) {
    if (!value) continue;
    out = out ? `${out} ${value}` : value;
  }
  return out;
}
