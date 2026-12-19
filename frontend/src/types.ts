export type WindowGroup = {
  count: number
  width_m: number
  height_m: number
  frame: 'aluminium' | 'wood'
  has_visible_gaps: boolean
  needed_at_night: boolean
}

export type Room = {
  city: string
  length_m: number
  width_m: number
  height_m: number
  exterior_walls: number
  wall_type: 'brick_230' | 'brick_115' | 'concrete_150' | 'aac_200'
  top_floor_exposed_roof: boolean
  roof_type: 'rcc_150' | 'rcc_with_false_ceiling' | 'tin_sheet'
  window_groups: WindowGroup[]
  door: { material: 'wood' | 'metal'; gap_under_door: 'none' | 'small' | 'large'; is_exterior: boolean }
  open_vents: number
  occupants: number
  heating: 'none' | 'electric_1kw' | 'electric_2kw' | 'combustion'
  heater_hours: number
  indoor_temp_at_sunset_c: number | null
  budget_inr: number
  tariff_inr_per_kwh: number
}

export type Range = { mid: number; low: number; high: number }
export type Curves = { low: number[]; mid: number[]; high: number[] }

export type Fix = {
  id: string
  key: string
  title: string
  title_hi?: string
  what_to_do: string[]
  why: string
  cost_inr: number
  est_gain_c: Range
  confidence: 'low' | 'medium' | 'high'
}

export type HeaterEq =
  | { mode: 'equivalent'; heater_w: number; heater_hours: number; capped: boolean; electricity_inr: number }
  | { mode: 'saving'; heater_hours_saved: number; kwh_saved_per_night: number; inr_saved_per_night: number; payback_nights: number | null }

export type FrontierPoint = {
  cost_inr: number
  n_items: number
  gain_c: Range
  min_c: Range
  at_report_hour_c: Range
  heat_loss_cut_pct: number
  curves: Curves
  fixes: Fix[]
  heater: HeaterEq
}

export type BreakdownItem = {
  id: string
  label: string
  kind: string
  w_per_k: number
  share: number
  watts_at_coldest: number
  fixable: boolean
}

export type Plan = {
  estimate: true
  generated_at: string
  assumptions: string[]
  night: {
    label: string
    is_example: boolean
    outdoor_hourly_c: number[]
    outdoor_min_c: number
    t_in_start_c: number
    t_in_assumed: boolean
    report_hour: number
  }
  curve_times: string[]
  baseline: { curves: Curves; min_c: Range; at_report_hour_c: Range; h_w_per_k: number; ach: number }
  breakdown: BreakdownItem[]
  frontier: FrontierPoint[]
  best_index: number
  budget_inr: number
  combinations_tested: number
  warnings: { level: string; code: string; message: string }[]
  safety: { combustion: boolean }
  free_tips: { title: string; title_hi?: string }[]
  calibrated: boolean
  calibration?: { ach_multiplier: number; ach_fitted: number; ach_model: number; clamped: string | null }
  location?: { name: string; region?: string; example?: boolean }
}
