import { useState } from 'react'
import assumptionsData from '../../../backend/data/assumptions.json'
import { ApiError, calibrate, saveRoom } from '../api'
import type { Plan, Room } from '../types'
import { Button, Card, Heading, NumberInput, Select, TextInput } from './ui'

const timeLabel = (h: number) => {
  const hh = Math.floor(h) % 24, mm = h % 1 ? '30' : '00'
  return `${hh % 12 === 0 ? 12 : hh % 12}:${mm} ${hh >= 12 ? 'pm' : 'am'}`
}
const BEDTIMES = Array.from({ length: 12 }, (_, i) => 18 + i * 0.5).map((h) => ({ value: h, label: timeLabel(h) }))
const MORNINGS = Array.from({ length: 15 }, (_, i) => i * 0.5).map((h) => ({ value: h, label: timeLabel(h) }))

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
      setState('idle'); setMsg(err instanceof ApiError ? err.messages.join(' ') : "We couldn't save that. Check your connection and try again.")
    }
  }
  return (
    <Card>
      <Heading en="Remind me on cold nights" hi="ठंडी रात की याद" sub="At 4 pm on cold days we email you this room's two most useful fixes. No account, no spam, one click to stop." />
      {state === 'done' ? (
        <div role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="font-semibold">✓ Almost done: check your inbox.</p>
          <p className="mt-1">{msg} The email comes from AWS Notifications; look in spam if you can't see it.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate={false}>
          <div className="flex-1"><TextInput type="email" required value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" label="Email address" /></div>
          <Button type="submit" busy={state === 'busy'}>{state === 'busy' ? 'Saving…' : 'Remind me'}</Button>
        </form>
      )}
      {state !== 'done' && msg && <p role="alert" className="mt-2 text-sm text-danger">{msg}</p>}
    </Card>
  )
}

export function CalibrateBox({ room, demo, onPlan }: { room: Room; demo: boolean; onPlan: (p: Plan) => void }) {
  const [t1, setT1] = useState(NaN), [t2, setT2] = useState(NaN)
  const [h1, setH1] = useState(22), [h2, setH2] = useState(6)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const gapH = h2 + 24 - h1
  const problem =
    !Number.isFinite(t1) || !Number.isFinite(t2) ? null
      : gapH < 3 ? 'Take the two readings at least 3 hours apart.'
      : t2 > t1 + 0.5 ? 'Your room got warmer overnight. Calibration needs a night with no heater on between the readings.'
      : null
  async function submit() {
    if (problem) { setMsg(problem); return }
    setBusy(true); setMsg('')
    try {
      onPlan(await calibrate(room, demo, [{ hour: h1, temp_c: t1 }, { hour: h2, temp_c: t2 }]))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setMsg(err instanceof ApiError ? err.messages.join(' ') : "We couldn't reach Snug. Check your connection and try again.")
    } finally { setBusy(false) }
  }
  return (
    <Card>
      <Heading en="Have a thermometer?" hi="थर्मामीटर है?" sub="Enter two readings from last night, with no heater on in between. We fit the model to your room." />
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Bedtime reading</legend>
          <div className="grid grid-cols-2 gap-2">
            <Select value={h1} onChange={setH1} options={BEDTIMES} label="Bedtime reading: time" />
            <NumberInput value={t1} onChange={setT1} min={-10} max={40} step={0.1} suffix="°C" label="Bedtime reading: temperature" />
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Morning reading</legend>
          <div className="grid grid-cols-2 gap-2">
            <Select value={h2} onChange={setH2} options={MORNINGS} label="Morning reading: time" />
            <NumberInput value={t2} onChange={setT2} min={-10} max={40} step={0.1} suffix="°C" label="Morning reading: temperature" />
          </div>
        </fieldset>
      </div>
      <div className="mt-4">
        <Button kind="ghost" onClick={submit} busy={busy} disabled={!Number.isFinite(t1) || !Number.isFinite(t2)}>
          {busy ? 'Fitting…' : 'Fit the model to my room'}
        </Button>
      </div>
      {(msg || problem) && <p role="alert" className="mt-2 text-sm text-danger">{msg || problem}</p>}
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
