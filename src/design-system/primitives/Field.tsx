"use client";

import {
  createContext,
  use,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  type ComponentProps,
} from "react";
import { cx } from "../utils/cx";
import { AlertIcon } from "../icons";

type Part = "hint" | "error";

interface FieldContextValue {
  controlId: string;
  labelId: string;
  hintId: string;
  errorId: string;
  hasHint: boolean;
  hasError: boolean;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  register: (part: Part) => () => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Read the surrounding Field (null when a control is used standalone). */
export function useFieldContext(): FieldContextValue | null {
  return use(FieldContext);
}

export interface FieldProps extends ComponentProps<"div"> {
  /** Marks the control invalid even without a Field.Error (e.g. server-side error shown elsewhere). */
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Override the generated control id. */
  id?: string;
}

/**
 * Field — wires a label, hint and error to one control via context:
 * `htmlFor`/`id`, `aria-describedby` (hint + error), `aria-invalid`, `required`, `disabled`.
 */
export function FieldRoot({ invalid = false, required = false, disabled = false, id, className, children, ...rest }: FieldProps) {
  const auto = useId();
  const controlId = id ?? `${auto}-control`;
  const [parts, setParts] = useState({ hint: 0, error: 0 });

  const register = useCallback((part: Part) => {
    setParts((p) => ({ ...p, [part]: p[part] + 1 }));
    return () => setParts((p) => ({ ...p, [part]: p[part] - 1 }));
  }, []);

  const value = useMemo<FieldContextValue>(
    () => ({
      controlId,
      labelId: `${auto}-label`,
      hintId: `${auto}-hint`,
      errorId: `${auto}-error`,
      hasHint: parts.hint > 0,
      hasError: parts.error > 0,
      invalid: invalid || parts.error > 0,
      required,
      disabled,
      register,
    }),
    [auto, controlId, parts.hint, parts.error, invalid, required, disabled, register],
  );

  return (
    <FieldContext value={value}>
      <div className={cx("flex flex-col gap-1.5", className)} {...rest}>
        {children}
      </div>
    </FieldContext>
  );
}

export function FieldLabel({ className, children, ...rest }: ComponentProps<"label">) {
  const ctx = useFieldContext();
  return (
    <label
      id={ctx?.labelId}
      htmlFor={ctx?.controlId}
      className={cx("text-sm font-medium text-text", ctx?.disabled && "opacity-60", className)}
      {...rest}
    >
      {children}
      {ctx?.required ? (
        <span className="ml-1 text-muted" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

function useRegister(part: Part) {
  const ctx = useFieldContext();
  const register = ctx?.register;
  useLayoutEffect(() => (register ? register(part) : undefined), [register, part]);
  return ctx;
}

export function FieldHint({ className, ...rest }: ComponentProps<"p">) {
  const ctx = useRegister("hint");
  return <p id={ctx?.hintId} className={cx("text-sm text-muted text-pretty", className)} {...rest} />;
}

/** Inline error next to the control; announced politely when it appears. */
export function FieldError({ className, children, ...rest }: ComponentProps<"p">) {
  const ctx = useRegister("error");
  return (
    <p
      id={ctx?.errorId}
      aria-live="polite"
      className={cx("flex items-start gap-1.5 text-sm text-danger", className)}
      {...rest}
    >
      <AlertIcon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export interface FieldControlProps {
  id?: string;
  required?: boolean;
  disabled?: boolean;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
}

/** Merge Field context into a control's props (explicit props win). */
export function useFieldControl<P extends FieldControlProps>(props: P): P {
  const ctx = useFieldContext();
  if (!ctx) return props;
  const describedBy = [
    props["aria-describedby"],
    ctx.hasHint ? ctx.hintId : null,
    ctx.hasError ? ctx.errorId : null,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    ...props,
    id: props.id ?? ctx.controlId,
    required: props.required ?? (ctx.required || undefined),
    disabled: props.disabled ?? (ctx.disabled || undefined),
    "aria-describedby": describedBy || undefined,
    "aria-invalid": props["aria-invalid"] ?? (ctx.invalid || undefined),
  };
}

/** Shared visual style for text-like controls. */
export const controlClasses =
  "block w-full min-h-touch rounded-md border border-border-strong bg-raised px-3 text-base text-text " +
  "placeholder:text-subtle transition-[border-color,background-color] duration-[var(--pv-dur-fast)] ease-pv " +
  "hover:border-text/40 disabled:cursor-not-allowed disabled:opacity-60 " +
  "aria-invalid:border-danger";

type FieldCompound = typeof FieldRoot & {
  Label: typeof FieldLabel;
  Hint: typeof FieldHint;
  Error: typeof FieldError;
};

/**
 * Compound Field. In Client Components use `Field.Label` etc.; from Server Components import the
 * named parts (`FieldLabel`, `FieldHint`, `FieldError`) because client modules cannot be dotted into.
 */
export const Field: FieldCompound = Object.assign(FieldRoot, {
  Label: FieldLabel,
  Hint: FieldHint,
  Error: FieldError,
});

