import type { Plan, Room } from './types'

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  messages: string[]
  status: number
  constructor(messages: string[], status = 0) {
    super(messages.join(' '))
    this.messages = messages
    this.status = status
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!BASE) throw new ApiError(['The app is not connected to its API yet (VITE_API_URL is missing).'])
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(['Could not reach the server. Check your connection and try again.'])
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.messages ?? [`Request failed (${res.status}).`], res.status)
  return data as T
}

export type Reading = { hour: number; temp_c: number }

export const getPlan = (room: Room, demo: boolean) => post<Plan>('/plan', { ...room, demo })
export const calibrate = (room: Room, demo: boolean, readings: Reading[]) =>
  post<Plan>('/calibrate', { ...room, demo, readings })
export const saveRoom = (room: Room, email: string) =>
  post<{ room_id: string; subscription: string | null; next_step: string | null }>('/rooms', { ...room, email })

export type ExplainBody = {
  lang: 'en' | 'hi'; city: string; outdoor_low_c: number; budget_inr: number; plan_cost_inr: number
  heat_loss_cut_pct: number; room_5am_before_c: number; room_5am_after_c: number
  gain_likely_c: number; gain_low_c: number; gain_high_c: number
  fixes: { id: string; cost_inr: number }[]; breakdown: { id: string; share_pct: number; fixable: boolean }[]
  heater: { mode: 'saving'; hours: number; inr: number } | { mode: 'equivalent'; kw: number; hours: number }
  combustion: boolean
}
export type Explanation = { text: string; model: string; audio: { mime: string; b64: string; voice: string } | null }
export const explainPlan = (body: ExplainBody) => post<Explanation>('/explain', body)
