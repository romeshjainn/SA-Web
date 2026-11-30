import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(32),
  SHARE_IP_SALT: z.string().min(32),
});

export type ServerEnv = {
  serviceRoleKey: string;
  cronSecret: string;
  shareIpSalt: string;
};

export function getServerEnv(): ServerEnv {
  const result = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    SHARE_IP_SALT: process.env.SHARE_IP_SALT,
  });
  if (!result.success) {
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))].join(", ");
    throw new Error(`Invalid server environment configuration: ${keys}`);
  }
  return {
    serviceRoleKey: result.data.SUPABASE_SERVICE_ROLE_KEY,
    cronSecret: result.data.CRON_SECRET,
    shareIpSalt: result.data.SHARE_IP_SALT,
  };
}
