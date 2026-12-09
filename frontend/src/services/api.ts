import {
  User,
  ScrapLot,
  RecyclerFacility,
  RecyclerMatchItem,
  Transaction,
  PriceRecord,
  AIClassifyResult,
  SafetyDoc,
} from '../types';
import { queryLocalRulebook } from './aiRulebook';
import { AppLang } from '../i18n/translations';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const API_BASE = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('ecoscrap_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = 12000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers as Record<string, string>),
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (!res.ok) {
      let errMessage = 'An unexpected error occurred';
      try {
        const errorData = await res.json();
        errMessage = errorData.detail || errorData.message || JSON.stringify(errorData);
      } catch {
        errMessage = res.statusText || `HTTP ${res.status}`;
      }
      throw new Error(errMessage);
    }

    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  // Background wake-up ping for cloud cold starts
  async wakeServer(): Promise<void> {
    try {
      await request('/health', { method: 'GET' }, 5000);
    } catch {
      // Silent background ping; ignore errors
    }
  },

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async register(data: any): Promise<{ access_token: string; user: User }> {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getMe(): Promise<User> {
    return request('/auth/me');
  },

  // Collectors
  async getCollectorDashboard(): Promise<any> {
    return request('/collectors/dashboard');
  },

  // Scrap Lots
  async getLots(
    params: { status?: string; category_id?: number; collector_only?: boolean } = {}
  ): Promise<ScrapLot[]> {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.category_id) query.append('category_id', params.category_id.toString());
    if (params.collector_only) query.append('collector_only', 'true');
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request(`/lots${queryString}`);
  },

  async getLot(id: number): Promise<ScrapLot> {
    return request(`/lots/${id}`);
  },

  async createLot(data: {
    category_id: number;
    weight_kg: number;
    condition?: string;
    description?: string;
    latitude?: number;
    longitude?: number;
    image_path?: string;
    ai_classification?: string;
  }): Promise<ScrapLot> {
    return request('/lots', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async deleteLot(id: number): Promise<any> {
    return request(`/lots/${id}`, { method: 'DELETE' });
  },

  // AI Intelligence
  async classifyMaterial(file: File): Promise<AIClassifyResult> {
    const formData = new FormData();
    formData.append('file', file);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(`${API_BASE}/ai/classify-material`, {
        method: 'POST',
        headers: getAuthHeader(),
        body: formData,
        signal: controller.signal,
      });

      if (!res.ok) {
        let detail = 'Failed to classify material';
        try {
          const err = await res.json();
          detail = err.detail || detail;
        } catch {
          // Keep default error message
        }
        throw new Error(detail);
      }

      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  },

  async estimatePrice(category_id: number, weight_kg: number): Promise<any> {
    return request('/ai/estimate-price', {
      method: 'POST',
      body: JSON.stringify({ category_id, weight_kg }),
    });
  },

  async chatAssistant(
    message: string,
    language: AppLang = 'en',
    lot_id?: number
  ): Promise<any> {
    if (!navigator.onLine) {
      return queryLocalRulebook(message, language);
    }

    try {
      return await request(
        '/ai/chat',
        {
          method: 'POST',
          body: JSON.stringify({ message, language, lot_id }),
        },
        6500
      );
    } catch {
      // Seamless automatic fallback to deterministic multilingual rulebook on timeout or cold start
      return queryLocalRulebook(message, language);
    }
  },

  // Recyclers & Matching
  async getRecyclers(
    params: { status?: string; pickup_only?: boolean } = {}
  ): Promise<RecyclerFacility[]> {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.pickup_only) query.append('pickup_only', 'true');
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return request(`/recyclers${queryString}`);
  },

  async getRecycler(id: number): Promise<RecyclerFacility> {
    return request(`/recyclers/${id}`);
  },

  async updateRecyclerRates(
    rates: { category_id: number; rate_per_kg: number }[]
  ): Promise<any> {
    return request('/recyclers/rates', {
      method: 'POST',
      body: JSON.stringify({ rates }),
    });
  },

  async getRecommendations(data: {
    category_id: number;
    weight_kg: number;
    lot_id?: number;
    collector_latitude?: number;
    collector_longitude?: number;
  }): Promise<RecyclerMatchItem[]> {
    return request('/matching/recommendations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Transactions & Handovers
  async submitQuotation(lot_id: number, quoted_price: number): Promise<Transaction> {
    return request('/transactions', {
      method: 'POST',
      body: JSON.stringify({ lot_id, quoted_price }),
    });
  },

  async getTransactions(status?: string): Promise<Transaction[]> {
    const query = status ? `?status=${status}` : '';
    return request(`/transactions${query}`);
  },

  async updateTransactionStatus(id: number, status: string): Promise<Transaction> {
    return request(`/transactions/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async createHandover(data: {
    transaction_id: number;
    confirmed_weight: number;
    photograph_path?: string;
  }): Promise<any> {
    return request('/handovers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async confirmHandover(handover_id: number): Promise<any> {
    return request(`/handovers/${handover_id}/confirm`, {
      method: 'POST',
    });
  },

  // Prices
  async getPrices(): Promise<PriceRecord[]> {
    return request('/prices');
  },

  async getPriceHistory(category_id?: number): Promise<any[]> {
    const query = category_id ? `?category_id=${category_id}` : '';
    return request(`/prices/history${query}`);
  },

  // Safety
  async getSafetyDocs(): Promise<SafetyDoc[]> {
    return request('/safety');
  },

  // Admin & Analytics
  async getAdminDashboard(): Promise<any> {
    return request('/admin/dashboard');
  },

  async getMaterialAnalytics(): Promise<any[]> {
    return request('/analytics/materials');
  },

  async verifyRecycler(id: number, status: 'verified' | 'rejected'): Promise<any> {
    return request(`/admin/recyclers/${id}/verify`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async askAnalytics(query: string): Promise<any> {
    return request('/analytics/ask', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  // Offline Drafts Cache (Preserving draft scrap lots locally)
  saveOfflineDraft(draft: any): void {
    const drafts = this.getOfflineDrafts();
    drafts.push({
      ...draft,
      id: Date.now(),
      offline_created: new Date().toISOString(),
    });
    localStorage.setItem('ecoscrap_offline_drafts', JSON.stringify(drafts));
  },

  getOfflineDrafts(): any[] {
    try {
      const data = localStorage.getItem('ecoscrap_offline_drafts');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  removeOfflineDraft(draftId: number): void {
    const drafts = this.getOfflineDrafts().filter((d) => d.id !== draftId);
    localStorage.setItem('ecoscrap_offline_drafts', JSON.stringify(drafts));
  },
};