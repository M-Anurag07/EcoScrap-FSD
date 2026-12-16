const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  "https://ecoscrap-fsd.onrender.com/api";

const OFFLINE_DRAFTS_KEY = "ecoscrap_offline_drafts";
const LOCAL_LOT_DRAFTS_KEY = "ecoscrap_local_lot_drafts";

function getToken(): string | null {
  const keys = ["token", "access_token", "ecoscrap_token", "auth_token"];
  for (const k of keys) {
    const val = localStorage.getItem(k) || sessionStorage.getItem(k);
    if (val && val !== "null" && val !== "undefined") {
      return val.replace(/^Bearer\s+/i, "").trim();
    }
  }
  return null;
}

function formatNetworkError(err: unknown): Error {
  if (err instanceof Error) {
    const msg = err.message || "";
    if (
      err.name === "AbortError" ||
      err.name === "TimeoutError" ||
      /aborted|signal is aborted|timed out/i.test(msg)
    ) {
      return new Error(
        "The server took too long to respond or cancelled the request (Render may be waking up). Please wait a few seconds and try again."
      );
    }
    if (/failed to fetch|networkerror|load failed/i.test(msg)) {
      return new Error(
        "Unable to reach the server. Please check your internet connection or try again in a moment."
      );
    }
    return err;
  }
  return new Error("An unexpected network error occurred. Please try again.");
}

async function request<T = any>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 45000
): Promise<T> {
  const url = path.startsWith("http")
    ? path
    : `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
  const token = getToken();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => {
    controller.abort("Request timed out");
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const detail = (data as { detail?: string | Array<{ msg?: string }> })?.detail;
      const detailMsg = Array.isArray(detail)
        ? detail.map((d) => d?.msg).filter(Boolean).join(", ")
        : detail;
      const errText =
        detailMsg ||
        (data as { message?: string })?.message ||
        `Request failed (${response.status})`;
      throw new Error(errText);
    }

    return data as T;
  } catch (err: unknown) {
    throw formatNetworkError(err);
  } finally {
    window.clearTimeout(timer);
  }
}

export interface AuthResponse {
  access_token: string;
  token?: string;
  token_type?: string;
  user: any;
}

export const api = {
  baseUrl: API_BASE,

  wakeServer(): void {
    const healthUrl = `${API_BASE.replace(/\/api\/?$/, "")}/health`;
    fetch(healthUrl, { method: "GET", cache: "no-store" }).catch(() => {
      // Ignore background wake-up errors
    });
  },

  // Supports both login(email, password) and login({ email, password })
  async login(
    emailOrPayload: string | { email: string; password: string },
    password?: string
  ): Promise<AuthResponse> {
    const payload =
      typeof emailOrPayload === "string"
        ? { email: emailOrPayload, password: password ?? "" }
        : emailOrPayload;

    const res = await request<any>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      50000
    );

    const resolvedToken: string = res?.access_token ?? res?.token ?? "";
    return {
      ...res,
      access_token: resolvedToken,
      token: resolvedToken,
      user: res?.user ?? res,
    };
  },

  async register(payload: Record<string, unknown>): Promise<AuthResponse> {
    const res = await request<any>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      50000
    );

    const resolvedToken: string = res?.access_token ?? res?.token ?? "";
    return {
      ...res,
      access_token: resolvedToken,
      token: resolvedToken,
      user: res?.user ?? res,
    };
  },

  getMe(): Promise<any> {
    return request<any>("/auth/me");
  },

  // Lots
  getLots(params?: { collector_only?: boolean; status?: string }): Promise<any[]> {
    const search = new URLSearchParams();
    if (params?.collector_only) search.set("collector_only", "true");
    if (params?.status) search.set("status", params.status);
    const qs = search.toString();
    return request<any[]>(`/lots${qs ? `?${qs}` : ""}`);
  },

  createLot(payload: Record<string, unknown>): Promise<any> {
    return request<any>("/lots", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteLot(id: number | string): Promise<any> {
    return request<any>(`/lots/${id}`, {
      method: "DELETE",
    });
  },

  // Dashboards & Analytics
  getCollectorDashboard(): Promise<any> {
    return request<any>("/dashboard/collector");
  },

  getAdminDashboard(): Promise<any> {
    return request<any>("/dashboard/admin");
  },

  getMaterialAnalytics(): Promise<any> {
    return request<any>("/analytics/materials");
  },

  askAnalytics(query: string): Promise<any> {
    return request<any>("/analytics/ask", {
      method: "POST",
      body: JSON.stringify({ query }),
    });
  },

  // Prices & Safety
  getPrices(): Promise<any[]> {
    return request<any[]>("/prices");
  },

  getPriceHistory(categoryId?: number | string): Promise<any[]> {
    const qs = categoryId !== undefined ? `?category_id=${categoryId}` : "";
    return request<any[]>(`/prices/history${qs}`);
  },

  updateRecyclerRates(rates: any): Promise<any> {
    return request<any>("/recycler/rates", {
      method: "PUT",
      body: JSON.stringify(rates),
    });
  },

  getSafetyDocs(): Promise<any[]> {
    return request<any[]>("/safety");
  },

  // Matching, Quotations & Recyclers
  getRecommendations(lotId: number | string): Promise<any[]> {
    return request<any[]>(`/matching/recommendations?lot_id=${lotId}`);
  },

  submitQuotation(payload: Record<string, unknown>): Promise<any> {
    return request<any>("/quotations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  verifyRecycler(recyclerId: number | string, payload?: Record<string, unknown>): Promise<any> {
    return request<any>(`/admin/recyclers/${recyclerId}/verify`, {
      method: "POST",
      body: JSON.stringify(payload ?? { verified: true }),
    });
  },

  // Transactions & Handovers
  getTransactions(params?: { status?: string }): Promise<any[]> {
    const qs = params?.status ? `?status=${encodeURIComponent(params.status)}` : "";
    return request<any[]>(`/transactions${qs}`);
  },

  createHandover(payload: Record<string, unknown>): Promise<any> {
    return request<any>("/handovers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  confirmHandover(handoverId: number | string, payload?: Record<string, unknown>): Promise<any> {
    return request<any>(`/handovers/${handoverId}/confirm`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    });
  },

  // Offline / Local Demo Drafts
  getOfflineDrafts(): any[] {
    try {
      const primary = JSON.parse(localStorage.getItem(OFFLINE_DRAFTS_KEY) || "[]");
      const secondary = JSON.parse(localStorage.getItem(LOCAL_LOT_DRAFTS_KEY) || "[]");
      return [
        ...(Array.isArray(primary) ? primary : []),
        ...(Array.isArray(secondary) ? secondary : []),
      ];
    } catch {
      return [];
    }
  },

  removeOfflineDraft(id: number | string): void {
    try {
      for (const key of [OFFLINE_DRAFTS_KEY, LOCAL_LOT_DRAFTS_KEY]) {
        const list = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(list)) {
          const filtered = list.filter((item) => String(item?.id) !== String(id));
          localStorage.setItem(key, JSON.stringify(filtered));
        }
      }
    } catch {
      // Ignore storage errors
    }
  },
};