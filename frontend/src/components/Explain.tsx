import { useEffect, useRef, useState } from 'react'
import { explainPlan, type ExplainBody, type Explanation } from '../api'
import { useT } from '../i18n'
import type { FrontierPoint, Plan } from '../types'
import { Button } from './ui'

export function explainBody(plan: Plan, p: FrontierPoint, budget: number, city: string, lang: 'en' | 'hi'): ExplainBody {
  const h = p.heater
  return {
    lang,
    city: plan.night.is_example ? '' : city,
    outdoor_low_c: plan.night.outdoor_min_c,
    budget_inr: budget,
    plan_cost_inr: p.cost_inr,
    heat_loss_cut_pct: p.heat_loss_cut_pct,
    room_5am_before_c: plan.baseline.at_report_hour_c.mid,
    room_5am_after_c: p.at_report_hour_c.mid,
    gain_likely_c: p.gain_c.mid, gain_low_c: p.gain_c.low, gain_high_c: p.gain_c.high,
    fixes: p.fixes.map((f) => ({ id: f.id, cost_inr: f.cost_inr })),
    breakdown: plan.breakdown.slice(0, 3).map((b) => ({ id: b.id, share_pct: b.share * 100, fixable: b.fixable })),
    heater: h.mode === 'saving'
      ? { mode: 'saving', hours: h.heater_hours_saved, inr: h.inr_saved_per_night }
      : { mode: 'equivalent', kw: h.heater_w / 1000, hours: h.heater_hours },
    combustion: plan.safety.combustion,
  }
}

function toUrl(a: NonNullable<Explanation['audio']>) {
  const bin = atob(a.b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type: a.mime }))
}

/** Listen button for the explanation: Amazon Polly audio, played from memory. */
function Listen({ audio }: { audio: NonNullable<Explanation['audio']> }) {
  const t = useT()
  const ref = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const url = toUrl(audio)
    const el = new Audio(url)
    el.onended = () => setPlaying(false)
    el.onpause = () => setPlaying(false)
    el.onplay = () => setPlaying(true)
    ref.current = el
    return () => { el.pause(); URL.revokeObjectURL(url) }
  }, [audio])
  return (
    <button type="button" onClick={() => (playing ? ref.current?.pause() : ref.current?.play())}
      aria-label={playing ? t('Pause', 'रोकें') : t('Listen to this', 'इसे सुनें')}
      className="focus-ring mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-cream transition hover:bg-ink/90">
      <span aria-hidden className="text-honey">{playing ? '❚❚' : '▶'}</span>
      {playing ? t('Pause', 'रोकें') : t('Listen', 'सुनें')}
    </button>
  )
}

/** "Explain in simple words": Amazon Bedrock rewrites the plan on screen and Amazon Polly reads it aloud.
 *  Hidden for good if the service fails. */
export function ExplainBox({ body, onUnavailable }: { body: ExplainBody; onUnavailable: () => void }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<Explanation | null>(null)

  async function run() {
    if (busy) return
    setBusy(true)
    try {
      setRes(await explainPlan(body))
    } catch {
      onUnavailable()
    } finally {
      setBusy(false)
    }
  }

  if (res) {
    return (
      <div className="mt-4 rounded-2xl bg-tile p-4" aria-live="polite">
        <p className="leading-relaxed">{res.text}</p>
        {res.audio && <Listen audio={res.audio} />}
        <p className="mt-2 text-xs text-ink-2">{t('AI summary · numbers checked against your plan', 'AI सारांश · संख्याएँ आपके प्लान से जाँची गईं')}</p>
      </div>
    )
  }
  return (
    <div className="mt-4">
      <Button kind="ghost" busy={busy} onClick={run}>
        {busy ? t('Writing…', 'लिख रहे हैं…') : t('Explain in simple words', 'आसान शब्दों में समझाएँ')}
      </Button>
    </div>
  )
}
