export const LANGUAGES = [
  { code: "ar", label: "عربي", dir: "rtl" },
  { code: "fr", label: "FR", dir: "ltr" },
  { code: "en", label: "EN", dir: "ltr" },
  { code: "it", label: "IT", dir: "ltr" }
];

export const UI_TEXT = {
  ar: {
    tableWord: "طاولة",
    searchPlaceholder: "ابحث (Espresso, Italiano, أتاي...)",
    itemsCount: "أصناف",
    noResults: "لا يوجد مشروب بهذا الاسم",
    addedToOrder: "تمت الإضافة للطلب",
    safiBtn: "صافي",
    clearDraft: "مسح",
    pendingLock: "طلبك قيد المراجعة عند البارمان",
    orderAcceptedToast: "قبل البارمان طلبك • جاري التحضير ✓",
    orderRefusedToast: "عذراً، تعذر قبول الطلب من البارمان",
    orderCancelled: "تم إلغاء الطلب",
    orderError: "تعذر إرسال الطلب، حاول مرة أخرى",
    currency: "د.م.",
    signature: "مختارات Le 14",
    printing: "جاري طباعة التذكرة...",
    waitingBarman: "بانتظار البارمان...",
    preparingNow: "مقبول • قيد التحضير ✓",
    refusedStatus: "تم رفض الطلب",
    pullToTear: "اسحب الورقة لتمزيقها ↓",
    cancelOrderBtn: "إلغاء الطلب",
    holdCancel: "إلغاء (1.5ث)",
    keepHolding: "استمر...",
    showTicketBtn: "عرض التذكرة",
    tearBtn: "تمزيق ✕",
    totalLabel: "المجموع",
    thanksReceipt: "شكراً لزيارتكم • Café Le 14",
    sugarPromptTitle: "كمية السكر في الإسبريسو",
    sugarCubeUnit: "سكر",
    confirmSugarBtn: "تأكيد وإضافة للطلب",
    zeroSugarInstantBtn: "بلا سكر • تأكيد مباشر",
    musicOn: "موسيقى الصالون: شغّالة",
    musicOff: "موسيقى الصالون: صامت",
    islandIdlePhrases: [
      "أهلاً بك في Le 14",
      "قهوة مختصة",
      "اختر مشروبك المفضل",
      "خدمة سريعة لطاولتك"
    ],
    islandPendingPhrases: [
      "بانتظار البارمان...",
      "تم إرسال طلبك",
      "جاري التأكيد..."
    ],
    islandConfirmedPhrases: [
      "مقبول • قيد التحضير ✓",
      "البارمان يحضّر طلبك",
      "بالصحة والراحة"
    ]
  },
  fr: {
    tableWord: "Table",
    searchPlaceholder: "Rechercher (Espresso, Thé, Mojito...)",
    itemsCount: "articles",
    noResults: "Aucun article trouvé",
    addedToOrder: "Ajouté à la commande",
    safiBtn: "Safi • Commander",
    clearDraft: "Vider",
    pendingLock: "Commande en attente du barman",
    orderAcceptedToast: "Commande acceptée • En préparation ✓",
    orderRefusedToast: "Désolé, commande refusée par le barman",
    orderCancelled: "Commande annulée",
    orderError: "Erreur d'envoi, réessayez",
    currency: "DH",
    signature: "Sélection Le 14",
    printing: "Impression du ticket...",
    waitingBarman: "Attente barman...",
    preparingNow: "Acceptée • En cours ✓",
    refusedStatus: "Commande refusée",
    pullToTear: "Tirez vers le bas pour déchirer ↓",
    cancelOrderBtn: "Annuler la commande",
    holdCancel: "Annuler (1.5s)",
    keepHolding: "Maintenir...",
    showTicketBtn: "Voir le ticket",
    tearBtn: "Déchirer ✕",
    totalLabel: "Total",
    thanksReceipt: "Merci de votre visite • Café Le 14",
    sugarPromptTitle: "Sucre pour l'Espresso",
    sugarCubeUnit: "sucre",
    confirmSugarBtn: "Valider et ajouter",
    zeroSugarInstantBtn: "Sans sucre • Valider",
    musicOn: "Ambiance Piano : Activée",
    musicOff: "Ambiance Piano : Muet",
    islandIdlePhrases: [
      "Bienvenue au 14",
      "Café Signature",
      "Faites votre choix",
      "Service à table"
    ],
    islandPendingPhrases: [
      "Attente barman...",
      "Commande envoyée",
      "Confirmation..."
    ],
    islandConfirmedPhrases: [
      "Acceptée • En cours ✓",
      "Préparation au bar",
      "Bonne dégustation"
    ]
  },
  en: {
    tableWord: "Table",
    searchPlaceholder: "Search (Espresso, Mint Tea, Mojito...)",
    itemsCount: "items",
    noResults: "No matching drinks found",
    addedToOrder: "Added to order",
    safiBtn: "Safi • Done",
    clearDraft: "Clear",
    pendingLock: "Order waiting for barman",
    orderAcceptedToast: "Order accepted • Preparing now ✓",
    orderRefusedToast: "Sorry, order was declined by barman",
    orderCancelled: "Order cancelled",
    orderError: "Failed to send order, try again",
    currency: "MAD",
    signature: "Le 14 Signature",
    printing: "Printing receipt...",
    waitingBarman: "Waiting barman...",
    preparingNow: "Accepted • Preparing ✓",
    refusedStatus: "Order declined",
    pullToTear: "Pull down to tear off ↓",
    cancelOrderBtn: "Cancel Order",
    holdCancel: "Cancel (1.5s)",
    keepHolding: "Hold...",
    showTicketBtn: "Show Ticket",
    tearBtn: "Tear ✕",
    totalLabel: "Total",
    thanksReceipt: "Thank you for visiting • Café Le 14",
    sugarPromptTitle: "Sugar for Espresso",
    sugarCubeUnit: "sugar",
    confirmSugarBtn: "Confirm & Add",
    zeroSugarInstantBtn: "No sugar • Instant Add",
    musicOn: "Lounge Piano: On",
    musicOff: "Lounge Piano: Muted",
    islandIdlePhrases: [
      "Welcome to Le 14",
      "Specialty Coffee",
      "Pick your drink",
      "Table Service"
    ],
    islandPendingPhrases: [
      "Waiting barman...",
      "Order sent",
      "Confirming..."
    ],
    islandConfirmedPhrases: [
      "Accepted • Preparing ✓",
      "Barman on it",
      "Enjoy your time"
    ]
  },
  it: {
    tableWord: "Tavolo",
    searchPlaceholder: "Cerca (Espresso, Tè alla menta, Mojito...)",
    itemsCount: "prodotti",
    noResults: "Nessun prodotto trovato",
    addedToOrder: "Aggiunto all'ordine",
    safiBtn: "Safi • Basta così",
    clearDraft: "Svuota",
    pendingLock: "Ordine in attesa del barista",
    orderAcceptedToast: "Ordine accettato • In preparazione ✓",
    orderRefusedToast: "Spiacenti, ordine rifiutato dal barista",
    orderCancelled: "Ordine annullato",
    orderError: "Errore di invio, riprova",
    currency: "MAD",
    signature: "Selezione Le 14",
    printing: "Stampa scontrino...",
    waitingBarman: "Attesa barista...",
    preparingNow: "Accettato • In corso ✓",
    refusedStatus: "Ordine rifiutato",
    pullToTear: "Tira verso il basso per strappare ↓",
    cancelOrderBtn: "Annulla ordine",
    holdCancel: "Annulla (1.5s)",
    keepHolding: "Tieni premuto...",
    showTicketBtn: "Mostra scontrino",
    tearBtn: "Strappa ✕",
    totalLabel: "Totale",
    thanksReceipt: "Grazie per la visita • Café Le 14",
    sugarPromptTitle: "Zucchero per Espresso",
    sugarCubeUnit: "zucchero",
    confirmSugarBtn: "Conferma e aggiungi",
    zeroSugarInstantBtn: "Senza zucchero • Subito",
    musicOn: "Piano Lounge: Attivo",
    musicOff: "Piano Lounge: Muto",
    islandIdlePhrases: [
      "Benvenuto al 14",
      "Caffè d'Autore",
      "Scegli il tuo drink",
      "Servizio al tavolo"
    ],
    islandPendingPhrases: [
      "Attesa barista...",
      "Ordine inviato",
      "Conferma..."
    ],
    islandConfirmedPhrases: [
      "Accettato • In corso ✓",
      "In preparazione",
      "Buon relax"
    ]
  }
};

