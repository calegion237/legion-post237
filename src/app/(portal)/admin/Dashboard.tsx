import { A } from "@/components/A";
import styles from "./admin.module.css";

type Count = { label: string; n: number };
type Person = { member_id: string; name: string; year?: number };
export type Summary = {
  year: number;
  by_status: Count[];
  archived: number;
  by_type: Count[];
  by_branch: Count[];
  by_era: Count[];
  by_paid_through: Count[];
  expiring: Person[];
  no_email: Person[];
  undeliverable: number;
  shared_email: { n: number; members: Person[] }[];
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

function Bars({ title, rows, map }: { title: string; rows: Count[]; map?: Record<string, string> }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className={styles.panel} aria-label={title}>
      <h2>{title}</h2>
      <ul className={styles.bars}>
        {rows.map((r) => (
          <li key={r.label}>
            <span className={styles.barLabel}>{pretty(r.label, map)}</span>
            <span className={styles.barTrack} aria-hidden="true">
              <span className={styles.barFill} style={{ width: `${(r.n / max) * 100}%` }} />
            </span>
            <span className={styles.barValue}>{r.n}</span>
          </li>
        ))}
      </ul>
    </section>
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

function People({ title, people, empty, showYear }: { title: string; people: Person[]; empty: string; showYear?: boolean }) {
  return (
    <section className={styles.panel} aria-label={title}>
      <h2>
        {title} ({people.length})
      </h2>
      {people.length === 0 ? (
        <p>{empty}</p>
      ) : (
        <ul className={styles.plainList}>
          {people.slice(0, 50).map((p) => (
            <li key={p.member_id}>
              {p.name} <span className={styles.sub}>{p.member_id}{showYear && p.year ? ` · paid through ${p.year}` : ""}</span>
            </li>
          ))}
          {people.length > 50 ? <li className={styles.sub}>and {people.length - 50} more</li> : null}
        </ul>
      )}
    </section>
  );
}

export function Dashboard({ s, canImport }: { s: Summary; canImport: boolean }) {
  const count = (label: string) => s.by_status.find((x) => x.label === label)?.n ?? 0;
  const active = count("Active");
  const sharedPeople = s.shared_email.reduce((t, g) => t + g.members.length, 0);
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
        <Stat value={s.expiring.length} label={`Active, paid through ${s.year} or earlier`} tone={s.expiring.length ? "warn" : undefined} />
        <Stat value={s.no_email.length} label="Active, no email (cannot sign in)" tone={s.no_email.length ? "warn" : undefined} />
        <Stat value={s.undeliverable} label="Active, mail undeliverable" tone={s.undeliverable ? "warn" : undefined} />
        <Stat value={sharedPeople} label="Active, sharing an email" />
      </div>

      <div className={styles.grid2}>
        <Bars title="Active members by branch" rows={s.by_branch} />
        <Bars title="Active members by service era" rows={s.by_era} map={eras} />
        <Bars title="Active members by membership type" rows={s.by_type} />
        <Bars title="Active members by dues paid through" rows={s.by_paid_through} />
      </div>

      <People title={`Dues due by end of ${s.year}`} people={s.expiring} empty="No Active member is paid through only this year." showYear />
      <People title="Active members with no email" people={s.no_email} empty="Every Active member has an email on file." />
      {s.shared_email.length ? (
        <section className={styles.panel} aria-label="Members sharing an email">
          <h2>Members sharing one email address ({s.shared_email.length} {s.shared_email.length === 1 ? "address" : "addresses"})</h2>
          {s.shared_email.map((g, i) => (
            <p key={i}>{g.members.map((m) => `${m.name} (${m.member_id})`).join(", ")}</p>
          ))}
        </section>
      ) : null}
      <p className={styles.sub}>Opening this page is recorded in the audit log.</p>
    </>
  );
}
