import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

function splitGraphemes(value) {
  return segmenter
    ? Array.from(segmenter.segment(value), (s) => s.segment)
    : Array.from(value);
}

const isDigit = (char) => char >= "0" && char <= "9";
const isBlank = (char) => char.trim() === "";
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function toGreeting(word) {
  return typeof word === "string" ? { text: word } : word;
}

const STEP = 1 / 120;
const damping = (k, zeta) => 2 * zeta * Math.sqrt(k);
const TRAVEL_K = 72;
const TRAVEL_C = damping(TRAVEL_K, 0.86);
const LIFT_K = 140;
const LIFT_C = damping(LIFT_K, 0.92);
const ROLL_K = 110;
const ROLL_C = damping(ROLL_K, 0.88);
const SQUASH_K = 650;
const SQUASH_C = damping(SQUASH_K, 0.72);
const TILT_K = 75;
const TILT_C = damping(TILT_K, 0.8);
const WIDTH_K = 110;
const WIDTH_C = damping(WIDTH_K, 1);
const GRAVITY = 18;
const DROP = 0.65;
const FALL_FADE = 0.95;
const ROLL = 0.75;
const LAND_SQUASH = -0.1;
const ENTER_STAGGER = 0.055;
const MAX_ENTER_SPREAD = 0.65;
const FADE_RATE = 4.5;

