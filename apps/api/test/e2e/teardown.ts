// Jest globalTeardown loads this file outside moduleNameMapper.
// eslint-disable-next-line no-restricted-imports
import { truncateTestDatabase } from './reset-db';

export default async function teardown() {
  await truncateTestDatabase();
}
