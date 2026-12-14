import { playLoudOrderBell } from "../utils/sound";

import React, {
  useState, useEffect, useMemo, useRef
} from "react";

import {motion, AnimatePresence, MotionConfig}
  from "motion/react";

import NumberFlow from "@number-flow/react";
import {ref,onValue} from "firebase/database";

import {
  db,
  subscribeToAdminMenu,
  updateOrderStatus,
  toggleMenuItemAvailability,
  subscribeToAllBlockedTables,
  blockTableInDb,
  unblockTableInDb
} from "../services/menuService";

import {
  getLocalizedItemName,
  formatTableLabel
} from "../data/translations";

import {
  unlockAudio,
  playBarmanAnnouncement
} from "../utils/soundEffects";

const spring = {
  type:"spring",
  stiffness:360,
  damping:32
};

const money = value =>
  Number(value || 0).toLocaleString("fr-MA",{
    maximumFractionDigits:2
  })+" DH";

const time = value =>
  new Date(value || Date.now()).toLocaleTimeString(
    "fr-MA",{hour:"2-digit",minute:"2-digit"}
  );

const names = {
  pending:"A accepter",
  confirmed:"En preparation",
  completed:"Servie",
  rejected:"Refusee",
  refused:"Refusee",
  cancelled:"Annulee"
};

function Icon({name,size=20}){
  const paths = {
    coffee:"M3 3h14v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM17 5h2a3 3 0 0 1 0 6h-2M2 21h18",
    orders:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    tables:"M3 9h18M5 9v11M19 9v11M3 5h18v4H3z",
    history:"M3 12a9 9 0 1 0 3-7M3 3v6h6M12 7v5l3 2",
    sound:"M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14",
    muted:"M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6",
    check:"m5 12 4 4L19 6",
    search:"M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    close:"m6 6 12 12M18 6 6 18"
  };

  return <svg width={size} height={size}
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true">
    <path d={paths[name] || paths.orders}/>
  </svg>;
}

function Metric({label,value}){
  return <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
    <p className="text-xs text-slate-500 font-medium">
      {label}
    </p>
    <div className="text-3xl font-semibold text-slate-900 tracking-tight mt-2">
      <NumberFlow value={value}/>
    </div>
  </div>;
}

function OrderCard({order,busy,onAction}){
  const [now,setNow] = useState(Date.now);
  const pending = order.status === "pending";

  useEffect(() => {
    if(!pending) return;
    const id=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(id);
  },[pending]);

  const elapsed = Math.max(
    0,Math.floor((now-Number(order.createdAt || now))/1000)
  );

  const remaining = Math.max(0,4-elapsed);

  const items = Array.isArray(order.items)
    ? order.items : Object.values(order.items || {});

  return <motion.article
    layout
    initial={{opacity:0,y:18,scale:.97}}
    animate={{opacity:1,y:0,scale:1}}
    exit={{opacity:0,scale:.94}}
    transition={spring}
    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
  >
    <div className={
      "h-1.5 "+(pending?"bg-amber-400":"bg-blue-500")
    }/>

    <div className="p-4 flex-1">
      <div className="flex justify-between items-start gap-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            {formatTableLabel(order.table || "1","fr")}
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            #{String(order.id).slice(-5).toUpperCase()}
            {" / "}{time(order.createdAt)}
          </p>
        </div>

        <span className={
          "rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap "+
          (pending
            ?"bg-amber-50 text-amber-800"
            :"bg-blue-50 text-blue-700")
        }>
          {names[order.status]}
        </span>
      </div>

      <div className="my-4 border-t border-slate-100"/>

      <div className="space-y-4">
        {items.map((item,i)=>(
          <div key={i} className="flex items-start gap-3">
            <span className="bg-slate-100 rounded-lg min-w-10 h-10 flex items-center justify-center font-bold text-sm">
              {item.quantity || 1}x
            </span>

            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-snug">
                {getLocalizedItemName(item,"fr")}
              </p>
              {item.sugar && (
                <p className="text-xs text-amber-700 mt-1">
                  {item.sugar}
                </p>
              )}
            </div>

            <span className="text-xs font-semibold whitespace-nowrap">
              {money(item.subtotal ??
                Number(item.unitPrice || item.price || 0)
                * Number(item.quantity || 1))}
            </span>
          </div>
        ))}
      </div>
    </div>

    <div className="p-4 border-t border-slate-100">
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm text-slate-500">
          {pending
            ? Math.floor(elapsed/60)+" min "+elapsed%60+" s"
            :"Total"}
        </span>
        <strong className="text-lg">
          {money(order.total)}
        </strong>
      </div>

      {pending ? (
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            whileTap={{scale:.96}}
            disabled={busy}
            onClick={()=>onAction(order.id,"rejected")}
            className="min-h-12 rounded-xl bg-red-50 text-red-700 font-semibold text-sm disabled:opacity-50"
          >Refuser</motion.button>

          <motion.button
            whileTap={{scale:.96}}
            disabled={busy || remaining>0}
            onClick={()=>onAction(order.id,"confirmed")}
            className="min-h-12 rounded-xl bg-emerald-700 text-white font-semibold text-sm disabled:opacity-40"
          >
            {remaining>0
              ?"Accepter ("+remaining+"s)"
              :"Accepter"}
          </motion.button>
        </div>
      ):(
        <motion.button
          whileTap={{scale:.97}}
          disabled={busy}
          onClick={()=>onAction(order.id,"completed")}
          className="w-full min-h-12 rounded-xl bg-slate-900 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
        >
          <Icon name="check" size={17}/>
          Marquer comme servie
        </motion.button>
      )}
    </div>
  </motion.article>;
}

