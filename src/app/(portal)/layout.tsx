import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Everything in the member portal is private and never indexed. */
export default function PortalGroupLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
