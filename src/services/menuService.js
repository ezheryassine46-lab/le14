import { initializeApp, getApps } from "firebase/app";
import { getDatabase, ref, onValue, push, set, update, remove, query, orderByChild, startAt, runTransaction } from "firebase/database";
import { REAL_CAFE_MENU } from "../data/realMenu";

const cleanEnv = (v) => (typeof v === "string" ? v.replace(/^["']|["']$/g, "").trim() : "");

const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  databaseURL: cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_URL),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID)
};

function getSingletonDb() {
  if (globalThis.__LE14_RTDB__) return globalThis.__LE14_RTDB__;
  const existingDefault = getApps().find((a) => a.name === "[DEFAULT]");
  const app = existingDefault || (getApps().length ? getApps()[0] : initializeApp(firebaseConfig));
  const instance = getDatabase(app);
  globalThis.__LE14_RTDB__ = instance;
  return instance;
}

export const db = getSingletonDb();
const __LE14_RECENT_ORDERS = new Map();

function sanitizeForFirebase(value) {
  return JSON.parse(
    JSON.stringify(value, (_, v) => (v === undefined ? null : v))
  );
}

const LE14_MENU_KEY = "le14_custom_menu_v1";

export function getActiveMenu() {
  let list = REAL_CAFE_MENU;
  try {
    const saved = localStorage.getItem(LE14_MENU_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
    }
  } catch {}
  return list
    .filter((item) => item && item.available !== false)
    .map((item) => ({
      ...item,
      price: Number.isFinite(Number(item.price)) ? Number(item.price) : 10
    }));
}

export function saveCustomMenu(items) {
  localStorage.setItem(LE14_MENU_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("le14_menu_updated"));
}

export function resetCustomMenu() {
  localStorage.removeItem(LE14_MENU_KEY);
  window.dispatchEvent(new Event("le14_menu_updated"));
}


function normalizeCatalog(data) {
    if (!data) return REAL_CAFE_MENU;
    if (data.empty === true) return [];

    const raw = data.items;

    const list = Array.isArray(raw)
        ? raw
        : raw && typeof raw === "object"
            ? Object.values(raw)
            : REAL_CAFE_MENU;

    return list
        .filter(item => item && item.id)
        .map(item => ({
            ...item,
            price: Number(item.price),
            available: item.available !== false
        }));
}

export function subscribeToMenu(callback) {
    callback(getActiveMenu());

    return onValue(ref(db, "menuCatalog"), snap => {
        callback(
            normalizeCatalog(snap.val())
                .filter(item => item.available !== false)
        );
    }, err => console.error("[MENU_READ]", err));
}

export function subscribeToAdminMenu(callback, onError) {
    return onValue(
        ref(db, "menuCatalog"),
        snap => callback(normalizeCatalog(snap.val())),
        onError
    );
}

export async function publishAdminMenu(items) {
    const clean = items.map(item => {
        const price = Number(
            String(item.price).trim().replace(",", ".")
        );

        if (!item.id || !Number.isFinite(price) || price <= 0) {
            throw new Error(
                "Prix invalide : " + (item.nameFr || item.name || item.id)
            );
        }

        return { ...item, price };
    });

    await set(ref(db, "menuCatalog"), sanitizeForFirebase({
        items: clean,
        empty: clean.length === 0,
        updatedAt: Date.now()
    }));

    return clean;
}

export function subscribeToOrders(callback) {
  return onValue(
    ref(db, "orders"),
    (snap) => {
      const val = snap.val() || {};
      const list = Object.entries(val).map(([id, data]) => ({ id, ...data }));
      callback(list);
    },
    (err) => {
      console.error("[LE14_ORDERS_SUB_ERROR]", err?.code, err?.message);
    }
  );
}

export function subscribeToActiveOrder(orderId, callback) {
  if (!orderId) {
    callback(null);
    return () => {};
  }
  const cleanId = typeof orderId === "object" ? orderId.id : orderId;
  return onValue(ref(db, `orders/${cleanId}`), (snap) => {
    if (snap.exists()) {
      const merged = {
        ...(__LE14_RECENT_ORDERS.get(cleanId) || {}),
        id: cleanId,
        ...snap.val()
      };
      __LE14_RECENT_ORDERS.set(cleanId, merged);
      callback(merged);
    } else if (__LE14_RECENT_ORDERS.has(cleanId)) {
      callback(__LE14_RECENT_ORDERS.get(cleanId));
    } else {
      callback(null);
    }
  });
}

