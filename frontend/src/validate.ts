import type { Room } from './types'

/** Field limits; keep in step with backend/engine/types.py. */
export const LIMITS = {
  length_m: [1.5, 15], width_m: [1.5, 15], height_m: [2, 6],
  win_count: [1, 10], win_size: [0.2, 4], open_vents: [0, 10],
  occupants: [0, 10], budget_inr: [0, 10000], heater_hours: [0, 11], tariff_inr_per_kwh: [0, 50],
  indoor_temp_at_sunset_c: [-10, 40],
} as const

export type FieldErrors = Record<string, string>
type Issue = { field: string; step: number; message: string }

const between = (v: number, [lo, hi]: readonly [number, number]) => Number.isFinite(v) && v >= lo && v <= hi
const range = ([lo, hi]: readonly [number, number], unit = '') => `Enter a number from ${lo}${unit} to ${hi}${unit}.`

export function validateRoom(r: Room): Issue[] {
  const out: Issue[] = []
  const need = (ok: boolean, field: string, step: number, message: string) => { if (!ok) out.push({ field, step, message }) }
  need(r.city.trim().length > 0, 'city', 0, 'Enter your city or the nearest big town.')
  need(between(r.length_m, LIMITS.length_m), 'length_m', 0, range(LIMITS.length_m, ' m'))
  need(between(r.width_m, LIMITS.width_m), 'width_m', 0, range(LIMITS.width_m, ' m'))
  need(between(r.height_m, LIMITS.height_m), 'height_m', 0, range(LIMITS.height_m, ' m'))
  if (r.window_groups.length > 0) need(r.exterior_walls >= 1, 'exterior_walls', 0, 'A room with windows has at least one wall facing outside.')
  r.window_groups.forEach((w, i) => {
    need(between(w.count, LIMITS.win_count) && Number.isInteger(w.count), `window_groups[${i}].count`, 1, 'Enter a whole number from 1 to 10.')
    need(between(w.width_m, LIMITS.win_size), `window_groups[${i}].width_m`, 1, range(LIMITS.win_size, ' m'))
    need(between(w.height_m, LIMITS.win_size), `window_groups[${i}].height_m`, 1, range(LIMITS.win_size, ' m'))
  })
  need(between(r.open_vents, LIMITS.open_vents) && Number.isInteger(r.open_vents), 'open_vents', 1, 'Enter a whole number from 0 to 10.')
  need(between(r.occupants, LIMITS.occupants) && Number.isInteger(r.occupants), 'occupants', 2, 'Enter a whole number from 0 to 10.')
  need(between(r.budget_inr, LIMITS.budget_inr) && Number.isInteger(r.budget_inr), 'budget_inr', 2, 'Enter a whole amount from ₹0 to ₹10,000.')
  if (r.heating === 'electric_1kw' || r.heating === 'electric_2kw') {
    need(between(r.heater_hours, LIMITS.heater_hours), 'heater_hours', 2, range(LIMITS.heater_hours, ' h'))
    need(between(r.tariff_inr_per_kwh, LIMITS.tariff_inr_per_kwh), 'tariff_inr_per_kwh', 2, 'Enter a price from ₹0 to ₹50 per unit.')
  }
  if (r.indoor_temp_at_sunset_c != null) {
    need(between(r.indoor_temp_at_sunset_c, LIMITS.indoor_temp_at_sunset_c), 'indoor_temp_at_sunset_c', 2, range(LIMITS.indoor_temp_at_sunset_c, '°C'))
  }
  return out
}

const LABELS: Record<string, [string, number]> = {
  city: ['City', 0], length_m: ['Length', 0], width_m: ['Width', 0], height_m: ['Ceiling height', 0],
  exterior_walls: ['Walls facing outside', 0], wall_type: ['Wall type', 0], roof_type: ['Roof type', 0],
  count: ['Number of windows', 1], open_vents: ['Vents and holes', 1], gap_under_door: ['Gap under the door', 1],
  occupants: ['People sleeping in the room', 2], budget_inr: ['Budget', 2], heater_hours: ['Heater hours', 2],
  tariff_inr_per_kwh: ['Electricity price', 2], indoor_temp_at_sunset_c: ['Room temperature at 6 pm', 2],
}

/** Turns a server message like "window_groups[0].width_m must be between 0.2 and 4" into plain English and the step that owns it. */
export function humanizeServerError(msg: string): { message: string; step: number | null } {
  if (msg.includes('window area is larger')) return { message: 'The windows add up to more than the outside walls. Check the window sizes, or the number of walls facing outside.', step: 1 }
  if (msg.startsWith("We couldn't find")) return { message: msg, step: 0 }
  if (msg.includes('needs at least one outside wall')) return { message: 'A room with windows has at least one wall facing outside.', step: 0 }
  const m = msg.match(/^(window_groups\[(\d+)\]\.)?(door\.)?([a-z_]+) (must .*)$/)
  if (!m) return { message: msg.charAt(0).toUpperCase() + msg.slice(1), step: null }
  const [, , win, door, key, rest] = m
  const [label, step] = LABELS[key] ?? [key.replace(/_/g, ' '), win || door ? 1 : null]
  const prefix = win ? `Window group ${Number(win) + 1}: ${key === 'width_m' ? 'width' : key === 'height_m' ? 'height' : label.toLowerCase()}` : label
  return { message: `${prefix} ${rest}.`, step: win || door ? 1 : step }
}
