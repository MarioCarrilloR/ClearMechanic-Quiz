"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Resumen", exact: true },
  { href: "/admin/quizzes", label: "Quizzes" },
  { href: "/admin/bank", label: "Banco de preguntas" },
  { href: "/admin/results", label: "Resultados" },
  { href: "/admin/participants", label: "Participantes" },
];

export function AdminNav({ isMaster }: { isMaster: boolean }) {
  const pathname = usePathname();
  const items = isMaster ? [...links, { href: "/admin/users", label: "Usuarios" }] : links;

  return (
    <nav className="flex flex-wrap gap-1 pb-2">
      {items.map((link) => {
        const active =
          "exact" in link && link.exact
            ? pathname === link.href
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
