// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Dashboard, type Summary } from "./Dashboard";

const summary: Summary = {
  year: 2026,
  by_status: [
    { label: "Active", n: 177 },
    { label: "Expired", n: 22 },
  ],
  archived: 0,
  by_type: [{ label: "1 Year Membership", n: 150 }],
  by_branch: [
    { label: "USA", n: 80 },
    { label: "Unknown", n: 2 },
  ],
  by_era: [{ label: "GW_TERRORISM", n: 26 }],
  by_paid_through: [{ label: "2027", n: 111 }],
  expiring: [{ member_id: "1", name: "Doe, Jane", year: 2026 }],
  no_email: [],
  undeliverable: 3,
  shared_email: [{ n: 2, members: [{ member_id: "1", name: "A" }, { member_id: "2", name: "B" }] }],
  accounts: 2,
  last_import: { id: 1, run_at: "2026-12-13T20:00:00Z", file_name: "roster.csv", added: 203, updated: 1, archived: 0 },
};

afterEach(cleanup);

describe("Dashboard", () => {
  it("shows the headline counts and readable era names", () => {
    render(<Dashboard s={summary} canImport />);
    expect(screen.getByRole("heading", { name: "Membership dashboard" })).toBeTruthy();
    expect(screen.getByText("Active members")).toBeTruthy();
    expect(screen.getByText("Gulf War / Terrorism")).toBeTruthy();
    expect(screen.getByText("Doe, Jane", { exact: false })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Import a newer roster" })).toBeTruthy();
  });
  it("hides the import link without the permission and handles no import yet", () => {
    render(<Dashboard s={{ ...summary, last_import: null }} canImport={false} />);
    expect(screen.queryByRole("link", { name: "Import a newer roster" })).toBeNull();
    expect(screen.getByText(/No roster has been imported yet/)).toBeTruthy();
  });
});
