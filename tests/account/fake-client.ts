type Result = { data?: unknown; error: { code?: string; message?: string } | null };

export type Call = { kind: "rpc"; name: string; args: unknown } | { kind: "from"; table: string; ops: [string, ...unknown[]][] };

export function fakeClient(options: { rpc?: Record<string, Result>; from?: (table: string, ops: [string, ...unknown[]][]) => Result } = {}) {
  const calls: Call[] = [];
  const client = {
    async rpc(name: string, args: unknown) {
      calls.push({ kind: "rpc", name, args });
      return options.rpc?.[name] ?? { data: null, error: null };
    },
    from(table: string) {
      const ops: [string, ...unknown[]][] = [];
      calls.push({ kind: "from", table, ops });
      const builder: Record<string, unknown> = {};
      for (const method of ["upsert", "update", "delete", "select", "order", "limit", "eq", "neq", "is", "not", "or"]) {
        builder[method] = (...args: unknown[]) => {
          ops.push([method, ...args]);
          return builder;
        };
      }
      builder.then = (resolve: (value: Result) => void, reject: (error: unknown) => void) => {
        try {
          resolve(options.from?.(table, ops) ?? { data: [], error: null });
        } catch (error) {
          reject(error);
        }
      };
      return builder;
    },
  };
  return { client, calls };
}
