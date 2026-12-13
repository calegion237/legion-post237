import { describe, expect, it } from "vitest";
import { EXPECTED_HEADER, parseCsv, parseRoster } from "./parse";

const head = EXPECTED_HEADER.join(",");
const line = (o: Partial<Record<number, string>> = {}) => {
  const cells = ["000111", "Doe, Jane", "American Legion CA Post 0237", "1 Year Membership", "1 Main St, Pleasanton", "", "Jane@Example.org ", "(925) 555-0100", "USN", "VIETNAM", "3", "2027", "Active "];
  for (const [i, v] of Object.entries(o)) cells[Number(i)] = v!;
  return cells.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",");
};

describe("parseCsv", () => {
  it("handles quotes, commas, doubled quotes, CRLF and a BOM", () => {
    expect(parseCsv('﻿a,"b,c","d ""e"""\r\n1,2,3\r\n')).toEqual([
      ["a", "b,c", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("parseRoster", () => {
  it("cleans a normal row", () => {
    const { rows, problems } = parseRoster(`${head}\n${line()}\n`);
    expect(problems).toEqual([]);
    expect(rows[0]).toMatchObject({ member_id: "000111", name: "Doe, Jane", email: "jane@example.org", status: "Active", paid_through_year: 2027, continuous_years: 3, undeliverable: false });
  });
  it("reads Undeliverable Y and blank emails", () => {
    const { rows } = parseRoster(`${head}\n${line({ 5: "Y", 6: "" })}\n`);
    expect(rows[0].undeliverable).toBe(true);
    expect(rows[0].email).toBeNull();
  });
  it("rejects other columns", () => {
    expect(parseRoster("a,b,c\n1,2,3").problems[0].message).toMatch(/columns/);
  });
  it("reports duplicate ids, bad emails and bad numbers, with line numbers", () => {
    const { problems } = parseRoster(`${head}\n${line()}\n${line()}\n${line({ 0: "2", 6: "nope" })}\n${line({ 0: "3", 11: "20x7" })}\n`);
    expect(problems.map((p) => p.line)).toEqual([3, 4, 5]);
  });
  it("treats IDs that differ only by leading zeros as duplicates", () => {
    const { problems } = parseRoster(`${head}
${line({ 0: "000123" })}
${line({ 0: "123" })}
`);
    expect(problems).toHaveLength(1);
  });
  it("rejects an empty file and a header-only file", () => {
    expect(parseRoster("").problems).toHaveLength(1);
    expect(parseRoster(`${head}\n`).problems).toHaveLength(1);
  });
});
