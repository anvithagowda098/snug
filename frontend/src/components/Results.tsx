import { useMemo, useState } from 'react'
import type { FrontierPoint, Plan, Room } from '../types'
import { EscapeChart, FrontierChart, NightChart } from './charts'
import { CalibrateBox, ReminderBox } from './Extras'
import { Badge, Button, Card, Heading, fmtC, fmtGain, fmtInr } from './ui'

function pointFor(frontier: FrontierPoint[], budget: number) {
  let idx = 0
  frontier.forEach((p, i) => { if (p.cost_inr <= budget) idx = i })
  return idx
}

function HeaterLine({ p }: { p: FrontierPoint }) {
  const h = p.heater
  if (p.fixes.length === 0) return null
  if (h.mode === 'saving') {
    return (
      <p>Run your heater about <b>{h.heater_hours_saved.toFixed(1)} h less</b> for the same warmth: saves ≈ {fmtInr(h.inr_saved_per_night)} a night
        {h.payback_nights ? <>; the plan pays for itself in about <b>{Math.ceil(h.payback_nights)} cold nights</b></> : null}.</p>
    )
  }
  if (h.heater_hours < 0.1) return null
  return <p>Same extra warmth as running a {h.heater_w / 1000} kW heater for about <b>{h.capped ? 'more than ' : ''}{h.heater_hours.toFixed(1)} hours</b> (≈ {fmtInr(h.electricity_inr)} of electricity).</p>
}

