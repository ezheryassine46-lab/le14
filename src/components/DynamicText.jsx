import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";

const MORPH_WORDS = ["Create", "Iterate", "Repeat", "Ship"];
const DECODE_WORDS = ["Hello, world", "Build 4096 ready", "All systems go"];
const GREETINGS = [
  { text: "Café Le 14", lang: "fr" },
  { text: "Benvenuto", lang: "it" },
  { text: "Bienvenue", lang: "fr" },
  { text: "Welcome", lang: "en" },
  { text: "Ciao", lang: "it" }
];

const DEFAULT_WORDS = {
  morph: MORPH_WORDS,
  decode: DECODE_WORDS,
  cycle: GREETINGS
};

const DEFAULT_INTERVAL = {
  morph: 2200,
  decode: 2800,
  cycle: 900
};

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

function splitGraphemes(value) {
  const str = String(value ?? "");
  return segmenter
    ? Array.from(segmenter.segment(str), (s) => s.segment)
    : Array.from(str);
}

const isDigit = (char) => char >= "0" && char <= "9";
const isBlank = (char) => char.trim() === "";
const hasArabicScript = (str) => /[\u0600-\u06FF]/.test(String(str ?? ""));
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function toGreeting(word) {
  return typeof word === "string" ? { text: word } : word;
}

function holdFor(mode, index, count, interval) {
  if (mode !== "cycle") return interval;
  if (index === 0) return interval;
  if (index === count - 1) return interval * 2;
  return Math.max(90, interval * 0.36 * 0.8 ** (index - 1));
}

function useReducedMotionRef() {
  const ref = useRef(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      ref.current = query.matches;
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return ref;
}

function useRunning(ref) {
  const [running, setRunning] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = true;
    const sync = () =>
      setRunning(inView && document.visibilityState === "visible");
    const observer = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      sync();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [ref]);
  return running;
}

/* Morph Physics Engine -------------------------------------------------- */

const STEP = 1 / 120;
const damping = (k, zeta) => 2 * zeta * Math.sqrt(k);
const TRAVEL_K = 140;
const TRAVEL_C = damping(TRAVEL_K, 0.8);
const LIFT_K = 300;
const LIFT_C = damping(LIFT_K, 0.9);
const ROLL_K = 200;
const ROLL_C = damping(ROLL_K, 0.86);
const SQUASH_K = 1400;
const SQUASH_C = damping(SQUASH_K, 0.6);
const TILT_K = 140;
const TILT_C = damping(TILT_K, 0.7);
const WIDTH_K = 220;
const WIDTH_C = damping(WIDTH_K, 1);

const GRAVITY = 32;
const DROP = 0.7;
const FALL_FADE = 0.9;
const ROLL = 0.75;
const LAND_SQUASH = -0.16;
const ENTER_STAGGER = 0.035;
const MAX_ENTER_SPREAD = 0.45;
const FADE_RATE = 7;

