"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { A } from "@/components/A";
import styles from "./admin.module.css";

export type NavItem = { href: string; label: string };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const [going, setGoing] = useState<string | null>(null);
  return (
    <nav aria-label="Portal" className={styles.nav}>
      {going ? (
        <div className={styles.topBar} role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      ) : null}
      {items.map((i) => (
        <A
          key={i.href}
          href={i.href}
          aria-current={path === i.href ? "page" : undefined}
          onClick={() => path !== i.href && setGoing(i.href)}
        >
          {i.label}
        </A>
      ))}
    </nav>
  );
}
