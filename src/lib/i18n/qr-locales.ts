import type {
  AllergenKey,
  DayOfWeek,
  DietaryNoticeKey,
  LocaleCode,
  LocalizedTextFields,
  ProductTagKey,
  TranslationMap,
} from "@/core/domain";

export interface QrLocaleDictionary {
  welcomeTitle: string;
  menusSectionTitle: string;
  noActiveMenus: string;
  noProductsInMenu: string;
  infoSectionTitle: string;
  restaurantInfoButton: string;
  backToWelcome: string;
  switchMenuLabel: string;
  languageLabel: string;
  menuCategoriesAriaLabel: string;
  openNow: string;
  closedNow: string;
  todayBadge: string;
  closedDay: string;
  workingHoursTitle: string;
  contactTitle: string;
  socialTitle: string;
  websiteLabel: string;
  locationTitle: string;
  getDirections: string;
  openInOsm: string;
  wifiTitle: string;
  wifiOpenNetwork: string;
  wifiPasswordLabel: string;
  wifiCopyButton: string;
  wifiCopied: string;
  wifiCopyError: string;
  showPassword: string;
  hidePassword: string;
  googleReviewTitle: string;
  googleReviewSubtitle: string;
  searchPlaceholder: string;
  clearSearch: string;
  filterButton: string;
  filterDialogTitle: string;
  filterDialogDescription: string;
  dietarySectionTitle: string;
  dietarySectionHint: string;
  allergenExcludeTitle: string;
  allergenExcludeHint: string;
  allergenDisclaimer: string;
  filterClear: string;
  filterClearAll: string;
  filterResultsSuffix: string;
  filterApplyPrefix: string;
  filterProductUnit: string;
  filterExcludeChipPrefix: string;
  filterEmptyTitle: string;
  filterEmptyAction: string;
  soldOutBadge: string;
  soldOutNotice: string;
  productDetailTitle: string;
  descriptionTitle: string;
  startingFromSuffix: string;
  variationsTitle: string;
  variationDefault: string;
  optionGroupsTitle: string;
  optionRequired: string;
  optionOptional: string;
  optionFree: string;
  allergenWarningTitle: string;
  allergenWarningHint: string;
  closeLabel: string;
  backLabel: string;
  notFoundTitle: string;
  notFoundDescription: string;
  poweredBy: string;
  days: Record<DayOfWeek, string>;
  allergens: Record<AllergenKey, { label: string; description: string }>;
  dietary: Record<DietaryNoticeKey, string>;
  tags: Record<ProductTagKey, string>;
}

