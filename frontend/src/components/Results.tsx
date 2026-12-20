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

function openFix(key: string) {
  const el = document.getElementById(`fix-${key}`)
  if (!el) return
  const d = el.querySelector('details')
  if (d) d.open = true
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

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

export function Results({ plan, room, demo, onEdit, onNew, onPlan }: {
  plan: Plan; room: Room; demo: boolean; onEdit: () => void; onNew: () => void; onPlan: (p: Plan) => void
}) {
  const maxCost = plan.frontier[plan.frontier.length - 1].cost_inr
  const sliderMax = Math.max(1000, Math.ceil(maxCost / 100) * 100)
  const [budget, setBudget] = useState(Math.min(plan.budget_inr, sliderMax))
  const idx = useMemo(() => pointFor(plan.frontier, budget), [plan, budget])
  const p = plan.frontier[idx]
  const hasPlan = p.fixes.length > 0
  const base5 = plan.baseline.at_report_hour_c
  const city = plan.location?.name ?? room.city
  const badFit = plan.calibrated && plan.calibration?.clamped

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
          {plan.calibrated && !badFit && <Badge tone="good">Fitted to your readings ✓</Badge>}
          {badFit && <Badge tone="warn">Readings didn't fit well</Badge>}
          <Badge>Estimate</Badge>
        </div>
        {badFit && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-danger">
            Your two readings don't match a room like this one, so we used the closest fit we could. Check the readings (no heater
            between them) and the room details.
          </p>
        )}
        <p className="mt-3 text-sm text-ink-2">
          {plan.night.is_example ? 'An example cold night' : `Tonight in ${city}`} · low of <b className="text-ink">{fmtC(plan.night.outdoor_min_c)}</b> outside
        </p>
        <h2 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
          {hasPlan ? <>Tonight's plan: {p.n_items} fix{p.n_items > 1 ? 'es' : ''} for {p.cost_inr === 0 ? 'free' : fmtInr(p.cost_inr)}</>
            : <>No paid fix fits {fmtInr(budget)}</>}
        </h2>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-sand p-3 sm:p-4">
            <p className="text-sm text-ink-2">Heat loss cut</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-ember-dark">{hasPlan ? `${p.heat_loss_cut_pct.toFixed(0)}%` : '0%'}</p>
            <p className="mt-1 text-xs text-ink-2 sm:text-sm">{hasPlan ? 'less heat escapes with this plan' : 'raise the budget below'}</p>
          </div>
          <div className="rounded-xl bg-sand p-3 sm:p-4">
            <p className="text-sm text-ink-2">Room at 5 am</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${hasPlan ? 'text-ember-dark' : 'text-cold'}`}>{fmtC(hasPlan ? p.at_report_hour_c.mid : base5.mid)}</p>
            <p className="mt-1 text-xs text-ink-2 sm:text-sm">
              {hasPlan
                ? <>up from <span className="font-semibold text-cold">{fmtC(base5.mid)}</span>: {fmtGain(p.gain_c.mid)}{p.gain_c.high >= 0.05 && p.gain_c.low.toFixed(1) !== p.gain_c.high.toFixed(1) && <> (likely {p.gain_c.low.toFixed(1)} to {p.gain_c.high.toFixed(1)})</>}</>
                : <>as it is (likely {base5.low.toFixed(1)} to {base5.high.toFixed(1)}°C)</>}
            </p>
          </div>
        </div>

        {hasPlan ? (
          <ol className="mt-4 divide-y divide-line rounded-xl border border-line">
            {p.fixes.map((f, i) => (
              <li key={f.key}>
                <button type="button" onClick={() => openFix(f.key)}
                  className="flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-cream focus-visible:outline-2 focus-visible:outline-ember-dark">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember-dark text-xs font-bold text-white">{i + 1}</span>
                  <span className="flex-1 text-sm font-medium sm:text-base">{f.title}</span>
                  <span className="text-sm font-semibold tabular-nums">{f.cost_inr === 0 ? 'Free' : fmtInr(f.cost_inr)}</span>
                  <span aria-hidden className="text-ink-2">›</span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 rounded-xl bg-sand p-3 text-sm">Start with the free tips below, or slide the budget up to see paid fixes.</p>
        )}

        <div className="mt-3 space-y-1 text-sm"><HeaterLine p={p} /></div>
        <p className="mt-2 text-xs text-ink-2">
          Room at 6 pm: {fmtC(plan.night.t_in_start_c)}{plan.night.t_in_assumed ? ' (assumed from the forecast; a thermometer reading makes this better).' : ' (your reading).'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button kind="ghost" onClick={() => scrollTo('budget')}>Change budget</Button>
          <Button kind="ghost" onClick={onEdit}>Edit room</Button>
        </div>
      </Card>

      <Card>
        <Heading en="Where your heat escapes" hi="गर्मी कहाँ से निकलती है" sub="Share of your room's heat loss tonight, from the model. Orange bars are the ones cheap fixes can reach." />
        <EscapeChart items={plan.breakdown} combustion={plan.safety.combustion} />
      </Card>

      <Card id="budget">
        <Heading en="Your budget" hi="आपका बजट" sub={`We tested all ${plan.combinations_tested.toLocaleString('en-IN')} combinations of fixes for this room and kept the warmest for each price. Fixes interact, so each combination is simulated, never added up.`} />
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="budget-slider" className="text-3xl font-bold tabular-nums">{fmtInr(budget)}</label>
          <span className="text-right text-sm text-ink-2">{hasPlan ? <>best plan costs <b className="text-ink">{fmtInr(p.cost_inr)}</b></> : 'no paid fix yet'}</span>
        </div>
        <input id="budget-slider" type="range" min={0} max={sliderMax} step={10} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
          aria-label="Budget in rupees" aria-valuetext={`${fmtInr(budget)}: ${hasPlan ? `${p.n_items} fixes, heat loss cut ${p.heat_loss_cut_pct.toFixed(0)}%` : 'no paid fix'}`}
          className="mt-3 h-8 w-full cursor-pointer" />
        <div className="flex justify-between text-xs text-ink-2"><span>₹0</span><span>{fmtInr(sliderMax)}</span></div>

        <div className="mt-6"><NightChart plan={plan} point={p} /></div>

        <div className="mt-6 space-y-3">
          {hasPlan && <h3 className="font-semibold">How to do each fix</h3>}
          {p.fixes.map((f, i) => (
            <article key={f.key} id={`fix-${f.key}`} className="scroll-mt-4 rounded-xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember-dark text-xs font-bold text-white">{i + 1}</span>
                  <div>
                    <h4 className="font-semibold leading-snug">{f.title}</h4>
                    {f.title_hi && <p lang="hi" className="text-sm text-ink-2">{f.title_hi}</p>}
                  </div>
                </div>
                <p className="shrink-0 text-right font-bold tabular-nums">{f.cost_inr === 0 ? 'Free' : fmtInr(f.cost_inr)}</p>
              </div>
              <p className="mt-2 text-sm">{f.why}</p>
              <p className="mt-1 text-xs text-ink-2">
                Adds {fmtGain(f.est_gain_c.mid)} within this plan{f.est_gain_c.low.toFixed(1) !== f.est_gain_c.high.toFixed(1) && <> (likely {f.est_gain_c.low.toFixed(1)} to {f.est_gain_c.high.toFixed(1)})</>} · {f.confidence} confidence
              </p>
              <details className="group mt-2 text-sm">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-semibold text-ember-dark">
                  <span aria-hidden className="transition group-open:rotate-90">›</span> How to do it
                </summary>
                <ol className="mt-1 list-decimal space-y-1 pl-5">{f.what_to_do.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <Heading en="Cost vs warmth" hi="खर्च बनाम गर्मी" sub="Each dot is the warmest plan for its price. Tap a dot to choose it." />
        <FrontierChart frontier={plan.frontier} selected={idx} onSelect={(i) => setBudget(plan.frontier[i].cost_inr)} />
      </Card>

      <Card>
        <Heading en="Free tips" hi="मुफ़्त सुझाव" sub="Worth doing tonight. Not counted in the estimate." />
        <ul className="space-y-2 text-sm">
          {plan.free_tips.map((t) => (
            <li key={t.title} className="flex gap-2"><span aria-hidden className="text-ember-dark">✓</span>
              <span>{t.title}{t.title_hi && <span lang="hi" className="block text-ink-2">{t.title_hi}</span>}</span></li>
          ))}
        </ul>
      </Card>

      <ReminderBox room={{ ...room, budget_inr: budget }} />
      <CalibrateBox room={room} demo={demo} onPlan={onPlan} />

      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button kind="ghost" onClick={onEdit}>Edit this room</Button>
        <Button kind="ghost" onClick={onNew}>Check another room</Button>
      </div>
    </div>
  )
}
