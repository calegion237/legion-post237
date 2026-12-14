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
  by_type: [
    { label: "Post Transfer", status: "Active", n: 6 },
    { label: "1 Year Membership", status: "Active", n: 150 },
    { label: "PUFL renewal", status: "Active", n: 30 },
  ],
  by_branch: [
    { label: "USA", status: "Active", n: 80 },
    { label: "Unknown", status: "Active", n: 1 },
    { label: "", status: "Expired", n: 1 },
  ],
  by_era: [
    { label: "VIETNAM", status: "Active", n: 87 },
    { label: "GW_TERRORISM", status: "Active", n: 26 },
    { label: "OTHER", status: "Active", n: 16 },
    { label: "MISSING", status: "Active", n: 1 },
  ],
  by_paid_through: [{ label: "2027", status: "Active", n: 111 }],
  expiring: 12,
  no_email: 0,
  undeliverable: 3,
  shared_email: 2,
  accounts: 2,
  goal: { goal: 200, set_at: "2026-08-01T00:00:00Z" },
  last_import: { id: 1, run_at: "2026-12-13T20:00:00Z", file_name: "roster.csv", added: 203, updated: 1, archived: 0 },
};

afterEach(cleanup);

describe("Dashboard", () => {
  it("shows the headline counts and readable era names", () => {
    render(<Dashboard s={summary} canImport />);
    expect(screen.getByRole("heading", { name: "Membership dashboard" })).toBeTruthy();
    expect(screen.getByText("Active members")).toBeTruthy();
    expect(screen.getByText("89%")).toBeTruthy(); // 177 of 200
    expect(screen.getByText("of the 200-member goal")).toBeTruthy();
    expect(screen.getByText("Gulf War / Terrorism")).toBeTruthy();
    expect(screen.queryByText("Doe, Jane", { exact: false })).toBeNull();
    expect(screen.getByRole("link", { name: "Import a newer roster" })).toBeTruthy();
  });
  it("orders and groups the charts", () => {
    render(<Dashboard s={summary} canImport />);
    const labels = (title: string) =>
      Array.from(screen.getByLabelText(title).querySelectorAll("li")).map((li) => li.firstElementChild?.textContent);
    expect(labels("Members by service era")).toEqual(["Gulf War / Terrorism", "Vietnam", "Other", "Not recorded"]);
    expect(labels("Members by membership type")).toEqual(["1 Year Membership", "PUFL renewal", "Post Transfer"]);
    expect(labels("Members by branch")).toEqual(["USA", "Not recorded"]);
  });
  it("shows no goal card until a goal is set", () => {
    render(<Dashboard s={{ ...summary, goal: null }} canImport />);
    expect(screen.queryByText(/member goal/)).toBeNull();
  });
  it("hides the import link without the permission and handles no import yet", () => {
    render(<Dashboard s={{ ...summary, last_import: null }} canImport={false} />);
    expect(screen.queryByRole("link", { name: "Import a newer roster" })).toBeNull();
    expect(screen.getByText(/No roster has been imported yet/)).toBeTruthy();
  });
});