export default function BarmanView(){
  const [orders,setOrders] = useState([]);
  const [menu,setMenu] = useState([]);
  const [blocks,setBlocks] = useState([]);
  const [tab,setTab] = useState("orders");
  const [sound,setSound] = useState(true);
  const [connected,setConnected] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const [busy,setBusy] = useState(null);
  const [search,setSearch] = useState("");
  const [filter,setFilter] = useState("all");
  const [table,setTable] = useState("1");
  const [notice,setNotice] = useState(null);
  const [rejectId,setRejectId] = useState(null);

  const pendingRef = useRef(null);
  const soundRef = useRef(sound);
  const busyRef = useRef(false);
  soundRef.current = sound;

  useEffect(()=>{
    return onValue(ref(db,".info/connected"),
      snap=>setConnected(snap.val()===true)
    );
  },[]);

  useEffect(()=>{
    return onValue(ref(db,"orders"),snap=>{
      const list=Object.entries(snap.val() || {})
        .filter(([key,value])=>
          value &&
          !key.startsWith("_block_table_") &&
          value.type!=="table_block"
        )
        .map(([id,value])=>({...value,id}));

      const next=new Set(
        list.filter(o=>o.status==="pending")
          .map(o=>o.id)
      );

      if(pendingRef.current !== null &&
         soundRef.current &&
         [...next].some(id=>!pendingRef.current.has(id))){
        playBarmanAnnouncement();
      }

      pendingRef.current=next;
      setOrders(list);
      setLoaded(true);
    },error=>{
      setNotice({error:true,text:error.message});
    });
  },[]);

  useEffect(()=>{
    return subscribeToAdminMenu(setMenu,error=>{
      setNotice({error:true,text:error.message});
    });
  },[]);

  useEffect(()=>{
    return subscribeToAllBlockedTables(setBlocks,error=>{
      setNotice({error:true,text:error.message});
    });
  },[]);

  useEffect(()=>{
    if(!notice)return;
    const id=setTimeout(()=>setNotice(null),4000);
    return ()=>clearTimeout(id);
  },[notice]);

  const active=useMemo(()=>
    orders.filter(o=>
      o.status==="pending" ||
      o.status==="confirmed"
    ).sort((a,b)=>
      Number(b.status==="pending")-
      Number(a.status==="pending") ||
      (a.createdAt||0)-(b.createdAt||0)
    ),[orders]);

  const pending=active.filter(o=>o.status==="pending");
  const preparing=active.filter(o=>o.status==="confirmed");

  const history=orders.filter(o=>
    ["completed","rejected","refused","cancelled"]
      .includes(o.status)
  ).sort((a,b)=>
    (b.updatedAt||b.createdAt||0)-
    (a.updatedAt||a.createdAt||0)
  );

  const today=new Date();
  today.setHours(0,0,0,0);

  const completedToday=history.filter(o=>
    o.status==="completed" &&
    (o.updatedAt||o.createdAt)>=today.getTime()
  ).length;

  const filteredMenu=menu.filter(item=>{
    const title=String(
      getLocalizedItemName(item,"fr")
    ).toLowerCase();

    return title.includes(search.toLowerCase()) &&
      (filter==="all" ||
        (filter==="available" && item.available!==false) ||
        (filter==="soldout" && item.available===false));
  });

  const run=async(key,action,message)=>{
    if(busyRef.current)return;
    busyRef.current=true;
    setBusy(key);
    try{
      await action();
      setNotice({error:false,text:message});
    }catch(error){
      console.error("[BARMAN]",error);
      setNotice({error:true,text:error.message});
    }finally{
      busyRef.current=false;
      setBusy(null);
    }
  };

  const orderAction=(id,status)=>{
    if(status==="rejected"){
      setRejectId(id);
      return;
    }
    if(status==="confirmed"){
      const order=orders.find(o=>o.id===id);
      if(!order || order.status!=="pending" ||
        Date.now()-Number(order.createdAt||0)<4000)
        return;
    }
    run(id,()=>updateOrderStatus(id,status),
      status==="confirmed"
        ?"Commande acceptee"
        :"Commande servie");
  };

  const tabs=[
    ["orders","orders","Commandes",pending.length],
    ["menu","coffee","Produits",null],
    ["tables","tables","Tables",blocks.length],
    ["history","history","Historique",null]
  ];

  return <MotionConfig reducedMotion="user">
    <div dir="ltr"
      onPointerDownCapture={unlockAudio}
      className="min-h-screen bg-[#F4F6F8] text-slate-900 font-sans pb-28">

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#21332B] text-white flex items-center justify-center">
              <Icon name="coffee"/>
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight">
                LE 14 / SERVICE
              </h1>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className={
                  "w-2 h-2 rounded-full "+
                  (connected?"bg-emerald-500":"bg-red-500")
                }/>
                {connected?"Connecte":"Hors connexion"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              aria-label="Tester la notification"
              onClick={()=>{
                unlockAudio();
                playBarmanAnnouncement();
              }}
              className="hidden sm:block px-3 py-2 text-xs border border-slate-200 rounded-lg"
            >Tester le son</button>

            <button
              aria-label="Activer ou couper le son"
              onClick={()=>setSound(v=>!v)}
              className={
                "w-11 h-11 rounded-xl flex items-center justify-center "+
                (sound
                  ?"bg-emerald-50 text-emerald-700"
                  :"bg-slate-100 text-slate-500")
              }
            ><Icon name={sound?"sound":"muted"}/></button>

            <a href="/" className="text-xs font-semibold text-slate-600">
              Menu
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <Metric label="A accepter" value={pending.length}/>
          <Metric label="En preparation" value={preparing.length}/>
          <Metric label="Servies aujourd'hui" value={completedToday}/>
        </div>

        <nav className="hidden sm:flex gap-1 p-1.5 bg-white border border-slate-200 rounded-xl mt-6">
          {tabs.map(([id,icon,label,count])=>(
            <button key={id}
              onClick={()=>{setTab(id);setFilter("all");}}
              className="relative flex-1 rounded-lg flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold">
              {tab===id&&(
                <motion.span
                  layoutId="barman-tab"
                  transition={spring}
                  className="absolute inset-0 bg-slate-100 rounded-lg"
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icon name={icon} size={17}/>
                {label}{count>0?" ("+count+")":""}
              </span>
            </button>
          ))}
        </nav>

        <motion.section
          key={tab}
          initial={{opacity:0,y:6}}
          animate={{opacity:1,y:0}}
          transition={{duration:.2}}
          className="mt-6"
        >

        {tab==="orders"&&(
          <>
            <h2 className="text-xl font-bold mb-4">
              Commandes en direct
            </h2>

            {!loaded ? (
              <p className="p-8 text-center text-slate-500">
                Chargement...
              </p>
            ):active.length===0?(
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="font-semibold">
                  Toutes les commandes sont a jour
                </p>
                <p className="text-sm text-slate-500 mt-2">
                  Les nouvelles commandes apparaitront ici.
                </p>
              </div>
            ):(
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <AnimatePresence initial={false}>
                  {active.map(order=>(
                    <OrderCard key={order.id}
                      order={order}
                      busy={busy!==null || !connected}
                      onAction={orderAction}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </>
        )}

        {tab==="menu"&&(
          <>
            <h2 className="text-xl font-bold">
              Disponibilite des produits
            </h2>

            <div className="flex flex-wrap gap-2 my-4">
              <div className="bg-white border border-slate-200 rounded-xl flex items-center gap-2 px-3 flex-1">
                <Icon name="search" size={17}/>
                <input value={search}
                  onChange={e=>setSearch(e.target.value)}
                  placeholder="Rechercher un produit..."
                  className="h-11 w-full outline-none bg-transparent text-sm"
                />
              </div>

              <select value={filter}
                onChange={e=>setFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 text-sm">
                <option value="all">Tous</option>
                <option value="available">Disponibles</option>
                <option value="soldout">Epuises</option>
              </select>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredMenu.map(item=>(
                <motion.div layout key={item.id}
                  className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
                  {item.image&&(
                    <img src={item.image}
                      alt="" loading="lazy"
                      className="w-12 h-12 rounded-lg object-cover bg-slate-100"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">
                      {getLocalizedItemName(item,"fr")}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {money(item.price)}
                    </p>
                  </div>

                  <button
                    role="switch"
                    aria-label="Disponibilite du produit"
                    aria-checked={item.available!==false}
                    disabled={busy!==null || !connected}
                    onClick={()=>run(
                      item.id,
                      ()=>toggleMenuItemAvailability(
                        item.id,item.available===false
                      ),
                      "Disponibilite mise a jour"
                    )}
                    className={
                      "relative w-12 h-7 rounded-full shrink-0 transition-colors disabled:opacity-50 "+
                      (item.available!==false
                        ?"bg-emerald-600":"bg-slate-300")
                    }>
                    <motion.span
                      animate={{x:item.available!==false?24:3}}
                      transition={spring}
                      className="absolute top-1 left-0 bg-white w-5 h-5 rounded-full shadow"
                    />
                  </button>
                </motion.div>
              ))}
            </div>
          </>
        )}

        {tab==="tables"&&(
          <>
            <h2 className="text-xl font-bold mb-4">
              Controle des tables
            </h2>

            <form onSubmit={e=>{
              e.preventDefault();
              run("table",()=>blockTableInDb(table),
                "Table bloquee");
            }}
              className="bg-white border border-slate-200 p-4 rounded-2xl flex items-end gap-3">
              <label className="flex-1 text-sm font-medium">
                Numero de table
                <input type="number" min="1" max="999"
                  required value={table}
                  onChange={e=>setTable(e.target.value)}
                  className="block w-full mt-2 p-3 border border-slate-200 rounded-xl"
                />
              </label>
              <button
                disabled={busy!==null || !connected}
                className="bg-red-600 text-white rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50">
                Bloquer
              </button>
            </form>

            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              {blocks.map(block=>(
                <div key={block.key}
                  className="bg-white rounded-xl border border-red-200 p-4 flex items-center justify-between">
                  <div>
                    <strong>Table {block.tableNumber}</strong>
                    <p className="text-xs text-red-600 mt-1">
                      Bloquee
                    </p>
                  </div>
                  <button
                    disabled={busy!==null || !connected}
                    onClick={()=>run(block.key,
                      ()=>unblockTableInDb(block.key),
                      "Table debloquee"
                    )}
                    className="px-4 py-3 bg-slate-900 text-white text-xs font-semibold rounded-lg">
                    Debloquer
                  </button>
                </div>
              ))}
            </div>

            {!blocks.length&&(
              <p className="text-sm text-slate-500 mt-5">
                Aucune table bloquee.
              </p>
            )}
          </>
        )}

        {tab==="history"&&(
          <>
            <h2 className="text-xl font-bold mb-4">
              Historique des commandes
            </h2>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {history.slice(0,100).map(order=>(
                <details key={order.id}
                  className="border-b border-slate-100 last:border-0">
                  <summary className="p-4 cursor-pointer">
                    <div className="inline-flex flex-wrap items-center justify-between gap-3 w-[94%]">
                      <div>
                        <strong className="text-sm">
                          {formatTableLabel(order.table||"1","fr")}
                        </strong>
                        <p className="text-xs text-slate-500">
                          #{String(order.id).slice(-5)}
                          {" / "}{time(order.createdAt)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold">
                        {names[order.status]}
                      </span>
                      <strong className="text-sm">
                        {money(order.total)}
                      </strong>
                    </div>
                  </summary>
                  <div className="px-5 pb-4 space-y-2">
                    {Object.values(order.items||{}).map((item,i)=>(
                      <div key={i}
                        className="text-sm text-slate-600">
                        {item.quantity||1}x{" "}
                        {getLocalizedItemName(item,"fr")}
                        {item.sugar?" / "+item.sugar:""}
                      </div>
                    ))}
                  </div>
                </details>
              ))}
              {!history.length&&(
                <p className="p-6 text-sm text-slate-500">
                  Aucun historique.
                </p>
              )}
            </div>
          </>
        )}
        </motion.section>
      </main>

      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 px-2 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] flex">
        {tabs.map(([id,icon,label,count])=>(
          <button key={id}
            onClick={()=>{setTab(id);setFilter("all");}}
            className={
              "relative flex-1 rounded-xl flex flex-col items-center gap-1 py-2 text-[10px] font-semibold "+
              (tab===id?"text-emerald-700":"text-slate-500")
            }>
            <Icon name={icon}/>
            {label}
            {count>0&&(
              <span className="absolute top-0 right-[20%] bg-red-600 text-white rounded-full min-w-4 px-1 text-[9px]">
                {count}
              </span>
            )}
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {notice&&(
          <motion.div
            initial={{opacity:0,y:-15}}
            animate={{opacity:1,y:0}}
            exit={{opacity:0,y:-15}}
            role="status"
            className={
              "fixed top-20 right-4 left-4 sm:left-auto z-[100] max-w-sm rounded-xl shadow-lg p-4 text-sm text-white "+
              (notice.error?"bg-red-700":"bg-slate-900")
            }>
            {notice.text}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {rejectId&&(
          <motion.div
            initial={{opacity:0}}
            animate={{opacity:1}}
            exit={{opacity:0}}
            className="fixed inset-0 bg-black/35 backdrop-blur-sm z-[110] flex items-center justify-center p-5"
          >
            <motion.div
              initial={{scale:.94}}
              animate={{scale:1}}
              className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl"
            >
              <h2 className="text-lg font-bold">
                Refuser cette commande ?
              </h2>
              <p className="text-sm text-slate-500 my-3">
                Le client sera informe du refus.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={()=>setRejectId(null)}
                  className="bg-slate-100 p-3 rounded-xl text-sm font-semibold"
                >Annuler</button>
                <button
                  disabled={busy!==null || !connected}
                  onClick={()=>{
                    const id=rejectId;
                    setRejectId(null);
                    run(id,
                      ()=>updateOrderStatus(id,"rejected"),
                      "Commande refusee"
                    );
                  }}
                  className="bg-red-600 text-white p-3 rounded-xl text-sm font-semibold"
                >Confirmer</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  </MotionConfig>;
}
