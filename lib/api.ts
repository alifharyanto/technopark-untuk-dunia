import type { Booking, BookingCustomerDetails, CatalogItem, CatalogOrder, CatalogOrderCustomerDetails, ContactMessage, FinanceLedger, FinanceTransaction } from "@/lib/data";

export type AdminLoginHistory = {
  id: number;
  username: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  createdAt: string;
};

export type BookingReceipt = Pick<Booking, "code" | "name" | "mode" | "createdAt" | "status">;

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("admin-auth-expired"));
    }
    throw new Error(body?.error ?? `Permintaan gagal (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export const fetchCatalog = () => request<CatalogItem[]>("/api/v1/katalog");
export const fetchCatalogItem = (slug: string) =>
  request<CatalogItem>(`/api/v1/katalog/item/${encodeURIComponent(slug)}`);
export const createCatalogOrder = (order: Omit<CatalogOrder, "code" | "createdAt" | "status" | "ipAddress" | "userAgent">) =>
  request<CatalogOrder>("/api/v1/catalog-orders", { method: "POST", body: JSON.stringify(order) });
export const fetchPublicCatalogOrder = (code: string) =>
  request<CatalogOrder>(`/api/v1/public/catalog-orders/${encodeURIComponent(code)}`);
export const fetchCatalogOrders = () =>
  request<CatalogOrder[]>("/api/v1/catalog-orders");
export const editCatalogOrderStatus = (code: string, status: CatalogOrder["status"]) =>
  request<{ success: true }>(`/api/v1/catalog-orders/${encodeURIComponent(code)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
export const editCatalogOrder = (code: string, details: CatalogOrderCustomerDetails) =>
  request<CatalogOrder>(`/api/v1/catalog-orders/${encodeURIComponent(code)}`, {
    method: "PUT",
    body: JSON.stringify(details),
  });
export const addCatalogItem = (item: FormData) =>
  request<CatalogItem>("/api/v1/katalog", { method: "POST", body: item });
export const editCatalogItem = (id: string, item: FormData) =>
  request<{ item: CatalogItem }>(`/api/v1/katalog/${encodeURIComponent(id)}`, { method: "PUT", body: item });
export const deleteCatalogItem = (id: string) =>
  request<{ success: true }>(`/api/v1/katalog/${encodeURIComponent(id)}`, { method: "DELETE" });

export const fetchBookings = () => request<Booking[]>("/api/v1/bookings");
export const fetchBooking = (code: string) =>
  request<Booking>(`/api/v1/bookings/${encodeURIComponent(code)}`);
export const fetchPublicBooking = (code: string) =>
  request<BookingReceipt>(`/api/v1/public/bookings/${encodeURIComponent(code)}`);
export const fetchAdminLoginHistory = () => request<AdminLoginHistory[]>("/api/v1/auth/history");
export const addBooking = (booking: Omit<Booking, "createdAt" | "status">) =>
  request<Booking & { waUrl?: string }>("/api/v1/bookings", { method: "POST", body: JSON.stringify(booking) });
export const uploadPrintingFiles = async (files: File[]) => {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  return request<{ files: { name: string; url: string }[] }>("/api/v1/printing-files", { method: "POST", body: form });
};
export const addPrintingBooking = (input: {
  name: string;
  className: string;
  major: string;
  whatsapp?: string;
  printDescription: string;
  printSheets: number;
  colorMode?: string;
  printUnitPrice?: number;
  printTotalPrice?: number;
  files: string[];
}) =>
  request<Booking & { waUrl?: string }>("/api/v1/printing", { method: "POST", body: JSON.stringify(input) });
export const fetchPublicPrintingBooking = (code: string) =>
  request<Booking>(`/api/v1/public/printing/${encodeURIComponent(code)}`);
export const editBookingStatus = (code: string, status: Booking["status"], cancellationReason?: string) =>
  request<{ success: true }>(`/api/v1/bookings/${encodeURIComponent(code)}`, {
    method: "PATCH",
    body: JSON.stringify({ status, cancellationReason }),
  });
export const editBookingCustomer = (code: string, customer: BookingCustomerDetails) =>
  request<Booking>(`/api/v1/bookings/${encodeURIComponent(code)}`, { method: "PUT", body: JSON.stringify(customer) });

export const fetchDashboardSummary = () =>
  request<{ bookings: number; openBookings: number; completedBookings: number; catalogItems: number }>("/api/v1/dashboard");

export const addContactMessage = (message: Omit<ContactMessage, "id" | "createdAt">) =>
  request<ContactMessage>("/api/v1/contact", { method: "POST", body: JSON.stringify(message) });
export const fetchContactMessages = () => request<ContactMessage[]>("/api/v1/contact");
export const fetchFinanceLedger = () => request<FinanceLedger>("/api/v1/finance");
export const addFinanceTransaction = (transaction: FormData) =>
  request<FinanceTransaction>("/api/v1/finance", { method: "POST", body: transaction });
export const editFinanceTransaction = (transaction: FormData) =>
  request<FinanceTransaction>("/api/v1/finance", { method: "PUT", body: transaction });

export interface RatingLinkResponse {
  status: "active" | "completed" | "expired";
  token: string;
  expiresAt: string;
  url: string;
  bookingCode: string;
  rating?: number | null;
  review?: string | null;
  ratedAt?: string | null;
}

export const generateRatingLink = (bookingCode: string, renew = false) =>
  request<RatingLinkResponse>("/api/v1/admin/ratings/link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingCode, renew }),
  });

export const fetchRatingLinkStatus = (bookingCode: string) =>
  request<RatingLinkResponse>(`/api/v1/admin/ratings/link?bookingCode=${encodeURIComponent(bookingCode)}`);

export interface PublicRatingResponse {
  status: "active" | "completed" | "expired";
  bookingCode: string;
  expiresAt?: string;
  ratedAt?: string;
  customerName?: string;
  serviceType?: string;
  problem?: string;
  printDescription?: string;
  rating?: number | null;
  review?: string | null;
  error?: string;
}

export const fetchPublicRating = (token: string) =>
  request<PublicRatingResponse>(`/api/v1/public/ratings/${encodeURIComponent(token)}`);

export const submitPublicRating = (token: string, rating: number, review?: string, customerName?: string) =>
  request<{ success: boolean; message: string }>(`/api/v1/public/ratings/${encodeURIComponent(token)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating, review, customerName }),
  });

export interface PublicRatingListItem {
  id: number;
  bookingCode: string;
  customerName: string;
  rating: number;
  review: string | null;
  isHidden: boolean;
  ratedAt: string;
  serviceType?: string;
  problem?: string;
}

export interface PublicRatingStats {
  total: number;
  average: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export interface PublicRatingsListResponse {
  items: PublicRatingListItem[];
  total: number;
  stats: PublicRatingStats;
}

export const fetchPublicRatingsList = (params?: { star?: number; limit?: number; offset?: number }) => {
  const query = new URLSearchParams();
  if (params?.star) query.set("star", String(params.star));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));
  const qs = query.toString();
  return request<PublicRatingsListResponse>(`/api/v1/public/ratings${qs ? `?${qs}` : ""}`);
};

export interface AdminRatingListResponse {
  items: PublicRatingListItem[];
  total: number;
  stats: PublicRatingStats;
}

export const fetchAdminRatings = (params?: { star?: number; isHidden?: boolean | "all"; search?: string; limit?: number; offset?: number }) => {
  const query = new URLSearchParams();
  if (params?.star) query.set("star", String(params.star));
  if (params?.isHidden !== undefined && params?.isHidden !== "all") query.set("isHidden", String(params.isHidden));
  if (params?.search) query.set("search", params.search);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));
  const qs = query.toString();
  return request<AdminRatingListResponse>(`/api/v1/admin/ratings${qs ? `?${qs}` : ""}`);
};

export const updateAdminRating = (id: number, data: { review?: string; customerName?: string; isHidden?: boolean; rating?: number }) =>
  request<{ success: boolean; message: string }>(`/api/v1/admin/ratings/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export const deleteAdminRating = (id: number) =>
  request<{ success: boolean; message: string }>(`/api/v1/admin/ratings/${id}`, {
    method: "DELETE",
  });
