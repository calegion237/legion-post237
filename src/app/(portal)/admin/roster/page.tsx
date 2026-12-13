import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "../admin.module.css";
import { RosterUpload } from "./RosterUpload";

export const metadata: Metadata = {
  title: "Roster import",
  description: "Upload the national roster file to add, update and archive Post 237 members.",
};

type Run = { id: number; run_at: string; file_name: string | null; added: number; updated: number; archived: number };

export default async function RosterPage() {
  const { access, supabase } = await requireAdminSession();
  if (!access.permissions?.includes("members.import")) redirect("/admin");
  const { data } = await supabase.from("import_runs").select("id, run_at, file_name, added, updated, archived").order("id", { ascending: false }).limit(10);
  const runs = (data ?? []) as Run[];
  return (
    <>
      <p className={styles.eyebrow}>Membership</p>
      <h1>Roster import</h1>
      <p className={styles.lede}>
        Upload the latest roster export from National. You see what would change first, and nothing is saved until you
        confirm. Members are matched by Member ID: new ones are added, changed ones updated, and anyone missing from the
        file is archived.
      </p>
      <section className={styles.panel} aria-labelledby="up-h">
        <h2 id="up-h">Upload a roster</h2>
        <RosterUpload />
      </section>
      <section className={styles.panel} aria-labelledby="hist-h">
        <h2 id="hist-h">Import history</h2>
        {runs.length === 0 ? (
          <p>No imports yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">File</th>
                  <th scope="col">Added</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Archived</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.run_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{r.file_name ?? ""}</td>
                    <td>{r.added}</td>
                    <td>{r.updated}</td>
                    <td>{r.archived}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