function paint(g) {
  if (!g.el) return;
  const sy = 1 + g.sq;
  const sx = 1 - g.sq * 0.6;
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

function rollDirection(previous, tokens) {
  const before = Number(
    previous
      .filter((g) => g.digit)
      .map((g) => g.char)
      .join("")
  );
  const after = Number(
    tokens
      .filter((t) => t.digit)
      .map((t) => t.char)
      .join("")
  );
  return after < before ? -1 : 1;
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
    this.reduced = false;
    this.started = false;
    this.em = 16;
    this.w = 0;
    this.vw = 0;
    this.tw = 0;
    this.nextId = 0;
    this.raf = 0;
    this.last = 0;
    this.refs = new Map();
    this.tick = this.tick.bind(this);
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

  move(g, t, instant) {
    g.slot = t.slot;
    g.tx = t.x;
    if (instant) {
      g.x = t.x;
      g.y = 0;
      g.vx = 0;
      g.vy = 0;
      g.phase = g.o < 1 ? "fade" : "rest";
      return;
    }
    if (g.phase === "rest" && Math.abs(t.x - g.x) < 0.5) {
      g.x = t.x;
      return;
    }
    g.x0 = g.x;
    g.delay = 0;
    const distance = t.x - g.x;
    g.arc =
      -Math.sign(distance) *
      Math.min(0.22 * this.em, Math.abs(distance) * 0.14);
    g.phase = "travel";
  }

  enter(g, dir, instant, index) {
    g.o = 0;
    if (instant) {
      g.phase = "fade";
      return;
    }
    if (g.digit) {
      g.y = dir * ROLL * this.em;
      g.ty = 0;
      g.phase = "roll";
      return;
    }
    g.y = -DROP * this.em;
    g.phase = "drop";
    g.delay = index * ENTER_STAGGER;
  }

  leave(g, dir, instant) {
    g.leaving = true;
    g.delay = 0;
    if (instant) {
      g.phase = "fade";
      return;
    }
    if (g.digit) {
      g.phase = "roll";
      g.ty = -dir * ROLL * 1.2 * this.em;
      return;
    }
    const side = g.x + this.em * 0.3 < this.tw / 2 ? -1 : 1;
    g.tr = side * (5 + ((g.id * 7) % 11));
    g.vx = side * 0.4 * this.em;
    g.vy = Math.max(g.vy, 0);
    g.phase = "fall";
  }

  place(tokens, width) {
    if (tokens.length !== this.order.length) return;
    tokens.forEach((t, i) => {
      const g = this.order[i];
      if (g) {
        g.tx = t.x;
        if (g.phase === "rest") {
          g.x = t.x;
          paint(g);
        }
      }
    });
    this.tw = width;
    if (!this.raf) {
      this.w = width;
      this.paintWidth();
    }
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
    const instant = this.reduced;
    const letters = new Map();
    const slots = new Map();
    for (const g of this.order) {
      if (g.digit) {
        slots.set(g.slot, g);
      } else {
        letters.set(g.char, [...(letters.get(g.char) ?? []), g]);
      }
    }
    const dir = rollDirection(this.order, tokens);
    const next = [];
    let entering = 0;
    for (const t of tokens) {
      let old;
      if (t.digit) {
        old = slots.get(t.slot);
        slots.delete(t.slot);
      } else {
        old = letters.get(t.char)?.shift();
      }
      if (old && old.char === t.char) {
        this.move(old, t, instant);
        next.push(old);
        continue;
      }
      if (old) {
        this.leave(old, dir, instant);
      }
      const g = this.create(t);
      this.enter(g, dir, instant, entering++);
      next.push(g);
    }
    capStagger(next, entering);
    for (const list of letters.values()) {
      for (const g of list) {
        this.leave(g, dir, instant);
      }
    }
    for (const g of slots.values()) {
      this.leave(g, dir, instant);
    }
    this.order = next;
    this.tw = width;
    if (instant) {
      this.w = width;
      this.vw = 0;
      this.paintWidth();
    }
  }

  paintWidth() {
    if (this.root) {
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
      if (settle(g)) {
        moving = true;
      }
      paint(g);
    }
    return moving;
  }

  tick(now) {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    const moving = this.stepAll(dt);
    const resizing = this.stepWidth(dt);
    if (this.glyphs.some(isGone)) {
      for (const g of this.glyphs) {
        if (isGone(g)) {
          this.refs.delete(g.id);
        }
      }
      this.glyphs = this.glyphs.filter((g) => !isGone(g));
      this.onChange?.();
    }
    this.raf = moving || resizing ? requestAnimationFrame(this.tick) : 0;
  }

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
  let slot = 0;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i];
    if (t?.digit) {
      t.slot = slot++;
    }
  }
  return { tokens, width: measure.offsetWidth };
}

function CursivePhraseMorph({ text }) {
  const [shown, setShown] = useState(text);
  const [phase, setPhase] = useState("idle");

  useEffect(() => {
    if (text === shown) return;
    setPhase("out");
    const id = setTimeout(() => {
      setShown(text);
      setPhase("in");
      requestAnimationFrame(() => setPhase("idle"));
    }, 110);
    return () => clearTimeout(id);
  }, [text, shown]);

  return (
    <span
      style={{
        display: "inline-block",
        opacity: phase === "out" ? 0 : 1,
        transform:
          phase === "out"
            ? "translate3d(0, -6px, 0) scale(0.97)"
            : phase === "in"
            ? "translate3d(0, 6px, 0) scale(0.97)"
            : "translate3d(0, 0, 0) scale(1)",
        transition:
          "opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1.15, 0.36, 1)",
        willChange: "opacity, transform"
      }}
    >
      {shown}
    </span>
  );
}

function MorphLayer({ text, reducedRef }) {
  const isCursive = hasArabicScript(text);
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
    if (isCursive) return;
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!(live && root && measure)) return;
    engine.em = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
    engine.reduced = reducedRef.current;
    const { tokens, width } = measureTokens(measure, text);
    engine.update(tokens, width);
    setViews(engine.views());
    engine.kick();
  }, [engine, live, text, reducedRef, isCursive]);

  useEffect(() => {
    if (isCursive) return;
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!(live && root && measure)) return;
    const observer = new ResizeObserver(() => {
      engine.em = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
      const { tokens, width } = measureTokens(measure, text);
      engine.place(tokens, width);
    });
    observer.observe(measure);
    return () => observer.disconnect();
  }, [engine, live, text, isCursive]);

  if (isCursive) {
    return <CursivePhraseMorph text={text} />;
  }

  return (
    <span className="relative inline-block align-baseline" ref={rootRef}>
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
        <span aria-hidden="true">
          {chars.map((char, i) => (
            <span key={i}>{char}</span>
          ))}
        </span>
      )}
    </span>
  );
}

/* Decode Layer ---------------------------------------------------------- */

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=<>/";
const LOWER = "abcdefghijklmnopqrstuvwxyz#%&*+=<>/";
const DIGITS = "0123456789";
const SWAP_EVERY = 0.05;
const FLASH_FOR = 0.05;

