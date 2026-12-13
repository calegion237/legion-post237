// Reads the national roster export (CSV) into clean rows. No imports on purpose: scripts run this file directly.

export type RosterRow = {
  member_id: string;
  name: string;
  post_number: string | null;
  member_type: string | null;
  address: string | null;
  undeliverable: boolean;
  email: string | null;
  phone: string | null;
  branch: string | null;
  conflict_era: string | null;
  continuous_years: number | null;
  paid_through_year: number | null;
  status: string;
};

export type Problem = { line: number; message: string };
export type ParsedRoster = { rows: RosterRow[]; problems: Problem[] };

export const EXPECTED_HEADER = [
  "Member ID",
  "Name",
  "Post/Squadron Number",
  "Type",
  "Address",
  "Undeliverable",
  "Email",
  "PhoneNumber",
  "Branch",
  "Conflict/War Era",
  "Continuous Years",
  "Paid Through Year",
  "Member Status",
];

const MAX_ROWS = 5000;

/** A small CSV reader: quoted fields, doubled quotes, commas and line breaks inside quotes, CRLF or LF. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Numeric Member IDs are the same with or without leading zeros; other IDs ignore case (matches the database). */
const canonId = (id: string) => (/^[0-9]+$/.test(id) ? id.replace(/^0+(?=[0-9])/, "") : id.toLowerCase());
const clean = (v: string | undefined) => (v ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function whole(v: string, what: string, line: number, problems: Problem[]): number | null {
  if (v === "") return null;
  if (!/^\d{1,4}$/.test(v)) {
    problems.push({ line, message: `${what} must be a whole number` });
    return null;
  }
  return Number(v);
}

/** Cleans and checks a roster file. Problems block the import; the file is never partly accepted. */
export function parseRoster(csv: string): ParsedRoster {
  const problems: Problem[] = [];
  const table = parseCsv(csv);
  if (table.length === 0) return { rows: [], problems: [{ line: 1, message: "The file is empty" }] };
  const header = table[0].map(clean);
  if (header.length !== EXPECTED_HEADER.length || EXPECTED_HEADER.some((h, i) => h !== header[i])) {
    return {
      rows: [],
      problems: [{ line: 1, message: "The columns are not the national roster export's columns, in the usual order" }],
    };
  }
  if (table.length - 1 > MAX_ROWS) return { rows: [], problems: [{ line: 1, message: `More than ${MAX_ROWS} rows` }] };

  const rows: RosterRow[] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((cells, index) => {
    const line = index + 2;
    if (cells.length !== EXPECTED_HEADER.length) {
      problems.push({ line, message: `Expected ${EXPECTED_HEADER.length} columns, found ${cells.length}` });
      return;
    }
    const [id, name, post, type, address, undeliverable, email, phone, branch, era, years, paid, status] = cells.map(clean);
    if (!id) return void problems.push({ line, message: "Missing Member ID" });
    if (seen.has(canonId(id))) return void problems.push({ line, message: `Member ID ${id} appears more than once` });
    seen.add(canonId(id));
    if (!name) problems.push({ line, message: `Member ${id} has no name` });
    if (!status) problems.push({ line, message: `Member ${id} has no status` });
    const mail = email.toLowerCase();
    if (mail && !emailPattern.test(mail)) problems.push({ line, message: `Member ${id} has an email address that is not valid` });
    if (!["", "Y", "N"].includes(undeliverable.toUpperCase())) {
      problems.push({ line, message: `Member ${id}: Undeliverable should be Y or blank` });
    }
    rows.push({
      member_id: id,
      name,
      post_number: orNull(post),
      member_type: orNull(type),
      address: orNull(address),
      undeliverable: undeliverable.toUpperCase() === "Y",
      email: orNull(mail),
      phone: orNull(phone),
      branch: orNull(branch),
      conflict_era: orNull(era),
      continuous_years: whole(years, `Member ${id}: Continuous Years`, line, problems),
      paid_through_year: whole(paid, `Member ${id}: Paid Through Year`, line, problems),
      status,
    });
  });
  if (rows.length === 0 && problems.length === 0) problems.push({ line: 2, message: "The file has no members" });
  return { rows, problems };
}
