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

export const WALL_LABELS: Record<Room['wall_type'], string> = {
  brick_230: 'Brick, thick (9 inch)',
  brick_115: 'Brick, thin (4.5 inch)',
  concrete_150: 'Concrete (6 inch)',
  aac_200: 'AAC block (8 inch)',
}

export const ROOF_LABELS: Record<Room['roof_type'], string> = {
  rcc_150: 'Concrete (RCC) slab',
  rcc_with_false_ceiling: 'RCC with false ceiling',
  tin_sheet: 'Tin sheet',
}

export const HEATING_LABELS: Record<Room['heating'], string> = {
  none: 'No heater',
  electric_1kw: 'Electric 1 kW',
  electric_2kw: 'Electric 2 kW',
  combustion: 'Angithi / coal / gas',
}
