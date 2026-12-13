// Puts ONE real roster member into the database so the member sign-in flow can be tried before the roster import
// exists (card #26). Usage: node --env-file=.env scripts/dev-test-member.mjs add <memberId> | drop-account <memberId> | remove <memberId>
// Reads only that member's id, name, email and status from .local_notes/RosterData..csv. Prints no personal data.
import fs from "node:fs";
import { connect } from "./db.mjs";

const [cmd, id] = process.argv.slice(2);
if (!["add", "remove", "drop-account"].includes(cmd) || !id) throw new Error("usage: add|remove <memberId>");

function parseCsv(text) {
  const rows = [];
  let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); f = ""; if (row.length > 1) rows.push(row); row = []; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const db = await connect();
try {
  if (cmd === "add") {
    const rows = parseCsv(fs.readFileSync(".local_notes/RosterData..csv", "utf8").replace(/^﻿/, ""));
    const r = rows.find((x) => x[0].trim() === id);
    if (!r) throw new Error("member id not in the roster file");
    const email = r[6].trim().toLowerCase() || null;
    await db.query(
      "insert into public.members (member_id, name, email, status) values ($1, $2, $3, $4) on conflict (member_id) do update set name = excluded.name, email = excluded.email, status = excluded.status, updated_at = now()",
      [id, r[1].trim(), email, r[12].trim()],
    );
    console.log("added; email on file:", !!email, "status:", r[12].trim());
  } else if (cmd === "drop-account") {
    await db.query("delete from auth.users where email = $1", [`${id.replace(/^0+(?=[0-9])/, "")}@portal.calegion237.org`]);
    console.log("account removed; roster row kept");
  } else {
    await db.query("delete from auth.users where email = $1", [`${id.replace(/^0+(?=[0-9])/, "")}@portal.calegion237.org`]);
    await db.query("delete from public.members where member_id = $1", [id]);
    console.log("removed");
  }
} finally {
  await db.end();
}
