import { A } from "@/components/A";
import styles from "./admin.module.css";

type Count = { label: string; n: number };
type StatusCount = { label: string; status: string; n: number };
export type Summary = {
  year: number;
  by_status: Count[];
  archived: number;
  by_type: StatusCount[];
  by_branch: StatusCount[];
  by_era: StatusCount[];
  by_paid_through: StatusCount[];
  expiring: number;
  no_email: number;
  undeliverable: number;
  shared_email: number;
  accounts: number;
  last_import: { id: number; run_at: string; file_name: string | null; added: number; updated: number; archived: number } | null;
};

const eras: Record<string, string> = {
  GW_TERRORISM: "Gulf War / Terrorism",
  VIETNAM: "Vietnam",
  PERSIAN_GULF: "Persian Gulf",
  WWII: "World War II",
  PANAMA: "Panama",
  KOREA: "Korea",
  LEBANON_GRENADA: "Lebanon / Grenada",
  OTHER: "Other",
  MISSING: "Not recorded",
};
const pretty = (l: string, map?: Record<string, string>) => map?.[l] ?? l;

const STATUSES = ["Active", "Expired", "Deceased"];
const statusClass: Record<string, string> = { Active: styles.segActive, Expired: styles.segExpired, Deceased: styles.segDeceased };
const NOT_RECORDED = "Not recorded";
const unrecorded = (l: string) => ["", "unknown", "missing", "not recorded"].includes(l.trim().toLowerCase());

// Most recent first; the order the owner asked for.
const ERA_ORDER = ["GW_TERRORISM", "PERSIAN_GULF", "PANAMA", "LEBANON_GRENADA", "VIETNAM", "KOREA", "WWII"];
const TYPE_ORDER = ["1 Year Membership", "PUFL renewal", "PUFL Purchase", "Post Transfer"];

type Row = { label: string; total: number; by: Record<string, number> };

// Groups every "unknown" spelling together, then sorts: listed order first (or biggest first),
// then Other, then Not recorded last.
function group(rows: StatusCount[], order?: string[], byNumber?: boolean): Row[] {
  const map = new Map<string, Row>();
  for (const r of rows) {
    const label = unrecorded(r.label) ? NOT_RECORDED : r.label;
    const row = map.get(label) ?? { label, total: 0, by: {} };
    row.total += r.n;
    row.by[r.status] = (row.by[r.status] ?? 0) + r.n;
    map.set(label, row);
  }
  const rank = (l: string) => {
    if (l === NOT_RECORDED) return 3;
    if (l.toLowerCase() === "other") return 2;
    return 1;
  };
  const pos = (l: string) => order?.findIndex((o) => o.toLowerCase() === l.toLowerCase()) ?? -1;
  return [...map.values()].sort((a, b) => {
    if (rank(a.label) !== rank(b.label)) return rank(a.label) - rank(b.label);
    const pa = pos(a.label);
    const pb = pos(b.label);
    if (pa !== pb) return (pa < 0 ? 1e6 : pa) - (pb < 0 ? 1e6 : pb);
    if (byNumber) return Number(a.label) - Number(b.label);
    return b.total - a.total || a.label.localeCompare(b.label);
  });
}

function Bars({ title, rows, order, map, byNumber }: { title: string; rows: StatusCount[]; order?: string[]; map?: Record<string, string>; byNumber?: boolean }) {
  const data = group(rows, order, byNumber);
  const max = Math.max(1, ...data.map((r) => r.total));
  return (
    <section className={styles.panel} aria-label={title}>
      <h2>{title}</h2>
      <ul className={styles.bars}>
        {data.map((r) => {
          const parts = [...STATUSES, ...Object.keys(r.by).filter((s) => !STATUSES.includes(s))].filter((s) => r.by[s]);
          return (
            <li key={r.label}>
              <span className={styles.barLabel}>{pretty(r.label, map)}</span>
              <span className={styles.barTrack} role="img" aria-label={parts.map((s) => `${r.by[s]} ${s}`).join(", ")}>
                <span className={styles.barStack} style={{ width: `${(r.total / max) * 100}%` }}>
                  {parts.map((s) => (
                    <span key={s} className={`${styles.seg} ${statusClass[s] ?? styles.segOther}`} style={{ flexGrow: r.by[s] }} />
                  ))}
                </span>
              </span>
              <span className={styles.barValue}>{r.total}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Legend() {
  return (
    <ul className={styles.legend} aria-label="Colour key">
      {STATUSES.map((s) => (
        <li key={s}>
          <span className={`${styles.swatch} ${statusClass[s]}`} aria-hidden="true" />
          {s}
        </li>
      ))}
    </ul>
  );
}

function Stat({ value, label, tone }: { value: number | string; label: string; tone?: "warn" }) {
  return (
    <div className={`${styles.stat} ${tone === "warn" ? styles.statWarn : ""}`}>
      <div className={styles.statValue}>{value}</div>
      <div>{label}</div>
    </div>
  );
}

export function Dashboard({ s, canImport }: { s: Summary; canImport: boolean }) {
  const count = (label: string) => s.by_status.find((x) => x.label === label)?.n ?? 0;
  const active = count("Active");
  return (
    <>
      <p className={styles.eyebrow}>Membership</p>
      <h1>Membership dashboard</h1>
      <p className={styles.lede}>
        {s.last_import ? (
          <>
            From the roster imported {new Date(s.last_import.run_at).toLocaleDateString("en-US", { dateStyle: "long" })}
            {s.last_import.file_name ? ` (${s.last_import.file_name})` : ""}: {s.last_import.added} added,{" "}
            {s.last_import.updated} updated, {s.last_import.archived} archived.
          </>
        ) : (
          "No roster has been imported yet."
        )}{" "}
        {canImport ? <A href="/admin/roster">Import a newer roster</A> : null}
      </p>

      <div className={styles.stats}>
        <Stat value={active} label="Active members" />
        {s.by_status
          .filter((x) => x.label !== "Active")
          .map((x) => (
            <Stat key={x.label} value={x.n} label={x.label} />
          ))}
        <Stat value={s.archived} label="Archived" />
        <Stat value={s.accounts} label="With portal accounts" />
      </div>

      <div className={styles.stats}>
        <Stat value={s.expiring} label={`Active, paid through ${s.year} or earlier`} tone={s.expiring ? "warn" : undefined} />
        <Stat value={s.no_email} label="Active, no email (cannot sign in)" tone={s.no_email ? "warn" : undefined} />
        <Stat value={s.undeliverable} label="Active, mail undeliverable" tone={s.undeliverable ? "warn" : undefined} />
        <Stat value={s.shared_email} label="Active, sharing an email" />
      </div>

      <Legend />
      <div className={styles.grid2}>
        <Bars title="Members by branch" rows={s.by_branch} />
        <Bars title="Members by service era" rows={s.by_era} order={ERA_ORDER} map={eras} />
        <Bars title="Members by membership type" rows={s.by_type} order={TYPE_ORDER} />
        <Bars title="Members by dues paid through" rows={s.by_paid_through} byNumber />
      </div>
    </>
  );
}