export const CATEGORY_TRANSLATIONS = {
  "الكل": { ar: "الكل", fr: "Tout", en: "All", it: "Tutti" },
  "القهوة والباريستا": {
    ar: "القهوة والباريستا",
    fr: "Cafés & Barista",
    en: "Coffee & Barista",
    it: "Caffè & Barista"
  },
  "أتاي ومشروبات ساخنة": {
    ar: "أتاي ومشروبات ساخنة",
    fr: "Thés & Boissons Chaudes",
    en: "Moroccan Tea & Hot",
    it: "Tè & Bevande Calde"
  },
  "عصائر طازجة": {
    ar: "عصائر طازجة",
    fr: "Jus Frais",
    en: "Fresh Juices",
    it: "Spremute Fresche"
  },
  "مشروبات باردة وموخيطو": {
    ar: "مشروبات باردة وموخيطو",
    fr: "Boissons Fraîches & Mojitos",
    en: "Cold Drinks & Mojitos",
    it: "Bevande Fredde & Mojito"
  },
  "فطور ومخبوزات": {
    ar: "فطور ومخبوزات",
    fr: "Petit-Déjeuner & Viennoiserie",
    en: "Breakfast & Bakery",
    it: "Colazione & Pasticceria"
  },
  "تحليات وزعزع": {
    ar: "تحليات وزعزع",
    fr: "Desserts & Zaazaa",
    en: "Desserts & Zaazaa",
    it: "Dolci & Zaazaa"
  }
};

