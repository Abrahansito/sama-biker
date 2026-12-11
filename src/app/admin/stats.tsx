import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import styles from "./admin.module.css";

type Stat = { label: string; value: number | string; icon: LucideIcon; tone: string; href?: string };

export function Stats({ label, items, layout }: { label: string; items: Stat[]; layout: "catalog" | "sales" }) {
  return (
    <dl aria-label={label} className={styles.stats} data-layout={layout}>
      {items.map(({ label, value, icon: Icon, tone, href }) => (
        <div key={label} className={styles.stat} data-tone={tone}>
          <dt>{href ? <Link className={styles.statLink} href={href} aria-label={`${label}: ${value}`}>{label}</Link> : label}</dt>
          <dd>{value}<span className={styles.statIcon}><Icon size={20} aria-hidden="true" /></span></dd>
        </div>
      ))}
    </dl>
  );
}
