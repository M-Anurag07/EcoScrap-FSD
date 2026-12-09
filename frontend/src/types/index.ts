export type UserRole = 'collector' | 'recycler' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  collector_id?: number | null;
  recycler_id?: number | null;
  authorization_status?: string | null;
  created_at: string;
}

export interface MaterialCategory {
  id: number;
  name: string;
  subcategory?: string;
  hazard_level: 'low' | 'medium' | 'high' | 'critical';
  description?: string;
  base_reference_price: number;
}

export interface ScrapLot {
  id: number;
  lot_ref: string;
  collector_id: number;
  category_id: number;
  category_name?: string;
  hazard_level?: string;
  description?: string;
  image_path?: string | null;
  weight_kg: number;
  condition: string;
  latitude?: number;
  longitude?: number;
  estimated_value: number;
  status: 'draft' | 'available' | 'offers_received' | 'accepted' | 'pickup_scheduled' | 'handed_over' | 'completed' | 'cancelled';
  ai_classification?: string;
  created_at: string;
  collector_name?: string;
  collector_location?: string;
}

export interface RecyclerRateItem {
  category_id: number;
  category_name?: string;
  rate_per_kg: number;
}

export interface RecyclerFacility {
  id: number;
  user_id: number;
  facility_name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  authorization_number?: string;
  authorization_status: 'verified' | 'pending' | 'rejected';
  phone?: string;
  pickup_available: boolean;
  service_radius_km: number;
  rates: RecyclerRateItem[];
  created_at: string;
}

export interface RecyclerMatchItem {
  recycler_id: number;
  facility_name: string;
  authorization_status: string;
  address: string;
  distance_km: number;
  rate_per_kg: number;
  total_quoted_value: number;
  pickup_available: boolean;
  recommendation_reason: string;
  rank: number;
}

export interface Transaction {
  id: number;
  lot_id: number;
  lot_ref?: string;
  category_name?: string;
  weight_kg?: number;
  recycler_id: number;
  recycler_name?: string;
  collector_name?: string;
  collector_id?: number;
  quoted_price: number;
  final_price: number;
  payment_status: 'pending' | 'completed';
  transaction_status: 'quotation_submitted' | 'accepted' | 'pickup_scheduled' | 'handed_over' | 'completed' | 'cancelled';
  created_at: string;
  handover_ref?: string | null;
  handover_confirmed?: boolean;
}

export interface Handover {
  id: number;
  transaction_id: number;
  reference_number: string;
  photograph_path?: string;
  confirmed_weight: number;
  timestamp: string;
  latitude?: number;
  longitude?: number;
  recycler_confirmation: boolean;
}

export interface PriceRecord {
  category_id: number;
  category_name: string;
  subcategory?: string;
  current_reference_price: number;
  indicative_min: number;
  indicative_max: number;
  unit: string;
  hazard_level: string;
  location: string;
  last_updated: string;
  data_source: string;
}

export interface AIClassifyResult {
  predicted_category: string;
  category_id: number;
  subcategory: string;
  visual_description: string;
  confidence_score: number;
  potentially_hazardous: boolean;
  hazard_level: string;
  suggested_precautions: string[];
  recommended_next_steps: string[];
  is_demo_classification: boolean;
}

export interface AnomalyItem {
  transaction_ref: string;
  transaction_id: number;
  detected_issue: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  explanation: string;
  recommended_action: string;
}

export interface SafetyDoc {
  id: number;
  title: string;
  material_category: string;
  hazard_level: string;
  content: string;
  source: string;
  updated_at: string;
}
