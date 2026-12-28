import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lösung — Consultoría y desarrollo de software",
  description:
    "Claridad para decidir. Software para avanzar. Somos un equipo pequeño de desarrolladores: te ayudamos a entender qué construir y lo construimos contigo.",
  openGraph: {
    title: "Lösung — Consultoría y desarrollo de software",
    description: "Claridad para decidir. Software para avanzar.",
    locale: "es_MX",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#071426",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}
