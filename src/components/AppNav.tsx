"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Producción" },
  { href: "/crear", label: "Crear video" },
  { href: "/biblioteca", label: "Biblioteca" },
  { href: "/estrategia", label: "Estrategia" },
  { href: "/agente-canal", label: "Agente Canal" },
  { href: "/publicacion", label: "Publicación" },
  { href: "/analitica", label: "Analítica" },
];

export const AppNav: React.FC = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1 text-xs"
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/" || pathname.startsWith("/proyecto/")
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`min-h-[34px] inline-flex items-center rounded-lg px-3.5 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isActive
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
};
