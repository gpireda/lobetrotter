import { truncateTestDatabase } from '@lobetrotter/test/e2e/reset-db';

beforeEach(async () => {
  await truncateTestDatabase();
});
