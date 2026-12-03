import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma only manages the schema (migrations); the app talks to it via TypeORM.
// Same env file as the app (see app.module.ts): real variables win over the file.
const envFile = `.env.${process.env.NODE_ENV || 'local'}`;
if (existsSync(envFile)) process.loadEnvFile(envFile);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (looked in the environment and ${envFile})`);
  return value;
}

const host = required('DB_HOST');

// These can drop data or reset the database: never against a remote one.
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host);
const command = process.argv.slice(2).filter((arg) => !arg.startsWith('-')).slice(0, 2).join(' ');
if (!isLocal && !['migrate deploy', 'migrate status', 'migrate resolve'].includes(command)) {
  throw new Error(`"prisma ${command}" is only allowed on a local database, not ${host}`);
}

const url = new URL('mysql://localhost');
url.hostname = host === '::1' ? '[::1]' : host;
url.port = process.env.DB_PORT || '3306';
url.username = encodeURIComponent(required('DB_USERNAME'));
url.password = encodeURIComponent(process.env.DB_PASSWORD ?? '');
url.pathname = required('DB_DATABASE');
// Like the app's `ssl: { rejectUnauthorized: false }`.
if (process.env.DB_SSL === 'true') url.searchParams.set('sslaccept', 'accept_invalid_certs');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: url.toString() },
});
