import { requireAdminSession } from "@/lib/portal/session";

/** Every page under /admin requires a signed-in, allowed account with a verified authenticator session. */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireAdminSession();
  return children;
}
