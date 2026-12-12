import React, { useEffect, useRef, useState } from "react";
import { cn } from "../../utils/cn";

export default function MaskRevealUp({
  children,
  lines,
  delay = 0,
  duration = 560,
  className = "",
  as: Tag = "div"
}) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const lineItems = Array.isArray(lines)
    ? lines
    : typeof children === "string" && children.includes("\n")
    ? children.split("\n")
    : null;

  if (lineItems) {
    return (
      <Tag ref={ref} className={cn("overflow-hidden", className)}>
        {lineItems.map((line, idx) => (
          <span key={idx} className="block overflow-hidden">
            <span
              style={{
                display: "block",
                transform: revealed
                  ? "translate3d(0, 0%, 0)"
                  : "translate3d(0, 108%, 0)",
                opacity: revealed ? 1 : 0,
                transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${
                  delay + idx * 85
                }ms, opacity ${Math.round(duration * 0.7)}ms ease ${
                  delay + idx * 85
                }ms`,
                willChange: "transform, opacity"
              }}
            >
              {line}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  return (
    <Tag ref={ref} className={cn("overflow-hidden", className)}>
      <div
        style={{
          transform: revealed
            ? "translate3d(0, 0%, 0)"
            : "translate3d(0, 28px, 0)",
          opacity: revealed ? 1 : 0,
          transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity ${Math.round(
            duration * 0.75
          )}ms ease ${delay}ms`,
          willChange: "transform, opacity"
        }}
      >
        {children}
      </div>
    </Tag>
  );
}