const ITEM_NAMES_I18N = {
  espresso: { fr: "Café Espresso", en: "Espresso Coffee", it: "Caffè Espresso" },
  italiano: { fr: "Café Italiano", en: "Italiano Coffee", it: "Caffè Italiano" },
  noss_noss: { fr: "Noss Noss", en: "Noss Noss", it: "Noss Noss" },
  cafe_lait: { fr: "Café au Lait", en: "Coffee with Milk", it: "Caffè Latte" },
  cafe_creme: { fr: "Café Crème", en: "Cream Coffee", it: "Caffè Crema" },
  mousse_blanche: { fr: "Mousse Blanche", en: "White Foam Coffee", it: "Schiuma Bianca" },
  cappuccino: { fr: "Cappuccino", en: "Cappuccino", it: "Cappuccino" },
  cafe_latte: { fr: "Café Latte", en: "Caffè Latte", it: "Caffè Latte" },
  americano: { fr: "Americano", en: "Americano", it: "Caffè Americano" },
  atay: { fr: "Thé Marocain", en: "Moroccan Mint Tea", it: "Tè alla Menta" },
  verveine: { fr: "Verveine", en: "Verbena Tea", it: "Infuso Verbena" },
  chocolat_chaud: { fr: "Chocolat Chaud", en: "Hot Chocolate", it: "Cioccolata Calda" },
  lait_chaud: { fr: "Lait Chaud", en: "Warm Milk", it: "Latte Caldo" },
  jus_avocat: { fr: "Jus d'Avocat", en: "Avocado Smoothie", it: "Frullato Avocado" },
  jus_orange: { fr: "Jus d'Orange", en: "Fresh Orange Juice", it: "Spremuta d'Arancia" },
  jus_fraise: { fr: "Jus de Fraise", en: "Strawberry Juice", it: "Succo di Fragola" },
  jus_banane: { fr: "Jus de Banane", en: "Banana Smoothie", it: "Frullato Banana" },
  jus_citron: { fr: "Citronnade", en: "Fresh Lemonade", it: "Limonata Fresca" },
  panache: { fr: "Panaché", en: "Fruit Smoothie", it: "Frullato Misto" },
  mojito_classic: { fr: "Mojito Classic", en: "Classic Mojito", it: "Mojito Classico" },
  mojito_fraise: { fr: "Mojito Fraise", en: "Strawberry Mojito", it: "Mojito Fragola" },
  ice_latte: { fr: "Iced Latte", en: "Iced Latte", it: "Latte Freddo" },
  eau_minerale: { fr: "Eau Minérale", en: "Mineral Water", it: "Acqua Minerale" },
  soda_oulmes: { fr: "Soda / Oulmès", en: "Soda / Sparkling", it: "Bibita / Frizzante" },
  ftour_le14: { fr: "Petit-Déjeuner Le 14", en: "Le 14 Breakfast", it: "Colazione Le 14" },
  msemen: { fr: "Msemen Marocain", en: "Moroccan Msemen", it: "Msemen Marocchino" },
  harcha: { fr: "Harcha Marocaine", en: "Moroccan Harcha", it: "Harcha Marocchina" },
  viennoiserie: { fr: "Viennoiserie", en: "Croissant & Pastry", it: "Cornetto / Sfoglia" },
  zaazaa: { fr: "Zaazaa Le 14", en: "Royal Zaazaa", it: "Zaazaa Reale" },
  salade_fruits: { fr: "Salade de Fruits", en: "Fruit Salad", it: "Macedonia" },
  tiramisu: { fr: "Tiramisu Maison", en: "Homemade Tiramisu", it: "Tiramisù" }
};

export function getLocalizedItemName(item, lang) {
  if (!item) return "";
  if (lang === "ar") return item.name;
  const entry = ITEM_NAMES_I18N[item.id];
  if (entry && entry[lang]) return entry[lang];
  return item.subtitle || item.name;
}

export function getLocalizedItemSubtitle(item, lang) {
  if (!item) return "";
  if (lang === "ar") return item.subtitle || "";
  return item.name;
}

export function formatTableLabel(tableNumber, lang) {
  const num = String(tableNumber).replace(/\D/g, "") || "1";
  const prefix = UI_TEXT[lang]?.tableWord || "طاولة";
  return `${prefix} ${num}`;
}