function paint(g) {
  if (!g.el) return;
  const sy = 1 + g.sq;
  const sx = 1 - g.sq * 0.5;
  g.el.style.transform = `translate3d(${g.x.toFixed(2)}px, ${g.y.toFixed(2)}px, 0) rotate(${g.r.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  g.el.style.opacity = g.o.toFixed(3);
}

function stepSquash(g, h) {
  if (g.sq === 0 && g.vsq === 0) return;
  g.vsq += (-SQUASH_K * g.sq - SQUASH_C * g.vsq) * h;
  g.sq += g.vsq * h;
  if (Math.abs(g.sq) < 0.001 && Math.abs(g.vsq) < 0.01) {
    g.sq = 0;
    g.vsq = 0;
  }
}

function stepTravel(g, h) {
  const span = Math.abs(g.tx - g.x0);
  const p = span < 0.5 ? 1 : clamp01(1 - Math.abs(g.tx - g.x) / span);
  g.ty = g.arc * 4 * p * (1 - p);
  g.vx += (-TRAVEL_K * (g.x - g.tx) - TRAVEL_C * g.vx) * h;
  g.x += g.vx * h;
  g.vy += (-LIFT_K * (g.y - g.ty) - LIFT_C * g.vy) * h;
  g.y += g.vy * h;
  g.o = Math.min(1, g.o + FADE_RATE * h);
}

function stepDrop(g, h, em) {
  g.vy += GRAVITY * em * h;
  g.y += g.vy * h;
  if (g.y >= 0) {
    g.y = 0;
    g.vy = 0;
    g.sq = LAND_SQUASH;
    g.phase = "rest";
  }
  g.o = clamp01(1 + g.y / (DROP * em));
}

function stepFall(g, h, em) {
  g.vy += GRAVITY * em * h;
  g.y += g.vy * h;
  g.x += g.vx * h;
  g.vr += (-TILT_K * (g.r - g.tr) - TILT_C * g.vr) * h;
  g.r += g.vr * h;
  g.o = Math.min(g.o, clamp01(1 - g.y / (FALL_FADE * em)));
}

function stepRoll(g, h, em) {
  g.vy += (-ROLL_K * (g.y - g.ty) - ROLL_C * g.vy) * h;
  g.y += g.vy * h;
  g.o = clamp01(1 - Math.abs(g.y) / (ROLL * em));
}

function stepFade(g, h) {
  g.o = clamp01(g.o + (g.leaving ? -FADE_RATE : FADE_RATE) * h);
}

function stepGlyph(g, h, em) {
  switch (g.phase) {
    case "travel":
      stepTravel(g, h);
      break;
    case "drop":
      stepDrop(g, h, em);
      break;
    case "fall":
      stepFall(g, h, em);
      break;
    case "roll":
      stepRoll(g, h, em);
      break;
    case "fade":
      stepFade(g, h);
      break;
    default:
      break;
  }
  stepSquash(g, h);
}

const isGone = (g) => g.leaving && g.o <= 0.002;

function settle(g) {
  if (g.leaving) return !isGone(g);
  const arrived =
    Math.abs(g.x - g.tx) < 0.05 &&
    Math.abs(g.vx) < 0.5 &&
    Math.abs(g.y) < 0.05 &&
    Math.abs(g.vy) < 0.5;
  const done =
    (g.phase === "travel" && arrived) ||
    (g.phase === "roll" && arrived) ||
    (g.phase === "fade" && g.o >= 1);
  if (done) {
    g.x = g.tx;
    g.y = 0;
    g.vx = 0;
    g.vy = 0;
    g.o = 1;
    g.phase = "rest";
  }
  return g.phase !== "rest" || g.sq !== 0;
}

function capStagger(glyphs, entering) {
  const spread = entering * ENTER_STAGGER;
  if (spread <= MAX_ENTER_SPREAD) return;
  for (const g of glyphs) {
    g.delay *= MAX_ENTER_SPREAD / spread;
  }
}

class MorphEngine {
  constructor() {
    this.glyphs = [];
    this.order = [];
    this.root = null;
    this.onChange = null;
    this.started = false;
    this.em = 16;
    this.w = 0;
    this.vw = 0;
    this.tw = 0;
    this.nextId = 0;
    this.raf = 0;
    this.last = 0;
    this.refs = new Map();
  }

  views() {
    return this.glyphs.map((g) => ({ id: g.id, char: g.char }));
  }

  refFor(id) {
    let ref = this.refs.get(id);
    if (!ref) {
      ref = (el) => {
        const glyph = this.glyphs.find((g) => g.id === id);
        if (glyph) {
          glyph.el = el;
          paint(glyph);
        }
      };
      this.refs.set(id, ref);
    }
    return ref;
  }

  create(t) {
    const glyph = {
      id: this.nextId++,
      char: t.char,
      digit: t.digit,
      slot: t.slot,
      el: null,
      phase: "rest",
      leaving: false,
      delay: 0,
      x: t.x,
      vx: 0,
      tx: t.x,
      x0: t.x,
      arc: 0,
      y: 0,
      vy: 0,
      ty: 0,
      r: 0,
      vr: 0,
      tr: 0,
      sq: 0,
      vsq: 0,
      o: 1
    };
    this.glyphs.push(glyph);
    return glyph;
  }

  move(g, t) {
    g.slot = t.slot;
    g.tx = t.x;
    if (g.phase === "rest" && Math.abs(t.x - g.x) < 0.5) {
      g.x = t.x;
      return;
    }
    g.x0 = g.x;
    g.delay = 0;
    const distance = t.x - g.x;
    g.arc =
      -Math.sign(distance) *
      Math.min(0.2 * this.em, Math.abs(distance) * 0.12);
    g.phase = "travel";
  }

  enter(g, index) {
    g.o = 0;
    g.y = -DROP * this.em;
    g.phase = "drop";
    g.delay = index * ENTER_STAGGER;
  }

  leave(g) {
    g.leaving = true;
    g.delay = 0;
    const side = g.x + this.em * 0.3 < this.tw / 2 ? -1 : 1;
    g.tr = side * (4 + ((g.id * 7) % 9));
    g.vx = side * 0.35 * this.em;
    g.vy = Math.max(g.vy, 0);
    g.phase = "fall";
  }

  update(tokens, width) {
    if (!this.started) {
      this.started = true;
      this.order = tokens.map((t) => this.create(t));
      this.w = width;
      this.tw = width;
      this.paintWidth();
      return;
    }
    const letters = new Map();
    for (const g of this.order) {
      letters.set(g.char, [...(letters.get(g.char) ?? []), g]);
    }
    const next = [];
    let entering = 0;
    for (const t of tokens) {
      const old = letters.get(t.char)?.shift();
      if (old && old.char === t.char) {
        this.move(old, t);
        next.push(old);
        continue;
      }
      if (old) this.leave(old);
      const g = this.create(t);
      this.enter(g, entering++);
      next.push(g);
    }
    capStagger(next, entering);
    for (const list of letters.values()) {
      for (const g of list) this.leave(g);
    }
    this.order = next;
    this.tw = width;
  }

  paintWidth() {
    if (this.root && this.w > 0) {
      this.root.style.width = `${this.w.toFixed(2)}px`;
    }
  }

  stepWidth(dt) {
    if (Math.abs(this.w - this.tw) < 0.1 && Math.abs(this.vw) < 0.1) {
      if (this.w !== this.tw) {
        this.w = this.tw;
        this.vw = 0;
        this.paintWidth();
      }
      return false;
    }
    let t = dt;
    while (t > 1e-6) {
      const h = Math.min(STEP, t);
      this.vw += (-WIDTH_K * (this.w - this.tw) - WIDTH_C * this.vw) * h;
      this.w += this.vw * h;
      t -= h;
    }
    this.paintWidth();
    return true;
  }

  stepAll(dt) {
    let moving = false;
    for (const g of this.glyphs) {
      if (g.delay > 0) {
        g.delay -= dt;
        moving = true;
        continue;
      }
      let t = dt;
      while (t > 1e-6) {
        const h = Math.min(STEP, t);
        stepGlyph(g, h, this.em);
        t -= h;
      }
      if (settle(g)) moving = true;
      paint(g);
    }
    return moving;
  }

  tick = (now) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    const moving = this.stepAll(dt);
    const resizing = this.stepWidth(dt);
    if (this.glyphs.some(isGone)) {
      for (const g of this.glyphs) {
        if (isGone(g)) this.refs.delete(g.id);
      }
      this.glyphs = this.glyphs.filter((g) => !isGone(g));
      this.onChange?.();
    }
    this.raf = moving || resizing ? requestAnimationFrame(this.tick) : 0;
  };

  kick() {
    if (!this.raf) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}

function measureTokens(measure, text) {
  const chars = splitGraphemes(text);
  const cells = measure.children;
  const tokens = [];
  chars.forEach((char, i) => {
    const cell = cells[i];
    if (!cell || isBlank(char)) return;
    tokens.push({ char, x: cell.offsetLeft, digit: isDigit(char), slot: 0 });
  });
  return { tokens, width: Math.max(measure.offsetWidth, 24) };
}

function LatinMorph({ text, className }) {
  const chars = splitGraphemes(text);
  const rootRef = useRef(null);
  const measureRef = useRef(null);
  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new MorphEngine();
  }
  const engine = engineRef.current;
  const [live, setLive] = useState(false);
  const [views, setViews] = useState([]);

  useLayoutEffect(() => {
    engine.root = rootRef.current;
    engine.onChange = () => setViews(engine.views());
    setLive(true);
    return () => engine.stop();
  }, [engine]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!(live && root && measure)) return;
    engine.em = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
    const { tokens, width } = measureTokens(measure, text);
    engine.update(tokens, width);
    setViews(engine.views());
    engine.kick();
  }, [engine, live, text]);

  return (
    <span
      dir="ltr"
      ref={rootRef}
      className={cn(
        "relative inline-block min-h-[1.35em] whitespace-pre align-baseline",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none invisible absolute top-0 left-0"
        ref={measureRef}
      >
        {chars.map((char, i) => (
          <span key={i}>{char}</span>
        ))}
      </span>
      {live ? (
        <>
          <span aria-hidden="true" className="inline-block w-0">
            {"\u200B"}
          </span>
          {views.map((view) => (
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 origin-[50%_80%]"
              key={view.id}
              ref={engine.refFor(view.id)}
            >
              {view.char}
            </span>
          ))}
        </>
      ) : (
        <span>{text}</span>
      )}
    </span>
  );
}

function ArabicSmoothText({ text, className }) {
  const spanRef = useRef(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || typeof el.animate !== "function") return;
    el.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [text]);

  return (
    <span ref={spanRef} className={cn("inline-block align-baseline", className)}>
      {text}
    </span>
  );
}

export default function DynamicText({
  text,
  words,
  interval = 3400,
  className
}) {
  const list = (words || []).map(toGreeting);
  const count = list.length;
  const controlled = text !== undefined;
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (controlled || count < 2) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setStep((s) => s + 1);
      }
    }, interval);
    return () => clearInterval(timer);
  }, [controlled, count, interval]);

  const current = controlled
    ? { text }
    : list[step % Math.max(count, 1)] ?? { text: "" };

  const hasArabic = /[\u0600-\u06FF]/.test(current.text);

  if (hasArabic) {
    return <ArabicSmoothText text={current.text} className={className} />;
  }

  return <LatinMorph text={current.text} className={className} />;
}