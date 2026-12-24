import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import path from 'path';
import { Client } from 'pg';
// Jest globalSetup loads this file outside moduleNameMapper.
// eslint-disable-next-line no-restricted-imports
import {
  adminUrl,
  testDatabase,
  testDatabaseUrl,
  truncateTestDatabase,
} from './reset-db';

export default async function setup() {
  const databaseUrl = testDatabaseUrl();
  process.env.DATABASE_URL = databaseUrl;
  process.env.NODE_ENV = 'test';

  const admin = new Client({ connectionString: adminUrl(databaseUrl) });
  await admin.connect();

  try {
    const existing = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [testDatabase],
    );

    if (existing.rowCount === 0) {
      await admin.query(`CREATE DATABASE ${testDatabase}`);
    }
  } finally {
    await admin.end();
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const db = drizzle({ client });
    await migrate(db, {
      migrationsFolder: path.resolve(
        __dirname,
        '../../src/media/infrastructure/db/migrations/',
      ),
    });
  } finally {
    await client.end();
  }

  await truncateTestDatabase();
}
