import { useState } from 'react'
import assumptionsData from '../../../backend/data/assumptions.json'
import { ApiError, calibrate, saveRoom } from '../api'
import type { Plan, Room } from '../types'
import { Button, Card, Heading, NumberInput } from './ui'

export function ReminderBox({ room }: { room: Room }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState('busy'); setMsg('')
    try {
      const r = await saveRoom(room, email)
      setState('done'); setMsg(r.next_step ?? 'Saved.')
    } catch (err) {
      setState('idle'); setMsg(err instanceof ApiError ? err.messages.join(' ') : 'Something went wrong.')
    }
  }
  return (
    <Card>
      <Heading en="Remind me on cold nights" hi="ठंडी रात की याद" sub="At 4 pm on cold days we email you this room's two most useful fixes. No account, no spam." />
      {state === 'done' ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">✓ {msg}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
            className="w-full rounded-xl border border-line px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-ember-dark/40" />
          <Button type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Saving…' : 'Remind me'}</Button>
        </form>
      )}
      {state !== 'done' && msg && <p className="mt-2 text-sm text-danger">{msg}</p>}
    </Card>
  )
}

export function CalibrateBox({ room, demo, onPlan }: { room: Room; demo: boolean; onPlan: (p: Plan) => void }) {
  const [t1, setT1] = useState(NaN), [t2, setT2] = useState(NaN)
  const [h1, setH1] = useState(22), [h2, setH2] = useState(6)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function submit() {
    setBusy(true); setMsg('')
    try {
      onPlan(await calibrate(room, demo, [{ hour: h1, temp_c: t1 }, { hour: h2, temp_c: t2 }]))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setMsg(err instanceof ApiError ? err.messages.join(' ') : 'Something went wrong.')
    } finally { setBusy(false) }
  }
  return (
    <Card>
      <Heading en="Have a thermometer?" hi="थर्मामीटर है?" sub="Enter two readings from last night (no heater on in between). We fit the model to your room." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><p className="mb-1 text-sm font-medium">Bedtime (hour, 24h clock)</p>
          <div className="grid grid-cols-2 gap-2">
            <NumberInput value={h1} onChange={setH1} min={18} max={23.5} step={0.5} suffix="h" />
            <NumberInput value={t1} onChange={setT1} min={-10} max={40} step={0.1} suffix="°C" />
          </div></div>
        <div><p className="mb-1 text-sm font-medium">Morning (hour)</p>
          <div className="grid grid-cols-2 gap-2">
            <NumberInput value={h2} onChange={setH2} min={0} max={7} step={0.5} suffix="h" />
            <NumberInput value={t2} onChange={setT2} min={-10} max={40} step={0.1} suffix="°C" />
          </div></div>
      </div>
      <div className="mt-3"><Button kind="ghost" onClick={submit} disabled={busy || !Number.isFinite(t1) || !Number.isFinite(t2)}>{busy ? 'Fitting…' : 'Calibrate to my room'}</Button></div>
      {msg && <p className="mt-2 text-sm text-danger">{msg}</p>}
    </Card>
  )
}

export function Footer() {
  const [open, setOpen] = useState(false)
  const assumptions: string[] = assumptionsData.assumptions
  return (
    <footer className="mt-10 border-t border-line pt-4 pb-10 text-xs text-ink-2">
      <p>
        Estimates from a simplified physics model, not measurements.{' '}
        <button type="button" className="font-medium text-ember-dark underline" onClick={() => setOpen(!open)}>Assumptions →</button>
      </p>
      {open && <ul className="mt-2 list-disc space-y-1 pl-5">{assumptions.map((a) => <li key={a}>{a}</li>)}</ul>}
      <p className="mt-2">Weather data by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0). Built on AWS.</p>
    </footer>
  )
}
