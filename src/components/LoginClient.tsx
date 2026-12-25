"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sanitizeNextPath } from "@/lib/auth/core.mjs";
import { BrandLogo } from "./BrandLogo";
import { useTheme } from "./ThemeProvider";

type LoginClientProps = {
  nextPath?: string;
};

export const LoginClient: React.FC<LoginClientProps> = ({ nextPath = "/" }) => {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext = sanitizeNextPath(nextPath);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "No se pudo iniciar sesión.");
        setLoading(false);
        return;
      }
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Error de conexión al verificar credenciales.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)]"
        >
          <span>{theme === "dark" ? "Claro" : "Oscuro"}</span>
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <section className="studio-card grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl md:grid-cols-2">
          {/* Lado visual Stickman Explica */}
          <div className="flex flex-col items-center justify-center gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8 text-center md:border-r md:border-b-0">
            <svg
              width="148"
              height="168"
              viewBox="0 0 180 210"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="90"
                cy="104"
                r="76"
                fill="var(--accent-soft)"
                stroke="var(--border-strong)"
                strokeWidth="3"
              />
              {/* Cabeza Stickman Explica */}
              <circle cx="90" cy="64" r="30" fill="#FFFFFF" stroke="#111827" strokeWidth="6" />
              <circle cx="80" cy="62" r="4" fill="#111827" />
              <circle cx="100" cy="62" r="4" fill="#111827" />
              <path d="M79 74 Q90 83 101 74" stroke="#111827" strokeWidth="4.5" strokeLinecap="round" fill="none" />
              {/* Cuerpo */}
              <ellipse cx="90" cy="128" rx="25" ry="34" fill="#FFFFFF" stroke="#111827" strokeWidth="6" />
              <rect x="67" y="122" width="46" height="10" rx="5" fill="var(--accent)" />
              {/* Brazos y piernas */}
              <path d="M68 116 L40 94" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
              <path d="M112 116 L142 98" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
              <path d="M78 160 L70 190" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
              <path d="M102 160 L110 190" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
              {/* Candado discreto */}
              <rect x="128" y="28" width="32" height="24" rx="6" fill="var(--accent)" stroke="#111827" strokeWidth="3.5" />
              <path d="M136 28 V21 A8 8 0 0 1 152 21 V28" stroke="#111827" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </svg>

            <div>
              <span className="inline-block rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[var(--accent-fg)]">
                Stickman Explica
              </span>
              <h1 className="font-display mt-2 text-2xl font-bold tracking-tight">
                Panel privado de producción
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Acceso protegido con Supabase Auth. El registro público está desactivado y solo la cuenta del propietario puede entrar.
              </p>
            </div>
          </div>

          {/* Formulario de acceso (solo propietario, sin registro abierto) */}
          <div className="flex flex-col justify-center p-8">
            <h2 className="font-display text-xl font-bold">Iniciar sesión</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Usa tu correo y contraseña de propietario en IAvideoPlataform.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                Correo electrónico
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu-correo@gmail.com"
                  className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                Contraseña
                <input
                  type="password"
                  name="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              </label>

              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-[var(--badge-err-bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--badge-err-fg)]"
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading || !email.trim() || !password}
                className="mt-1 min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-black text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Verificando acceso..." : "Entrar al estudio"}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
              <span>Sin registro público</span>
              <div className="flex gap-3">
                <Link href="/terminos" className="hover:text-[var(--text-primary)] hover:underline">
                  Términos
                </Link>
                <Link href="/privacidad" className="hover:text-[var(--text-primary)] hover:underline">
                  Privacidad
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
