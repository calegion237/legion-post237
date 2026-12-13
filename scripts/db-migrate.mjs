// Applies supabase/migrations/*.sql in order, recording each in supabase_migrations.schema_migrations
// (the same table the Supabase CLI uses). Usage: node --env-file=.env scripts/db-migrate.mjs
import fs from "node:fs";
import path from "node:path";
import { connect } from "./db.mjs";

const dir = path.join(import.meta.dirname, "..", "supabase", "migrations");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const db = await connect();
try {
  await db.query("create schema if not exists supabase_migrations");
  await db.query(
    "create table if not exists supabase_migrations.schema_migrations (version text primary key, name text, statements text[])",
  );
  const done = new Set((await db.query("select version from supabase_migrations.schema_migrations")).rows.map((r) => r.version));
  for (const f of files) {
    const [version, ...rest] = f.replace(/\.sql$/, "").split("_");
    if (done.has(version)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    await db.query("begin");
    try {
      await db.query(sql);
      await db.query("insert into supabase_migrations.schema_migrations (version, name) values ($1, $2)", [version, rest.join("_")]);
      await db.query("commit");
      console.log("applied", f);
    } catch (e) {
      await db.query("rollback");
      throw new Error(`${f}: ${e.message}`);
    }
  }
  console.log("database is up to date");
} finally {
  await db.end();
}
