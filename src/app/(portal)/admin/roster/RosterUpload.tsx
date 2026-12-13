"use client";

import { useRef, useState, useTransition } from "react";
import { A } from "@/components/A";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";
import { applyRoster, previewRoster, type ApplyResult, type PreviewResult } from "./actions";

const labels: Record<string, string> = {
  name: "Name",
  post_number: "Post",
  member_type: "Type",
  address: "Address",
  undeliverable: "Undeliverable",
  email: "Email",
  phone: "Phone",
  branch: "Branch",
  conflict_era: "Era",
  continuous_years: "Continuous years",
  paid_through_year: "Paid through",
  status: "Status",
};

export function RosterUpload() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [force, setForce] = useState(false);
  const [busy, start] = useTransition();
  const [phase, setPhase] = useState<"idle" | "previewing" | "applying">("idle");

  const body = (extra: Record<string, string> = {}) => {
    const f = new FormData();
    if (file) f.set("file", file);
    for (const [k, v] of Object.entries(extra)) f.set(k, v);
    return f;
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setForce(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  if (result?.ok) {
    return (
      <div role="status" className={styles.ok}>
        <p>
          <strong>Import saved.</strong> Added {result.added}, updated {result.updated}, restored {result.restored},
          archived {result.archived}, unchanged {result.unchanged}.
        </p>
        <p>
          <A href="/admin">See the membership dashboard</A> ·{" "}
          <button type="button" className={styles.link} onClick={reset}>
            Import another file
          </button>
        </p>
      </div>
    );
  }

  return (
    <div>
      <form
        className={styles.searchRow}
        aria-busy={busy}
        onSubmit={(e) => {
          e.preventDefault();
          if (!file || busy) return;
          setResult(null);
          setPhase("previewing");
          start(async () => {
            setPreview(await previewRoster(body()));
            setPhase("idle");
          });
        }}
      >
        <div className={styles.field}>
          <label htmlFor="file">Roster file from National (.csv)</label>
          <input
            id="file"
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            disabled={busy}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setPreview(null);
              setResult(null);
              setForce(false);
            }}
          />
        </div>
        <button type="submit" className={styles.button} disabled={!file || busy}>
          {phase === "previewing" ? (
            <>
              <Spinner />
              Reading the file...
            </>
          ) : (
            "Preview changes"
          )}
        </button>
      </form>

      {result && !result.ok ? (
        <div role="alert" className={styles.error}>
          {result.error}
        </div>
      ) : null}

      {preview && !preview.ok ? (
        <div role="alert" className={styles.error}>
          <p>This file cannot be imported yet. Fix these in the file and try again; nothing was saved.</p>
          <ul>
            {preview.problems.map((p, i) => (
              <li key={i}>{p.line ? `Line ${p.line}: ` : ""}{p.message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {preview?.ok ? (
        <div className={styles.previewBox}>
          <h3>What this file would change</h3>
          <ul className={styles.counts}>
            <li><strong>{preview.preview.added.length}</strong> to add</li>
            <li><strong>{preview.preview.updated.length}</strong> to update</li>
            <li><strong>{preview.preview.restored.length}</strong> to restore</li>
            <li><strong>{preview.preview.archived.length}</strong> to archive</li>
            <li><strong>{preview.preview.unchanged}</strong> unchanged</li>
          </ul>
          <p className={styles.sub}>
            Members missing from the file are archived, never deleted. Archived members cannot sign in. Nothing is saved
            until you confirm, and the file itself is not kept.
          </p>
          {(
            [
              ["Added", preview.preview.added],
              ["Restored", preview.preview.restored],
              ["Archived (not in this file)", preview.preview.archived],
            ] as const
          ).map(([title, list]) =>
            list.length ? (
              <details key={title}>
                <summary>
                  {title} ({list.length})
                </summary>
                <ul>
                  {list.slice(0, 200).map((m) => (
                    <li key={m.member_id}>
                      {m.name} <span className={styles.sub}>{m.member_id}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null,
          )}
          {preview.preview.updated.length ? (
            <details>
              <summary>Updated ({preview.preview.updated.length})</summary>
              <ul>
                {preview.preview.updated.slice(0, 200).map((m) => (
                  <li key={m.member_id}>
                    {m.name} <span className={styles.sub}>{m.member_id}</span>
                    <ul>
                      {m.changes.map((c) => (
                        <li key={c.field}>
                          {labels[c.field] ?? c.field}: {c.old ?? "(blank)"} → {c.new ?? "(blank)"}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          {preview.heavyArchive ? (
            <div role="alert" className={styles.error}>
              <p>
                This file would archive {preview.preview.archived.length} of {preview.preview.live} members. That usually
                means the wrong or a partial file.
              </p>
              <label>
                <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} /> It is the full
                roster; archive them anyway
              </label>
            </div>
          ) : null}

          <div className={styles.inlineForm}>
            <button
              type="button"
              className={styles.button}
              disabled={busy || (preview.heavyArchive && !force)}
              onClick={() =>
                start(async () => {
                  setPhase("applying");
                  setResult(await applyRoster(body({ digest: preview.digest, force: String(force) })));
                  setPhase("idle");
                })
              }
            >
              {phase === "applying" ? (
                <>
                  <Spinner />
                  Saving...
                </>
              ) : (
                "Confirm and save"
              )}
            </button>
            <button type="button" className={styles.link} disabled={busy} onClick={reset}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
