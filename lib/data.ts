export type CatalogItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "Produk" | "Layanan";
  image: string;
};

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
  status: "Menunggu" | "Dikonfirmasi" | "Selesai";
};

export type ContactMessage = {
  id: number;
  name: string;
  contactMethod: "email" | "whatsapp";
  contactValue: string;
  message: string;
  createdAt: string;
};

export const initialCatalog: CatalogItem[] = [
  {
    id: "laptop-pro",
    name: "Laptop Pro 14",
    description: "Laptop performa tinggi untuk kerja kreatif dan produktivitas harian.",
    price: 12990000,
    category: "Produk",
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "ssd-nvme",
    name: "SSD NVMe 1TB",
    description: "Penyimpanan generasi terbaru, cepat dan andal untuk sistem Anda.",
    price: 1499000,
    category: "Produk",
    image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "ram-upgrade",
    name: "Upgrade RAM",
    description: "Upgrade kapasitas RAM dan optimasi performa perangkat.",
    price: 350000,
    category: "Layanan",
    image: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "diagnostic",
    name: "Diagnostik Perangkat",
    description: "Pemeriksaan menyeluruh untuk menemukan sumber masalah perangkat.",
    price: 75000,
    category: "Layanan",
    image: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "router-wifi",
    name: "Router Wi-Fi 6",
    description: "Koneksi lebih stabil untuk rumah dan ruang kerja modern.",
    price: 890000,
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
