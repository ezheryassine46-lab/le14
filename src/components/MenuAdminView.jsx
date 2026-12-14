import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import NumberFlow from "@number-flow/react";
import { REAL_CAFE_MENU } from "../data/realMenu";
import { cn } from "../utils/cn";
import {
  subscribeToAdminMenu,
  publishAdminMenu,
  subscribeToAdminAnalytics,
  saveAdminProduct,
  subscribeToAdminConnection
} from "../services/menuService";

const STORAGE_KEY = "le14_custom_menu_v1";

const CATEGORIES = [
  { id: "hot_drinks", label: "قهوة ومشروبات ساخنة (Cafés)" },
  { id: "juices", label: "عصائر وموهيتو (Jus & Mojitos)" },
  { id: "cold_drinks", label: "مشروبات باردة (Boissons Fraîches)" },
  { id: "breakfast_sweets", label: "فطور وحلويات (Petit-Déj & Douceurs)" },
  { id: "tacos", label: "طاكوس (Tacos)" },
  { id: "pizza", label: "بيتزا (Pizza)" },
  { id: "tajines", label: "طواجن (Tajines)" },
  { id: "burgers", label: "برغر (Burgers)" }
];

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}


export default function MenuAdminView() {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState("name");
  const [ready, setReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [editor, setEditor] = useState(null);

  const notify = message => {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  };

  useEffect(() => subscribeToAdminConnection(setConnected), []);

  useEffect(() => subscribeToAdminMenu(
    list => {
      setItems(list);
      setReady(true);
    },
    err => {
      setError(err.message);
      setReady(false);
    }
  ), []);

  useEffect(() => {
    const handler = e => {
      if (Object.keys(drafts).length || editor) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [drafts, editor]);

  const patch = (id, field, value) => {
    setDrafts(old => ({
      ...old,
      [id]: { ...old[id], [field]: value }
    }));
  };

  const discard = id => {
    setDrafts(old => {
      const next = { ...old };
      delete next[id];
      return next;
    });
  };

  const execute = async fn => {
    if (busy || !connected || !ready) return;

    setBusy(true);
    setError("");

    try {
      await fn();
    } catch (err) {
      setError(err.message);
      notify("Save failed");
    } finally {
      setBusy(false);
    }
  };

  const save = id => execute(async () => {
    if (!drafts[id]) return;

    await saveAdminProduct(id, drafts[id]);
    discard(id);
    notify("Product saved successfully");
  });

  const saveAll = () => execute(async () => {
    for (const [id, changes] of Object.entries(drafts)) {
      await saveAdminProduct(id, changes);
      discard(id);
    }

    notify("All changes saved");
  });

  const remove = id => {
    if (!window.confirm("Delete this product permanently?")) return;

    execute(async () => {
      await publishAdminMenu(items.filter(i => i.id !== id));
      discard(id);
      notify("Product deleted");
    });
  };

  const download = (filename, content, type) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportCSV = () => {
    const cell = value => {
      let text = String(value ?? "");
      if (/^[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };

    const rows = [
      ["ID", "Name", "Category", "Price MAD", "Available"],
      ...items.map(i => [
        i.id, i.nameFr || i.name, i.category,
        i.price, i.available !== false
      ])
    ];

    download(
      "le14-menu.csv",
      "\uFEFF" + rows.map(r => r.map(cell).join(";")).join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  const openNew = () => setEditor({
    id: "item_" + Date.now(),
    name: "",
    nameAr: "",
    nameFr: "",
    subtitle: "",
    category: "hot_drinks",
    price: "15",
    available: true,
    featured: false,
    image: "",
    isNew: true
  });

  const saveEditor = () => execute(async () => {
    const { isNew, ...product } = editor;

    if (!product.nameFr?.trim() && !product.nameAr?.trim()) {
      throw new Error("Product name is required");
    }

    const price = Number(String(product.price).replace(",", "."));

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Invalid price");
    }

    const cat = CATEGORIES.find(c => c.id === product.category);
    const name = product.nameAr || product.nameFr;

    const clean = {
      ...product,
      name,
      nameAr: product.nameAr || name,
      nameFr: product.nameFr || name,
      nameEn: product.nameEn || product.nameFr || name,
      nameIt: product.nameIt || product.nameFr || name,
      price,
      categoryLabels: cat ? {
        ar: cat.label.split("(")[0].trim(),
        fr: cat.label,
        en: cat.label,
        it: cat.label
      } : product.categoryLabels || {}
    };

    if (isNew) {
      await publishAdminMenu([clean, ...items]);
    } else {
      await saveAdminProduct(clean.id, clean);
    }

    discard(clean.id);
    setEditor(null);
    notify("Product saved");
  });

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter(i =>
      [i.name, i.nameAr, i.nameFr, i.id]
        .filter(Boolean).join(" ").toLowerCase().includes(q)
      && (category === "all" || i.category === category)
      && (availability === "all" ||
        (availability === "active" ? i.available !== false : i.available === false))
    ).sort((a,b) =>
      sort === "price"
        ? Number(a.price) - Number(b.price)
        : String(a.nameFr || a.name).localeCompare(String(b.nameFr || b.name))
    );
  }, [items, search, category, availability, sort]);

  const canSave = ready && connected && !busy;
  const dirtyCount = Object.keys(drafts).length;

  const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-slate-300";
  const primary = "rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition active:scale-[0.97] disabled:opacity-40";
  const secondary = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40";

  return (
    <MotionConfig reducedMotion="user">
      <div dir="ltr" style={{ colorScheme: "light" }}
        className="min-h-screen bg-[#F6F7F9] text-slate-900 selection:bg-slate-200">

        <div className="lg:flex min-h-screen">
          <aside className="lg:w-64 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white grid place-items-center text-xl font-bold">
                14
              </div>
              <div>
                <h1 className="font-semibold">Le 14 Studio</h1>
                <p className="text-xs text-slate-500">Management workspace</p>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto">
              {[
                ["overview", "Overview"],
                ["products", "Products"],
                ["orders", "Orders"],
                ["settings", "Settings"]
              ].map(([id,label]) => (
                <button key={id}
                  onClick={() => setTab(id)}
                  className="relative rounded-xl px-4 py-3 text-left text-sm whitespace-nowrap">

                  {tab === id && (
                    <motion.span layoutId="light-admin-nav"
                      className="absolute inset-0 rounded-xl bg-slate-100"
                      transition={{ type:"spring", stiffness:400, damping:35 }}
                    />
                  )}

                  <span className="relative z-10 font-medium">{label}</span>
                </button>
              ))}
            </nav>

            <a href="/" className="block mt-6 text-sm text-slate-500 hover:text-slate-900">
              View customer menu
            </a>
          </aside>

          <main className="flex-1 min-w-0 p-4 sm:p-8 pb-28">
            <header className="flex flex-wrap justify-between items-center gap-3 mb-8">
              <div>
                <p className="text-xs text-slate-500">Workspace / {tab}</p>
                <h2 className="text-2xl font-semibold tracking-tight mt-1 capitalize">
                  {tab}
                </h2>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className={"w-2 h-2 rounded-full " +
                  (connected ? "bg-emerald-500" : "bg-red-500")} />
                {connected ? "Firebase connected" : "Disconnected"}
              </div>
            </header>

            {error && (
              <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 text-red-700 p-4 text-sm">
                {error}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div key={tab}
                initial={{ opacity:0, y:8 }}
                animate={{ opacity:1, y:0 }}
                exit={{ opacity:0, y:-5 }}
                transition={{ duration:0.18 }}>

                {tab === "overview" && <AdminAnalytics />}

                {tab === "products" && (
                  <section className="space-y-5">
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        ["Products", items.length],
                        ["Available", items.filter(i => i.available !== false).length],
                        ["Hidden", items.filter(i => i.available === false).length]
                      ].map(([label,value]) => (
                        <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4">
                          <p className="text-xs text-slate-500">{label}</p>
                          <div className="text-2xl font-semibold mt-2">
                            <NumberFlow value={value}/>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 justify-between">
                      <button className={primary} onClick={openNew}
                        disabled={!canSave}>+ Add product</button>
                      <button className={secondary} onClick={exportCSV}
                        disabled={!ready}>Export CSV</button>
                    </div>

                    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      <input className={inputClass}
                        placeholder="Search products..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}/>

                      <select className={inputClass} value={category}
                        onChange={e => setCategory(e.target.value)}>
                        <option value="all">All categories</option>
                        {CATEGORIES.map(c =>
                          <option key={c.id} value={c.id}>{c.label}</option>
                        )}
                      </select>

                      <select className={inputClass} value={availability}
                        onChange={e => setAvailability(e.target.value)}>
                        <option value="all">All statuses</option>
                        <option value="active">Available</option>
                        <option value="hidden">Hidden</option>
                      </select>

                      <select className={inputClass} value={sort}
                        onChange={e => setSort(e.target.value)}>
                        <option value="name">Sort by name</option>
                        <option value="price">Sort by price</option>
                      </select>
                    </div>

                    {!ready && <p>Loading menu...</p>}

                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                      {visible.map(item => {
                        const draft = drafts[item.id] || {};
                        const product = { ...item, ...draft };
                        const dirty = Boolean(drafts[item.id]);

                        return (
                          <div key={item.id}
                            className="p-4 border-b last:border-b-0 border-slate-100 flex flex-wrap items-center gap-3">

                            <img src={item.image} loading="lazy"
                              alt={item.name || ""}
                              className="w-14 h-14 rounded-xl bg-slate-100 object-contain"/>

                            <div className="flex-1 min-w-[130px]">
                              <p className="font-semibold text-sm">
                                {item.nameFr || item.name}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">
                                {item.category}
                              </p>

                              <label className="flex items-center gap-2 text-xs mt-2">
                                <input type="checkbox"
                                  disabled={busy}
                                  checked={product.available !== false}
                                  onChange={e => patch(item.id, "available", e.target.checked)}/>
                                Available
                              </label>
                            </div>

                            <div className="w-24">
                              <label className="text-xs text-slate-500">Price MAD</label>
                              <input className={inputClass}
                                inputMode="decimal"
                                disabled={busy}
                                value={product.price ?? ""}
                                onChange={e => patch(item.id, "price", e.target.value)}/>
                            </div>

                            <button className={primary}
                              disabled={!dirty || !canSave}
                              onClick={() => save(item.id)}>
                              {busy && dirty ? "Saving..." : "Save"}
                            </button>

                            <button className={secondary}
                              disabled={busy}
                              onClick={() => setEditor({ ...product })}>
                              Edit
                            </button>

                            <button className="text-xs text-red-600 px-2 py-2"
                              disabled={!canSave}
                              onClick={() => remove(item.id)}>
                              Delete
                            </button>

                            {dirty && (
                              <button className="text-xs text-slate-500"
                                disabled={busy}
                                onClick={() => discard(item.id)}>
                                Undo
                              </button>
                            )}
                          </div>
                        );
                      })}

                      {ready && !visible.length && (
                        <p className="p-10 text-center text-sm text-slate-500">
                          No products found.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {tab === "orders" && <AdminOrderHistory />}

                {tab === "settings" && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                    <h3 className="font-semibold">Workspace settings</h3>
                    <p className="text-sm">Database: Firebase Realtime Database</p>
                    <p className="text-sm">Appearance: Light</p>
                    <p className="text-sm">Currency: MAD</p>
                    <p className="text-sm">Connection: {connected ? "Online" : "Offline"}</p>
                    <button className={secondary} onClick={() => download(
                      "le14-menu-backup.json",
                      JSON.stringify(items,null,2),
                      "application/json"
                    )} disabled={!ready}>
                      Export menu backup
                    </button>
                    <p className="text-xs text-amber-700">
                      Demo environment. Authentication must be configured before production.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {dirtyCount > 0 && (
          <motion.div initial={{ y:80 }} animate={{ y:0 }}
            className="fixed bottom-4 left-4 right-4 lg:left-auto z-40 lg:w-[440px] bg-white border border-slate-200 shadow-xl rounded-2xl p-4 flex items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold text-sm">{dirtyCount} unsaved products</p>
              <p className="text-xs text-slate-500">Publish to customer menu</p>
            </div>
            <button className={primary} disabled={!canSave}
              onClick={saveAll}>
              {busy ? "Saving..." : "Save all"}
            </button>
          </motion.div>
        )}

        <AnimatePresence>
          {editor && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
              exit={{ opacity:0 }}
              className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end">

              <motion.div initial={{ x:"100%" }} animate={{ x:0 }}
                exit={{ x:"100%" }}
                transition={{ type:"spring", stiffness:350, damping:35 }}
                role="dialog" aria-modal="true"
                className="w-full max-w-lg bg-white h-full overflow-y-auto p-6">

                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold">
                    {editor.isNew ? "New product" : "Edit product"}
                  </h3>
                  <button className={secondary} disabled={busy}
                    onClick={() => setEditor(null)}>Close</button>
                </div>

                <fieldset disabled={busy} className="space-y-4">
                  {[
                    ["nameFr","French name"],
                    ["nameAr","Arabic name"],
                    ["nameEn","English name"],
                    ["nameIt","Italian name"],
                    ["subtitle","Description"],
                    ["price","Price MAD"],
                    ["image","Image URL"]
                  ].map(([field,label]) => (
                    <label key={field} className="block text-sm font-medium">
                      {label}
                      <input className={inputClass + " mt-1"}
                        value={editor[field] ?? ""}
                        onChange={e => setEditor(old => ({
                          ...old, [field]:e.target.value
                        }))}/>
                    </label>
                  ))}

                  <input type="file" accept="image/*"
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const image = await compressImageToDataUrl(file);
                        setEditor(old => old ? { ...old,image } : old);
                      } catch {
                        notify("Image upload failed");
                      }
                    }}/>

                  <select className={inputClass}
                    value={editor.category}
                    onChange={e => setEditor(old => ({
                      ...old, category:e.target.value
                    }))}>
                    {CATEGORIES.map(c =>
                      <option key={c.id} value={c.id}>{c.label}</option>
                    )}
                  </select>

                  {["available","featured"].map(field => (
                    <label key={field} className="flex items-center gap-2 capitalize text-sm">
                      <input type="checkbox"
                        checked={Boolean(editor[field])}
                        onChange={e => setEditor(old => ({
                          ...old, [field]:e.target.checked
                        }))}/>
                      {field}
                    </label>
                  ))}

                  <button className={primary + " w-full"}
                    disabled={!canSave} onClick={saveEditor}>
                    {busy ? "Saving..." : "Save product"}
                  </button>
                </fieldset>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity:0,y:-15 }}
              animate={{ opacity:1,y:0 }}
              exit={{ opacity:0 }}
              role="status"
              className="fixed top-5 right-5 z-[70] bg-slate-900 text-white shadow-xl rounded-xl px-5 py-3 text-sm">
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function AdminOrderHistory() {
  const [days,setDays] = useState(7);
  const [orders,setOrders] = useState([]);
  const [status,setStatus] = useState("all");
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState(null);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setOrders([]);
    setError("");

    return subscribeToAdminAnalytics(days, list => {
      setOrders(list);
      setLoading(false);
    }, err => {
      setError(err.message);
      setLoading(false);
    });
  }, [days]);

  const visible = orders.filter(o =>
    (status === "all" || o.status === status)
    && String(o.table || "").includes(search)
  ).sort((a,b) => b.createdAt-a.createdAt);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select className="p-3 bg-white border rounded-xl"
          value={days} onChange={e => setDays(Number(e.target.value))}>
          <option value={1}>Today</option>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
        </select>

        <select className="p-3 bg-white border rounded-xl"
          value={status} onChange={e => setStatus(e.target.value)}>
          {["all","pending","confirmed","completed","rejected","refused","cancelled"].map(s =>
            <option key={s}>{s}</option>
          )}
        </select>

        <input className="p-3 bg-white border rounded-xl"
          placeholder="Search table"
          value={search} onChange={e => setSearch(e.target.value)}/>
      </div>

      {loading && <p>Loading orders...</p>}
      {error && <p className="text-red-600">{error}</p>}

      <div className="bg-white rounded-2xl border border-slate-200">
        {visible.map(o => (
          <button key={o.id}
            onClick={() => setSelected(selected === o.id ? null : o.id)}
            className="block w-full text-left p-4 border-b border-slate-100">

            <div className="flex justify-between gap-3 items-center">
              <div>
                <p className="font-semibold">{o.table}</p>
                <p className="text-xs text-slate-500">
                  {new Date(o.createdAt).toLocaleString("fr-MA")}
                </p>
              </div>
              <span className="text-xs bg-slate-100 rounded-full px-3 py-1">
                {o.status}
              </span>
              <strong>{money(o.total)}</strong>
            </div>

            {selected === o.id && (
              <div className="mt-4 pt-4 border-t space-y-2">
                {Object.values(o.items || {}).map((item,i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{item.name} x {item.quantity}</span>
                    <span>{money(item.subtotal)}</span>
                  </div>
                ))}
              </div>
            )}
          </button>
        ))}

        {!loading && !visible.length && (
          <p className="p-8 text-center text-slate-500">No orders found.</p>
        )}
      </div>
    </section>
  );
}

const money = value =>
  Number(value || 0).toLocaleString("fr-MA", {
    maximumFractionDigits: 2
  }) + " DH";

function Metric({ label, value, suffix = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-200 bg-white p-5"
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-3 text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
        <NumberFlow
          value={value}
          format={{ maximumFractionDigits: 2 }}
        />
        <span className="ml-1 text-sm">{suffix}</span>
      </div>
    </motion.div>
  );
}

function AdminAnalytics() {
  const [days, setDays] = useState(7);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    setOrders([]);

    return subscribeToAdminAnalytics(
      days,
      data => {
        setOrders(data);
        setLoading(false);
      },
      err => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [days]);

  const stats = useMemo(() => {
    const completed = orders.filter(o => o.status === "completed");

    const revenue = completed.reduce(
      (sum, o) => sum + (Number(o.total) || 0), 0
    );

    const products = new Map();
    const hours = Array(24).fill(0);

    const buckets = Array.from({ length: days }, (_, i) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - days + i + 1);

      return {
        start: date.getTime(),
        label: date.toLocaleDateString("fr-FR", {
          day: "numeric", month: "short"
        }),
        value: 0
      };
    });

    completed.forEach(order => {
      const date = new Date(Number(order.createdAt));

      if (Number.isFinite(date.getTime())) {
        hours[date.getHours()]++;
        date.setHours(0, 0, 0, 0);

        const bucket = buckets.find(b => b.start === date.getTime());

        if (bucket) bucket.value += Number(order.total) || 0;
      }

      Object.values(order.items || {}).forEach(item => {
        if (!item) return;
        const key = item.id || item.name || "Unknown";
        const old = products.get(key) || {
          name: item.name || key,
          quantity: 0
        };

        old.quantity += Number(item.quantity) || 1;
        products.set(key, old);
      });
    });

    return {
      revenue,
      completed: completed.length,
      average: completed.length ? revenue / completed.length : 0,
      rate: orders.length ? completed.length / orders.length * 100 : 0,
      products: [...products.values()]
        .sort((a, b) => b.quantity - a.quantity).slice(0, 6),
      buckets,
      hours
    };
  }, [orders, days]);

  const max = Math.max(1, ...stats.buckets.map(b => b.value));
  const hourMax = Math.max(1, ...stats.hours);

  return (
    <MotionConfig reducedMotion="user">
      <section dir="ltr" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-slate-700">
              Cafe Le 14
            </p>
            <h2 className="text-2xl font-semibold mt-2">
              Business overview
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Real-time sales analytics
            </p>
          </div>

          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {[1, 7, 30].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={"rounded-lg px-4 py-2 text-xs transition-colors " +
                  (days === d
                    ? "bg-slate-900 text-white"
                    : "text-slate-500")}
              >
                {d === 1 ? "Today" : d + "D"}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <p className="text-slate-500 text-sm animate-pulse">
            Loading analytics...
          </p>
        )}

        {error && (
          <p role="alert" className="text-red-400 text-sm">{error}</p>
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Metric label="Revenue" value={stats.revenue} suffix="DH" />
              <Metric label="Completed orders" value={stats.completed} />
              <Metric label="Average ticket" value={stats.average} suffix="DH" />
              <Metric label="Completion rate" value={stats.rate} suffix="%" />
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Revenue by day</p>
              <h3 className="text-2xl font-semibold mt-2">
                {money(stats.revenue)}
              </h3>

              <div className="mt-8 h-44 flex items-end gap-1 sm:gap-2">
                {stats.buckets.map((bucket, i) => (
                  <div
                    key={bucket.start}
                    className="flex-1 h-full flex flex-col justify-end min-w-0"
                    title={bucket.label + ": " + money(bucket.value)}
                  >
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: Math.max(1, bucket.value / max * 85) + "%" }}
                      transition={{ duration: 0.45, delay: Math.min(i * 0.025, 0.3) }}
                      className="rounded-t-md bg-gradient-to-t from-slate-700 to-slate-400"
                    />
                    <span className="text-[9px] text-slate-500 truncate mt-2">
                      {days < 8 || i % 5 === 0 ? bucket.label : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4">
                <h3 className="font-semibold">Best sellers</h3>

                {!stats.products.length && (
                  <p className="text-sm text-slate-500">
                    No completed sales in this period.
                  </p>
                )}

                {stats.products.map(product => (
                  <div key={product.name}>
                    <div className="flex justify-between gap-2 text-sm mb-2">
                      <span>{product.name}</span>
                      <span className="text-slate-700">
                        <NumberFlow value={product.quantity} />
                      </span>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: product.quantity / Math.max(1, stats.products[0].quantity) * 100 + "%"
                        }}
                        className="h-full rounded-full bg-slate-700"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold">Peak hours</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Completed orders by ordering hour
                </p>

                <div className="flex gap-1 items-end h-32 mt-5">
                  {stats.hours.map((value, hour) => (
                    <motion.div
                      key={hour}
                      title={hour + ":00 - " + value + " orders"}
                      initial={{ height: 0 }}
                      animate={{ height: Math.max(2, value / hourMax * 100) + "%" }}
                      className="flex-1 rounded-t bg-slate-500"
                    />
                  ))}
                </div>

                <div className="flex justify-between text-xs text-slate-500 mt-3">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold mb-4">Recent orders</h3>

              {!orders.length && (
                <p className="text-sm text-slate-500">No orders yet.</p>
              )}

              {orders.slice().sort((a,b) => b.createdAt - a.createdAt)
                .slice(0, 12).map(order => (
                <div key={order.id}
                  className="flex items-center justify-between gap-3 py-3 border-b border-slate-100">
                  <div>
                    <p className="text-sm">{order.table}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleString("fr-MA")}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">{order.status}</span>
                  <span className="text-sm text-slate-700">{money(order.total)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </MotionConfig>
  );
}
