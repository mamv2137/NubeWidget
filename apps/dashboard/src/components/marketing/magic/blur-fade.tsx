"use client";

/**
 * Magic UI · Blur Fade (vendorizado)
 * https://magicui.design/docs/components/blur-fade
 *
 * Por qué este componente para la landing:
 * - Es la animación de "entrada al viewport" más sutil de Magic UI: un fade
 *   con un desplazamiento mínimo (6px) + un blur que se disuelve. No arrastra
 *   la atención como slide-in largos o scales; refuerza la sensación de
 *   "producto pulido / premium" sin competir con el contenido.
 * - Permite stagger por `delay`, ideal para revelar título → subtítulo → CTA
 *   en cascada UNA sola vez (no en loop).
 *
 * Ajuste propio: respeta `prefers-reduced-motion`. Si el usuario lo pide,
 * renderiza el contenido estático (sin motion), como exige el brief.
 */

import { useRef } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  type UseInViewOptions,
  type Variants,
} from "motion/react";

type MarginType = UseInViewOptions["margin"];

interface BlurFadeProps {
  children: React.ReactNode;
  className?: string;
  variant?: Variants;
  duration?: number;
  delay?: number;
  offset?: number;
  direction?: "up" | "down" | "left" | "right";
  inView?: boolean;
  inViewMargin?: MarginType;
  blur?: string;
}

export function BlurFade({
  children,
  className,
  variant,
  duration = 0.4,
  delay = 0,
  offset = 6,
  direction = "up",
  inView = false,
  inViewMargin = "-60px",
  blur = "6px",
}: BlurFadeProps) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const inViewResult = useInView(ref, { once: true, margin: inViewMargin });
  const isInView = !inView || inViewResult;

  // Accesibilidad: sin animación si el usuario la desactivó.
  if (reduceMotion) return <div className={className}>{children}</div>;

  const axis = direction === "left" || direction === "right" ? "x" : "y";
  const sign = direction === "right" || direction === "down" ? -offset : offset;

  const defaultVariants: Variants = {
    hidden: { [axis]: sign, opacity: 0, filter: `blur(${blur})` },
    visible: { [axis]: 0, opacity: 1, filter: "blur(0px)" },
  };

  return (
    <AnimatePresence>
      <motion.div
        ref={ref}
        initial="hidden"
        animate={isInView ? "visible" : "hidden"}
        exit="hidden"
        variants={variant ?? defaultVariants}
        transition={{ delay: 0.04 + delay, duration, ease: "easeOut" }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
