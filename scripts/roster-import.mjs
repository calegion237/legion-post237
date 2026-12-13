// Loads a roster CSV straight into the database (owner tool; the portal screen does the same thing for the Adjutant).
// Usage: node --env-file=.env scripts/roster-import.mjs <file.csv> [--apply]
// Without --apply it only prints counts. Never prints names, emails or other personal data.
import fs from "node:fs";
import path from "node:path";
import { connect } from "./db.mjs";
import { parseRoster } from "../src/lib/roster/parse.ts";

const [file, flag] = process.argv.slice(2);
if (!file) throw new Error("usage: roster-import.mjs <file.csv> [--apply]");
const { rows, problems } = parseRoster(fs.readFileSync(file, "utf8"));
if (problems.length) {
  for (const p of problems) console.log(`line ${p.line}: ${p.message}`);
  process.exit(1);
}
const db = await connect();
try {
  await db.query("begin");
  const diff = await db.query("select kind, count(*)::int n from private.roster_diff($1::jsonb) group by 1 order by 1", [JSON.stringify(rows)]);
  console.log("file rows:", rows.length, "|", diff.rows.map((r) => `${r.kind}: ${r.n}`).join(", "));
  if (flag === "--apply") {
    const r = await db.query("select private.apply_roster($1::jsonb, $2, null, true) r", [JSON.stringify(rows), path.basename(file).slice(0, 200)]);
    console.log("applied:", JSON.stringify(r.rows[0].r));
    await db.query("commit");
  } else {
    await db.query("rollback");
    console.log("dry run only (add --apply to save)");
  }
} catch (e) {
  await db.query("rollback");
  throw e;
} finally {
  await db.end();
}
