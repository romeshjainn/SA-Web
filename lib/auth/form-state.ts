export type AuthFormState = {
  status: "idle" | "error" | "setup";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialAuthFormState: AuthFormState = { status: "idle" };
