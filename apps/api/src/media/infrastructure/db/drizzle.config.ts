import path from 'node:path';
import { defineConfig } from 'drizzle-kit';
import { parseMigrationEnv } from '@lobetrotter/config/env.schema';

const env = parseMigrationEnv(process.env);

export default defineConfig({
  dialect: 'postgresql',
  schema: path.resolve(__dirname, 'schema.ts'),
  out: path.resolve(__dirname, 'migrations'),
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  verbose: process.env.NODE_ENV !== 'production',
});
