import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IAvideoPlataform — Estudio Audiovisual Local",
    short_name: "IAvideo Studio",
    description:
      "Estudio audiovisual local ($0.00 en APIs externas) con 5 carriles 3D/2.5D, Remotion, audio BS.1770, QC bloqueante y Agente Canal.",
    start_url: "/",
    display: "standalone",
    background_color: "#07080d",
    theme_color: "#1e5bff",
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
