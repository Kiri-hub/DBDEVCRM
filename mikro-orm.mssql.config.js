import { config as loadEnv } from 'dotenv';
import { defineConfig } from '@mikro-orm/mssql';
import { Migrator } from '@mikro-orm/migrations';
import { entities } from './entities.ts';

loadEnv({ path: '.env.local', quiet: true });

export default defineConfig({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 1433),
  dbName: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  schema: 'dbo',
  driverOptions: { options: { encrypt: true, trustServerCertificate: true } },
  entities,
  extensions: [Migrator],
  discovery: { warnWhenNoEntities: false },
  schemaGenerator: { ignoreRoutines: true },
  migrations: {
    path: './migrations',
    pathTs: './migrations',
  },
});
