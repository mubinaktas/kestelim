import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// DATABASE_URL comes from apps/api/.env (local) or the environment (CI / prod).
// A placeholder lets `prisma generate` / `prisma validate` run without a database.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5432/placeholder',
  },
});
