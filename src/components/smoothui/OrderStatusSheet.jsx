import React, { useCallback, useEffect, useRef, useState } from "react";
import { getLocalizedItemName } from "../../data/translations";

const cn = (...classes) => classes.filter(Boolean).join(" ");

// Where the paper comes out, from the top of the printer card.
const SLOT_Y = 74;
// The printer feeds a line at a time, with a short stop between lines.
const LINE = 15;
const FEED_RATE = 34;
const LINE_PAUSE = 0.055;
const LINE_JITTER = 0.05;
// Simulation, in px and seconds, on a fixed step.
const STEP = 1 / 120;
const GRAVITY = 2600;
const DAMPING = 0.996;
// While hanging from the slot, a pull stretches only this far, with
// growing resistance, and tears past this much drag.
const MAX_PULL = 18;
const TEAR_DRAG = 72;
// A sharp downward yank tears it too, in px per second.
const TEAR_SPEED = 900;
// A tilted sheet glides sideways as it falls.
const GLIDE = 0.35;
const REST_EPSILON = 0.02;

const BARS = [
  2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1,
  3, 1, 1, 2, 2, 1, 1, 3, 1, 2
];

const TOOTH = 8;
const edge = (side) =>
  `conic-gradient(from ${side === "bottom" ? "-45deg at 50% 100%" : "135deg at 50% 0"}, #0000, #000 1deg 89deg, #0000 90deg) 50% ${side === "bottom" ? "100%" : "0"} / ${TOOTH}px ${TOOTH / 2}px repeat-x`;
const FILL = `linear-gradient(#000 0 0) 0 ${TOOTH / 2}px / 100% calc(100% - ${TOOTH}px) no-repeat`;
const MASK_RESTING = `${edge("bottom")}, linear-gradient(#000 0 0) 0 0 / 100% calc(100% - ${TOOTH / 2}px) no-repeat`;
const MASK_TORN = `${edge("top")}, ${edge("bottom")}, ${FILL}`;

const LABELS = {
  ar: {
    printing: "جاري الطباعة…",
    pullToTear: "اسحب لتمزيق التذكرة",
    ready: "جاهز",
    pending: "في انتظار البارمان",
    confirmed: "قيد التحضير الآن",
    readyOrder: "جاهز للتقديم ✓",
    table: "طاولة",
    order: "طلب",
    total: "المجموع",
    thanks: "شكراً لزيارتكم • Café Le 14",
    reprint: "إعادة الطباعة",
    close: "إغلاق",
    tearA11y: "تمزيق التذكرة"
  },
  fr: {
    printing: "Impression…",
    pullToTear: "Tirer pour détacher",
    ready: "Prêt",
    pending: "En attente du barman",
    confirmed: "En préparation",
    readyOrder: "Prêt à servir ✓",
    table: "Table",
    order: "Commande",
    total: "Total",
    thanks: "Merci de votre visite • Café Le 14",
    reprint: "Réimprimer",
    close: "Fermer",
    tearA11y: "Détacher le ticket"
  },
  en: {
    printing: "Printing…",
    pullToTear: "Pull down to tear",
    ready: "Ready",
    pending: "Awaiting barman",
    confirmed: "Preparing now",
    readyOrder: "Ready to serve ✓",
    table: "Table",
    order: "Order",
    total: "Total",
    thanks: "Thank you, come again • Café Le 14",
    reprint: "Print again",
    close: "Close",
    tearA11y: "Tear off receipt"
  },
  it: {
    printing: "Stampa…",
    pullToTear: "Tira per strappare",
    ready: "Pronto",
    pending: "In attesa del barman",
    confirmed: "In preparazione",
    readyOrder: "Pronto ✓",
    table: "Tavolo",
    order: "Ordine",
    total: "Totale",
    thanks: "Grazie della visita • Café Le 14",
    reprint: "Ristampa",
    close: "Chiudi",
    tearA11y: "Strappa ricevuta"
  }
};

function damp(distance, max) {
  return max * (1 - Math.exp(-distance / max));
}

function haptic(ms = 8) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {}
  }
}

function turn(px, py, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [px * cos - py * sin, px * sin + py * cos];
}

