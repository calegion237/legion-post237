"use server";

import { createHash } from "node:crypto";
import { parseRoster, type Problem } from "@/lib/roster/parse";
import type { Access } from "@/lib/portal/session";
import { createClient } from "@/lib/supabase/server";

type Change = { field: string; old: string | null; new: string | null };
export type Person = { member_id: string; name: string };
export type Preview = {
  live: number;
  unchanged: number;
  added: Person[];
  updated: (Person & { changes: Change[] })[];
  restored: Person[];
  archived: Person[];
};
export type PreviewResult =
  | { ok: false; problems: Problem[] }
  | { ok: true; digest: string; fileName: string; preview: Preview; heavyArchive: boolean };
export type ApplyResult =
  | { ok: false; error: string }
  | { ok: true; added: number; updated: number; restored: number; archived: number; unchanged: number };

const MAX_BYTES = 2 * 1024 * 1024;
const DENIED = "You are not allowed to import the roster.";

async function load(form: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: access } = await supabase.rpc("my_access");
  const a = access as Access | null;
  if (!auth.user || !a?.active || !a.permissions?.includes("members.import")) return { ok: false, error: DENIED } as const;
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose the roster file first." } as const;
  if (file.size > MAX_BYTES) return { ok: false, error: "That file is too large to be the roster." } as const;
  const parsed = parseRoster(await file.text());
  return { ok: true, supabase, file, parsed } as const;
}

const digestOf = (preview: Preview) => createHash("sha256").update(JSON.stringify(preview)).digest("hex");

/** Reads the file in memory and shows what would change. Nothing is saved and the file is not kept. */
export async function previewRoster(form: FormData): Promise<PreviewResult> {
  const r = await load(form);
  if (!r.ok) return { ok: false, problems: [{ line: 0, message: r.error }] };
  if (r.parsed.problems.length) return { ok: false, problems: r.parsed.problems.slice(0, 50) };
  const { data, error } = await r.supabase.rpc("preview_roster_import", { p_rows: r.parsed.rows });
  if (error || !data) return { ok: false, problems: [{ line: 0, message: DENIED }] };
  const preview = data as Preview;
  return {
    ok: true,
    digest: digestOf(preview),
    fileName: r.file.name.slice(0, 200),
    preview,
    heavyArchive: preview.archived.length * 2 > preview.live,
  };
}

/** Saves the import. The file is read again and must produce exactly the preview the person confirmed. */
export async function applyRoster(form: FormData): Promise<ApplyResult> {
  const r = await load(form);
  if (!r.ok) return { ok: false, error: r.error };
  if (r.parsed.problems.length) return { ok: false, error: "The file has problems. Preview it again." };
  const { data: again } = await r.supabase.rpc("preview_roster_import", { p_rows: r.parsed.rows });
  if (!again || digestOf(again as Preview) !== String(form.get("digest") ?? "")) {
    return { ok: false, error: "The roster or the file changed since you previewed it. Preview it again." };
  }
  const { data, error } = await r.supabase.rpc("apply_roster_import", {
    p_rows: r.parsed.rows,
    p_file_name: r.file.name.slice(0, 200),
    p_force: form.get("force") === "true",
  });
  if (error || !data) return { ok: false, error: "The import did not save. Nothing was changed." };
  return { ok: true, ...(data as Omit<Extract<ApplyResult, { ok: true }>, "ok">) };
}
