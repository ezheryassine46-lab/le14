import { useEffect, useRef } from "react";

const beams = Array.from({ length: 18 }, (_, i) => ({
  x: 3 + ((i * 17) % 95),
  start: (i * 97) % 1250,
  speed: 180 + ((i * 83) % 1300),
  height: 70 + ((i * 31) % 150),
  width: i % 5 === 0 ? 3 : 1,
}));

export default function BgFallingBeams({ scrollRef }) {
  const layer = useRef(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = layer.current ? [...layer.current.children] : [];
    let frame = 0;

    function paint() {
      frame = 0;
      const viewport = window.innerHeight;
      const section = scrollRef?.current;

      let progress = 0;
      if (!motion.matches) {
        if (section) {
          const distance = Math.max(1, section.offsetHeight - viewport);
          progress = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / distance));
        } else {
          const distance = Math.max(1, document.documentElement.scrollHeight - viewport);
          progress = Math.min(1, Math.max(0, window.scrollY / distance));
        }
      }

      beams.forEach(({ start, speed, height }, i) => {
        if (!nodes[i]) return;
        const track = viewport + height;
        const y = ((start + progress * speed) % track) - height;
        nodes[i].style.transform = `translateY(${y}px)`;
      });
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(paint);
    }

    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [scrollRef]);

  return (
    <div
      ref={layer}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 1,
      }}
    >
      {beams.map(({ x, width, height }, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            top: 0,
            left: `${x}%`,
            width,
            height,
            borderRadius: 999,
            background: "linear-gradient(transparent, var(--beam-tail, #b96c4070) 80%, var(--beam-tip, #fac794))",
            filter: "drop-shadow(0 0 6px var(--beam-tail, #b96c4070))",
          }}
        />
      ))}
    </div>
  );
}