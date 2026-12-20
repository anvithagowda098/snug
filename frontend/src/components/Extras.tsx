import { useState } from 'react'
import assumptionsData from '../../../backend/data/assumptions.json'
import { ApiError, calibrate, saveRoom } from '../api'
import { assumptionText, serverText } from '../hi'
import { clockLabel, useLang, useT } from '../i18n'
import type { Plan, Room } from '../types'
import { Button, Card, Heading, NumberInput, Select, TextInput } from './ui'

const BED_HOURS = Array.from({ length: 12 }, (_, i) => 18 + i * 0.5)
const MORNING_HOURS = Array.from({ length: 15 }, (_, i) => i * 0.5)

export function ReminderBox({ room }: { room: Room }) {
  const { lang } = useLang()
  const t = useT()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (state === 'busy') return
    setState('busy'); setMsg('')
    try {
      await saveRoom(room, email.trim())
      setState('done')
    } catch (err) {
      setState('idle')
      setMsg(err instanceof ApiError ? err.messages.map((m) => serverText(m, lang)).join(' ') : serverText("We couldn't save that. Check your connection and try again.", lang))
    }
  }
  return (
    <Card>
      <Heading sub={t('An email at 4 pm on cold days.', 'ठंडे दिनों में शाम 4 बजे एक ईमेल।')}>{t(<>Cold-night <em>reminder</em></>, <>ठंडी रात का <em>रिमाइंडर</em></>)}</Heading>
      {state === 'done' ? (
        <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          {t(<><b>Check your inbox</b> and click <b>Confirm subscription</b> in the email from AWS.</>,
            <><b>अपना इनबॉक्स देखें</b> और AWS के ईमेल में <b>Confirm subscription</b> पर क्लिक करें।</>)}
        </p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1"><TextInput type="email" required value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" label={t('Email address', 'ईमेल पता')} /></div>
          <Button type="submit" busy={state === 'busy'}>{state === 'busy' ? t('Saving…', 'सेव हो रहा है…') : t('Remind me', 'याद दिलाएँ')}</Button>
        </form>
      )}
      {state !== 'done' && msg && <p role="alert" className="mt-2 text-sm text-danger">{msg}</p>}
    </Card>
  )
}

export function CalibrateBox({ room, demo, onPlan }: { room: Room; demo: boolean; onPlan: (p: Plan) => void }) {
  const { lang } = useLang()
  const t = useT()
  const [t1, setT1] = useState(NaN), [t2, setT2] = useState(NaN)
  const [h1, setH1] = useState(22), [h2, setH2] = useState(6)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const gapH = h2 + 24 - h1
  const problem =
    !Number.isFinite(t1) || !Number.isFinite(t2) ? null
      : t1 < -10 || t1 > 40 || t2 < -10 || t2 > 40 ? t('Enter temperatures from −10°C to 40°C.', '−10°C से 40°C तक का तापमान लिखें।')
      : gapH < 3 ? t('Take the two readings at least 3 hours apart.', 'दोनों रीडिंग में कम से कम 3 घंटे का अंतर रखें।')
      : t2 > t1 + 0.5 ? t('The room got warmer overnight. Use a night with no heater on.', 'रात में कमरा गरम हो गया। ऐसी रात की रीडिंग लें जब हीटर बंद था।')
      : null
  const opts = (hours: number[]) => hours.map((h) => ({ value: h, label: clockLabel(h, lang, true) }))
  async function submit() {
    if (problem || busy) { if (problem) setMsg(problem); return }
    setBusy(true); setMsg('')
    try {
      onPlan(await calibrate(room, demo, [{ hour: h1, temp_c: t1 }, { hour: h2, temp_c: t2 }]))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setMsg(err instanceof ApiError ? err.messages.map((m) => serverText(m, lang)).join(' ') : serverText("We couldn't reach Snug. Check your connection and try again.", lang))
    } finally { setBusy(false) }
  }
  return (
    <Card>
      <Heading sub={t('Two readings from last night, no heater on.', 'पिछली रात की दो रीडिंग, बिना हीटर के।')}>{t(<>Have a <em>thermometer?</em></>, <>थर्मामीटर <em>है?</em></>)}</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t('Bedtime', 'सोते समय')}</legend>
          <div className="grid grid-cols-2 gap-2">
            <Select value={h1} onChange={setH1} options={opts(BED_HOURS)} label={t('Bedtime reading: time', 'सोते समय की रीडिंग: समय')} />
            <NumberInput value={t1} onChange={setT1} min={-10} max={40} step={0.1} suffix="°C" label={t('Bedtime reading: temperature', 'सोते समय की रीडिंग: तापमान')} />
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t('Morning', 'सुबह')}</legend>
          <div className="grid grid-cols-2 gap-2">
            <Select value={h2} onChange={setH2} options={opts(MORNING_HOURS)} label={t('Morning reading: time', 'सुबह की रीडिंग: समय')} />
            <NumberInput value={t2} onChange={setT2} min={-10} max={40} step={0.1} suffix="°C" label={t('Morning reading: temperature', 'सुबह की रीडिंग: तापमान')} />
          </div>
        </fieldset>
      </div>
      <div className="mt-4">
        <Button kind="ghost" onClick={submit} busy={busy} disabled={!Number.isFinite(t1) || !Number.isFinite(t2)}>
          {busy ? t('Fitting…', 'मिला रहे हैं…') : t('Fit to my room', 'मेरे कमरे से मिलाएँ')}
        </Button>
      </div>
      {(msg || problem) && <p role="alert" className="mt-2 text-sm text-danger">{msg || problem}</p>}
    </Card>
  )
}

export function Footer({ onDark = false }: { onDark?: boolean }) {
  const { lang } = useLang()
  const t = useT()
  const [open, setOpen] = useState(false)
  const assumptions: string[] = assumptionsData.assumptions
  const muted = onDark ? 'text-white/70' : 'text-ink-2'
  const link = `focus-ring rounded underline underline-offset-4 ${onDark ? 'text-white' : 'text-ink'}`
  return (
    <footer className={`mx-auto max-w-5xl px-5 pb-10 pt-12 text-sm ${muted}`}>
      <p className="flex flex-wrap gap-x-3 gap-y-1">
        <span>{t('Estimates, not measurements', 'अनुमान हैं, माप नहीं')}</span><span aria-hidden>·</span>
        <button type="button" className={link} aria-expanded={open} onClick={() => setOpen(!open)}>{t('Assumptions', 'मान्यताएँ')}</button><span aria-hidden>·</span>
        <span>{t('Weather', 'मौसम')}: <a className={link} href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0)</span>
      </p>
      {open && <ul className="mt-3 list-disc space-y-1 pl-5">{assumptions.map((a) => <li key={a}>{assumptionText(a, lang)}</li>)}</ul>}
    </footer>
  )
}