export function Results({ plan, room, demo, onEdit, onPlan }: {
  plan: Plan; room: Room; demo: boolean; onEdit: () => void; onPlan: (p: Plan) => void
}) {
  const maxCost = plan.frontier[plan.frontier.length - 1].cost_inr
  const sliderMax = Math.max(1000, Math.ceil(maxCost / 100) * 100)
  const [budget, setBudget] = useState(Math.min(plan.budget_inr, sliderMax))
  const idx = useMemo(() => pointFor(plan.frontier, budget), [plan, budget])
  const p = plan.frontier[idx]
  const base5 = plan.baseline.at_report_hour_c
  const city = plan.location?.name ?? room.city

  return (
    <div className="space-y-4">
      {plan.warnings.map((w) => (
        <div key={w.code} role="alert" className="rounded-2xl border-2 border-danger bg-red-50 p-4 text-danger">
          <p className="text-base font-bold">⚠ Safety first</p>
          <p className="mt-1 font-medium">{w.message}</p>
        </div>
      ))}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          {plan.night.is_example && <Badge tone="example">Example night, not today's forecast</Badge>}
          {plan.calibrated && <Badge tone="good">Calibrated to your readings ✓</Badge>}
          <Badge>Estimate</Badge>
        </div>
        <p className="mt-3 text-sm text-ink-2">Tonight in {city}</p>
        <p className="text-2xl font-bold">Low of {fmtC(plan.night.outdoor_min_c)} outside</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-sand p-4">
            <p className="text-sm text-ink-2">Your room at 5 am</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              <span className="text-cold">{fmtC(base5.mid)}</span>
              {p.fixes.length > 0 && <> <span className="text-ink-2">→</span> <span className="text-ember-dark">{fmtC(p.at_report_hour_c.mid)}</span></>}
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {p.fixes.length > 0
                ? <>with the {fmtInr(p.cost_inr)} plan: {fmtGain(p.gain_c.mid)} at the coldest hour{p.gain_c.high >= 0.05 && <> (likely {p.gain_c.low.toFixed(1)} to {p.gain_c.high.toFixed(1)})</>}</>
                : <>as it is (likely {base5.low.toFixed(1)} to {base5.high.toFixed(1)}°C)</>}
            </p>
          </div>
          <div className="rounded-xl bg-sand p-4">
            <p className="text-sm text-ink-2">Heat your room loses</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-ember-dark">{p.fixes.length ? `−${p.heat_loss_cut_pct.toFixed(0)}%` : '0%'}</p>
            <p className="mt-1 text-sm text-ink-2">{p.fixes.length ? `cut by this plan (${p.n_items} fix${p.n_items > 1 ? 'es' : ''})` : 'no fixes chosen yet: raise the budget'}</p>
          </div>
        </div>
        <div className="mt-3 text-sm"><HeaterLine p={p} /></div>
        <p className="mt-3 text-xs text-ink-2">
          Room at 6 pm: {fmtC(plan.night.t_in_start_c)}{plan.night.t_in_assumed && ' (assumed from the forecast; add a thermometer reading to improve it)'}.
        </p>
        <div className="mt-4"><Button kind="ghost" onClick={onEdit}>Edit room</Button></div>
      </Card>

      <Card>
        <Heading en="Where your heat escapes" hi="गर्मी कहाँ से निकलती है" sub="Share of your room's heat loss tonight, from the model." />
        <EscapeChart items={plan.breakdown} />
      </Card>

      <Card>
        <Heading en="Your budget" hi="आपका बजट" sub={`We tested all ${plan.combinations_tested.toLocaleString('en-IN')} combinations of fixes for this room. Fixes interact, so each combination is simulated, never added up.`} />
        <div className="flex items-end justify-between">
          <span className="text-3xl font-bold tabular-nums">{fmtInr(budget)}</span>
          <span className="text-sm text-ink-2">best plan costs <b className="text-ink">{fmtInr(p.cost_inr)}</b></span>
        </div>
        <input type="range" min={0} max={sliderMax} step={10} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
          aria-label="Budget in rupees" className="mt-3 w-full" list="frontier-costs" />
        <datalist id="frontier-costs">{plan.frontier.map((f) => <option key={f.cost_inr} value={f.cost_inr} />)}</datalist>
        <div className="flex justify-between text-xs text-ink-2"><span>₹0</span><span>{fmtInr(sliderMax)}</span></div>

        <div className="mt-6"><NightChart plan={plan} point={p} /></div>

        <div className="mt-6 space-y-3">
          {p.fixes.length === 0 && <p className="rounded-xl bg-sand p-4 text-sm">No paid fix fits this budget. Start with the free tips below, or slide the budget up.</p>}
          {p.fixes.map((f) => (
            <article key={f.key} className="rounded-xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{f.title}</h3>
                  {f.title_hi && <p className="text-sm text-ink-2">{f.title_hi}</p>}
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums">{f.cost_inr === 0 ? 'Free' : fmtInr(f.cost_inr)}</p>
                  <p className="text-sm font-semibold text-ember-dark tabular-nums">{fmtGain(f.est_gain_c.mid)}</p>
                </div>
              </div>
              <p className="mt-2 text-sm">{f.why}</p>
              <p className="mt-1 text-xs text-ink-2">Estimated gain within this plan: likely {f.est_gain_c.low.toFixed(1)} to {f.est_gain_c.high.toFixed(1)}°C · confidence: {f.confidence}</p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-medium text-ember-dark">How to do it</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5">{f.what_to_do.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <Heading en="Cost vs warmth" hi="खर्च बनाम गर्मी" sub="Each dot is the warmest plan for its price. Tap a dot to pick it." />
        <FrontierChart frontier={plan.frontier} selected={idx} onSelect={(i) => setBudget(plan.frontier[i].cost_inr)} />
      </Card>

      <Card>
        <Heading en="Free tips" hi="मुफ़्त सुझाव" sub="Not included in the estimate." />
        <ul className="space-y-2 text-sm">{plan.free_tips.map((t) => <li key={t.title}>• {t.title}{t.title_hi && <span className="text-ink-2"> · {t.title_hi}</span>}</li>)}</ul>
      </Card>

      <ReminderBox room={{ ...room, budget_inr: budget }} />
      <CalibrateBox room={room} demo={demo} onPlan={onPlan} />
    </div>
  )
}
