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

function heaterLine(p: FrontierPoint) {
  const h = p.heater
  if (p.fixes.length === 0) return null
  if (h.mode === 'saving') {
    if (h.heater_hours_saved < 0.1) return null
    return <>Run your heater <b>{h.heater_hours_saved.toFixed(1)} h less</b>, saving {fmtInr(h.inr_saved_per_night)} a night.</>
  }
  if (h.heater_hours < 0.1) return null
  return <>Like running a {h.heater_w / 1000} kW heater for <b>{h.capped ? '>' : ''}{h.heater_hours.toFixed(1)} h</b>.</>
}

const range = (lo: number, hi: number) => (lo.toFixed(1) === hi.toFixed(1) ? '' : ` (${lo.toFixed(1)}–${hi.toFixed(1)})`)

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
  const heater = heaterLine(p)

  return (
    <div className="space-y-4">
      {plan.warnings.map((w) => (
        <div key={w.code} role="alert" className="rounded-3xl border-2 border-danger bg-red-50 p-5 text-danger">
          <p className="font-bold">⚠ {w.message}</p>
        </div>
      ))}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Estimate</Badge>
          {plan.night.is_example && <Badge tone="example">Example night</Badge>}
          {plan.calibrated && !badFit && <Badge tone="good">Fitted to your readings</Badge>}
          {badFit && <Badge tone="warn">Readings didn't fit</Badge>}
        </div>
        <p className="mt-4 text-ink-2">
          {plan.night.is_example ? 'Example cold night' : `Tonight in ${city}`} · {fmtC(plan.night.outdoor_min_c)} low
        </p>
        <h2 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">
          {hasPlan ? <>Your plan: <em>{p.cost_inr === 0 ? 'free' : fmtInr(p.cost_inr)}</em></> : <>No fix fits <em>{fmtInr(budget)}</em></>}
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-tile p-4">
            <p className="text-sm text-ink-2">Heat loss</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-ember-dark">{hasPlan ? `−${p.heat_loss_cut_pct.toFixed(0)}%` : '0%'}</p>
          </div>
          <div className="rounded-2xl bg-tile p-4">
            <p className="text-sm text-ink-2">Room at 5 am</p>
            <p className={`mt-1 text-4xl font-semibold tracking-tight tabular-nums ${hasPlan ? 'text-ember-dark' : 'text-cold'}`}>{fmtC(hasPlan ? p.at_report_hour_c.mid : base5.mid)}</p>
            {hasPlan && <p className="mt-1 text-sm text-ink-2">{fmtGain(p.gain_c.mid)}{p.gain_c.high >= 0.05 ? range(p.gain_c.low, p.gain_c.high) : ''}</p>}
          </div>
        </div>

        {hasPlan ? (
          <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white/70">
            {p.fixes.map((f, i) => (
              <li key={f.key}>
                <button type="button" onClick={() => openFix(f.key)}
                  className="focus-ring flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left hover:bg-white">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                  <span className="flex-1 font-medium">{f.title}</span>
                  <span className="font-semibold tabular-nums">{f.cost_inr === 0 ? 'Free' : fmtInr(f.cost_inr)}</span>
                  <span aria-hidden className="text-ink-2">›</span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-ink-2">Try the free tips below, or raise the budget.</p>
        )}

        {heater && <p className="mt-4 text-sm">{heater}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button kind="ghost" onClick={() => scrollTo('budget')}>Change budget</Button>
          <Button kind="ghost" onClick={onEdit}>Edit room</Button>
        </div>
      </Card>

      <Card>
        <Heading>Where heat <em>escapes</em></Heading>
        <EscapeChart items={plan.breakdown} combustion={plan.safety.combustion} />
      </Card>

      <Card id="budget">
        <Heading sub={`${plan.combinations_tested.toLocaleString('en-IN')} combinations tested`}>Your <em>budget</em></Heading>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="budget-slider" className="text-4xl font-semibold tracking-tight tabular-nums">{fmtInr(budget)}</label>
          {hasPlan && <span className="text-sm text-ink-2">plan costs <b className="text-ink">{fmtInr(p.cost_inr)}</b></span>}
        </div>
        <input id="budget-slider" type="range" min={0} max={sliderMax} step={10} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
          aria-label="Budget in rupees" aria-valuetext={`${fmtInr(budget)}: ${hasPlan ? `${p.n_items} fixes, heat loss cut ${p.heat_loss_cut_pct.toFixed(0)}%` : 'no fix'}`}
          className="mt-3 h-8 w-full cursor-pointer" />

        <div className="mt-6"><NightChart plan={plan} point={p} /></div>

        <div className="mt-6 space-y-3">
          {p.fixes.map((f, i) => (
            <article key={f.key} id={`fix-${f.key}`} className="scroll-mt-4 rounded-2xl border border-line bg-white/70 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                <h3 className="flex-1 font-semibold leading-snug">{f.title}</h3>
                <p className="shrink-0 font-semibold tabular-nums">{f.cost_inr === 0 ? 'Free' : fmtInr(f.cost_inr)}</p>
              </div>
              <details className="group mt-1 pl-10">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-semibold text-ember-dark">
                  <span aria-hidden className="transition group-open:rotate-90">›</span> How to do it
                </summary>
                <ol className="mt-1 list-decimal space-y-1.5 pl-5">{f.what_to_do.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <Heading sub="Tap a dot to choose">Cost vs <em>warmth</em></Heading>
        <FrontierChart frontier={plan.frontier} selected={idx} onSelect={(i) => setBudget(plan.frontier[i].cost_inr)} />
      </Card>

      <Card>
        <Heading>Free <em>tips</em></Heading>
        <ul className="space-y-2.5">
          {plan.free_tips.map((t) => (
            <li key={t.title} className="flex gap-3"><span aria-hidden className="text-ember-dark">✓</span><span>{t.title}</span></li>
          ))}
        </ul>
      </Card>

      <ReminderBox room={{ ...room, budget_inr: budget }} />
      <CalibrateBox room={room} demo={demo} onPlan={onPlan} />

      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button kind="ghost" onClick={onEdit}>Edit room</Button>
        <Button kind="ghost" onClick={onNew}>New room</Button>
      </div>
    </div>
  )
}
