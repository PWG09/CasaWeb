import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Casa Común | Organización del hogar",
  description: "Listas y avisos para compartir la casa entre tres personas.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#10181d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
