import {
  ref,
  onValue,
  set,
  push,
  update,
  get,
  remove,
  query,
  orderByChild,
  startAt
} from "firebase/database";
import { db } from "../lib/firebase";
import { INITIAL_MENU_DATA } from "../data/initialMenu";

const MENU_CACHE_KEY = "le14_menu_cache_v2";

export function subscribeToMenu(callback) {
  // 1. Instant 0ms paint from localStorage cache if available
  try {
    const cached = localStorage.getItem(MENU_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        callback(parsed);
      }
    }
  } catch {
    // Ignore storage read errors
  }

  // 2. Live sync from Firebase in background
  const menuRef = ref(db, "menuItems");
  return onValue(
    menuRef,
    (snapshot) => {
      const data = snapshot.val();
      const rawStr = JSON.stringify(data || "");
      if (
        !data ||
        !rawStr.includes("italiano") ||
        !rawStr.includes("mousse_blanche")
      ) {
        set(menuRef, INITIAL_MENU_DATA).catch(console.error);
        localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(INITIAL_MENU_DATA));
        callback(INITIAL_MENU_DATA);
        return;
      }
      const list = (Array.isArray(data) ? data : Object.values(data)).filter(Boolean);
      try {
        localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(list));
      } catch {
        // Ignore quota errors
      }
      callback(list);
    },
    (error) => {
      console.error("Firebase menu error:", error);
      callback(INITIAL_MENU_DATA);
    }
  );
}

// Verifies PIN against Firebase without hardcoding any PIN in frontend source
export async function verifyBarmanPinWithFirebase(enteredPin) {
  const clean = String(enteredPin || "").trim();
  if (!clean) return false;

  try {
    const snap = await get(ref(db, "config/barmanPin"));
    if (snap.exists()) {
      return String(snap.val()).trim() === clean;
    }
  } catch {
    // Fallback when config/barmanPin has ".read": false
  }

  try {
    const checkId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const checkRef = ref(db, `pinChecks/${checkId}`);
    await set(checkRef, { pin: clean, ts: Date.now() });
    remove(checkRef).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export async function updateBarmanPinInFirebase(newPin) {
  const clean = String(newPin || "").trim();
  if (clean.length < 4) throw new Error("PIN_TOO_SHORT");
  await set(ref(db, "config/barmanPin"), clean);
}

export async function createTableOrder({ table, items, total }) {
  const ordersRef = ref(db, "orders");
  const newOrderRef = push(ordersRef);
  const orderPayload = {
    id: newOrderRef.key,
    table,
    items,
    total,
    status: "pending",
    createdAt: Date.now()
  };
  await set(newOrderRef, orderPayload);
  return newOrderRef.key;
}

export function subscribeToOrder(orderId, callback) {
  if (!orderId) return () => {};
  const orderRef = ref(db, `orders/${orderId}`);
  return onValue(orderRef, (snapshot) => {
    callback(snapshot.val());
  });
}

export async function updateOrderStatus(orderId, status) {
  if (!orderId) return;
  const orderRef = ref(db, `orders/${orderId}`);
  await update(orderRef, {
    status,
    updatedAt: Date.now()
  });
}

// Fetch only today's active/recent orders (prevents overfetching historical archive)
export function subscribeToTodayOrders(callback) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const todayQuery = query(
    ref(db, "orders"),
    orderByChild("createdAt"),
    startAt(startOfDay.getTime())
  );

  return onValue(todayQuery, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
      callback([]);
      return;
    }
    const ordersList = Object.entries(data)
      .map(([key, val]) => ({ ...val, id: val.id || key }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(ordersList);
  });
}