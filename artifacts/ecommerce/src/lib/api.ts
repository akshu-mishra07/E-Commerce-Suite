async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("ecommerce_token");
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");

  const res = await fetch(`/api${path}`, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error ?? "Request failed"), { status: res.status, data: err });
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

// ---- Types ----------------------------------------------------------------

export interface Review {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  helpful: number;
  createdAt: string;
}

export interface ReviewStats {
  avg: number;
  count: number;
  distribution: Record<number, number>;
}

export interface WishlistItem {
  id: number;
  productId: number;
  addedAt: string;
  product: ProductDetail;
}

export interface ProductDetail {
  id: number;
  name: string;
  description: string;
  price: number;
  comparePrice: number | null;
  imageUrl: string;
  images: string[];
  stock: number;
  sku: string;
  brand: string | null;
  tags: string[];
  specifications: Record<string, string>;
  featured: boolean;
  isOnSale: boolean;
  categoryId: number | null;
  categoryName: string | null;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minAmount: number;
  description: string;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  isActive?: boolean;
}

export interface Notification {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ReturnRequest {
  id: number;
  orderId: number;
  userId: number;
  reason: string;
  description: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SearchSuggestion {
  products: { id: number; name: string; imageUrl: string; price: number }[];
  categories: { id: number; name: string }[];
}
