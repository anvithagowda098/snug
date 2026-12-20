import { useState } from 'react'
import { explainPlan, type ExplainBody } from '../api'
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

/** "Explain in simple words": Amazon Bedrock rewrites the plan on screen. Hidden for good if the service fails. */
export function ExplainBox({ body, onUnavailable }: { body: ExplainBody; onUnavailable: () => void }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')

  async function run() {
    if (busy) return
    setBusy(true)
    try {
      setText((await explainPlan(body)).text)
    } catch {
      onUnavailable()
    } finally {
      setBusy(false)
    }
  }

  if (text) {
    return (
      <div className="mt-4 rounded-2xl bg-tile p-4" aria-live="polite">
        <p className="leading-relaxed">{text}</p>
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
