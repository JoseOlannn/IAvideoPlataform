import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://iavideo-plataform.vercel.app"
  ),
  applicationName: "IAvideoPlataform",
  title: {
    default: "IAvideoPlataform — Estudio Audiovisual Local ($0)",
    template: "%s · IAvideo Studio",
  },
  description:
    "Estudio audiovisual local ($0.00 en APIs externas) con 5 carriles 3D/2.5D, Remotion, audio BS.1770, QC bloqueante y Agente Canal.",
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "IAvideoPlataform Studio",
    title: "IAvideoPlataform — Estudio Audiovisual Local ($0)",
    description:
      "Estudio audiovisual local ($0.00 en APIs externas) con 5 carriles 3D/2.5D, Remotion, audio BS.1770, QC bloqueante y Agente Canal.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "IAvideoPlataform — Estudio Audiovisual Local ($0)",
    description:
      "Estudio audiovisual local ($0.00 en APIs externas) con 5 carriles 3D/2.5D, Remotion, audio BS.1770, QC bloqueante y Agente Canal.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
