export interface InvestmentCategory {
  id: number | null
  name: string
  code?: string | null
  traffic_light?: string | null
}

export interface Investor extends InvestmentCategory {
  id: number
}

export interface InvestmentMetrics {
  project_count: number
  has_registered_data: boolean
  total_cost: { known_amount_bob: string | null; reported_positive_count: number; reported_zero_count: number; unknown_count: number }
}

export interface InvestmentMetricRow {
  category: InvestmentCategory
  metrics: InvestmentMetrics
}

export interface InvestmentDistributions {
  institutions: InvestmentMetricRow[]
  sectors: InvestmentMetricRow[]
  strategic_axes: InvestmentMetricRow[]
  intervention_types: InvestmentMetricRow[]
  project_statuses: InvestmentMetricRow[]
}

export interface InvestmentTerritoryRow {
  territory: { id: number; name: string | null }
  metrics: InvestmentMetrics
}

export interface InvestmentProject {
  id: number
  source_code: string
  name: string
  short_name: string | null
  institution: Investor
  project_status: InvestmentCategory | null
  total_cost_bob: string | null
  executing_unit?: string | null
  source_year?: number | null
  sector?: InvestmentCategory | null
  strategic_axis?: InvestmentCategory | null
  intervention_type?: InvestmentCategory | null
  provinces?: { id: number; name: string }[]
  municipalities?: { id: number; name: string }[]
}

export interface InvestmentStatusSeries {
  label: string
  color: string
  rows: InvestmentMetricRow[]
}
