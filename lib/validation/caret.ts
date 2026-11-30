export type FormattedEdit = { value: string; caret: number };

const isSignificantDefault = (char: string) => /[a-z0-9]/i.test(char);

function countSignificant(value: string, end: number, isSignificant: (char: string) => boolean) {
  let count = 0;
  for (let index = 0; index < end && index < value.length; index++) if (isSignificant(value[index])) count++;
  return count;
}

function caretAfter(value: string, significant: number, isSignificant: (char: string) => boolean) {
  if (significant <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < value.length; index++) {
    if (isSignificant(value[index]) && ++seen === significant) return index + 1;
  }
  return value.length;
}

export function reformatWithCaret(
  previous: string,
  raw: string,
  caret: number,
  format: (value: string) => string,
  isSignificant: (char: string) => boolean = isSignificantDefault,
  direction: "backward" | "forward" = "backward"
): FormattedEdit {
  let source = raw;
  let position = caret;
  const strip = (text: string) => [...text].filter(isSignificant).join("");
  if (raw.length < previous.length && strip(raw) === strip(previous)) {
    const before = countSignificant(raw, position, isSignificant);
    if (direction === "backward" && before > 0) {
      const target = caretAfter(raw, before, isSignificant);
      source = raw.slice(0, target - 1) + raw.slice(target);
      position = target - 1;
    } else if (direction === "forward") {
      const next = [...raw].findIndex((char, index) => index >= position && isSignificant(char));
      if (next >= 0) source = raw.slice(0, next) + raw.slice(next + 1);
    }
  }
  const value = format(source);
  if (position >= source.length) return { value, caret: value.length };
  const significantBefore = countSignificant(source, position, isSignificant);
  return { value, caret: Math.min(caretAfter(value, significantBefore, isSignificant), value.length) };
}
