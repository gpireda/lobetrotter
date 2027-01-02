import { z } from 'zod';

export const envSchema = z.strictObject({
  EXPO_PUBLIC_API_URL: z.url({ protocol: /^https?$/ }),
});

export type Env = z.infer<typeof envSchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => ` - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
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
