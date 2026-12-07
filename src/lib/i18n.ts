export type Locale = "id" | "en";

export const LOCALE_COOKIE_NAME = "optik_locale";

export function normalizeLocale(raw?: string | null): Locale {
  return raw === "en" ? "en" : "id";
}

export const translations = {
  id: {
    brandName: "Optik Nusantara",
    nav: {
      frames: "Koleksi Frame",
      contactLenses: "Lensa Kontak",
      trackOrder: "Lacak Pesanan",
      staffPortal: "Portal Staff",
      cart: "Keranjang",
      account: "Akun",
    },
    home: {
      eyebrow: "Optik & Lab Lensa Presisi",
      headline: "Kacamata & Lensa Resep, Diverifikasi Optometris.",
      subtitle:
        "Pilih frame sesuai dimensi wajah Anda, konfigurasikan lensa Single Vision hingga Progresif, unggah resep dokter, dan pantau pengerjaan lab secara transparan.",
      ctaFrames: "Jelajahi Koleksi Frame",
      ctaContactLens: "Konfigurasi Lensa Kontak",
      trustBadge1Title: "Terverifikasi Optometris",
      trustBadge1Sub: "Validasi klinis OD/OS sebelum potong lensa",
      trustBadge2Title: "Jaminan Ukuran Pas",
      trustBadge2Sub: "Panduan milimeter lebar lensa & bridge",
      trustBadge3Title: "Multi-Cabang & Lab",
      trustBadge3Sub: "Ambil di cabang atau kirim kurir tersegel",
      sectionTitle: "Alur Layanan Optik",
      step1Title: "1. Pilih Frame & Ukuran",
      step1Desc: "Filter berdasarkan bentuk wajah, material asetat atau titanium, serta ukuran milimeter.",
      step2Title: "2. Lensa & Input Resep",
      step2Desc: "Validasi otomatis SPH, CYL, AXIS, ADD, PD serta kecocokan indeks lensa 1.56 hingga 1.74.",
      step3Title: "3. Verifikasi & Lab QC",
      step3Desc: "Setiap resep diperiksa optometris berlisensi sebelum masuk pemotongan lensa dan Quality Control.",
      trackerBanner: "Sudah memesan? Pantau status verifikasi resep & progres pengerjaan lab Anda secara langsung.",
      trackerAction: "Lacak Pesanan",
    },
    catalogTitle: "Koleksi Kacamata",
    catalogSubtitle: "Pilih frame sesuai bentuk wajah dan ukuran milimeter yang pas.",
    filterShape: "Bentuk Frame",
    filterMaterial: "Material",
    filterRim: "Tipe Bingkai",
    filterGender: "Kategori",
    filterFace: "Bentuk Wajah",
    filterReset: "Reset Filter",
    emptyTitle: "Tidak ada frame yang cocok",
    emptyDesc: "Coba ubah atau reset filter pencarian Anda.",
    errorTitle: "Gagal memuat katalog",
    errorRetry: "Coba Lagi",
    inStock: "Tersedia",
    outOfStock: "Stok Habis",
    viewDetail: "Pilih Lensa & Ukuran",
    rim_full_rim: "Full Rim",
    rim_semi_rimless: "Semi-Rimless",
    rim_rimless: "Rimless",
    orderStatuses: {
      pending_payment: "Menunggu Pembayaran",
      verifying_payment: "Memverifikasi Bukti Transfer",
      paid: "Pembayaran Diterima",
      awaiting_rx: "Menunggu Verifikasi Resep",
      in_lab: "Dalam Pemotongan Lensa Lab",
      qc_passed: "Lolos Pemeriksaan Kualitas",
      ready_for_pickup: "Siap Diambil di Cabang",
      shipped: "Dalam Pengiriman Kurir",
      completed: "Pesanan Selesai",
      cancelled: "Dibatalkan",
    },
    rxStatuses: {
      pending_review: "Menunggu Tinjauan Optometris",
      approved: "Resep Disetujui",
      needs_clarification: "Perlu Klarifikasi Resep",
      rejected: "Resep Ditolak",
      not_required: "Tanpa Resep",
    },
  },
  en: {
    brandName: "Optik Nusantara",
    nav: {
      frames: "Frames",
      contactLenses: "Contact Lenses",
      trackOrder: "Track Order",
      staffPortal: "Staff Portal",
      cart: "Cart",
      account: "Account",
    },
    home: {
      eyebrow: "Precision Eyewear & Optical Lab",
      headline: "Prescription Eyewear, Verified by Licensed Optometrists.",
      subtitle:
        "Choose frames matched to your facial fit, configure Single Vision to Progressive lenses, upload your prescription, and follow every lab stage.",
      ctaFrames: "Browse Frame Collection",
      ctaContactLens: "Configure Contact Lenses",
      trustBadge1Title: "Optometrist Verified",
      trustBadge1Sub: "Clinical OD/OS review before lens edging",
      trustBadge2Title: "Millimeter Fit Clarity",
      trustBadge2Sub: "Exact lens width, bridge, and temple sizing",
      trustBadge3Title: "Branch Pickup & Delivery",
      trustBadge3Sub: "Collect in-store or track sealed courier dispatch",
      sectionTitle: "Optical Service Workflow",
      step1Title: "1. Select Frame & Fit",
      step1Desc: "Filter by face shape, acetate or titanium build, and millimeter sizing.",
      step2Title: "2. Lens & Rx Configuration",
      step2Desc: "Instant SPH, CYL, AXIS, ADD, PD validation with 1.56 to 1.74 index guidance.",
      step3Title: "3. Clinical Check & Lab QC",
      step3Desc: "Licensed optometrists verify every prescription prior to edging and quality inspection.",
      trackerBanner: "Already ordered? Follow your prescription verification and optical lab progress live.",
      trackerAction: "Track Order",
    },
    catalogTitle: "Eyewear Collection",
    catalogSubtitle: "Find frames tailored to your face shape and millimeter fit.",
    filterShape: "Frame Shape",
    filterMaterial: "Material",
    filterRim: "Rim Type",
    filterGender: "Category",
    filterFace: "Face Shape",
    filterReset: "Reset Filters",
    emptyTitle: "No matching frames found",
    emptyDesc: "Try adjusting or clearing your active filters.",
    errorTitle: "Failed to load catalog",
    errorRetry: "Retry",
    inStock: "In Stock",
    outOfStock: "Out of Stock",
    viewDetail: "Select Lenses & Fit",
    rim_full_rim: "Full Rim",
    rim_semi_rimless: "Semi-Rimless",
    rim_rimless: "Rimless",
    orderStatuses: {
      pending_payment: "Awaiting Payment",
      verifying_payment: "Verifying Payment Proof",
      paid: "Payment Confirmed",
      awaiting_rx: "Awaiting Prescription Review",
      in_lab: "In Optical Lab Edging",
      qc_passed: "Quality Inspection Passed",
      ready_for_pickup: "Ready for Branch Pickup",
      shipped: "Shipped via Courier",
      completed: "Completed",
      cancelled: "Cancelled",
    },
    rxStatuses: {
      pending_review: "Pending Optometrist Review",
      approved: "Prescription Approved",
      needs_clarification: "Clarification Requested",
      rejected: "Prescription Declined",
      not_required: "No Prescription Required",
    },
  },
} as const;

type FlatCatalogKey =
  | "catalogTitle"
  | "catalogSubtitle"
  | "filterShape"
  | "filterMaterial"
  | "filterRim"
  | "filterGender"
  | "filterFace"
  | "filterReset"
  | "emptyTitle"
  | "emptyDesc"
  | "errorTitle"
  | "errorRetry"
  | "inStock"
  | "outOfStock"
  | "viewDetail"
  | "rim_full_rim"
  | "rim_semi_rimless"
  | "rim_rimless";

export function t(locale: Locale, key: FlatCatalogKey): string {
  return translations[locale][key];
}

export function getOrderStatusLabel(locale: Locale, status: string): string {
  const map = translations[locale].orderStatuses as Record<string, string>;
  return map[status] ?? status;
}

export function getRxStatusLabel(locale: Locale, status: string): string {
  const map = translations[locale].rxStatuses as Record<string, string>;
  return map[status] ?? status;
}

export function formatCurrency(amountMinor: number, currency = "IDR"): string {
  return new Intl.NumberFormat(currency === "IDR" ? "id-ID" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor);
}
