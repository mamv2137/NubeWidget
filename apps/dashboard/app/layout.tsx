import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata = {
  title: "NubeWidgets",
  description: "Smart Blocks + automations for Tiendanube",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-[var(--background)] text-[var(--foreground)] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