const QR_DICTIONARIES: Record<LocaleCode, QrLocaleDictionary> = {
  tr: {
    welcomeTitle: "Dijital Menü",
    menusSectionTitle: "Menülerimiz",
    noActiveMenus: "Şu anda görüntülenebilecek aktif bir menü bulunmuyor.",
    noProductsInMenu: "Bu menüde henüz aktif ürün bulunmuyor.",
    infoSectionTitle: "Restoran Bilgileri",
    restaurantInfoButton: "Bilgiler",
    backToWelcome: "Menülere Dön",
    switchMenuLabel: "Menü Değiştir",
    languageLabel: "Dil",
    menuCategoriesAriaLabel: "Menü kategorileri",
    openNow: "Şu an Açık",
    closedNow: "Şu an Kapalı",
    todayBadge: "Bugün",
    closedDay: "Kapalı",
    workingHoursTitle: "Çalışma Saatleri",
    contactTitle: "İletişim",
    socialTitle: "Sosyal Medya",
    websiteLabel: "Web Sitesi",
    locationTitle: "Konum",
    getDirections: "Yol Tarifi Al",
    openInOsm: "OpenStreetMap'te Aç",
    wifiTitle: "Misafir Wi-Fi",
    wifiOpenNetwork: "Şifresiz Misafir Ağı",
    wifiPasswordLabel: "Şifre",
    wifiCopyButton: "Kopyala",
    wifiCopied: "Wi-Fi şifresi kopyalandı",
    wifiCopyError: "Şifre panoya kopyalanamadı",
    showPassword: "Şifreyi göster",
    hidePassword: "Şifreyi gizle",
    googleReviewTitle: "Deneyiminizi Paylaşın",
    googleReviewSubtitle: "Bizi Google'da değerlendirin",
    searchPlaceholder: "Menüde ara... (ör. çorba, kahve)",
    clearSearch: "Aramayı temizle",
    filterButton: "Filtrele",
    filterDialogTitle: "Menüyü Filtrele",
    filterDialogDescription:
      "Beslenme tercihlerinize ve alerjen hassasiyetinize göre ürünleri daraltın.",
    dietarySectionTitle: "Beslenme Tercihleri",
    dietarySectionHint: "Seçtiğiniz tüm özelliklere sahip ürünler gösterilir.",
    allergenExcludeTitle: "Aşağıdakileri İçermeyen Ürünleri Göster",
    allergenExcludeHint:
      "Seçtiğiniz alerjenleri içeren ürünler menüden gizlenir.",
    allergenDisclaimer:
      "Alerjen filtreleme işletmenin girdiği içerik bilgilerine dayanır. Çapraz bulaşma riskine karşı sipariş öncesi personele danışınız.",
    filterClear: "Temizle",
    filterClearAll: "Tümünü Temizle",
    filterResultsSuffix: "ürün bulundu",
    filterApplyPrefix: "Sonuçları Gör",
    filterProductUnit: "ürün",
    filterExcludeChipPrefix: "İçermesin:",
    filterEmptyTitle: "Seçtiğiniz arama veya filtrelere uygun ürün bulunamadı",
    filterEmptyAction: "Filtreleri Temizle",
    soldOutBadge: "Tükendi",
    soldOutNotice: "Bu ürün şu anda tükendi.",
    productDetailTitle: "Ürün Detayı",
    descriptionTitle: "Açıklama",
    startingFromSuffix: "'den başlayan",
    variationsTitle: "Porsiyon / Varyasyonlar",
    variationDefault: "Varsayılan",
    optionGroupsTitle: "Ek Opsiyonlar",
    optionRequired: "Zorunlu",
    optionOptional: "Opsiyonel",
    optionFree: "Ücretsiz",
    allergenWarningTitle: "Alerjen Uyarısı (TGK)",
    allergenWarningHint:
      "Bu ürün Türk Gıda Kodeksi kapsamındaki aşağıdaki alerjenleri içermektedir:",
    closeLabel: "Kapat",
    backLabel: "Geri",
    notFoundTitle: "Restoran veya Menü Bulunamadı",
    notFoundDescription:
      "Aradığınız restoran veya menü şu anda yayında değil ya da bağlantı geçersiz olabilir.",
    poweredBy: "MenüPanel ile oluşturuldu",
    days: {
      monday: "Pazartesi",
      tuesday: "Salı",
      wednesday: "Çarşamba",
      thursday: "Perşembe",
      friday: "Cuma",
      saturday: "Cumartesi",
      sunday: "Pazar",
    },
    allergens: {
      gluten: {
        label: "Gluten İçeren Tahıllar",
        description: "Buğday, çavdar, arpa, yulaf, kılçıksız buğday ve ürünleri",
      },
      crustaceans: {
        label: "Kabuklular",
        description: "Karides, yengeç, ıstakoz, kerevit ve ürünleri",
      },
      eggs: {
        label: "Yumurta",
        description: "Yumurta ve yumurta içeren ürünler",
      },
      fish: {
        label: "Balık",
        description: "Balık ve balık bazlı soslar, ürünler",
      },
      peanuts: {
        label: "Yer Fıstığı",
        description: "Yer fıstığı, fıstık ezmesi ve yağları",
      },
      soybeans: {
        label: "Soya Fasulyesi",
        description: "Soya sosu, tofu, lesitin ve soya ürünleri",
      },
      milk: {
        label: "Süt ve Süt Ürünleri (Laktoz)",
        description: "Süt, peynir, tereyağı, krema, yoğurt ve laktoz",
      },
      tree_nuts: {
        label: "Sert Kabuklu Meyveler",
        description:
          "Badem, fındık, ceviz, kaju, Antep fıstığı, pikan ve ürünleri",
      },
      celery: {
        label: "Kereviz",
        description: "Kereviz sapı, kökü, tohumu ve ürünleri",
      },
      mustard: {
        label: "Hardal",
        description: "Hardal tohumu, hardal sosu ve ürünleri",
      },
      sesame: {
        label: "Susam Tohumu",
        description: "Susam, tahin, susam yağı ve ürünleri",
      },
      sulphites: {
        label: "Kükürt Dioksit ve Sülfitler",
        description: "10 mg/kg veya 10 mg/L üzeri sülfit içeren ürünler",
      },
      lupin: {
        label: "Acı Bakla",
        description: "Acı bakla (lüpen) unu ve ürünleri",
      },
      molluscs: {
        label: "Yumuşakçalar",
        description: "Midye, istiridye, kalamar, ahtapot ve ürünleri",
      },
    },
    dietary: {
      vegetarian: "Vejetaryen",
      vegan: "Vegan",
      gluten_free: "Glutensiz",
      dairy_free: "Sütsüz",
      sugar_free: "Şekersiz",
      spicy: "Acılı",
      extra_spicy: "Çok Acılı",
      contains_alcohol: "Alkol İçerir",
      halal: "Helal",
    },
    tags: {
      best_seller: "Çok Satan",
      chefs_choice: "Şefin Seçimi",
      budget_friendly: "Ekonomik",
      new_item: "Yeni",
      signature: "İmza Lezzet",
      seasonal: "Mevsimlik",
      homemade: "Ev Yapımı",
    },
  },

  en: {
    welcomeTitle: "Digital Menu",
    menusSectionTitle: "Our Menus",
    noActiveMenus: "There are currently no active menus available.",
    noProductsInMenu: "There are no active items in this menu yet.",
    infoSectionTitle: "Restaurant Info",
    restaurantInfoButton: "Info",
    backToWelcome: "Back to Menus",
    switchMenuLabel: "Switch Menu",
    languageLabel: "Language",
    menuCategoriesAriaLabel: "Menu categories",
    openNow: "Open Now",
    closedNow: "Closed Now",
    todayBadge: "Today",
    closedDay: "Closed",
    workingHoursTitle: "Opening Hours",
    contactTitle: "Contact",
    socialTitle: "Social Media",
    websiteLabel: "Website",
    locationTitle: "Location",
    getDirections: "Get Directions",
    openInOsm: "Open in OpenStreetMap",
    wifiTitle: "Guest Wi-Fi",
    wifiOpenNetwork: "Open Guest Network",
    wifiPasswordLabel: "Password",
    wifiCopyButton: "Copy",
    wifiCopied: "Wi-Fi password copied",
    wifiCopyError: "Could not copy password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    googleReviewTitle: "Share Your Experience",
    googleReviewSubtitle: "Rate us on Google",
    searchPlaceholder: "Search the menu... (e.g. soup, coffee)",
    clearSearch: "Clear search",
    filterButton: "Filter",
    filterDialogTitle: "Filter Menu",
    filterDialogDescription:
      "Narrow down dishes by dietary preferences and allergen sensitivities.",
    dietarySectionTitle: "Dietary Preferences",
    dietarySectionHint: "Only items matching all selected traits are shown.",
    allergenExcludeTitle: "Exclude Allergens",
    allergenExcludeHint:
      "Dishes containing any selected allergens will be hidden.",
    allergenDisclaimer:
      "Allergen filtering relies on ingredient information provided by the restaurant. Please ask staff about cross-contamination before ordering.",
    filterClear: "Clear",
    filterClearAll: "Clear All",
    filterResultsSuffix: "items found",
    filterApplyPrefix: "View Results",
    filterProductUnit: "items",
    filterExcludeChipPrefix: "Exclude:",
    filterEmptyTitle: "No items match your search or selected filters",
    filterEmptyAction: "Clear Filters",
    soldOutBadge: "Sold Out",
    soldOutNotice: "This item is currently sold out.",
    productDetailTitle: "Item Details",
    descriptionTitle: "Description",
    startingFromSuffix: "from",
    variationsTitle: "Portions / Variations",
    variationDefault: "Default",
    optionGroupsTitle: "Extra Options",
    optionRequired: "Required",
    optionOptional: "Optional",
    optionFree: "Free",
    allergenWarningTitle: "Allergen Notice",
    allergenWarningHint: "This item contains the following allergens:",
    closeLabel: "Close",
    backLabel: "Back",
    notFoundTitle: "Restaurant or Menu Not Found",
    notFoundDescription:
      "The restaurant or menu you are looking for is not published or the link may be invalid.",
    poweredBy: "Powered by MenüPanel",
    days: {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
    },
    allergens: {
      gluten: {
        label: "Cereals Containing Gluten",
        description: "Wheat, rye, barley, oats, spelt and derived products",
      },
      crustaceans: {
        label: "Crustaceans",
        description: "Shrimp, crab, lobster, crayfish and derived products",
      },
      eggs: {
        label: "Eggs",
        description: "Eggs and egg-based products",
      },
      fish: {
        label: "Fish",
        description: "Fish and fish-based sauces or products",
      },
      peanuts: {
        label: "Peanuts",
        description: "Peanuts, peanut butter and peanut oils",
      },
      soybeans: {
        label: "Soybeans",
        description: "Soy sauce, tofu, lecithin and soy products",
      },
      milk: {
        label: "Milk & Dairy (Lactose)",
        description: "Milk, cheese, butter, cream, yogurt and lactose",
      },
      tree_nuts: {
        label: "Tree Nuts",
        description:
          "Almonds, hazelnuts, walnuts, cashews, pistachios, pecans and products",
      },
      celery: {
        label: "Celery",
        description: "Celery stalks, celeriac, seeds and derived products",
      },
      mustard: {
        label: "Mustard",
        description: "Mustard seeds, mustard sauce and derived products",
      },
      sesame: {
        label: "Sesame Seeds",
        description: "Sesame seeds, tahini, sesame oil and products",
      },
      sulphites: {
        label: "Sulphur Dioxide & Sulphites",
        description: "Products containing sulphites above 10 mg/kg or 10 mg/L",
      },
      lupin: {
        label: "Lupin",
        description: "Lupin flour and lupin-based products",
      },
      molluscs: {
        label: "Molluscs",
        description: "Mussels, oysters, squid, octopus and derived products",
      },
    },
    dietary: {
      vegetarian: "Vegetarian",
      vegan: "Vegan",
      gluten_free: "Gluten-Free",
      dairy_free: "Dairy-Free",
      sugar_free: "Sugar-Free",
      spicy: "Spicy",
      extra_spicy: "Extra Spicy",
      contains_alcohol: "Contains Alcohol",
      halal: "Halal",
    },
    tags: {
      best_seller: "Best Seller",
      chefs_choice: "Chef's Choice",
      budget_friendly: "Value Pick",
      new_item: "New",
      signature: "Signature",
      seasonal: "Seasonal",
      homemade: "Homemade",
    },
  },

  de: {
    welcomeTitle: "Digitale Speisekarte",
    menusSectionTitle: "Unsere Menüs",
    noActiveMenus: "Derzeit sind keine aktiven Menüs verfügbar.",
    noProductsInMenu: "In diesem Menü sind noch keine aktiven Artikel vorhanden.",
    infoSectionTitle: "Restaurant-Infos",
    restaurantInfoButton: "Infos",
    backToWelcome: "Zurück zu den Menüs",
    switchMenuLabel: "Menü wechseln",
    languageLabel: "Sprache",
    menuCategoriesAriaLabel: "Menükategorien",
    openNow: "Jetzt geöffnet",
    closedNow: "Derzeit geschlossen",
    todayBadge: "Heute",
    closedDay: "Geschlossen",
    workingHoursTitle: "Öffnungszeiten",
    contactTitle: "Kontakt",
    socialTitle: "Soziale Medien",
    websiteLabel: "Webseite",
    locationTitle: "Standort",
    getDirections: "Route planen",
    openInOsm: "In OpenStreetMap öffnen",
    wifiTitle: "Gäste-WLAN",
    wifiOpenNetwork: "Offenes Gästenetzwerk",
    wifiPasswordLabel: "Passwort",
    wifiCopyButton: "Kopieren",
    wifiCopied: "WLAN-Passwort kopiert",
    wifiCopyError: "Passwort konnte nicht kopiert werden",
    showPassword: "Passwort anzeigen",
    hidePassword: "Passwort verbergen",
    googleReviewTitle: "Teilen Sie Ihre Erfahrung",
    googleReviewSubtitle: "Bewerten Sie uns auf Google",
    searchPlaceholder: "Im Menü suchen... (z. B. Suppe, Kaffee)",
    clearSearch: "Suche löschen",
    filterButton: "Filtern",
    filterDialogTitle: "Menü filtern",
    filterDialogDescription:
      "Filtern Sie Gerichte nach Ernährungsweise und Allergenen.",
    dietarySectionTitle: "Ernährungsweise",
    dietarySectionHint:
      "Es werden nur Gerichte mit allen ausgewählten Merkmalen angezeigt.",
    allergenExcludeTitle: "Allergene ausschließen",
    allergenExcludeHint:
      "Gerichte mit ausgewählten Allergenen werden ausgeblendet.",
    allergenDisclaimer:
      "Die Allergenfilterung basiert auf den Angaben des Restaurants. Bitte fragen Sie vor der Bestellung das Personal nach möglichen Kreuzkontaminationen.",
    filterClear: "Zurücksetzen",
    filterClearAll: "Alle löschen",
    filterResultsSuffix: "Artikel gefunden",
    filterApplyPrefix: "Ergebnisse ansehen",
    filterProductUnit: "Artikel",
    filterExcludeChipPrefix: "Ohne:",
    filterEmptyTitle:
      "Keine Artikel passend zu Ihrer Suche oder Ihren Filtern gefunden",
    filterEmptyAction: "Filter zurücksetzen",
    soldOutBadge: "Ausverkauft",
    soldOutNotice: "Dieser Artikel ist derzeit ausverkauft.",
    productDetailTitle: "Artikeldetails",
    descriptionTitle: "Beschreibung",
    startingFromSuffix: "ab",
    variationsTitle: "Portionen / Varianten",
    variationDefault: "Standard",
    optionGroupsTitle: "Zusatzoptionen",
    optionRequired: "Erforderlich",
    optionOptional: "Optional",
    optionFree: "Kostenlos",
    allergenWarningTitle: "Allergenhinweis",
    allergenWarningHint: "Dieses Gericht enthält folgende Allergene:",
    closeLabel: "Schließen",
    backLabel: "Zurück",
    notFoundTitle: "Restaurant oder Menü nicht gefunden",
    notFoundDescription:
      "Das gesuchte Restaurant oder Menü ist derzeit nicht veröffentlicht oder der Link ist ungültig.",
    poweredBy: "Erstellt mit MenüPanel",
    days: {
      monday: "Montag",
      tuesday: "Dienstag",
      wednesday: "Mittwoch",
      thursday: "Donnerstag",
      friday: "Freitag",
      saturday: "Samstag",
      sunday: "Sonntag",
    },
    allergens: {
      gluten: {
        label: "Glutenhaltiges Getreide",
        description: "Weizen, Roggen, Gerste, Hafer, Dinkel und Erzeugnisse",
      },
      crustaceans: {
        label: "Krebstiere",
        description: "Garnelen, Krabben, Hummer, Flusskrebse und Erzeugnisse",
      },
      eggs: {
        label: "Eier",
        description: "Eier und daraus gewonnene Erzeugnisse",
      },
      fish: {
        label: "Fisch",
        description: "Fisch und fischbasierte Saucen oder Erzeugnisse",
      },
      peanuts: {
        label: "Erdnüsse",
        description: "Erdnüsse, Erdnussbutter und Erdnussöl",
      },
      soybeans: {
        label: "Sojabohnen",
        description: "Sojasauce, Tofu, Lecithin und Sojaerzeugnisse",
      },
      milk: {
        label: "Milch & Laktose",
        description: "Milch, Käse, Butter, Sahne, Joghurt und Laktose",
      },
      tree_nuts: {
        label: "Schalenfrüchte",
        description:
          "Mandeln, Haselnüsse, Walnüsse, Cashews, Pistazien, Pekannüsse",
      },
      celery: {
        label: "Sellerie",
        description: "Staudensellerie, Knollensellerie, Samen und Erzeugnisse",
      },
      mustard: {
        label: "Senf",
        description: "Senfkörner, Senfsauce und daraus gewonnene Erzeugnisse",
      },
      sesame: {
        label: "Sesamsamen",
        description: "Sesam, Tahini, Sesamöl und Sesamerzeugnisse",
      },
      sulphites: {
        label: "Schwefeldioxid & Sulfite",
        description: "Erzeugnisse mit über 10 mg/kg oder 10 mg/L Sulfiten",
      },
      lupin: {
        label: "Lupinen",
        description: "Lupinenmehl und Lupinenerzeugnisse",
      },
      molluscs: {
        label: "Weichtiere",
        description: "Muscheln, Austern, Tintenfisch, Oktopus und Erzeugnisse",
      },
    },
    dietary: {
      vegetarian: "Vegetarisch",
      vegan: "Vegan",
      gluten_free: "Glutenfrei",
      dairy_free: "Laktosefrei",
      sugar_free: "Zuckerfrei",
      spicy: "Scharf",
      extra_spicy: "Sehr scharf",
      contains_alcohol: "Enthält Alkohol",
      halal: "Halal",
    },
    tags: {
      best_seller: "Bestseller",
      chefs_choice: "Empfehlung des Küchenchefs",
      budget_friendly: "Preiswert",
      new_item: "Neu",
      signature: "Haus-Spezialität",
      seasonal: "Saisonal",
      homemade: "Hausgemacht",
    },
  },

  ar: {
    welcomeTitle: "القائمة الرقمية",
    menusSectionTitle: "قوائمنا",
    noActiveMenus: "لا توجد قوائم نشطة متاحة حاليًا.",
    noProductsInMenu: "لا توجد أصناف نشطة في هذه القائمة بعد.",
    infoSectionTitle: "معلومات المطعم",
    restaurantInfoButton: "المعلومات",
    backToWelcome: "العودة إلى القوائم",
    switchMenuLabel: "تغيير القائمة",
    languageLabel: "اللغة",
    menuCategoriesAriaLabel: "فئات القائمة",
    openNow: "مفتوح الآن",
    closedNow: "مغلق الآن",
    todayBadge: "اليوم",
    closedDay: "مغلق",
    workingHoursTitle: "ساعات العمل",
    contactTitle: "التواصل",
    socialTitle: "وسائل التواصل الاجتماعي",
    websiteLabel: "الموقع الإلكتروني",
    locationTitle: "الموقع",
    getDirections: "الحصول على الاتجاهات",
    openInOsm: "فتح في OpenStreetMap",
    wifiTitle: "واي فاي الضيوف",
    wifiOpenNetwork: "شبكة ضيوف بدون كلمة مرور",
    wifiPasswordLabel: "كلمة المرور",
    wifiCopyButton: "نسخ",
    wifiCopied: "تم نسخ كلمة مرور الواي فاي",
    wifiCopyError: "تعذّر نسخ كلمة المرور",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    googleReviewTitle: "شاركنا تجربتك",
    googleReviewSubtitle: "قيّمنا على Google",
    searchPlaceholder: "ابحث في القائمة... (مثال: شوربة، قهوة)",
    clearSearch: "مسح البحث",
    filterButton: "تصفية",
    filterDialogTitle: "تصفية القائمة",
    filterDialogDescription:
      "قم بتصفية الأطباق حسب تفضيلاتك الغذائية وحساسية مسببات الحساسية.",
    dietarySectionTitle: "التفضيلات الغذائية",
    dietarySectionHint: "تظهر فقط الأصناف المطابقة لجميع الخيارات المحددة.",
    allergenExcludeTitle: "استبعاد مسببات الحساسية",
    allergenExcludeHint:
      "سيتم إخفاء الأطباق التي تحتوي على مسببات الحساسية المحددة.",
    allergenDisclaimer:
      "تعتمد تصفية مسببات الحساسية على المعلومات التي يدخلها المطعم. يرجى استشارة فريق الخدمة قبل الطلب لتجنب التلوث المتبادل.",
    filterClear: "مسح",
    filterClearAll: "مسح الكل",
    filterResultsSuffix: "صنف متاح",
    filterApplyPrefix: "عرض النتائج",
    filterProductUnit: "صنف",
    filterExcludeChipPrefix: "بدون:",
    filterEmptyTitle: "لم يتم العثور على أصناف مطابقة لبحثك أو الفلاتر المحددة",
    filterEmptyAction: "مسح الفلاتر",
    soldOutBadge: "نفد",
    soldOutNotice: "هذا الصنف غير متوفر حاليًا.",
    productDetailTitle: "تفاصيل الصنف",
    descriptionTitle: "الوصف",
    startingFromSuffix: "يبدأ من",
    variationsTitle: "الأحجام / الحصص",
    variationDefault: "افتراضي",
    optionGroupsTitle: "إضافات وخيارات",
    optionRequired: "إلزامي",
    optionOptional: "اختياري",
    optionFree: "مجاني",
    allergenWarningTitle: "تنبيه مسببات الحساسية",
    allergenWarningHint: "يحتوي هذا الصنف على مسببات الحساسية التالية:",
    closeLabel: "إغلاق",
    backLabel: "رجوع",
    notFoundTitle: "المطعم أو القائمة غير موجودة",
    notFoundDescription:
      "المطعم أو القائمة التي تبحث عنها غير منشورة حاليًا أو قد يكون الرابط غير صالح.",
    poweredBy: "مدعوم بواسطة MenüPanel",
    days: {
      monday: "الاثنين",
      tuesday: "الثلاثاء",
      wednesday: "الأربعاء",
      thursday: "الخميس",
      friday: "الجمعة",
      saturday: "السبت",
      sunday: "الأحد",
    },
    allergens: {
      gluten: {
        label: "الحبوب المحتوية على الغلوتين",
        description: "القمح والشعير والشوفان والجاودار ومنتجاتها",
      },
      crustaceans: {
        label: "القشريات",
        description: "الروبيان والسلطعون والكركند ومنتجاتها",
      },
      eggs: {
        label: "البيض",
        description: "البيض والمنتجات المحتوية على البيض",
      },
      fish: {
        label: "الأسماك",
        description: "الأسماك والصلصات والمنتجات السمكية",
      },
      peanuts: {
        label: "الفول السوداني",
        description: "الفول السوداني وزبدة وزيوت الفول السوداني",
      },
      soybeans: {
        label: "فول الصويا",
        description: "صلصة الصويا والتوفو والليسيثين ومنتجات الصويا",
      },
      milk: {
        label: "الحليب ومنتجات الألبان (اللاكتوز)",
        description: "الحليب والجبن والزبدة والقشطة والزبادي واللاكتوز",
      },
      tree_nuts: {
        label: "المكسرات",
        description: "اللوز والبندق والجوز والكاجو والفستق الحلبي والبيكان",
      },
      celery: {
        label: "الكرفس",
        description: "سيقان وجذور وبذور الكرفس ومنتجاتها",
      },
      mustard: {
        label: "الخردل",
        description: "بذور الخردل وصلصة الخردل ومنتجاتها",
      },
      sesame: {
        label: "بذور السمسم",
        description: "السمسم والطحينة وزيت السمسم ومنتجاتها",
      },
      sulphites: {
        label: "ثاني أكسيد الكبريت والكبريتيت",
        description: "منتجات تحتوي على الكبريتيت بنسبة تتجاوز 10 ملغ/كغ",
      },
      lupin: {
        label: "الترمس",
        description: "دقيق الترمس والمنتجات المحتوية عليه",
      },
      molluscs: {
        label: "الرخويات",
        description: "بلح البحر والمحار والحبار والأخطبوط ومنتجاتها",
      },
    },
    dietary: {
      vegetarian: "نباتي",
      vegan: "نباتي صرف (فيغان)",
      gluten_free: "خالٍ من الغلوتين",
      dairy_free: "خالٍ من الألبان",
      sugar_free: "خالٍ من السكر",
      spicy: "حار",
      extra_spicy: "حار جدًا",
      contains_alcohol: "يحتوي على كحول",
      halal: "حلال",
    },
    tags: {
      best_seller: "الأكثر مبيعًا",
      chefs_choice: "اختيار الشيف",
      budget_friendly: "اقتصادي",
      new_item: "جديد",
      signature: "طبق مميز",
      seasonal: "موسمي",
      homemade: "تحضير منزلي",
    },
  },

  ru: {
    welcomeTitle: "Цифровое меню",
    menusSectionTitle: "Наши меню",
    noActiveMenus: "В данный момент нет доступных активных меню.",
    noProductsInMenu: "В этом меню пока нет активных позиций.",
    infoSectionTitle: "О ресторане",
    restaurantInfoButton: "Инфо",
    backToWelcome: "К списку меню",
    switchMenuLabel: "Сменить меню",
    languageLabel: "Язык",
    menuCategoriesAriaLabel: "Категории меню",
    openNow: "Открыто сейчас",
    closedNow: "Сейчас закрыто",
    todayBadge: "Сегодня",
    closedDay: "Закрыто",
    workingHoursTitle: "Часы работы",
    contactTitle: "Контакты",
    socialTitle: "Социальные сети",
    websiteLabel: "Веб-сайт",
    locationTitle: "Адрес",
    getDirections: "Построить маршрут",
    openInOsm: "Открыть в OpenStreetMap",
    wifiTitle: "Гостевой Wi-Fi",
    wifiOpenNetwork: "Открытая гостевая сеть",
    wifiPasswordLabel: "Пароль",
    wifiCopyButton: "Копировать",
    wifiCopied: "Пароль Wi-Fi скопирован",
    wifiCopyError: "Не удалось скопировать пароль",
    showPassword: "Показать пароль",
    hidePassword: "Скрыть пароль",
    googleReviewTitle: "Поделитесь впечатлением",
    googleReviewSubtitle: "Оцените нас в Google",
    searchPlaceholder: "Поиск по меню... (напр. суп, кофе)",
    clearSearch: "Очистить поиск",
    filterButton: "Фильтр",
    filterDialogTitle: "Фильтр меню",
    filterDialogDescription:
      "Подберите блюда по диетическим предпочтениям и исключите аллергены.",
    dietarySectionTitle: "Диетические предпочтения",
    dietarySectionHint: "Показаны блюда, соответствующие всем выбранным опциям.",
    allergenExcludeTitle: "Исключить аллергены",
    allergenExcludeHint: "Блюда с выбранными аллергенами будут скрыты.",
    allergenDisclaimer:
      "Фильтрация по аллергенам основана на данных ресторана. При риске перекрестного загрязнения уточните состав у персонала.",
    filterClear: "Сбросить",
    filterClearAll: "Сбросить все",
    filterResultsSuffix: "блюд найдено",
    filterApplyPrefix: "Показать",
    filterProductUnit: "позиций",
    filterExcludeChipPrefix: "Без:",
    filterEmptyTitle: "По вашему запросу или фильтрам ничего не найдено",
    filterEmptyAction: "Сбросить фильтры",
    soldOutBadge: "Нет в наличии",
    soldOutNotice: "Это блюдо временно отсутствует.",
    productDetailTitle: "О блюде",
    descriptionTitle: "Описание",
    startingFromSuffix: "от",
    variationsTitle: "Порции / Варианты",
    variationDefault: "По умолчанию",
    optionGroupsTitle: "Дополнительные опции",
    optionRequired: "Обязательно",
    optionOptional: "Необязательно",
    optionFree: "Бесплатно",
    allergenWarningTitle: "Информация об аллергенах",
    allergenWarningHint: "Данное блюдо содержит следующие аллергены:",
    closeLabel: "Закрыть",
    backLabel: "Назад",
    notFoundTitle: "Ресторан или меню не найдены",
    notFoundDescription:
      "Запрашиваемый ресторан или меню сейчас не опубликованы или ссылка недействительна.",
    poweredBy: "Создано с MenüPanel",
    days: {
      monday: "Понедельник",
      tuesday: "Вторник",
      wednesday: "Среда",
      thursday: "Четверг",
      friday: "Пятница",
      saturday: "Суббота",
      sunday: "Воскресенье",
    },
    allergens: {
      gluten: {
        label: "Злаки, содержащие глютен",
        description: "Пшеница, рожь, ячмень, овес, полба и продукты из них",
      },
      crustaceans: {
        label: "Ракообразные",
        description: "Креветки, крабы, омары, раки и продукты из них",
      },
      eggs: {
        label: "Яйца",
        description: "Яйца и продукты, содержащие яйца",
      },
      fish: {
        label: "Рыба",
        description: "Рыба, рыбные соусы и продукты из рыбы",
      },
      peanuts: {
        label: "Арахис",
        description: "Арахис, арахисовая паста и арахисовое масло",
      },
      soybeans: {
        label: "Соя",
        description: "Соевый соус, тофу, лецитин и соевые продукты",
      },
      milk: {
        label: "Молоко и молочные продукты (лактоза)",
        description: "Молоко, сыр, масло, сливки, йогурт и лактоза",
      },
      tree_nuts: {
        label: "Орехи",
        description:
          "Миндаль, фундук, грецкий орех, кешью, фисташки, пекан и др.",
      },
      celery: {
        label: "Сельдерей",
        description: "Стебли, корень, семена сельдерея и продукты из них",
      },
      mustard: {
        label: "Горчица",
        description: "Семена горчицы, горчичный соус и продукты из нее",
      },
      sesame: {
        label: "Кунжут",
        description: "Семена кунжута, тахини, кунжутное масло и продукты",
      },
      sulphites: {
        label: "Диоксид серы и сульфиты",
        description: "Продукты с содержанием сульфитов более 10 мг/кг",
      },
      lupin: {
        label: "Люпин",
        description: "Люпиновая мука и продукты из люпина",
      },
      molluscs: {
        label: "Моллюски",
        description: "Мидии, устрицы, кальмары, осьминоги и продукты из них",
      },
    },
    dietary: {
      vegetarian: "Вегетарианское",
      vegan: "Веганское",
      gluten_free: "Без глютена",
      dairy_free: "Без молока",
      sugar_free: "Без сахара",
      spicy: "Острое",
      extra_spicy: "Очень острое",
      contains_alcohol: "Содержит алкоголь",
      halal: "Халяль",
    },
    tags: {
      best_seller: "Хит продаж",
      chefs_choice: "Выбор шефа",
      budget_friendly: "Выгодная цена",
      new_item: "Новинка",
      signature: "Фирменное",
      seasonal: "Сезонное",
      homemade: "Домашнее",
    },
  },
};

export function getQrDictionary(locale: LocaleCode): QrLocaleDictionary {
  return QR_DICTIONARIES[locale] ?? QR_DICTIONARIES.tr;
}

export function resolveLocalizedText<T extends LocalizedTextFields>(
  base: string,
  translations: TranslationMap<T> | undefined,
  locale: LocaleCode,
  field: "name" | "description" = "name",
): string {
  if (locale === "tr") {
    return base;
  }
  const translated = translations?.[locale]?.[field];
  if (typeof translated === "string") {
    const trimmed = translated.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return base;
}

export function resolveLocalizedString(
  base: string,
  translated?: string,
): string {
  if (typeof translated === "string") {
    const trimmed = translated.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return base;
}

export function buildQrHref(path: string, locale: LocaleCode): string {
  if (locale === "tr") {
    return path;
  }
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}lang=${locale}`;
}
