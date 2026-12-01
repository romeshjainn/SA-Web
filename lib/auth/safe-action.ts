import { unstable_rethrow } from "next/navigation";

export function safeAction<S extends object>(action: (prev: S, formData: FormData) => Promise<S>, onFailure: S) {
  return async (prev: S, formData: FormData): Promise<S> => {
    try {
      return await action(prev, formData);
    } catch (error) {
      unstable_rethrow(error);
      return { ...onFailure };
    }
  };
}

export function isNavigationError(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}