export async function createOrder(arg1, arg2, arg3, arg4) {
  let baseOrder = {};
  if (arg1 && typeof arg1 === "object" && !Array.isArray(arg1)) {
    baseOrder = { ...arg1 };
  } else {
    baseOrder = {
      table: arg1 ?? "Table 1",
      tableNumber: arg1 ?? 1,
      items: Array.isArray(arg2) ? arg2 : [],
      total: Number(arg3) || 0,
      ...(arg4 && typeof arg4 === "object" ? arg4 : {})
    };
  }

  const newRef = push(ref(db, "orders"));
  const payload = sanitizeForFirebase({
    ...baseOrder,
    id: newRef.key,
    status: baseOrder.status || "pending",
    createdAt: baseOrder.createdAt || Date.now()
  });

  __LE14_RECENT_ORDERS.set(newRef.key, payload);
  if (typeof window !== "undefined") window.__LE14_TICKET_OPENED_AT = Date.now();
  await set(newRef, payload);
  return newRef.key;
}

export const createTableOrder = createOrder;

export async function updateOrderStatus(orderId, status, extra = {}) {
  const cleanId = typeof orderId === "object" ? orderId?.id : orderId;
  if (!cleanId) return;
  await update(
    ref(db, `orders/${cleanId}`),
    sanitizeForFirebase({
      status,
      updatedAt: Date.now(),
      ...extra
    })
  );
}

export async function cancelOrder(orderId) {
  return updateOrderStatus(orderId, "cancelled", { cancelledAt: Date.now() });
}

export async function deleteOrder(orderId) {
  const cleanId = typeof orderId === "object" ? orderId?.id : orderId;
  if (!cleanId) return;
  await remove(ref(db, `orders/${cleanId}`));
}


function tableNumberOf(value) {
  const n = String(value ?? "").match(/[0-9]+/);
  if (!n) throw new Error("Invalid table number");
  const number = Number(n[0]);
  if (number < 1 || number > 999)
    throw new Error("Invalid table number");
  return String(number);
}

export function subscribeToAllBlockedTables(callback, onError) {
  return onValue(ref(db,"orders"),snap => {
    const list = Object.entries(snap.val() || {})
      .filter(([key,value]) =>
        key.startsWith("_block_table_") &&
        value?.status === "blocked"
      )
      .map(([key,value]) => ({
        ...value,
        key,
        tableNumber: value.tableNumber,
        tableLabel: "Table " + value.tableNumber
      }));
    callback(list);
  },onError);
}

export function subscribeToBlockedTables(callback) {
  return subscribeToAllBlockedTables(list => {
    callback(Object.fromEntries(
      list.map(item => [item.key,item])
    ));
  });
}

export function subscribeToTableBlock(tableId,callback) {
  const number = tableNumberOf(tableId);
  return onValue(
    ref(db,"orders/_block_table_"+number),
    snap => callback(snap.exists() ? snap.val() : null)
  );
}

export async function blockTableInDb(tableId,reason="manual") {
  const number = tableNumberOf(tableId);

  await set(ref(db,"orders/_block_table_"+number),{
    status:"blocked",
    blocked:true,
    type:"table_block",
    tableNumber:number,
    blockedAt:Date.now(),
    reason:String(reason)
  });
}

export async function unblockTableInDb(tableId) {
  const number = tableNumberOf(tableId);
  await remove(ref(db,"orders/_block_table_"+number));
}

export async function toggleMenuItemAvailability(id,available) {
  return saveAdminProduct(id,{
    available:Boolean(available)
  });
}

export const subscribeToOrder = subscribeToActiveOrder;


export function subscribeToAdminAnalytics(days, callback, onError) {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const request = query(
        ref(db, "orders"),
        orderByChild("createdAt"),
        startAt(since.getTime())
    );

    return onValue(request, snap => {
        const list = Object.entries(snap.val() || {})
            .map(([id, data]) => ({ ...data, id }))
            .filter(order => !order.id.startsWith("_block_table_"));

        callback(list);
    }, onError);
}


export async function saveAdminProduct(id, changes) {
  const clean = { ...changes };
  delete clean.id;

  if ("price" in clean) {
    clean.price = Number(String(clean.price).replace(",", "."));

    if (!Number.isFinite(clean.price) || clean.price <= 0) {
      throw new Error("Enter a valid price");
    }
  }

  const result = await runTransaction(
    ref(db, "menuCatalog"),
    current => {
      const items = normalizeCatalog(current);
      const index = items.findIndex(i => i.id === id);

      if (index === -1) return;

      const next = items.map(i =>
        i.id === id ? { ...i, ...clean } : i
      );

      return sanitizeForFirebase({
        items: next,
        empty: false,
        updatedAt: Date.now()
      });
    },
    { applyLocally: false }
  );

  if (!result.committed) {
    throw new Error("Product no longer exists");
  }

  return normalizeCatalog(result.snapshot.val());
}

export function subscribeToAdminConnection(callback) {
  return onValue(ref(db, ".info/connected"), snap => {
    callback(snap.val() === true);
  });
}
