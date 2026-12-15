import type { RouteLocationRaw } from "vue-router";
import type { TerritoryLevel } from "~/types/observatory";

export type InvestmentTerritoryLink = (level: TerritoryLevel, id?: number | null) => RouteLocationRaw;

export interface InvestmentEnvelope<T> {
  data: T;
}

export interface InvestmentPage<T> extends InvestmentEnvelope<T[]> {
  meta: { current_page: number; last_page: number; total: number };
}

export interface InvestmentCategory {
  id: number | null;
  name: string;
  code?: string | null;
  traffic_light?: string | null;
}

export interface InvestmentMetrics {
  project_count: number;
  has_registered_data: boolean;
  conditions: { new_count: number; continuing_count: number; unknown_count: number };
  total_cost: {
    known_amount_bob: string | null;
    reported_positive_count: number;
    reported_zero_count: number;
    unknown_count: number;
  };
  annual_budget: {
    fiscal_year: number;
    known_amount_bob: string | null;
    recorded_count: number;
    reported_positive_count: number;
    reported_zero_count: number;
    unavailable_count: number;
    missing_record_count: number;
  } | null;
}

export interface InvestmentMetricRow {
  category: InvestmentCategory;
  metrics: InvestmentMetrics;
}

export interface InvestmentTerritoryRow {
  territory: { id: number; name: string | null };
  metrics: InvestmentMetrics;
}

export type InvestmentDistributions = Record<"institutions" | "sectors" | "strategic_axes" | "intervention_types" | "project_statuses", InvestmentMetricRow[]>;

export interface PublicInvestmentProject {
  id: number;
  source_code: string;
  name: string;
  short_name: string | null;
  institution: InvestmentCategory;
  project_status: InvestmentCategory | null;
  total_cost_bob: string | null;
  executing_unit: string | null;
  source_year: number | null;
  sector: InvestmentCategory | null;
  strategic_axis: InvestmentCategory | null;
  intervention_type: InvestmentCategory | null;
  territorial_scope: string | null;
  provinces: { id: number; name: string }[];
  municipalities: { id: number; name: string }[];
  annual_budget: {
    fiscal_year: number;
    recorded: boolean;
    availability_status: string | null;
    amount_bob: string | null;
  } | null;
}
