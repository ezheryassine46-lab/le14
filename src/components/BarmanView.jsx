import React, { useState, useEffect, useMemo, useRef } from "react";
import { getDatabase, ref, onValue } from "firebase/database";
import {
  subscribeToMenu,
  toggleMenuItemAvailability,
  updateOrderStatus,
  subscribeToAllBlockedTables,
  unblockTableInDb,
  blockTableInDb
} from "../services/menuService";
import { cn } from "../utils/cn";
import { getLocalizedItemName, formatTableLabel } from "../data/translations";
import { unlockAudio, playOrderAccepted } from "../utils/soundEffects";
import TransparentLogo from "./TransparentLogo";

const BARMAN_CONFIRM_GRACE_MS = 4000;

export default function BarmanView() {
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [blockedTables, setBlockedTables] = useState([]);
  const [activeTab, setActiveTab] = useState("orders");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [manualTableNum, setManualTableNum] = useState("1");
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [busyItemId, setBusyItemId] = useState(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const prevPendingIdsRef = useRef(null);

  useEffect(() => {
    const hasPending = orders.some((o) => o.status === "pending");
    if (!hasPending) return;
    const timer = setInterval(() => setNowTs(Date.now()), 250);
    return () => clearInterval(timer);
  }, [orders]);

  useEffect(() => {
    const db = getDatabase();
    const ordersRef = ref(db, "orders");

    const unsub = onValue(ordersRef, (snap) => {
      const raw = snap.val() || {};
      const list = Object.entries(raw)
        .filter(
          ([id, val]) =>
            val &&
            val.type !== "table_block" &&
            !String(id).startsWith("_block_table_")
        )
        .map(([id, val]) => ({
          id,
          ...(val || {})
        }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const currentPendingIds = new Set(
        list.filter((o) => o.status === "pending").map((o) => o.id)
      );

      if (prevPendingIdsRef.current !== null) {
        let hasNewPending = false;
        currentPendingIds.forEach((id) => {
          if (!prevPendingIdsRef.current.has(id)) {
            hasNewPending = true;
          }
        });
        if (hasNewPending && soundEnabled) {
          playOrderAccepted();
        }
      }
      prevPendingIdsRef.current = currentPendingIds;
      setOrders(list);
    });

    return () => unsub();
  }, [soundEnabled]);

  useEffect(() => {
    const unsub = subscribeToAllBlockedTables((list) => {
      setBlockedTables(Array.isArray(list) ? list : []);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToMenu((items) => {
      setMenu(Array.isArray(items) ? items : []);
    });
    return () => unsub();
  }, []);

  const handleOrderAction = async (orderId, nextStatus) => {
    if (!orderId || busyOrderId) return;
    unlockAudio();
    setBusyOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
    } catch (err) {
      console.error("Order update error:", err);
      alert("Erreur lors de la mise à jour de la commande.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleToggleItemAvailable = async (item) => {
    const targetKey = item?.dbKey ?? item?.id;
    if (!targetKey || busyItemId) return;
    setBusyItemId(targetKey);
    try {
      await toggleMenuItemAvailability(targetKey, item.available === false);
    } catch (err) {
      console.error("Menu availability error:", err);
      alert("تعذر تحديث حالة المنتج — تأكد من نشر Firebase Rules");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleManualBlock = async (e) => {
    e.preventDefault();
    const cleanNum = String(manualTableNum || "1").replace(/\D/g, "") || "1";
    try {
      await blockTableInDb(`طاولة ${cleanNum}`, "barman_manual");
    } catch (err) {
      console.error("Block table error:", err);
      alert("Impossible de bloquer la table — vérifiez les règles Firebase.");
    }
  };

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === "pending" || o.status === "confirmed"
      ),
    [orders]
  );

  const recentHistory = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            o.status === "completed" ||
            o.status === "rejected" ||
            o.status === "refused" ||
            o.status === "cancelled"
        )
        .slice(0, 12),
    [orders]
  );

  const pendingCount = useMemo(
    () => activeOrders.filter((o) => o.status === "pending").length,
    [activeOrders]
  );

  return (
    <div
      dir="ltr"
      onPointerDownCapture={unlockAudio}
      className="min-h-screen bg-[#09090A] text-[#F5F1E8] pb-20 selection:bg-[#C8A252] selection:text-[#09090A]"
    >
      <header className="sticky top-0 z-30 bg-[#0D0C0B]/95 backdrop-blur-xl border-b border-white/10 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TransparentLogo
              alt="Café Le 14"
              className="w-10 h-10 object-contain"
            />
            <div>
              <h1 className="font-luxury text-lg font-bold text-[#C8A252] leading-tight">
                Café Le 14 • Comptoir Barman
              </h1>
              <p className="text-[11px] text-[#9C9386]">
                {pendingCount > 0
                  ? `${pendingCount} commande(s) en attente`
                  : "Toutes les commandes sont à jour"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setSoundEnabled((s) => !s);
              }}
              className={cn(
                "px-3 py-1.5 rounded-full border text-xs font-extrabold transition-colors",
                soundEnabled
                  ? "bg-[#C8A252]/15 border-[#C8A252]/45 text-[#C8A252]"
                  : "bg-white/5 border-white/10 text-[#9C9386]"
              )}
            >
              {soundEnabled ? "Son: ON" : "Son: OFF"}
            </button>

            <a
              href="/"
              className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs font-bold text-[#D8D0C5] hover:bg-white/10"
            >
              Menu Client
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-6">
        {/* Blocked Tables Panel */}
        <section className="rounded-2xl border border-white/10 bg-[#121110] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "w-2.5 h-2.5 rounded-full",
                  blockedTables.length > 0
                    ? "bg-red-500 animate-pulse"
                    : "bg-emerald-400"
                )}
              />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#E8CFA0]">
                Contrôle des Tables ({blockedTables.length} bloquée
                {blockedTables.length > 1 ? "s" : ""})
              </h2>
            </div>

            <form
              onSubmit={handleManualBlock}
              className="flex items-center gap-1.5"
            >
              <span className="text-[11px] text-[#9C9386]">Table #</span>
              <input
                type="number"
                min="1"
                max="99"
                value={manualTableNum}
                onChange={(e) => setManualTableNum(e.target.value)}
                className="w-14 px-2 py-1 rounded-lg bg-[#09090A] border border-white/15 text-xs font-bold text-center text-[#F5F1E8] outline-none focus:border-[#C8A252]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-[11px] font-extrabold hover:bg-red-500/30 active:scale-95 transition-transform"
              >
                Bloquer
              </button>
            </form>
          </div>

          {blockedTables.length === 0 ? (
            <p className="text-xs text-[#8E867B]">
              Aucune table bloquée actuellement.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {blockedTables.map((blk) => (
                <div
                  key={blk.key}
                  className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-red-950/40 border border-red-500/40"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[#F5F1E8]">
                      Table {blk.tableNumber} • {blk.tableLabel}
                    </p>
                    <p className="text-[10px] text-red-300">
                      Bloquée (annulations / refus)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => unblockTableInDb(blk.key)}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] text-xs font-extrabold active:scale-95 transition-transform shadow"
                  >
                    فك الحظر • Débloquer
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#141312] border border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={cn(
              "py-2.5 rounded-xl text-xs font-extrabold transition-all",
              activeTab === "orders"
                ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A]"
                : "text-[#9C9386] hover:text-[#F5F1E8]"
            )}
          >
            Commandes en direct ({activeOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className={cn(
              "py-2.5 rounded-xl text-xs font-extrabold transition-all",
              activeTab === "menu"
                ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A]"
                : "text-[#9C9386] hover:text-[#F5F1E8]"
            )}
          >
            Disponibilité Menu ({menu.length})
          </button>
        </div>

        {/* Live Orders View */}
        {activeTab === "orders" ? (
          <div className="space-y-6">
            {activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121110] p-10 text-center">
                <p className="text-sm font-bold text-[#9C9386]">
                  Aucune commande active pour le moment.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeOrders.map((order) => {
                  const items = Array.isArray(order.items)
                    ? order.items
                    : Object.values(order.items || {});
                  const isPending = order.status === "pending";
                  const shortId = String(order.id).slice(-4).toUpperCase();
                  const createdAt = Number(order.createdAt) || 0;
                  const elapsedMs = Math.max(0, nowTs - createdAt);
                  const remainingSec = isPending
                    ? Math.max(
                        0,
                        Math.ceil((BARMAN_CONFIRM_GRACE_MS - elapsedMs) / 1000)
                      )
                    : 0;
                  const canConfirm = remainingSec === 0;

                  const timeStr = new Date(
                    createdAt || Date.now()
                  ).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                  });

                  return (
                    <div
                      key={order.id}
                      className={cn(
                        "rounded-2xl border p-4 flex flex-col justify-between transition-all",
                        isPending
                          ? "bg-[#171410] border-[#C8A252]/60 shadow-[0_12px_32px_rgba(200,162,82,0.12)]"
                          : "bg-[#101C1D] border-teal-500/40"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                          <div>
                            <span className="text-sm font-extrabold text-[#F5F1E8]">
                              {formatTableLabel(order.table || "1", "fr")}
                            </span>
                            <span className="text-[11px] text-[#9C9386] ml-2 font-mono">
                              #{shortId} • {timeStr}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase",
                              isPending
                                ? "bg-[#C8A252]/20 text-[#E8CFA0] border border-[#C8A252]/40"
                                : "bg-teal-500/20 text-teal-300 border border-teal-500/40"
                            )}
                          >
                            {isPending ? "En attente" : "Confirmée • Verrouillée"}
                          </span>
                        </div>

                        <div className="py-3 space-y-2">
                          {items.map((item, idx) => (
                            <div
                              key={`${item.name}-${idx}`}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <div>
                                <p className="font-bold text-[#F5F1E8]">
                                  <span className="text-[#C8A252] mr-1.5">
                                    {item.quantity}×
                                  </span>
                                  {getLocalizedItemName(item, "fr")}
                                </p>
                                {item.sugar && (
                                  <p className="text-[11px] text-[#9C9386] pl-4">
                                    • {item.sugar}
                                  </p>
                                )}
                              </div>

                              <span className="font-mono font-bold text-[#D8D0C5] shrink-0">
                                {item.subtotal} DH
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-3">
                        <div className="flex items-center justify-between text-sm font-extrabold">
                          <span className="text-[#9C9386]">Total</span>
                          <span className="text-[#C8A252] tabular-nums">
                            {order.total || 0} DH
                          </span>
                        </div>

                        {isPending ? (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={busyOrderId === order.id}
                              onClick={() =>
                                handleOrderAction(order.id, "rejected")
                              }
                              className="py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-extrabold hover:bg-red-500/25 active:scale-95 transition-transform"
                            >
                              Refuser
                            </button>

                            <button
                              type="button"
                              disabled={!canConfirm || busyOrderId === order.id}
                              onClick={() =>
                                handleOrderAction(order.id, "confirmed")
                              }
                              className={cn(
                                "py-2.5 rounded-xl text-xs font-extrabold transition-all tabular-nums",
                                canConfirm
                                  ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] active:scale-95 shadow"
                                  : "bg-white/10 text-[#9C9386] cursor-not-allowed"
                              )}
                            >
                              {canConfirm
                                ? "Accepter"
                                : `Accepter (${remainingSec}s)`}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() =>
                              handleOrderAction(order.id, "completed")
                            }
                            className="w-full py-2.5 rounded-xl bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-extrabold hover:bg-teal-500/30 active:scale-95 transition-transform"
                          >
                            Marquer comme servie ✓
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {recentHistory.length > 0 && (
              <div className="pt-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#8E867B] mb-2.5">
                  Historique récent
                </h3>
                <div className="space-y-1.5">
                  {recentHistory.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#121110] border border-white/[0.06] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#D8D0C5]">
                          {formatTableLabel(ord.table || "1", "fr")}
                        </span>
                        <span className="text-[#8E867B] font-mono">
                          #{String(ord.id).slice(-4).toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#C8A252]">
                          {ord.total || 0} DH
                        </span>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold",
                            ord.status === "completed"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-red-500/15 text-red-300"
                          )}
                        >
                          {ord.status === "completed"
                            ? "Servie"
                            : "Refusée/Annulée"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {menu.map((item) => {
              const uniqueKey = item.dbKey || item.id;
              const isAvailable = item.available !== false;
              const isBusy = busyItemId === uniqueKey;
              return (
                <div
                  key={uniqueKey}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#121110] border border-white/10"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#F5F1E8] truncate">
                      {getLocalizedItemName(item, "fr")}
                    </p>
                    <p className="text-[11px] text-[#8E867B]">
                      {item.price} DH • {item.category || "Menu"}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleItemAvailable(item)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 transition-colors active:scale-95",
                      isAvailable
                        ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-300"
                        : "bg-red-500/15 border border-red-500/40 text-red-300",
                      isBusy && "opacity-50"
                    )}
                  >
                    {isAvailable ? "Disponible" : "Épuisé"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}