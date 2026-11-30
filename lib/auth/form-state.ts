export type AuthFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  code?: "revocation_failed";
  fieldErrors?: Record<string, string>;
  values?: { email?: string };
  userId?: string;
};

export const initialAuthFormState: AuthFormState = { status: "idle" };

export type SessionEndState = { status: "success"; userId: string } | { status: "error"; message: string; signedOut?: boolean };
