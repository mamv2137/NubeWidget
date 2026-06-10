import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "NubeWidgets",
  description: "Smart Blocks + automations for Tiendanube",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-[var(--background)] text-[var(--foreground)] antialiased">
        {children}
      </body>
    </html>
  );
}
