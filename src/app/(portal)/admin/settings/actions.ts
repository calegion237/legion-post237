"use server";

import { revalidatePath } from "next/cache";
import type { Access } from "@/lib/portal/session";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string; message?: string } | null;

export const SETTING_FIELDS = [
  "post_name", "post_number", "department", "street", "mailing_address", "city", "state", "zip",
  "phone", "email", "website", "meeting_info", "notes", "membership_goal",
] as const;

export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: access } = await supabase.rpc("my_access");
  if (!auth.user || !(access as Access | null)?.permissions?.includes("settings.manage")) {
    return { error: "You are not allowed to do that." };
  }
  const payload: Record<string, string> = {};
  for (const f of SETTING_FIELDS) payload[f] = String(form.get(f) ?? "");
  const { error } = await supabase.rpc("save_post_settings", { p: payload });
  if (error) {
    // The database words its own validation messages for people; anything else stays generic.
    return { error: error.code === "22023" ? `${error.message}.` : "The settings could not be saved. Try again." };
  }
  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  return { message: "Saved." };
}
