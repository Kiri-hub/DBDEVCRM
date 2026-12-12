
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Огляд" },
  { href: "/students", label: "Учні" },
  { href: "/coaches", label: "Тренери" },
  { href: "/groups", label: "Групи" },
  { href: "/subscriptions", label: "Абонементи" },
  { href: "/student-subscriptions", label: "Призначення" },
  { href: "/payments", label: "Оплати" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        MICS
        <small>CHESS MANAGEMENT</small>
      </Link>

      <nav>
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={active ? "active" : ""}
              aria-current={active ? "page" : undefined}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
