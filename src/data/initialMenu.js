export const INITIAL_MENU_DATA = [
  // ==================== 1. القهوة والباريستا (الأوبسيون الوحيدة: السكر) ====================
  {
    id: "espresso",
    name: "قهوة إسبريسو",
    subtitle: "Espresso",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=600&auto=format&fit=crop&q=80",
    price: 9,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "italiano",
    name: "قهوة إيطاليانو",
    subtitle: "Italiano",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80",
    price: 10,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "noss_noss",
    name: "نص نص",
    subtitle: "Noss Noss",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&auto=format&fit=crop&q=80",
    price: 11,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "cafe_au_lait",
    name: "قهوة حليب",
    subtitle: "Café au Lait",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=600&auto=format&fit=crop&q=80",
    price: 11,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "cafe_creme",
    name: "قهوة كريم",
    subtitle: "Café Crème",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&auto=format&fit=crop&q=80",
    price: 12,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "mousse_blanche",
    name: "موس بلونش",
    subtitle: "Mousse Blanche",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=600&auto=format&fit=crop&q=80",
    price: 13,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "cappuccino",
    name: "كابتشينو",
    subtitle: "Cappuccino",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1534687941688-651ccaafbff8?w=600&auto=format&fit=crop&q=80",
    price: 16,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "latte",
    name: "كافيه لاتيه",
    subtitle: "Café Latte",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1561882468-9110e03e0f78?w=600&auto=format&fit=crop&q=80",
    price: 16,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "americano",
    name: "أمريكانو",
    subtitle: "Americano",
    category: "القهوة والباريستا",
    imageUrl: "https://images.unsplash.com/photo-1551030173-122aabc4489c?w=600&auto=format&fit=crop&q=80",
    price: 11,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },

  // ==================== 2. أتاي ومشروبات ساخنة ====================
  {
    id: "atay",
    name: "أتاي مغربي بالنعناع",
    subtitle: "Thé Marocain",
    category: "أتاي ومشروبات ساخنة",
    imageUrl: "https://pngaz.com/media/png/1f/moroccan-mint-tea-f2ef75.png",
    price: 9,
    priceType: "options",
    askSugar: true,
    available: true,
    featured: true,
    options: [
      { sku: "10018", label: "كأس أتاي", price: 9 },
      { sku: "0", label: "براد صغير", price: 12 },
      { sku: "10000", label: "براد متوسط", price: 16 },
      { sku: "10001", label: "براد كبير", price: 28 }
    ]
  },
  {
    id: "louiza",
    name: "لويزة وأعشاب",
    subtitle: "Infusion Verveine",
    category: "أتاي ومشروبات ساخنة",
    imageUrl: "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=600&auto=format&fit=crop&q=80",
    price: 10,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "chocolat_chaud",
    name: "شوكولاتة ساخنة",
    subtitle: "Chocolat Chaud",
    category: "أتاي ومشروبات ساخنة",
    imageUrl: "https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=600&auto=format&fit=crop&q=80",
    price: 15,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "lait_chaud",
    name: "حليب سخون",
    subtitle: "Lait Chaud",
    category: "أتاي ومشروبات ساخنة",
    imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80",
    price: 10,
    priceType: "fixed",
    askSugar: true,
    available: true,
    featured: false,
    options: []
  },

  // ==================== 3. عصائر طازجة ====================
  {
    id: "jus_avocat",
    name: "عصير الأفوكادو",
    subtitle: "Jus d'Avocat",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1557753478-d111aef068be?w=600&auto=format&fit=crop&q=80",
    price: 20,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "jus_orange",
    name: "عصير البرتقال",
    subtitle: "Jus d'Orange Frais",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop&q=80",
    price: 15,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "jus_fraise",
    name: "عصير الفراولة",
    subtitle: "Jus de Fraise",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=600&auto=format&fit=crop&q=80",
    price: 18,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "jus_banane",
    name: "عصير الموز",
    subtitle: "Jus de Banane",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1541591425126-4e6dcf84b386?w=600&auto=format&fit=crop&q=80",
    price: 16,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "jus_citron",
    name: "عصير الحامض",
    subtitle: "Citronnade Fraîche",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=600&auto=format&fit=crop&q=80",
    price: 15,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "panache",
    name: "باناشي",
    subtitle: "Panaché Fruits",
    category: "عصائر طازجة",
    imageUrl: "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?w=600&auto=format&fit=crop&q=80",
    price: 22,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },

  // ==================== 4. مشروبات باردة وموخيطو ====================
  {
    id: "mojito_classic",
    name: "موخيطو كلاسيك",
    subtitle: "Mojito Menthe Citron",
    category: "مشروبات باردة وموخيطو",
    imageUrl: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=600&auto=format&fit=crop&q=80",
    price: 20,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "mojito_fraise",
    name: "موخيطو فراولة",
    subtitle: "Mojito Fraise",
    category: "مشروبات باردة وموخيطو",
    imageUrl: "https://images.unsplash.com/photo-1536935338788-846bb9981813?w=600&auto=format&fit=crop&q=80",
    price: 22,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "iced_latte",
    name: "آيس لاتيه",
    subtitle: "Iced Caramel Latte",
    category: "مشروبات باردة وموخيطو",
    imageUrl: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=600&auto=format&fit=crop&q=80",
    price: 18,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "eau_minerale",
    name: "ماء معدني",
    subtitle: "Eau Minérale",
    category: "مشروبات باردة وموخيطو",
    imageUrl: "",
    price: 4,
    priceType: "options",
    askSugar: false,
    available: true,
    featured: false,
    options: [
      { sku: "10008", label: "صغير (33 سل)", price: 4 },
      { sku: "10009", label: "متوسط (50 سل)", price: 7 },
      { sku: "10010", label: "كبير (1.5 لتر)", price: 10 }
    ]
  },
  {
    id: "soda",
    name: "مشروب غازي / والماس",
    subtitle: "Soda & Oulmès",
    category: "مشروبات باردة وموخيطو",
    imageUrl: "",
    price: 12,
    priceType: "options",
    askSugar: false,
    available: true,
    featured: false,
    options: [
      { sku: "10016", label: "والماس", price: 12 },
      { sku: "10006", label: "مشروب غازي", price: 14 }
    ]
  },

  // ==================== 5. فطور ومخبوزات ====================
  {
    id: "ftour_complet",
    name: "فطور Le 14 كامل",
    subtitle: "Petit-Déjeuner Royal",
    category: "فطور ومخبوزات",
    imageUrl: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&auto=format&fit=crop&q=80",
    price: 28,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "msemen",
    name: "مسمن مغربي",
    subtitle: "Msemen",
    category: "فطور ومخبوزات",
    imageUrl: "",
    price: 4,
    priceType: "options",
    askSugar: false,
    available: true,
    featured: false,
    options: [
      { sku: "10029", label: "عادي", price: 4 },
      { sku: "10028", label: "بالجبنة والعسل", price: 6 }
    ]
  },
  {
    id: "harcha",
    name: "حرشة",
    subtitle: "Harcha",
    category: "فطور ومخبوزات",
    imageUrl: "",
    price: 4,
    priceType: "options",
    askSugar: false,
    available: true,
    featured: false,
    options: [
      { sku: "10031", label: "عادية", price: 4 },
      { sku: "10030", label: "بالجبنة", price: 6 }
    ]
  },
  {
    id: "croissant",
    name: "كرواسون / بان أو شوكولا",
    subtitle: "Viennoiserie",
    category: "فطور ومخبوزات",
    imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&auto=format&fit=crop&q=80",
    price: 5,
    priceType: "options",
    askSugar: false,
    available: true,
    featured: false,
    options: [
      { sku: "10033", label: "كرواسون", price: 5 },
      { sku: "10032", label: "بان أو شوكولا", price: 6 }
    ]
  },

  // ==================== 6. تحليات وزعزع ====================
  {
    id: "zaazaa",
    name: "زعزع Le 14",
    subtitle: "Zaazaa Signature",
    category: "تحليات وزعزع",
    imageUrl: "https://images.unsplash.com/photo-1514995428455-447d4443fa7f?w=600&auto=format&fit=crop&q=80",
    price: 35,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: true,
    options: []
  },
  {
    id: "salade_fruit",
    name: "سلطة فواكه",
    subtitle: "Salade de Fruits",
    category: "تحليات وزعزع",
    imageUrl: "https://images.unsplash.com/photo-1542116021-0ff087fb0a41?w=600&auto=format&fit=crop&q=80",
    price: 22,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  },
  {
    id: "tiramisu",
    name: "تيراميسو",
    subtitle: "Tiramisu Maison",
    category: "تحليات وزعزع",
    imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop&q=80",
    price: 25,
    priceType: "fixed",
    askSugar: false,
    available: true,
    featured: false,
    options: []
  }
];