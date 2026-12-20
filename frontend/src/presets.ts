import data from '../../backend/data/presets.json'
import type { Room } from './types'

export type Preset = { id: string; label: string; label_hi: string; room: Room; blurb: string }

const BLURBS: Record<string, string> = {
  hostel: 'Delhi · gappy window, wide gap under the door',
  pg: 'Patna · corner room, open exhaust hole',
  top_floor: 'Lucknow · roof open to the sky, two windows',
  parents: 'Jaipur · runs a 1 kW heater for 2 hours',
}

export const PRESETS: Preset[] = data.presets.map((p) => ({
  ...p,
  blurb: BLURBS[p.id] ?? p.room.city,
  room: { indoor_temp_at_sunset_c: null, ...p.room } as Room,
}))

export const DEFAULT_ROOM: Room = PRESETS.find((p) => p.id === 'pg')!.room

export const WALL_LABELS: Record<Room['wall_type'], [string, string]> = {
  brick_230: ['Brick, thick (9 inch)', 'ईंट, मोटी (9 इंच)'],
  brick_115: ['Brick, thin (4.5 inch)', 'ईंट, पतली (4.5 इंच)'],
  concrete_150: ['Concrete (6 inch)', 'कंक्रीट (6 इंच)'],
  aac_200: ['AAC block (8 inch)', 'AAC ब्लॉक (8 इंच)'],
}

export const ROOF_LABELS: Record<Room['roof_type'], [string, string]> = {
  rcc_150: ['Concrete (RCC) slab', 'कंक्रीट (RCC) स्लैब'],
  rcc_with_false_ceiling: ['RCC with false ceiling', 'RCC के साथ फ़ॉल्स सीलिंग'],
  tin_sheet: ['Tin sheet', 'टीन की चादर'],
}

export const HEATING_LABELS: Record<Room['heating'], [string, string]> = {
  none: ['No heater', 'कोई हीटर नहीं'],
  electric_1kw: ['Electric 1 kW', 'बिजली का 1 kW'],
  electric_2kw: ['Electric 2 kW', 'बिजली का 2 kW'],
  combustion: ['Angithi / coal / gas', 'अंगीठी / कोयला / गैस'],
}

/** Pick one language from a [english, hindi] label map. */
export const pickLabels = <T extends string>(labels: Record<T, [string, string]>, lang: 'en' | 'hi') =>
  Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, (v as [string, string])[lang === 'hi' ? 1 : 0]])) as Record<T, string>

const CITY_HI: Record<string, string> = { Delhi: 'दिल्ली', Patna: 'पटना', Lucknow: 'लखनऊ', Jaipur: 'जयपुर' }
export const cityName = (c: string, lang: 'en' | 'hi') => (lang === 'hi' ? CITY_HI[c] ?? c : c)
