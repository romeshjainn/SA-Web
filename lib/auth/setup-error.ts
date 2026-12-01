export class VaultSetupError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "VaultSetupError";
  }
}

export function databaseError(message: string, status: number, cause: unknown): Error {
  const outage = status === 0 || status === 408 || status === 429 || status >= 500;
  return outage ? new Error(message, { cause }) : new VaultSetupError(message, { cause });
}
