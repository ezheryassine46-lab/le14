import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../utils/cn";

export default function StaggerFromCenter({
  children,
  delay = 0,
  className = ""
}) {
  const shouldReduceMotion = useReducedMotion();
  const text = typeof children === "string" ? children : "";
  const isArabic = /[\u0600-\u06FF]/.test(text);

  // Keep Arabic cursive words intact; split Latin text by words/tokens cleanly
  const tokens = isArabic ? text.split(" ") : text.split(" ");
  const mid = (tokens.length - 1) / 2;

  return (
    <span className={cn("inline-flex flex-wrap justify-center gap-x-1.5", className)}>
      {tokens.map((word, idx) => {
        const distanceFromCenter = Math.abs(idx - mid);
        const itemDelay = (delay / 1000) + distanceFromCenter * 0.08;

        return (
          <motion.span
            key={`${word}-${idx}`}
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 10, scale: 0.92, filter: "blur(4px)" }
            }
            whileInView={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
            }
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 0.45,
              delay: itemDelay,
              ease: [0.22, 1, 0.36, 1]
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        );
      })}
    </span>
  );
}