function formatDateTime(ts) {
  const d = ts ? new Date(ts) : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function ReceiptSheet({
  merchant,
  orderCode,
  tableLabel,
  dateStr,
  items,
  total,
  currency,
  lang,
  labels
}) {
  return (
    <div
      dir="ltr"
      className="px-5 pt-5 pb-7 font-mono text-[11px] text-zinc-800 leading-[15px]"
    >
      <p className="text-center font-bold text-xs tracking-[0.2em] text-zinc-900">
        {merchant}
      </p>
      <p className="text-center text-[9px] tracking-[0.16em] text-zinc-500 mt-0.5">
        SALON DE THÉ • LOUNGE
      </p>
      <p className="text-center text-zinc-500 mt-1.5">{dateStr}</p>
      <p className="text-center font-semibold text-zinc-700">
        {tableLabel} • #{orderCode}
      </p>

      <p
        aria-hidden="true"
        className="my-[7px] overflow-hidden whitespace-nowrap text-zinc-400"
      >
        {"- ".repeat(40)}
      </p>

      <div className="space-y-1">
        {items.map((item, idx) => {
          const qty = Number(item.quantity) || 1;
          const unit = Number(item.unitPrice ?? item.price ?? 0);
          const lineSum = item.subtotal != null ? Number(item.subtotal) : unit * qty;
          const name = getLocalizedItemName(item, lang) || item.name || "Article";
          return (
            <div key={item.draftKey || `${item.id || idx}_${idx}`}>
              <p className="flex justify-between gap-2 text-zinc-800">
                <span className="truncate font-medium">
                  {qty} × {name}
                </span>
                <span className="tabular-nums shrink-0 font-semibold">
                  {lineSum.toFixed(0)} {currency}
                </span>
              </p>
              {item.sugar && (
                <p className="text-[10px] text-zinc-500 pl-3 truncate">
                  ↳ {item.sugar}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <p
        aria-hidden="true"
        className="my-[7px] overflow-hidden whitespace-nowrap text-zinc-400"
      >
        {"- ".repeat(40)}
      </p>

      <p className="mt-1 flex justify-between font-bold text-[13px] text-zinc-900">
        <span>{labels.total}</span>
        <span className="tabular-nums">
          {Number(total || 0).toFixed(0)} {currency}
        </span>
      </p>

      <div className="mt-2.5 pt-2 border-t border-dashed border-zinc-300 text-center text-[10px] text-zinc-500">
        Wi-Fi: <span className="font-semibold text-zinc-700">14_2.4G</span>
      </div>

      <div aria-hidden="true" className="mt-3 flex h-8 justify-center gap-px">
        {BARS.map((width, i) => (
          <span
            className={i % 2 ? "bg-transparent" : "bg-zinc-800"}
            key={`bar-${i}`}
            style={{ width }}
          />
        ))}
      </div>

      <p className="mt-2.5 text-center text-[10px] text-zinc-500">
        {labels.thanks}
      </p>
    </div>
  );
}

export default function OrderStatusSheet(props) {
  const orderObj = props.order || props.liveOrder || props.activeOrder || props.currentOrder || props.receiptOrder || props.data || null;
  const isHidden = props.ticketHidden === true || props.hidden === true || props.isOpen === false || props.open === false || props.visible === false || props.show === false;

  const lang = props.lang || "ar";
  const labels = LABELS[lang] || LABELS.ar;
  const currency = props.currency || props.t?.currency || "DH";
  const onClose = props.onClose || props.onHide || props.onDismiss || props.onCloseTicket;

  const [phase, setPhase] = useState("idle");
  const [torn, setTorn] = useState(false);

  const cardRef = useRef(null);
  const paperRef = useRef(null);
  const printerRef = useRef(null);
  const printButtonRef = useRef(null);
  const tearButtonRef = useRef(null);
  const keyboardFocus = useRef(false);
  const printedOrderKeyRef = useRef(null);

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
    visible: true,
    reduceMotion: false
  });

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
        const buzz = s.pause > 0 ? 0 : Math.sin(performance.now() / 9) * 0.4;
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
      (card?.clientHeight ?? 500) + Math.hypot(s.width, s.height) / 2;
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
    setPhaseBoth("idle");
  }, [setPhaseBoth]);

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
    if (s.reduceMotion) {
      placeAtSlot(0);
      draw();
      setPhaseBoth("hanging");
      return;
    }
    s.hidden = s.height;
    s.feedTarget = s.height;
    s.pause = 0.22;
    placeAtSlot(-s.hidden);
    draw();
    setPhaseBoth("printing");
    wake();
  }, [draw, measure, placeAtSlot, setPhaseBoth, wake]);

  const tear = useCallback(
    (held) => {
      const s = sim.current;
      setTorn(true);
      haptic(14);
      const printer = printerRef.current;
      printer?.animate?.(
        [
          { transform: "translate3d(0,1.5px,0)" },
          { transform: "translate3d(0,0,0)" }
        ],
        { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      );
      if (s.reduceMotion) {
        setPhaseBoth("idle");
        return;
      }
      setPhaseBoth(held ? "held" : "falling");
      wake();
    },
    [setPhaseBoth, wake]
  );

  // Auto-print whenever the modal opens for an order
  useEffect(() => {
    if (!orderObj || isHidden) {
      printedOrderKeyRef.current = null;
      cancelAnimationFrame(sim.current.raf);
      sim.current.raf = 0;
      return;
    }

    const s = sim.current;
    s.visible = true;
    s.reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const orderKey = orderObj.id || String(orderObj.createdAt || "current");
    const rafId = requestAnimationFrame(() => {
      measure();
      placeAtSlot(-s.height);
      draw();
      if (printedOrderKeyRef.current !== orderKey) {
        printedOrderKeyRef.current = orderKey;
        print();
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [orderObj, isHidden, draw, measure, placeAtSlot, print]);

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
    const last = s.samples[s.samples.length - 1] ?? first;
    const dt = Math.max((last.t - first.t) / 1000, 0.016);
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
  };

  const handlePointerUp = (event) => {
    const s = sim.current;
    if (s.pointerId !== event.pointerId) return;
    s.pointerId = -1;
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

  useEffect(() => {
    if (!keyboardFocus.current) return;
    if (phase === "hanging") {
      tearButtonRef.current?.focus({ preventScroll: true });
    } else if (phase === "idle") {
      keyboardFocus.current = false;
      printButtonRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const handleTearKey = () => {
    const s = sim.current;
    if (s.phase === "hanging") {
      keyboardFocus.current = true;
      s.spin = 1.2;
      s.pcy = s.cy - 3;
      tear(false);
    }
  };

  if (!orderObj || isHidden) return null;

  const items = Array.isArray(orderObj.items) ? orderObj.items : [];
  const total =
    orderObj.total ??
    items.reduce(
      (sum, it) =>
        sum + (Number(it.unitPrice ?? it.price ?? 0) * (Number(it.quantity) || 1)),
      0
    );

  const rawId = String(orderObj.id || "1401");
  const shortOrderCode =
    orderObj.orderNumber ||
    rawId.replace(/[^a-zA-Z0-9]/g, "").slice(-5).toUpperCase();

  const tableNum = orderObj.tableNumber ?? orderObj.table ?? "1";
  const tableLabel =
    props.displayTable ||
    (String(tableNum).toLowerCase().includes("table") ||
    String(tableNum).includes("طاولة")
      ? String(tableNum)
      : `${labels.table} ${tableNum}`);

  const orderStatus = String(orderObj.status || "pending").toLowerCase();
  const isConfirmed =
    orderStatus === "confirmed" || orderStatus === "preparing";
  const isReady = orderStatus === "ready" || orderStatus === "completed";

  const liveBadgeText = isReady
    ? labels.readyOrder
    : isConfirmed
    ? labels.confirmed
    : labels.pending;

  const busy = phase === "printing";
  let statusText = labels.ready;
  if (busy) statusText = labels.printing;
  else if (phase === "hanging") statusText = labels.pullToTear;

  const safeClose = () => {
    if (
      typeof window !== "undefined" &&
      Date.now() - (window.__LE14_TICKET_OPENED_AT || 0) < 900
    ) {
      return;
    }
    onClose?.();
  };

  return (
    <div
      onClick={safeClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 backdrop-blur-md p-4 select-none"
    >
      {/* Top-right explicit close button */}
      <button
        type="button"
        aria-label={labels.close}
        onClick={(e) => {
          e.stopPropagation();
          onClose?.();
        }}
        className="fixed top-5 right-5 z-[90] w-10 h-10 rounded-full border border-white/15 bg-[#141311]/90 text-[#F5F2EB] flex items-center justify-center text-sm font-bold shadow-lg active:scale-90 transition-transform"
      >
        ✕
      </button>

      {/* KokonutUI Thermal Receipt Printer Housing + Physics Sheet */}
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="relative h-[34rem] max-h-[82svh] w-[316px] sm:w-[336px] select-none overflow-hidden rounded-3xl border border-white/15 bg-[#141311] text-[#F5F2EB] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
      >
        {/* Paper Slot Viewport */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0",
            torn ? "overflow-visible" : "overflow-hidden"
          )}
          style={{ top: SLOT_Y }}
        >
          <div
            ref={paperRef}
            role="document"
            aria-label={`Receipt from Café Le 14, order ${shortOrderCode}`}
            onLostPointerCapture={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{
              left: "50%",
              width: "16rem",
              marginLeft: "-8rem",
              transformOrigin: "0 0",
              transform: "translate3d(0,-100%,0)",
              mask: torn ? MASK_TORN : MASK_RESTING,
              WebkitMask: torn ? MASK_TORN : MASK_RESTING,
              touchAction: "none"
            }}
            className={cn(
              "absolute top-0 bg-[#FAF8F4] shadow-[0_2px_4px_rgba(0,0,0,0.18),0_14px_30px_-10px_rgba(0,0,0,0.45)]",
              phase === "hanging" && "cursor-grab active:cursor-grabbing",
              phase === "held" && "cursor-grabbing",
              phase === "idle" && torn && "invisible"
            )}
          >
            {!torn && (
              <span
                aria-hidden="true"
                className="absolute inset-x-1 top-1 border-zinc-400/80 border-t-2 border-dotted"
              />
            )}

            <ReceiptSheet
              merchant="CAFÉ LE 14"
              orderCode={shortOrderCode}
              tableLabel={tableLabel}
              dateStr={formatDateTime(orderObj.createdAt)}
              items={items}
              total={total}
              currency={currency}
              lang={lang}
              labels={labels}
            />
          </div>
        </div>

        {/* Thermal Printer Housing (Top Header with Live Barman Status + Slot) */}
        <div
          ref={printerRef}
          style={{ height: SLOT_Y }}
          className="absolute inset-x-0 top-0 border-b border-white/12 bg-[#1B1916] px-4 pt-3"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={cn(
                  "w-2 h-2 rounded-full shrink-0",
                  isReady
                    ? "bg-emerald-400"
                    : isConfirmed
                    ? "bg-[#C9A65B]"
                    : "bg-[#C9A65B] animate-pulse"
                )}
              />
              <span className="font-bold text-[11px] text-[#F5F2EB] truncate">
                {liveBadgeText}
              </span>
            </div>

            <span
              aria-live="polite"
              className="text-[11px] font-medium text-[#9E988E] shrink-0"
            >
              {statusText}
            </span>
          </div>

          {/* Physical Paper Feed Slot */}
          <div className="absolute inset-x-7 bottom-2.5 h-1.5 rounded-full bg-black border border-white/10" />
        </div>

        {phase === "hanging" && (
          <button
            ref={tearButtonRef}
            type="button"
            onClick={handleTearKey}
            className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:bottom-4 focus:rounded-full focus:bg-[#C9A65B] focus:px-3 focus:py-1.5 focus:text-[#16130E] focus:text-xs focus:font-bold"
          >
            {labels.tearA11y}
          </button>
        )}

        {/* Bottom Controls shown once the torn receipt falls off */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 flex items-center justify-center gap-2.5 p-5 transition-opacity duration-200 ease-out",
            phase === "idle" ? "opacity-100" : "pointer-events-none opacity-0"
          )}
        >
          <button
            ref={printButtonRef}
            type="button"
            disabled={phase !== "idle"}
            tabIndex={phase === "idle" ? 0 : -1}
            onClick={(event) => {
              keyboardFocus.current = event.detail === 0;
              print();
            }}
            className="rounded-full bg-[#C9A65B] px-4 py-2 font-bold text-xs text-[#16130E] outline-none transition-transform active:scale-95"
          >
            {labels.reprint}
          </button>

          <button
            type="button"
            tabIndex={phase === "idle" ? 0 : -1}
            onClick={() => onClose?.()}
            className="rounded-full border border-white/15 bg-white/10 px-4 py-2 font-semibold text-xs text-[#F5F2EB] outline-none transition-transform active:scale-95"
          >
            {labels.close}
          </button>
        </div>
      </div>
    </div>
  );
}
