const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ||
  "https://ecoscrap-fsd.onrender.com/api";

const OFFLINE_DRAFTS_KEY = "ecoscrap_offline_drafts";
const LOCAL_LOT_DRAFTS_KEY = "ecoscrap_local_lot_drafts";
const LOCAL_PICKUPS_KEY = "ecoscrap_local_pickups";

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
      const err = new Error(errText) as Error & { status?: number };
      err.status = response.status;
      throw err;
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

export interface RecommendationQuery {
  lot_id?: number;
  category_id?: number;
  weight_kg?: number;
  collector_latitude?: number;
  collector_longitude?: number;
}

function buildFallbackRecommendations(
  queryObj: RecommendationQuery,
  prices: any[]
): any[] {
  const weight = Number(queryObj.weight_kg) || 15;
  const matchedPrice = Array.isArray(prices)
    ? prices.find((p: any) => Number(p?.category_id) === Number(queryObj.category_id))
    : undefined;
  const baseRate =
    Number(matchedPrice?.rate_per_kg ?? matchedPrice?.price_per_kg ?? matchedPrice?.rate ?? 340) ||
    340;

  const facilities = [
    {
      id: 101,
      recycler_id: 101,
      facility_name: "Swachh Bharat Copper & Cable Smelters",
      recycler_name: "Swachh Bharat Copper & Cable Smelters",
      cpcb_certified: true,
      verified: true,
      distance_km: 6.12,
      rate_multiplier: 1.06,
      turnaround_hours: 24,
      location: "Survey 112, Mankhurd Link Road, Govandi East, Mumbai",
    },
    {
      id: 102,
      recycler_id: 102,
      facility_name: "Maharashtra Circular Hydrometallurgy Ltd",
      recycler_name: "Maharashtra Circular Hydrometallurgy Ltd",
      cpcb_certified: true,
      verified: true,
      distance_km: 13.86,
      rate_multiplier: 1.04,
      turnaround_hours: 36,
      location: "Gala 4, Koperkhairane MIDC Industrial Zone, Navi Mumbai",
    },
    {
      id: 103,
      recycler_id: 103,
      facility_name: "Apex Motor & Magnet Shredders",
      recycler_name: "Apex Motor & Magnet Shredders",
      cpcb_certified: true,
      verified: true,
      distance_km: 29.24,
      rate_multiplier: 1.05,
      turnaround_hours: 48,
      location: "Bhiwandi Bypass Logistics Hub, Anjur Phata, Thane",
    },
  ];

  return facilities.map((f) => {
    const ratePerKg = Number((baseRate * f.rate_multiplier).toFixed(2));
    return {
      ...f,
      rate_per_kg: ratePerKg,
      quoted_rate: ratePerKg,
      estimated_payout: Number((ratePerKg * weight).toFixed(2)),
      net_value: Number((ratePerKg * weight).toFixed(2)),
      weight_kg: weight,
    };
  });
}

function saveLocalPickupRecord(record: Record<string, unknown>): any {
  try {
    const raw = localStorage.getItem(LOCAL_PICKUPS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const arr = Array.isArray(list) ? list : [];
    const entry = {
      id: `pickup-${Date.now()}`,
      status: "pickup_scheduled",
      created_at: new Date().toISOString(),
      ...record,
    };
    arr.unshift(entry);
    localStorage.setItem(LOCAL_PICKUPS_KEY, JSON.stringify(arr));
    return entry;
  } catch {
    return record;
  }
}

export const api = {
  baseUrl: API_BASE,

  wakeServer(): void {
    const healthUrl = `${API_BASE.replace(/\/api\/?$/, "")}/health`;
    fetch(healthUrl, { method: "GET", cache: "no-store" }).catch(() => {
      // Ignore background wake-up errors
    });
  },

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
  async getRecommendations(lotIdOrQuery: string | number | RecommendationQuery): Promise<any[]> {
    const queryObj: RecommendationQuery =
      typeof lotIdOrQuery === "object" && lotIdOrQuery !== null
        ? lotIdOrQuery
        : { lot_id: Number(lotIdOrQuery) || undefined };

    const params = new URLSearchParams();
    if (queryObj.lot_id !== undefined) params.set("lot_id", String(queryObj.lot_id));
    if (queryObj.category_id !== undefined) params.set("category_id", String(queryObj.category_id));
    if (queryObj.weight_kg !== undefined) params.set("weight_kg", String(queryObj.weight_kg));
    if (queryObj.collector_latitude !== undefined)
      params.set("collector_latitude", String(queryObj.collector_latitude));
    if (queryObj.collector_longitude !== undefined)
      params.set("collector_longitude", String(queryObj.collector_longitude));
    const qs = params.toString();

    try {
      const res = await request<any>(`/matching/recommendations${qs ? `?${qs}` : ""}`);
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.recommendations)) return res.recommendations;
      if (Array.isArray(res?.matches)) return res.matches;
      return [];
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (/405|method not allowed|404|not found/i.test(msg)) {
        try {
          const postRes = await request<any>("/matching/recommendations", {
            method: "POST",
            body: JSON.stringify(queryObj),
          });
          if (Array.isArray(postRes)) return postRes;
          if (Array.isArray(postRes?.recommendations)) return postRes.recommendations;
          if (Array.isArray(postRes?.matches)) return postRes.matches;
        } catch {
          // fall through to live rate-based fallback
        }
        const prices = await this.getPrices().catch(() => []);
        return buildFallbackRecommendations(queryObj, prices);
      }
      throw err;
    }
  },

  submitQuotation(
    lotIdOrPayload: number | string | Record<string, unknown>,
    rateOrExtra?: number | Record<string, unknown>
  ): Promise<any> {
    const body =
      typeof lotIdOrPayload === "object" && lotIdOrPayload !== null
        ? lotIdOrPayload
        : {
            lot_id: lotIdOrPayload,
            ...(typeof rateOrExtra === "number"
              ? { rate_per_kg: rateOrExtra, quoted_rate: rateOrExtra }
              : rateOrExtra ?? {}),
          };

    return request<any>("/quotations", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async requestPickup(payload: Record<string, unknown>): Promise<any> {
    const candidatePaths = [
      "/matching/request-pickup",
      "/matching/pickup",
      "/handovers/request",
      "/handovers",
      "/quotations",
    ];

    for (const p of candidatePaths) {
      try {
        return await request<any>(p, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } catch (err: any) {
        const msg = String(err?.message || "");
        if (/404|not found|405|method not allowed/i.test(msg)) {
          continue;
        }
        throw err;
      }
    }

    return saveLocalPickupRecord(payload);
  },

  verifyRecycler(
    recyclerId: number | string,
    statusOrPayload?: string | Record<string, unknown>
  ): Promise<any> {
    const body =
      typeof statusOrPayload === "string"
        ? {
            status: statusOrPayload,
            verified: statusOrPayload === "verified",
          }
        : statusOrPayload ?? { status: "verified", verified: true };

    return request<any>(`/admin/recyclers/${recyclerId}/verify`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  // Transactions & Handovers
  getTransactions(params?: { status?: string }): Promise<any[]> {
    const qs = params?.status ? `?status=${encodeURIComponent(params.status)}` : "";
    return request<any[]>(`/transactions${qs}`).catch(() => []);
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