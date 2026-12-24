import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IAvideo Studio — Producción Local $0",
  description:
    "Plataforma local de producción de videos narrativos verticales estilo stickman con Next.js, Remotion, Supabase y edge-tts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
