import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getDatabase,
  ref,
  push,
  set,
  update,
  remove,
  onValue
} from "firebase/database";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function getDb() {
  return getDatabase(app);
}

function normalizeTableBlockKey(tableLabel) {
  const num = String(tableLabel || "1").replace(/\D/g, "") || "1";
  return `_block_table_${num}`;
}

export function subscribeToMenu(callback) {
  const db = getDb();
  const menuRef = ref(db, "menuItems");
  return onValue(
    menuRef,
    (snap) => {
      const raw = snap.val();
      if (!raw) {
        callback([]);
        return;
      }
      const list = Array.isArray(raw)
        ? raw
            .map((item, idx) =>
              item
                ? { dbKey: String(idx), id: item.id || String(idx), ...item }
                : null
            )
            .filter(Boolean)
        : Object.entries(raw)
            .filter(([, val]) => Boolean(val))
            .map(([key, val]) => ({ dbKey: key, id: val.id || key, ...val }));
      callback(list);
    },
    (err) => {
      console.error("Firebase menu error:", err);
      callback([]);
    }
  );
}

export async function toggleMenuItemAvailability(dbKey, nextAvailable) {
  const db = getDb();
  await update(ref(db, `menuItems/${dbKey}`), {
    available: Boolean(nextAvailable)
  });
}

export async function createTableOrder({ table, items, total }) {
  const db = getDb();
  const ordersRef = ref(db, "orders");
  const newOrderRef = push(ordersRef);
  await set(newOrderRef, {
    table,
    items,
    total: Number(total) || 0,
    status: "pending",
    createdAt: Date.now()
  });
  return newOrderRef.key;
}

export function subscribeToOrder(orderId, callback) {
  if (!orderId || String(orderId).startsWith("opt_")) {
    return () => {};
  }
  const db = getDb();
  const orderRef = ref(db, `orders/${orderId}`);
  return onValue(orderRef, (snap) => {
    const val = snap.val();
    callback(val ? { id: orderId, ...val } : null);
  });
}

export async function updateOrderStatus(orderId, status) {
  if (!orderId || String(orderId).startsWith("opt_")) return;
  const db = getDb();
  await update(ref(db, `orders/${orderId}`), {
    status,
    updatedAt: Date.now()
  });
}

export async function blockTableInDb(tableLabel, reason = "too_many_cancels") {
  const db = getDb();
  const key = normalizeTableBlockKey(tableLabel);
  const num = key.replace("_block_table_", "");
  await set(ref(db, `orders/${key}`), {
    type: "table_block",
    key,
    tableNumber: num,
    tableLabel: `طاولة ${num}`,
    reason,
    status: "blocked",
    blockedAt: Date.now(),
    expiresAt: Date.now() + 45 * 60 * 1000
  });
}

export async function unblockTableInDb(tableLabelOrKey) {
  const db = getDb();
  const key = String(tableLabelOrKey).startsWith("_block_table_")
    ? tableLabelOrKey
    : normalizeTableBlockKey(tableLabelOrKey);
  await remove(ref(db, `orders/${key}`));
}

export function subscribeToTableBlock(tableLabel, callback) {
  const db = getDb();
  const key = normalizeTableBlockKey(tableLabel);
  const blockRef = ref(db, `orders/${key}`);
  return onValue(
    blockRef,
    (snap) => {
      const val = snap.val();
      if (!val || val.status !== "blocked") {
        callback(null);
        return;
      }
      if (val.expiresAt && Date.now() > val.expiresAt) {
        remove(blockRef).catch(() => {});
        callback(null);
        return;
      }
      callback(val);
    },
    () => callback(null)
  );
}

export function subscribeToAllBlockedTables(callback) {
  const db = getDb();
  const ordersRef = ref(db, "orders");
  return onValue(
    ordersRef,
    (snap) => {
      const raw = snap.val() || {};
      const now = Date.now();
      const list = Object.entries(raw)
        .filter(([id, val]) => {
          if (!val) return false;
          const isBlock =
            val.type === "table_block" || id.startsWith("_block_table_");
          if (!isBlock || val.status !== "blocked") return false;
          return !val.expiresAt || val.expiresAt > now;
        })
        .map(([id, val]) => ({
          key: id,
          ...val
        }));
      callback(list);
    },
    () => callback([])
  );
}