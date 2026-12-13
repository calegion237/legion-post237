"use client";

import { usePathname } from "next/navigation";
import { A } from "@/components/A";
import styles from "./admin.module.css";

export type NavItem = { href: string; label: string };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Portal" className={styles.nav}>
      {items.map((i) => (
        <A key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
          {i.label}
        </A>
      ))}
    </nav>
  );
}
