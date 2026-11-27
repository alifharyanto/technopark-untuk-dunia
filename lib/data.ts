export type CatalogItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: "Produk" | "Layanan";
  image: string;
};

export type CatalogOrder = {
  code: string;
  catalogId: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  name: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: "Bayar di tempat";
  status: "Menunggu" | "Diproses" | "Selesai" | "Dibatalkan";
  createdAt: string;
  ipAddress: string;
  userAgent: string;
};

export type CatalogOrderCustomerDetails = Pick<CatalogOrder, "name" | "phone" | "address" | "note">;

export type KaryaItem = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage: string | null;
  category: string;
  creatorName: string;
  creatorTeam: string;
  creatorClass: string;
  creatorUnit: string;
  creatorBatch: string;
  projectDate: string | null;
  status: "draft" | "published";
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type BookingStatus = "Menunggu" | "Dikonfirmasi" | "Siap diambil" | "Selesai" | "Dibatalkan";

export type Booking = {
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  problem: string;
  mode: "workshop" | "visit";
  media: string[];
  createdAt: string;
  status: BookingStatus;
  serviceType?: "general" | "printing";
  className?: string;
  major?: string;
  printSheets?: number;
  printUnitPrice?: number;
  printTotalPrice?: number;
  colorMode?: string;
  whatsapp?: string;
  printDescription?: string;
  cancellationReason?: string;
};

export type BookingCustomerDetails = Pick<Booking, "name" | "phone" | "email" | "address">;

export type ContactMessage = {
  id: number;
  name: string;
  contactMethod: "email" | "whatsapp";
  contactValue: string;
  message: string;
  createdAt: string;
};

export type FinanceTransaction = {
  id: number;
  type: "income" | "expense";
  amount: number;
  description: string;
  attachment: string | null;
  createdAt: string;
};

export type FinanceLedger = {
  transactions: FinanceTransaction[];
  incomeTotal: string;
  expenseTotal: string;
};

export const initialCatalog: CatalogItem[] = [
  {
    id: "laptop-pro",
    slug: "laptop-pro-14",
    name: "Laptop Pro 14",
    description: "Laptop performa tinggi untuk kerja kreatif dan produktivitas harian.",
    price: 12990000,
    stock: 4,
    category: "Produk",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "ssd-nvme",
    slug: "ssd-nvme-1tb",
    name: "SSD NVMe 1TB",
    description: "Penyimpanan generasi terbaru, cepat dan andal untuk sistem Anda.",
    price: 1499000,
    stock: 12,
    category: "Produk",
    image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "ram-upgrade",
    slug: "upgrade-ram",
    name: "Upgrade RAM",
    description: "Upgrade kapasitas RAM dan optimasi performa perangkat.",
    price: 350000,
    stock: 20,
    category: "Layanan",
    image: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "diagnostic",
    slug: "diagnostik-perangkat",
    name: "Diagnostik Perangkat",
    description: "Pemeriksaan menyeluruh untuk menemukan sumber masalah perangkat.",
    price: 75000,
    stock: 0,
    category: "Layanan",
    image: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "router-wifi",
    slug: "router-wi-fi-6",
    name: "Router Wi-Fi 6",
    description: "Koneksi lebih stabil untuk rumah dan ruang kerja modern.",
    price: 890000,
    stock: 7,
    category: "Produk",
    image: "https://images.unsplash.com/photo-1606904825846-647eb07f5be2?auto=format&fit=crop&w=1000&q=85",
  },
];

export const formatRupiah = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);

export function getBookingFileColorMode(
  booking: Pick<Booking, "colorMode" | "printDescription" | "problem">,
  index: number
): "Berwarna" | "Tidak Berwarna" {
  const fileNum = index + 1;
  const desc = `${booking.printDescription || ""} ${booking.problem || ""}`;
  const pattern = new RegExp(`File\\s*#?${fileNum}\\b[^,\\n|]*?(Berwarna|Tidak Berwarna|Hitam Putih|BW|Warna)`, "i");
  const match = desc.match(pattern);
  if (match?.[1]) {
    const val = match[1].toLowerCase();
    if (val.includes("tidak") || val.includes("hitam") || val === "bw") {
      return "Tidak Berwarna";
    }
    return "Berwarna";
  }
  if (booking.colorMode === "Tidak Berwarna") {
    return "Tidak Berwarna";
  }
  return "Berwarna";
}