function poolFor(char) {
  if (isDigit(char)) return DIGITS;
  return char.toLowerCase() === char ? LOWER : UPPER;
}

const randomFrom = (pool) =>
  pool[Math.floor(Math.random() * pool.length)] ?? "";

function writeCell(cell, char) {
  const node = cell?.firstChild;
  if (node && node.nodeValue !== char) {
    node.nodeValue = char;
  }
}

function stepCell(cell, t) {
  if (cell.state === "flash") {
    if (t >= cell.lockAt + FLASH_FOR) {
      cell.el.removeAttribute("data-flash");
      cell.state = "done";
    }
    return;
  }
  if (t >= cell.lockAt) {
    writeCell(cell.el, cell.char);
    cell.el.removeAttribute("data-scramble");
    cell.el.setAttribute("data-flash", "");
    cell.state = "flash";
    return;
  }
  if (t >= cell.swapAt) {
    writeCell(cell.el, randomFrom(poolFor(cell.char)));
    cell.swapAt = t + SWAP_EVERY;
  }
}

function DecodeLayer({ text, running, reducedRef }) {
  const isCursive = hasArabicScript(text);
  const chars = splitGraphemes(text);
  const hostRef = useRef(null);
  const shownRef = useRef(null);

  useEffect(() => {
    if (isCursive) return;
    const host = hostRef.current;
    if (!(host && running)) return;
    const next = splitGraphemes(text);
    const previous = shownRef.current;
    shownRef.current = next;
    const els = Array.from(host.children);
    els.forEach((el, i) => {
      writeCell(el, next[i] ?? "");
      el.removeAttribute("data-scramble");
      el.removeAttribute("data-flash");
    });
    const changed = next
      .map((char, i) => ({ char, i }))
      .filter(({ char, i }) => !isBlank(char) && previous?.[i] !== char);
    if (changed.length === 0) return;
    if (reducedRef.current) {
      host.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 160,
        easing: "ease-out"
      });
      return;
    }
    const stagger = Math.min(0.05, 0.75 / changed.length);
    const cells = [];
    changed.forEach(({ char, i }, rank) => {
      const el = els[i];
      if (el) {
        el.setAttribute("data-scramble", "");
        cells.push({
          el,
          char,
          lockAt: 0.15 + rank * stagger,
          swapAt: 0,
          state: "scramble"
        });
      }
    });
    let raf = 0;
    let start = 0;
    const tick = (now) => {
      start ||= now;
      const t = (now - start) / 1000;
      for (const cell of cells) {
        stepCell(cell, t);
      }
      raf = cells.every((c) => c.state === "done")
        ? 0
        : requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      for (const cell of cells) {
        writeCell(cell.el, cell.char);
        cell.el.removeAttribute("data-scramble");
        cell.el.removeAttribute("data-flash");
      }
    };
  }, [text, running, reducedRef, isCursive]);

  if (isCursive) {
    return <CursivePhraseMorph text={text} />;
  }

  return (
    <span aria-hidden="true" className="font-mono" ref={hostRef}>
      {chars.map((char, i) => (
        <span
          className="inline-block w-[1ch] text-center"
          key={i}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

/* Component ------------------------------------------------------------- */

const DynamicText = ({
  mode = "morph",
  text,
  words,
  interval,
  loop,
  onComplete,
  className
}) => {
  const list = (words ?? DEFAULT_WORDS[mode]).map(toGreeting);
  const count = list.length;
  const hold = interval ?? DEFAULT_INTERVAL[mode];
  const repeat = loop ?? mode !== "cycle";
  const controlled = text !== undefined;
  const rootRef = useRef(null);
  const reducedRef = useReducedMotionRef();
  const running = useRunning(rootRef);
  const [step, setStep] = useState(0);
  const index = repeat ? step % Math.max(count, 1) : Math.min(step, count - 1);
  const isLast = index === count - 1;
  const isDone = !(controlled || repeat) && isLast;
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (controlled || isDone || !running || count < 2) return;
    const id = setTimeout(
      () => setStep((s) => s + 1),
      holdFor(mode, index, count, hold)
    );
    return () => clearTimeout(id);
  }, [controlled, isDone, running, count, mode, index, hold]);

  useEffect(() => {
    if (isDone) {
      onCompleteRef.current?.();
    }
  }, [isDone]);

  const current = controlled ? { text } : (list[index] ?? { text: "" });

  return (
    <span
      className={cn(
        "inline-block whitespace-pre tabular-nums",
        className
      )}
      lang={current.lang}
      ref={rootRef}
    >
      <span aria-live={controlled ? "polite" : "off"} className="sr-only">
        {current.text}
      </span>
      {mode === "decode" ? (
        <DecodeLayer
          reducedRef={reducedRef}
          running={running}
          text={current.text}
        />
      ) : (
        <MorphLayer reducedRef={reducedRef} text={current.text} />
      )}
    </span>
  );
};

export default DynamicText;