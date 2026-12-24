import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.url(),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  SUPABASE_MEDIA_BUCKET: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('\n');
}

export function parseEnv(rawEnv: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    throw new Error(
      `Invalid environment variables:\n${formatIssues(parsed.error)}`,
    );
  }

  return parsed.data;
}

export function parseMigrationEnv(rawEnv: Record<string, unknown>) {
  const migrationSchema = envSchema.pick({ DATABASE_URL: true });

  const parsed = migrationSchema.safeParse(rawEnv);

  if (!parsed.success) {
    throw new Error(
      `Invalid Drizzle migration environment:\n${formatIssues(parsed.error)}`,
    );
  }

  return parsed.data;
}
