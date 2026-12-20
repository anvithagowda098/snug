import { serverText } from './hi'
import type { Lang } from './i18n'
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

export function validateRoom(r: Room, lang: Lang = 'en'): Issue[] {
  const hi = lang === 'hi'
  const range = ([lo, hi2]: readonly [number, number], unitEn = '', unitHi = unitEn) =>
    hi ? `${lo}${unitHi} से ${hi2}${unitHi} तक की संख्या लिखें।` : `Enter a number from ${lo}${unitEn} to ${hi2}${unitEn}.`
  const whole = ([lo, hi2]: readonly [number, number]) =>
    hi ? `${lo} से ${hi2} तक की पूरी संख्या लिखें।` : `Enter a whole number from ${lo} to ${hi2}.`
  const out: Issue[] = []
  const need = (ok: boolean, field: string, step: number, message: string) => { if (!ok) out.push({ field, step, message }) }
  need(r.city.trim().length > 0, 'city', 0, hi ? 'अपना शहर या पास का कोई बड़ा शहर लिखें।' : 'Enter your city or the nearest big town.')
  need(r.city.trim().length <= 80, 'city', 0, hi ? 'शहर का नाम 80 अक्षरों से छोटा रखें।' : 'Keep the city name under 80 characters.')
  need(between(r.length_m, LIMITS.length_m), 'length_m', 0, range(LIMITS.length_m, ' m', ' मी'))
  need(between(r.width_m, LIMITS.width_m), 'width_m', 0, range(LIMITS.width_m, ' m', ' मी'))
  need(between(r.height_m, LIMITS.height_m), 'height_m', 0, range(LIMITS.height_m, ' m', ' मी'))
  if (r.window_groups.length > 0) {
    need(r.exterior_walls >= 1, 'exterior_walls', 0, hi ? 'खिड़की वाले कमरे में कम से कम एक दीवार बाहर की ओर होती है।' : 'A room with windows has at least one wall facing outside.')
  }
  r.window_groups.forEach((w, i) => {
    need(between(w.count, LIMITS.win_count) && Number.isInteger(w.count), `window_groups[${i}].count`, 1, whole(LIMITS.win_count))
    need(between(w.width_m, LIMITS.win_size), `window_groups[${i}].width_m`, 1, range(LIMITS.win_size, ' m', ' मी'))
    need(between(w.height_m, LIMITS.win_size), `window_groups[${i}].height_m`, 1, range(LIMITS.win_size, ' m', ' मी'))
  })
  need(between(r.open_vents, LIMITS.open_vents) && Number.isInteger(r.open_vents), 'open_vents', 1, whole(LIMITS.open_vents))
  need(between(r.occupants, LIMITS.occupants) && Number.isInteger(r.occupants), 'occupants', 2, whole(LIMITS.occupants))
  need(between(r.budget_inr, LIMITS.budget_inr) && Number.isInteger(r.budget_inr), 'budget_inr', 2,
    hi ? '₹0 से ₹10,000 तक की पूरी रकम लिखें।' : 'Enter a whole amount from ₹0 to ₹10,000.')
  if (r.heating === 'electric_1kw' || r.heating === 'electric_2kw') {
    need(between(r.heater_hours, LIMITS.heater_hours), 'heater_hours', 2, range(LIMITS.heater_hours, ' h', ' घंटे'))
    need(between(r.tariff_inr_per_kwh, LIMITS.tariff_inr_per_kwh), 'tariff_inr_per_kwh', 2,
      hi ? '₹0 से ₹50 प्रति यूनिट तक का रेट लिखें।' : 'Enter a price from ₹0 to ₹50 per unit.')
  }
  if (r.indoor_temp_at_sunset_c != null) {
    need(between(r.indoor_temp_at_sunset_c, LIMITS.indoor_temp_at_sunset_c), 'indoor_temp_at_sunset_c', 2, range(LIMITS.indoor_temp_at_sunset_c, '°C'))
  }
  return out
}

const LABELS: Record<string, [string, string, number]> = {
  city: ['City', 'शहर', 0], length_m: ['Length', 'लंबाई', 0], width_m: ['Width', 'चौड़ाई', 0], height_m: ['Ceiling height', 'छत की ऊँचाई', 0],
  exterior_walls: ['Walls facing outside', 'बाहर की ओर दीवारें', 0], wall_type: ['Wall type', 'दीवार का प्रकार', 0], roof_type: ['Roof type', 'छत का प्रकार', 0],
  count: ['Number of windows', 'खिड़कियों की संख्या', 1], open_vents: ['Vents and holes', 'वेंट और छेद', 1], gap_under_door: ['Gap under the door', 'दरवाज़े के नीचे दरार', 1],
  occupants: ['People sleeping in the room', 'कमरे में सोने वाले लोग', 2], budget_inr: ['Budget', 'बजट', 2], heater_hours: ['Heater hours', 'हीटर के घंटे', 2],
  tariff_inr_per_kwh: ['Electricity price', 'बिजली का रेट', 2], indoor_temp_at_sunset_c: ['Room temperature at 6 pm', 'शाम 6 बजे कमरे का तापमान', 2],
}

/** Turns a server message like "window_groups[0].width_m must be between 0.2 and 4" into plain language and the step that owns it. */
export function humanizeServerError(msg: string, lang: Lang = 'en'): { message: string; step: number | null } {
  const hi = lang === 'hi'
  if (msg.includes('window area is larger')) {
    return {
      message: hi ? 'खिड़कियाँ बाहरी दीवारों से बड़ी हो रही हैं। खिड़की का साइज़ या बाहर की ओर दीवारों की गिनती जाँचें।'
        : 'The windows add up to more than the outside walls. Check the window sizes, or the number of walls facing outside.',
      step: 1,
    }
  }
  if (msg.startsWith("We couldn't find")) return { message: serverText(msg, lang), step: 0 }
  if (msg.includes('needs at least one outside wall')) {
    return { message: hi ? 'खिड़की वाले कमरे में कम से कम एक दीवार बाहर की ओर होती है।' : 'A room with windows has at least one wall facing outside.', step: 0 }
  }
  const m = msg.match(/^(window_groups\[(\d+)\]\.)?(door\.)?([a-z_]+) (must .*)$/)
  if (!m) { const t = serverText(msg, lang); return { message: t.charAt(0).toUpperCase() + t.slice(1), step: null } }
  const [, , win, door, key, rest] = m
  const [en, hiLabel, step] = LABELS[key] ?? [key.replace(/_/g, ' '), key.replace(/_/g, ' '), win || door ? 1 : null]
  if (hi) {
    const what = win ? `खिड़की समूह ${Number(win) + 1}: ${key === 'width_m' ? 'चौड़ाई' : key === 'height_m' ? 'ऊँचाई' : hiLabel}` : hiLabel
    return { message: `${what}: सही मान लिखें।`, step: win || door ? 1 : step }
  }
  const prefix = win ? `Window group ${Number(win) + 1}: ${key === 'width_m' ? 'width' : key === 'height_m' ? 'height' : en.toLowerCase()}` : en
  return { message: `${prefix} ${rest}.`, step: win || door ? 1 : step }
}
