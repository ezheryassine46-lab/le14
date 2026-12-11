import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";
import { UI_TEXT, getLocalizedItemName, formatTableLabel } from "../data/translations";
import { playPaperTear } from "../utils/soundEffects";

const SLOT_Y = 58;
// Slower, authentic thermal receipt print speed (smooth 1x)
const LINE = 14;
const FEED_RATE = 18;
const LINE_PAUSE = 0.095;
const LINE_JITTER = 0.06;
const STEP = 1 / 120;
const GRAVITY = 1550;
const DAMPING = 0.996;
const MAX_PULL = 18;
const TEAR_DRAG = 68;
const TEAR_SPEED = 850;
const GLIDE = 0.32;
const REST_EPSILON = 0.02;
const HOLD_DURATION_MS = 1400;

const BARS = [
  2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1,
  3, 1, 1, 2, 2, 1, 1, 3, 1, 2
];

function damp(distance, max) {
  return max * (1 - Math.exp(-distance / max));
}

function haptic(ms = 12) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}

function turn(px, py, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [px * cos - py * sin, px * sin + py * cos];
}

function lockPageScroll(locked) {
  if (typeof document === "undefined") return;
  document.body.style.overflow = locked ? "hidden" : "";
  document.documentElement.style.overscrollBehavior = locked ? "none" : "";
}

function Receipt({
  merchant,
  orderCode,
  table,
  date,
  items,
  total,
  lang,
  canCancel,
  onCancelOrder
}) {
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="px-5 pt-6 pb-7 font-mono text-xs text-zinc-900 leading-[18px]"
    >
      <p className="font-luxury text-center font-bold text-xl tracking-wider text-zinc-900">
        {merchant}
      </p>
      <p className="text-center text-zinc-700 font-bold mt-0.5 tabular-nums">
        {table} • #{orderCode}
      </p>
      <p className="text-center text-[11px] text-zinc-500 tabular-nums">{date}</p>

      <p
        aria-hidden="true"
        className="my-2 overflow-hidden whitespace-nowrap text-zinc-400"
      >
        {"- ".repeat(35)}
      </p>

      <div className="space-y-1.5">
        {items.map((item, idx) => {
          const itemName = getLocalizedItemName(item, lang);
          return (
            <div key={`${item.name}-${idx}`}>
              <p className="flex justify-between gap-2 font-bold text-zinc-900">
                <span className="truncate">
                  <span className="tabular-nums mx-1">{item.quantity}×</span>
                  {itemName}
                </span>
                <span className="tabular-nums shrink-0">
                  {item.subtotal} {t.currency}
                </span>
              </p>
              {item.sugar && (
                <p className="text-[11px] text-zinc-600 px-2">• {item.sugar}</p>
              )}
            </div>
          );
        })}
      </div>

      <p
        aria-hidden="true"
        className="my-2 overflow-hidden whitespace-nowrap text-zinc-400"
      >
        {"- ".repeat(35)}
      </p>

      <p className="mt-1 flex justify-between font-extrabold text-sm text-zinc-950">
        <span>{t.totalLabel}</span>
        <span className="tabular-nums">
          {total} {t.currency}
        </span>
      </p>

      {/* Cancel button directly on receipt too */}
      {canCancel && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onCancelOrder?.();
          }}
          className="mt-3 w-full py-1.5 rounded-lg border border-red-600/35 bg-red-600/10 text-red-800 text-[11px] font-extrabold hover:bg-red-600/20"
        >
          {t.cancelOrderBtn}
        </button>
      )}

      <div aria-hidden="true" className="mt-3.5 flex h-6 justify-center gap-px">
        {BARS.map((width, i) => (
          <span
            className={i % 2 ? "bg-transparent" : "bg-zinc-900"}
            key={`bar-${i}`}
            style={{ width }}
          />
        ))}
      </div>
      <p className="mt-2 text-center text-[11px] text-zinc-500">{t.thanksReceipt}</p>
    </div>
  );
}

const TOOTH = 8;
const edge = (side) =>
  `conic-gradient(from ${side === "bottom" ? "-45deg at 50% 100%" : "135deg at 50% 0"}, #0000, #000 1deg 89deg, #0000 90deg) 50% ${side === "bottom" ? "100%" : "0"} / ${TOOTH}px ${TOOTH / 2}px repeat-x`;
