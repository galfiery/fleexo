import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../prisma/migrations');
const migrations = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe('Prisma migrations', () => {
  // Prisma's default differs from the existing tables': foreign keys to them
  // fail, and comparisons raise "Illegal mix of collations".
  it.each(migrations)(
    '%s uses the collation of the existing tables',
    (name) => {
      const sql = readFileSync(join(root, name, 'migration.sql'), 'utf8');
      const collations = [...sql.matchAll(/COLLATE[ =]+(\w+)/gi)].map(
        (match) => match[1],
      );

      expect(
        collations.filter((collation) => collation !== 'utf8mb4_0900_ai_ci'),
      ).toEqual([]);
    },
  );
});
