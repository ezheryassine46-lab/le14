import React, { useState, useEffect, useRef } from "react";
import {
  subscribeToTodayOrders,
  updateOrderStatus,
  verifyBarmanPinWithFirebase,
  updateBarmanPinInFirebase
} from "../services/menuService";
import { playLoudOrderBell } from "../utils/sound";
import RollingNumber from "./RollingNumber";

function LiveTimer({ createdAt }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - (createdAt || Date.now())) / 1000))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - (createdAt || Date.now())) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");
  const isLate = elapsed >= 180;

  return (
    <span
      className={`tabular-nums text-xs px-2.5 py-1 rounded-lg font-bold ${
        isLate
          ? "bg-red-500/20 text-red-300 border border-red-500/40"
          : "bg-white/[0.08] text-[#F5F1E8]"
      }`}
    >
      {mins}:{secs}
    </span>
  );
}

export default function BarmanView() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem("le14_barman_unlocked") === "1"
  );
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [checkingPin, setCheckingPin] = useState(false);

  const [orders, setOrders] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [newPinValue, setNewPinValue] = useState("");
  const [pinSavedMsg, setPinSavedMsg] = useState("");

  const prevPendingIdsRef = useRef(null);

  useEffect(() => {
    if (!unlocked) return;
    const unsub = subscribeToTodayOrders((list) => {
      setOrders(list);
      const pendingIds = new Set(
        list.filter((o) => o.status === "pending").map((o) => o.id)
      );
      if (prevPendingIdsRef.current !== null) {
        let hasNew = false;
        pendingIds.forEach((id) => {
          if (!prevPendingIdsRef.current.has(id)) hasNew = true;
        });
        if (hasNew && soundEnabled) {
          playLoudOrderBell();
        }
      }
      prevPendingIdsRef.current = pendingIds;
    });
    return () => unsub();
  }, [unlocked, soundEnabled]);

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  useEffect(() => {
    if (!unlocked || !soundEnabled || pendingCount === 0) return;
    const reminder = setInterval(() => {
      playLoudOrderBell();
    }, 10000);
    return () => clearInterval(reminder);
  }, [unlocked, soundEnabled, pendingCount]);

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    if (!pinInput.trim() || checkingPin) return;
    setCheckingPin(true);
    setPinError("");

    try {
      const valid = await verifyBarmanPinWithFirebase(pinInput);
      if (valid) {
        sessionStorage.setItem("le14_barman_unlocked", "1");
        setUnlocked(true);
        setPinInput("");
        playLoudOrderBell();
      } else {
        setPinError("رمز PIN غير صحيح");
        setPinInput("");
        setShakeKey((k) => k + 1);
      }
    } catch {
      setPinError("تعذر الاتصال بقاعدة البيانات");
      setShakeKey((k) => k + 1);
    } finally {
      setCheckingPin(false);
    }
  };

  const handleLockScreen = () => {
    sessionStorage.removeItem("le14_barman_unlocked");
    setUnlocked(false);
  };

  const handleSaveNewPin = async (e) => {
    e.preventDefault();
    try {
      await updateBarmanPinInFirebase(newPinValue);
      setPinSavedMsg("تم تحديث الرمز في Firebase");
      setNewPinValue("");
      setTimeout(() => {
        setPinSavedMsg("");
        setShowPinModal(false);
      }, 1400);
    } catch {
      setPinSavedMsg("أدخل 4 أرقام على الأقل");
    }
  };

  // ==================== PIN LOCK SCREEN (WITH HORIZONTAL SHAKE) ====================
  if (!unlocked) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#09090A] text-[#F5F1E8] flex items-center justify-center p-6"
      >
        <form
          key={shakeKey}
          onSubmit={handlePinSubmit}
          className={`w-full max-w-xs rounded-2xl bg-[#141312] border border-white/[0.12] p-7 text-center shadow-2xl ${
            shakeKey > 0 ? "animate-shake border-red-500/50" : ""
          }`}
        >
          <p className="text-[11px] tracking-[0.25em] text-[#C8A252] uppercase">CAFÉ LE 14</p>
          <h1 className="text-xl font-bold mt-1">كونطوار البارمان</h1>
          <p className="text-xs text-[#9C9386] mt-1 mb-6">أدخل رمز الدخول السري</p>

          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            autoFocus
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="••••"
            className="w-full text-center text-3xl tracking-[0.5em] py-3.5 rounded-xl bg-[#09090A] border border-white/[0.12] focus:border-[#C8A252] outline-none mb-3 tabular-nums"
          />

          {pinError && <p className="text-xs text-red-400 mb-3">{pinError}</p>}

          <button
            type="submit"
            disabled={checkingPin}
            className="w-full py-3.5 rounded-xl bg-[#C8A252] text-[#09090A] font-bold text-sm active:scale-95 transition-transform disabled:opacity-50"
          >
            {checkingPin ? "جاري التحقق..." : "دخول"}
          </button>
        </form>
      </div>
    );
  }

  // ==================== BARMAN POS DASHBOARD ====================
  const pendingOrders = orders.filter((o) => o.status === "pending");
  const confirmedOrders = orders.filter((o) => o.status === "confirmed");
  const completedToday = orders.filter((o) => o.status === "completed");
  const todayRevenue = completedToday.reduce((sum, o) => sum + (o.total || 0), 0);

  const activeTablesSet = new Set(
    [...pendingOrders, ...confirmedOrders].map((o) => o.table)
  );

  return (
    <div dir="rtl" className="min-h-screen bg-[#09090A] text-[#F5F1E8] p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.08]">
          <div>
            <p className="text-[11px] tracking-[0.25em] text-[#C8A252] uppercase">
              CAFÉ LE 14 • BARISTA POS
            </p>
            <h1 className="text-xl font-bold mt-0.5">إدارة طلبات الطاولات</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(true);
                playLoudOrderBell();
              }}
              className="px-3.5 py-2 rounded-xl text-xs bg-[#C8A252] text-[#09090A] font-bold active:scale-95 transition-transform"
            >
              تست الجرس 🔔
            </button>

            {/* Bouncy Spring Toggle Switch for Sound */}
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141312] border border-white/[0.08] text-xs"
            >
              <span className="text-[#9C9386]">الجرس</span>
              <span
                className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                  soundEnabled ? "bg-[#C8A252]" : "bg-white/15"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-[#09090A] spring-switch ${
                    soundEnabled ? "-translate-x-4" : "translate-x-0"
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="px-3 py-2 rounded-xl text-xs bg-[#141312] border border-white/[0.08] text-[#9C9386] hover:text-[#F5F1E8]"
            >
              تغيير PIN
            </button>

            <button
              type="button"
              onClick={handleLockScreen}
              className="px-3 py-2 rounded-xl text-xs bg-[#141312] border border-white/[0.08] text-[#9C9386] hover:text-red-300"
            >
              قفل 🔒
            </button>
          </div>
        </header>

        {/* Strong Visual Hierarchy: 1 Dominant Primary Metric + 3 Compact Secondary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6">
          <div className="md:col-span-5 rounded-2xl bg-[#141312] border border-[#C8A252]/50 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#C8A252]">طلبات بانتظار التأكيد الآن</p>
              <p className="text-[11px] text-[#9C9386] mt-0.5">تحتاج موافقة فورية</p>
            </div>
            <RollingNumber
              value={pendingOrders.length}
              className="text-4xl font-extrabold text-[#C8A252]"
            />
          </div>

          <div className="md:col-span-7 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#141312] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#9C9386]">قيد التحضير</p>
              <RollingNumber
                value={confirmedOrders.length}
                className="text-xl font-bold text-[#2DD4BF] mt-1"
              />
            </div>
            <div className="rounded-2xl bg-[#141312] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#9C9386]">مكتملة اليوم</p>
              <RollingNumber
                value={completedToday.length}
                className="text-xl font-bold text-[#F5F1E8] mt-1"
              />
            </div>
            <div className="rounded-2xl bg-[#141312] border border-white/[0.08] p-3.5">
              <p className="text-[11px] text-[#9C9386]">مداخيل اليوم</p>
              <RollingNumber
                value={todayRevenue}
                suffix="د.م."
                className="text-lg font-bold text-[#F5F1E8] mt-1"
              />
            </div>
          </div>
        </div>

        {/* Live Tables Occupancy Strip */}
        <div className="mb-6">
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {Array.from({ length: 20 }, (_, i) => `طاولة ${i + 1}`).map((t) => {
              const busy = activeTablesSet.has(t);
              return (
                <span
                  key={t}
                  className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold border tabular-nums ${
                    busy
                      ? "bg-[#C8A252]/15 border-[#C8A252] text-[#C8A252]"
                      : "bg-[#141312] border-white/[0.06] text-[#9C9386]/50"
                  }`}
                >
                  {t}
                </span>
              );
            })}
          </div>
        </div>

        {/* Two-Column KDS Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section>
            <h2 className="text-sm font-bold text-[#C8A252] mb-3">
              طلبات جديدة ({pendingOrders.length})
            </h2>

            {pendingOrders.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#141312] p-10 text-center text-xs text-[#9C9386]">
                لا توجد طلبات جديدة حالياً
              </div>
            ) : (
              <div className="space-y-3.5">
                {pendingOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-[#141312] border border-[#C8A252]/60 p-4"
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.08]">
                      <span className="px-3 py-1 rounded-lg bg-[#C8A252] text-[#09090A] font-extrabold text-xs">
                        {order.table}
                      </span>
                      <LiveTimer createdAt={order.createdAt} />
                    </div>

                    <ul className="space-y-2 mb-4">
                      {(order.items || []).map((it, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between bg-[#09090A] rounded-xl px-3 py-2 text-sm"
                        >
                          <div>
                            <span className="font-extrabold text-[#C8A252] ml-2 tabular-nums">
                              {it.quantity}×
                            </span>
                            <span className="font-bold">{it.name}</span>
                            {it.optionLabel && (
                              <span className="text-xs text-[#9C9386] mr-1.5">
                                ({it.optionLabel})
                              </span>
                            )}
                            {it.sugar && (
                              <span className="inline-block mr-2 px-2 py-0.5 rounded-lg bg-[#C8A252]/15 border border-[#C8A252]/30 text-[#C8A252] text-xs">
                                {it.sugar}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#9C9386] tabular-nums">
                            {it.subtotal} د.م.
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                      <span className="font-bold text-sm text-[#C8A252] tabular-nums">
                        {order.total} د.م.
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, "cancelled")}
                          className="px-3 py-2 rounded-xl bg-white/[0.04] border border-red-500/30 text-red-300 text-xs font-semibold"
                        >
                          رفض
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, "confirmed")}
                          className="px-5 py-2.5 rounded-xl bg-[#C8A252] text-[#09090A] font-extrabold text-xs active:scale-95 transition-transform"
                        >
                          قبول وتحضير ✓
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-sm font-bold text-[#2DD4BF] mb-3">
              قيد التحضير ({confirmedOrders.length})
            </h2>

            {confirmedOrders.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#141312] p-10 text-center text-xs text-[#9C9386]">
                لا توجد طلبات قيد التحضير
              </div>
            ) : (
              <div className="space-y-3.5">
                {confirmedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-[#141312] border border-[#1A5F63] p-4"
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.08]">
                      <span className="px-3 py-1 rounded-lg bg-[#1A5F63] text-[#F5F1E8] font-bold text-xs">
                        {order.table}
                      </span>
                      <LiveTimer createdAt={order.createdAt} />
                    </div>

                    <ul className="space-y-2 mb-4">
                      {(order.items || []).map((it, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between bg-[#09090A] rounded-xl px-3 py-2 text-sm"
                        >
                          <span>
                            <strong className="text-[#2DD4BF] ml-2 tabular-nums">
                              {it.quantity}×
                            </strong>
                            {it.name} {it.optionLabel ? `(${it.optionLabel})` : ""}
                            {it.sugar ? ` • ${it.sugar}` : ""}
                          </span>
                          <span className="text-xs text-[#9C9386] tabular-nums">
                            {it.subtotal} د.م.
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                      <span className="text-xs font-bold tabular-nums">{order.total} د.م.</span>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "completed")}
                        className="px-4 py-2 rounded-xl bg-[#1A5F63] hover:bg-[#22767B] text-[#F5F1E8] font-bold text-xs active:scale-95 transition-transform"
                      >
                        تم التقديم للطاولة ✓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {showPinModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowPinModal(false)}
        >
          <form
            onSubmit={handleSaveNewPin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-[#141312] border border-white/[0.12] p-6 text-center shadow-2xl"
          >
            <h3 className="text-sm font-bold mb-1">تغيير رمز PIN في Firebase</h3>
            <p className="text-xs text-[#9C9386] mb-4">أدخل الرمز الجديد (4 إلى 6 أرقام)</p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={newPinValue}
              onChange={(e) => setNewPinValue(e.target.value)}
              placeholder="2026"
              className="w-full text-center text-xl tracking-widest py-2.5 rounded-xl bg-[#09090A] border border-white/[0.12] mb-3 outline-none focus:border-[#C8A252] tabular-nums"
            />
            {pinSavedMsg && <p className="text-xs text-[#2DD4BF] mb-3">{pinSavedMsg}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#C8A252] text-[#09090A] font-bold text-xs"
            >
              حفظ الرمز
            </button>
          </form>
        </div>
      )}
    </div>
  );
}