import { Client } from 'pg';

export const testDatabase = 'lobetrotter_test';

const defaultUrl =
  'postgresql://postgres:password@localhost:5432/lobetrotter_test';

function databaseNameFromUrl(databaseUrl: string) {
  const url = new URL(databaseUrl);
  return decodeURIComponent(url.pathname.replace(/^\//, ''));
}

export function testDatabaseUrl(
  databaseUrl = process.env.DATABASE_URL ?? defaultUrl,
) {
  const databaseName = databaseNameFromUrl(databaseUrl);

  if (databaseName !== testDatabase) {
    throw new Error(
      `E2e DATABASE_URL must use database ${testDatabase}, got "${databaseName}"`,
    );
  }

  return databaseUrl;
}

export function adminUrl(databaseUrl = testDatabaseUrl()) {
  const url = new URL(databaseUrl);
  url.pathname = '/postgres';
  return url.toString();
}

export async function truncateTestDatabase() {
  const databaseUrl = testDatabaseUrl();
  process.env.DATABASE_URL = databaseUrl;

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const tables = await client.query<{ tablename: string }>(
      `SELECT tablename
       FROM pg_tables
       WHERE schemaname = 'public'`,
    );

    if (tables.rowCount === 0) {
      return;
    }

    const names = tables.rows
      .map((row) => `"${row.tablename.replaceAll('"', '""')}"`)
      .join(', ');

    await client.query(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
  } finally {
    await client.end();
  }
}
