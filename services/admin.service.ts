const ADMIN_KEY = "aroicon_admin_key";

export function getAdminKey() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(ADMIN_KEY);
}

export function setAdminKey(key: string) {
  sessionStorage.setItem(ADMIN_KEY, key);
}

export function clearAdminKey() {
  if (typeof window !== "undefined") sessionStorage.removeItem(ADMIN_KEY);
}

export interface AdminApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}

export async function adminRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const key = getAdminKey();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (key) headers.set("x-admin-key", key);
  const response = await fetch(url, { ...init, headers, cache: "no-store" });
  const result = await response.json() as AdminApiResponse<T>;
  if (!response.ok || !result.success) {
    if (response.status === 401) clearAdminKey();
    throw new Error(result.message || "Request failed.");
  }
  return result.data;
}

export interface AdminCertificate {
  key: string; name: string; description: string; requiresPaperTitle: boolean;
  titleLabel?: string | null; titlePlaceholder?: string | null;
  isEligible?: boolean; paperTitle?: string | null; isDownloaded?: boolean;
  downloadCount?: number; eligibleDelegates?: number; downloadedDelegates?: number; totalDownloads?: number;
}
export interface AdminDelegate {
  id: string; name: string; email: string;
  mobile?: { countryCode?: string; nationalNumber?: string; internationalNumber?: string } | null;
  certificates: AdminCertificate[]; eligibleCertificateCount?: number;
  downloadedCertificateCount?: number; totalDownloads?: number; createdAt: string;
}
export interface Pagination { page: number; limit: number; total: number; totalPages: number; hasPreviousPage: boolean; hasNextPage: boolean }
export interface AdminDashboardData {
  stats: { overview: { totalDelegates: number; totalCertificateTypes: number; totalEligibleCertificates: number; totalDownloadedCertificates: number; totalDownloads: number }; certificates: AdminCertificate[] };
  delegates: Array<AdminDelegate & { eligibleCertificates?: Array<{key:string;name:string;isDownloaded:boolean;downloadCount:number}> }>;
  pagination: Pagination;
}

export const adminService = {
  login: (adminKey: string) => adminRequest<{authenticated:boolean}>("/api/admin/auth/login", { method: "POST", body: JSON.stringify({ adminKey }) }),
  dashboard: (page = 1, search = "") => adminRequest<AdminDashboardData>(`/api/admin/dashboard?page=${page}&limit=10&search=${encodeURIComponent(search)}`),
  delegates: (page = 1, search = "") => adminRequest<{delegates:AdminDelegate[];pagination:Pagination}>(`/api/admin/delegates?page=${page}&limit=10&search=${encodeURIComponent(search)}`),
  delegate: (id: string) => adminRequest<AdminDelegate>(`/api/admin/delegates/${id}`),
  createDelegate: (payload: unknown) => adminRequest<{delegate:AdminDelegate}>("/api/admin/delegates", { method:"POST", body:JSON.stringify(payload) }),
  updateDelegate: (id: string, payload: unknown) => adminRequest<AdminDelegate>(`/api/admin/delegates/${id}`, { method:"PUT", body:JSON.stringify(payload) }),
  deleteDelegate: (id: string) => adminRequest<{id:string}>(`/api/admin/delegates/${id}`, { method:"DELETE" }),
  delegateCertificates: (id: string) => adminRequest<{certificates:AdminCertificate[];summary:{total:number;eligible:number;downloaded:number;totalDownloads:number}}>(`/api/admin/delegates/${id}/certificates`),
  updateCertificates: (id: string, certificates: Record<string,{isEligible:boolean;paperTitle?:string}>) => adminRequest<{certificates:AdminCertificate[]}>(`/api/admin/delegates/${id}/certificates`, { method:"PUT", body:JSON.stringify({certificates}) }),
  importCsv: async (file: File) => { const form = new FormData(); form.append("file", file); return adminRequest<Record<string,unknown>>("/api/admin/delegates/import", { method:"POST", body:form }); },
};
