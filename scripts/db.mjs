// Opens a Postgres connection to the Supabase project using SUPABASE_PROJECT_ID and SUPABASE_ADMIN_PASSWORD.
// The direct host is IPv6-only, so this uses the pooler; SUPABASE_DB_HOST overrides the pooler host.
import pg from "pg";

export async function connect() {
  const id = process.env.SUPABASE_PROJECT_ID;
  const password = process.env.SUPABASE_ADMIN_PASSWORD;
  if (!id || !password) throw new Error("SUPABASE_PROJECT_ID and SUPABASE_ADMIN_PASSWORD must be set in .env");
  const host = process.env.SUPABASE_DB_HOST ?? "aws-1-us-west-2.pooler.supabase.com";
  const db = new pg.Client({ host, port: 5432, user: `postgres.${id}`, password, database: "postgres", ssl: { rejectUnauthorized: false } });
  await db.connect();
  return db;
}
