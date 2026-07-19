import type { ReactNode } from "react";
import { Bricolage_Grotesque, Inter } from "next/font/google";

/**
 * Tipografía como protagonista (brief). Se cargan sólo en el subárbol /landing
 * vía next/font, así el dashboard no hereda estas fuentes.
 *
 * - Bricolage Grotesque (display): grotesca con carácter pero limpia. Da
 *   personalidad a los títulos sin caer en lo genérico, al nivel de pulido de
 *   mobbin. Se usa exclusivamente en headings.
 * - Inter (body/UI): neutralidad y legibilidad impecables para el cuerpo.
 */
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export default function LandingLayout({ children }: { children: ReactNode }) {
  return <div className={`${display.variable} ${sans.variable}`}>{children}</div>;
}