const FILL = `linear-gradient(#000 0 0) 0 ${TOOTH / 2}px / 100% calc(100% - ${TOOTH}px) no-repeat`;
const MASK_RESTING = `${edge("bottom")}, linear-gradient(#000 0 0) 0 0 / 100% calc(100% - ${TOOTH / 2}px) no-repeat`;
const MASK_TORN = `${edge("top")}, ${edge("bottom")}, ${FILL}`;

export default function ReceiptPrinter({
  order,
  lang = "ar",
  reprintTrigger = 0,
  onCancelConfirmed,
  onTearComplete
}) {
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const [phase, setPhase] = useState("idle");
  const [torn, setTorn] = useState(false);

  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const holdRafRef = useRef(null);
  const holdStartRef = useRef(null);

  const cardRef = useRef(null);
  const paperRef = useRef(null);
  const printerRef = useRef(null);

  const sim = useRef({
    phase: "idle",
    width: 0,
    height: 0,
    slotX: 0,
    cx: 0,
    cy: 0,
    pcx: 0,
    pcy: 0,
    angle: 0,
    spin: 0,
    hx: 0,
    hy: 0,
    hingeX: 0,
    hingeY: 0,
    hidden: 0,
    feedTarget: 0,
    pause: 0,
    pointerId: -1,
    grabX: 0,
    grabY: 0,
    startX: 0,
    startY: 0,
    samples: [],
    raf: 0,
    last: 0,
    carry: 0,
    busy: 0,
    visible: true
  });

  useEffect(() => {
    const paperEl = paperRef.current;
    if (!paperEl) return;
    const preventScroll = (e) => {
      if (sim.current.pointerId >= 0) {
        e.preventDefault();
      }
    };
    paperEl.addEventListener("touchmove", preventScroll, { passive: false });
    return () => {
      paperEl.removeEventListener("touchmove", preventScroll);
      lockPageScroll(false);
    };
  }, [order?.id, reprintTrigger]);

  const setPhaseBoth = useCallback((next) => {
    sim.current.phase = next;
    sim.current.busy = 1;
    setPhase(next);
  }, []);

  const draw = useCallback(() => {
    const s = sim.current;
    const paper = paperRef.current;
    if (!paper) return;
    const [ox, oy] = turn(s.width / 2, s.height / 2, s.angle);
    const left = s.slotX - s.width / 2;
    const tx = s.cx - ox - left;
    const ty = s.cy - oy - SLOT_Y;
    paper.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) rotate(${s.angle.toFixed(4)}rad)`;
  }, []);

  const hangAt = useCallback((angle) => {
    const s = sim.current;
    const [dx, dy] = turn(
      s.width / 2 - s.hingeX,
      s.height / 2 - s.hingeY,
      angle
    );
    return [s.hx + dx, s.hy + dy];
  }, []);

  const placeAtSlot = useCallback(
    (pull) => {
      const s = sim.current;
      s.hingeX = s.width / 2;
      s.hingeY = 0;
      s.hx = s.slotX;
      s.hy = SLOT_Y + pull;
      const [cx, cy] = hangAt(0);
      s.cx = cx;
      s.cy = cy;
      s.pcx = cx;
      s.pcy = cy;
      s.angle = 0;
    },
    [hangAt]
  );

  const stepPrinting = useCallback(
    (dt) => {
      const s = sim.current;
      if (s.pause > 0) {
        s.pause -= dt;
      } else if (s.feedTarget > 0) {
        s.feedTarget = Math.max(0, s.feedTarget - LINE);
        s.pause = LINE_PAUSE + Math.random() * LINE_JITTER;
      }
      s.hidden += (s.feedTarget - s.hidden) * Math.min(1, FEED_RATE * dt);
      if (Math.abs(s.hidden - s.feedTarget) < 0.05) {
        s.hidden = s.feedTarget;
      }
      placeAtSlot(-s.hidden);
      const printer = printerRef.current;
      if (printer) {
        const buzz = s.pause > 0 ? 0 : Math.sin(performance.now() / 12) * 0.4;
        printer.style.transform = `translate3d(${buzz.toFixed(2)}px,0,0)`;
      }
      if (s.hidden === 0 && s.feedTarget === 0) {
        if (printer) printer.style.transform = "";
        setPhaseBoth("hanging");
        return 0;
      }
      return 1;
    },
    [placeAtSlot, setPhaseBoth]
  );

  const stepPendulum = useCallback(() => {
    const s = sim.current;
    const vx = (s.cx - s.pcx) * DAMPING;
    const vy = (s.cy - s.pcy) * DAMPING;
    s.pcx = s.cx;
    s.pcy = s.cy;
    s.cx += vx;
    s.cy += vy + GRAVITY * STEP * STEP;
    const rod = Math.hypot(s.width / 2 - s.hingeX, s.height / 2 - s.hingeY);
    const dx = s.cx - s.hx;
    const dy = s.cy - s.hy;
    const dist = Math.hypot(dx, dy) || 1;
    s.cx = s.hx + (dx / dist) * rod;
    s.cy = s.hy + (dy / dist) * rod;
    const rest = Math.atan2(s.height / 2 - s.hingeY, s.width / 2 - s.hingeX);
    s.angle = Math.atan2(s.cy - s.hy, s.cx - s.hx) - rest;
    return Math.abs(vx) + Math.abs(vy);
  }, []);

  const stepFalling = useCallback(() => {
    const s = sim.current;
    let vx = (s.cx - s.pcx) * DAMPING;
    const vy = (s.cy - s.pcy) * DAMPING;
    vx += Math.sin(s.angle) * Math.max(vy, 0) * GLIDE * STEP * 10;
    s.pcx = s.cx;
    s.pcy = s.cy;
    s.cx += vx;
    s.cy += vy + GRAVITY * STEP * STEP;
    s.angle += s.spin * STEP;
    s.spin *= 0.995;
    const card = cardRef.current;
    const floor =
      (card?.clientHeight ?? 440) + Math.hypot(s.width, s.height) / 2;
    return s.cy > floor ? 0 : 1;
  }, []);

  const stepPhysics = useCallback(
    (elapsed) => {
      const s = sim.current;
      s.carry += elapsed;
      while (s.carry >= STEP) {
        s.carry -= STEP;
        if (s.phase === "falling") {
          s.busy = stepFalling();
        } else if (s.phase === "hanging" || s.phase === "held") {
          s.busy = stepPendulum();
        }
      }
      return s.busy;
    },
    [stepFalling, stepPendulum]
  );

  const finishFall = useCallback(() => {
    lockPageScroll(false);
    setPhaseBoth("idle");
    onTearComplete?.();
  }, [setPhaseBoth, onTearComplete]);

  const tick = useCallback(
    (now) => {
      const s = sim.current;
      s.raf = 0;
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP;
      s.last = now;
      const busy =
        s.phase === "printing" ? stepPrinting(elapsed) : stepPhysics(elapsed);
      draw();
      if (s.phase === "falling" && busy === 0) {
        finishFall();
        s.last = 0;
        return;
      }
      const keepGoing =
        s.phase === "printing" ||
        s.phase === "falling" ||
        s.pointerId >= 0 ||
        busy > REST_EPSILON;
      if (keepGoing && s.visible) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.last = 0;
      }
    },
    [draw, finishFall, stepPhysics, stepPrinting]
  );

  const wake = useCallback(() => {
    const s = sim.current;
    if (!s.raf && s.visible) {
      s.raf = requestAnimationFrame(tick);
    }
  }, [tick]);

  const measure = useCallback(() => {
    const s = sim.current;
    const card = cardRef.current;
    const paper = paperRef.current;
    if (!(card && paper)) return;
    s.width = paper.offsetWidth;
    s.height = paper.offsetHeight;
    s.slotX = card.clientWidth / 2;
  }, []);

  const print = useCallback(() => {
    const s = sim.current;
    measure();
    setTorn(false);
    s.hidden = s.height;
    s.feedTarget = s.height;
    s.pause = 0.25;
    placeAtSlot(-s.hidden);
    draw();
    setPhaseBoth("printing");
    wake();
  }, [draw, measure, placeAtSlot, setPhaseBoth, wake]);

  const tear = useCallback(
    (held) => {
      setTorn(true);
      haptic(14);
      playPaperTear();
      const printer = printerRef.current;
      printer?.animate(
        [
          { transform: "translate3d(0,2px,0)" },
          { transform: "translate3d(0,0,0)" }
        ],
        { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      setPhaseBoth(held ? "held" : "falling");
      wake();
    },
    [setPhaseBoth, wake]
  );

  useEffect(() => {
    if (!order?.id) return;
    const id = requestAnimationFrame(() => print());
    return () => {
      cancelAnimationFrame(id);
      cancelAnimationFrame(sim.current.raf);
      sim.current.raf = 0;
    };
  }, [order?.id, reprintTrigger, print]);

  const startHold = () => {
    setIsHolding(true);
    holdStartRef.current = performance.now();

    const loop = (now) => {
      const pct = Math.min(100, ((now - holdStartRef.current) / HOLD_DURATION_MS) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        setIsHolding(false);
        setHoldProgress(0);
        onCancelConfirmed?.();
        return;
      }
      holdRafRef.current = requestAnimationFrame(loop);
    };
    holdRafRef.current = requestAnimationFrame(loop);
  };

  const stopHold = () => {
    setIsHolding(false);
    setHoldProgress(0);
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
  };

  if (!order) return null;

  const isPending = order.status === "pending";
  const isConfirmed = order.status === "confirmed";
  const canCancel = isPending || isConfirmed;
  const shortCode = String(order.id || "1401").slice(-4).toUpperCase();
  const dateStr = order.createdAt
    ? new Date(order.createdAt).toLocaleTimeString("fr-MA", {
        hour: "2-digit",
        minute: "2-digit"
      })
    : "";

  const localPoint = (event) => {
    const rect = cardRef.current?.getBoundingClientRect();
    return rect
      ? { x: event.clientX - rect.left, y: event.clientY - rect.top }
      : { x: 0, y: 0 };
  };

  const toSheet = (x, y) => {
    const s = sim.current;
    const [ox, oy] = turn(s.width / 2, s.height / 2, s.angle);
    const cornerX = s.cx - ox;
    const cornerY = s.cy - oy;
    return turn(x - cornerX, y - cornerY, -s.angle);
  };

  const handlePointerDown = (event) => {
    const s = sim.current;
    if (
      s.phase !== "hanging" ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    lockPageScroll(true);

    const { x, y } = localPoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    s.pointerId = event.pointerId;
    s.startX = x;
    s.startY = y;
    const [gx, gy] = toSheet(x, y);
    s.grabX = gx;
    s.grabY = gy;
    s.samples = [{ t: event.timeStamp, x, y }];
    wake();
  };

  const dragAttached = (x, y) => {
    const s = sim.current;
    const pull = damp(Math.max(0, y - s.startY), MAX_PULL);
    s.hingeX = s.width / 2;
    s.hingeY = 0;
    s.hx = s.slotX;
    s.hy = SLOT_Y + pull;
    const reach = Math.max(s.grabY, 24);
    const angle = -Math.atan2(x - s.slotX - (s.grabX - s.width / 2), reach);
    const [cx, cy] = hangAt(angle * 0.7);
    s.pcx = s.cx;
    s.pcy = s.cy;
    s.cx = cx;
    s.cy = cy;
    s.angle = angle * 0.7;
  };

  const handlePointerMove = (event) => {
    const s = sim.current;
    if (s.pointerId !== event.pointerId) return;
    const { x, y } = localPoint(event);
    s.samples.push({ t: event.timeStamp, x, y });
    if (s.samples.length > 5) s.samples.shift();

    if (s.phase === "hanging") {
      if (y - s.startY > TEAR_DRAG) {
        s.hingeX = s.grabX;
        s.hingeY = s.grabY;
        s.hx = x;
        s.hy = y;
        tear(true);
      } else {
        dragAttached(x, y);
      }
    } else if (s.phase === "held") {
      s.hx = x;
      s.hy = y;
    }
    wake();
  };

  const releaseVelocity = () => {
    const s = sim.current;
    const first = s.samples[0];
    const last = s.samples.at(-1) ?? first;
    const dt = Math.max((last.t - first.t) / 1000, 0.016);
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
  };

  const handlePointerUp = (event) => {
    const s = sim.current;
    if (s.pointerId !== event.pointerId) return;
    s.pointerId = -1;
    lockPageScroll(false);

    const { vx, vy } = releaseVelocity();
    if (s.phase === "held") {
      const prevAngle = s.angle;
      stepPendulum();
      s.spin = (s.angle - prevAngle) / STEP + vx * 0.002;
      s.pcx = s.cx - vx * STEP * 0.6;
      s.pcy = s.cy - vy * STEP * 0.6;
      setPhaseBoth("falling");
    } else if (s.phase === "hanging" && vy > TEAR_SPEED) {
      s.pcx = s.cx - vx * STEP * 0.5;
      s.pcy = s.cy - vy * STEP * 0.5;
      s.spin = vx * 0.004;
      tear(false);
    } else if (s.phase === "hanging") {
      s.hy = SLOT_Y;
      s.pcx = s.cx;
      s.pcy = s.cy;
    }
    wake();
  };

  let statusLabel = t.pullToTear;
  if (phase === "printing") statusLabel = t.printing;
  else if (isPending) statusLabel = t.waitingBarman;

  return (
    <div
      dir="ltr"
      className="fixed bottom-3 left-0 right-0 z-40 flex flex-col items-center px-4 pointer-events-none"
    >
      <div
        ref={cardRef}
        className="relative h-[26rem] w-80 select-none overflow-hidden rounded-3xl pointer-events-none"
      >
        {/* Hanging Thermal Receipt Paper */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0",
            torn ? "overflow-visible" : "overflow-hidden"
          )}
          style={{ top: SLOT_Y }}
        >
          <div
            ref={paperRef}
            onLostPointerCapture={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            role="document"
            className={cn(
              "pointer-events-auto absolute top-0 w-64 bg-[#F6F2E9] shadow-[0_18px_40px_rgba(0,0,0,0.9)] select-none",
              phase === "hanging" && "cursor-grab active:cursor-grabbing",
              phase === "held" && "cursor-grabbing",
              phase === "idle" && torn && "invisible"
            )}
            style={{
              left: "50%",
              marginLeft: "-8rem",
              transformOrigin: "0 0",
              transform: "translate3d(0,-100%,0)",
              mask: torn ? MASK_TORN : MASK_RESTING,
              WebkitMask: torn ? MASK_TORN : MASK_RESTING,
              touchAction: "none"
            }}
          >
            {!torn && (
              <span
                aria-hidden="true"
                className="absolute inset-x-1 top-1 border-zinc-400 border-t-2 border-dotted"
              />
            )}

            <Receipt
              merchant="CAFÉ LE 14"
              orderCode={shortCode}
              table={formatTableLabel(order.table, lang)}
              date={dateStr}
              items={order.items || []}
              total={order.total || 0}
              lang={lang}
              canCancel={canCancel}
              onCancelOrder={onCancelConfirmed}
            />
          </div>
        </div>

        {/* Thermal Printer Housing Slot */}
        <div
          ref={printerRef}
          dir={lang === "ar" ? "rtl" : "ltr"}
          className="pointer-events-auto absolute inset-x-3 top-0 h-[58px] rounded-2xl border border-[#C8A252]/45 bg-[#141312]/95 backdrop-blur-xl shadow-2xl px-4 pt-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  isConfirmed ? "bg-[#2DD4BF]" : "bg-[#C8A252] animate-ping"
                )}
              />
              <span className="font-bold text-[#F5F1E8]">
                {isConfirmed ? t.preparingNow : statusLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {canCancel && (
                <button
                  type="button"
                  onMouseDown={startHold}
                  onMouseUp={stopHold}
                  onMouseLeave={stopHold}
                  onTouchStart={startHold}
                  onTouchEnd={stopHold}
                  onTouchCancel={stopHold}
                  className="relative px-2 py-1 rounded-lg bg-red-500/15 border border-red-500/40 overflow-hidden text-[11px] font-bold text-red-300"
                >
                  <span
                    style={{ width: `${holdProgress}%` }}
                    className="absolute inset-y-0 right-0 bg-red-500/35 pointer-events-none"
                  />
                  <span className="relative z-10">
                    {isHolding ? t.keepHolding : t.holdCancel}
                  </span>
                </button>
              )}

              {phase === "hanging" && (
                <button
                  type="button"
                  onClick={() => tear(false)}
                  className="text-[11px] font-bold text-[#C8A252] hover:underline"
                >
                  {t.tearBtn}
                </button>
              )}
            </div>
          </div>
          <div className="absolute inset-x-7 bottom-2 h-1.5 rounded-full bg-[#070708] border border-white/10" />
        </div>
      </div>
    </div>
  );
}