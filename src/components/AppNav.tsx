"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Producción" },
  { href: "/estrategia", label: "Estrategia" },
  { href: "/publicacion", label: "Publicación" },
  { href: "/analitica", label: "Analítica" },
];

export const AppNav: React.FC = () => {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/90 p-1 text-xs">
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/" || pathname.startsWith("/proyecto/")
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
              isActive
                ? "bg-amber-400 text-zinc-950"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
};
