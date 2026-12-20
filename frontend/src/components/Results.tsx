import { useMemo, useState, type ReactNode } from 'react'
import { fixSteps, fixTitle, tipText, warningText } from '../hi'
import { useLang, useT } from '../i18n'
import type { FrontierPoint, Plan, Room } from '../types'
import { EscapeChart, FrontierChart, NightChart } from './charts'
import { CalibrateBox, ReminderBox } from './Extras'
import { ExplainBox, explainBody } from './Explain'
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

const range = (lo: number, hi: number) => (lo.toFixed(1) === hi.toFixed(1) ? '' : ` (${lo.toFixed(1)}–${hi.toFixed(1)})`)

export function Results({ plan, room, demo, onEdit, onNew, onPlan }: {
  plan: Plan; room: Room; demo: boolean; onEdit: () => void; onNew: () => void; onPlan: (p: Plan) => void
}) {
  const { lang } = useLang()
  const t = useT()
  const maxCost = plan.frontier[plan.frontier.length - 1].cost_inr
  const sliderMax = Math.max(1000, Math.ceil(maxCost / 100) * 100)
  const [budget, setBudget] = useState(Math.min(plan.budget_inr, sliderMax))
  const [explainOff, setExplainOff] = useState(false)
  const idx = useMemo(() => pointFor(plan.frontier, budget), [plan, budget])
  const p = plan.frontier[idx]
  const hasPlan = p.fixes.length > 0
  const base5 = plan.baseline.at_report_hour_c
  const loc = plan.location
  const city = loc ? [loc.name, loc.region].filter(Boolean).join(', ') : room.city
  const badFit = plan.calibrated && plan.calibration?.clamped
  const free = t('Free', 'मुफ़्त')
  const price = (x: number) => (x === 0 ? free : fmtInr(x))

  function heaterLine(pt: FrontierPoint): ReactNode {
    const h = pt.heater
    if (pt.fixes.length === 0) return null
    if (h.mode === 'saving') {
      if (h.heater_hours_saved < 0.1) return null
      return t(
        <>Run your heater <b>{h.heater_hours_saved.toFixed(1)} h less</b>, saving {fmtInr(h.inr_saved_per_night)} a night.</>,
        <>हीटर <b>{h.heater_hours_saved.toFixed(1)} घंटे कम</b> चलाएँ, हर रात {fmtInr(h.inr_saved_per_night)} की बचत।</>,
      )
    }
    if (h.heater_hours < 0.1) return null
    const hours = `${h.capped ? '>' : ''}${h.heater_hours.toFixed(1)}`
    return t(
      <>Like running a {h.heater_w / 1000} kW heater for <b>{hours} h</b>.</>,
      <>{h.heater_w / 1000} kW हीटर को <b>{hours} घंटे</b> चलाने जितना।</>,
    )
  }
  const heater = heaterLine(p)

  return (
    <div className="space-y-4">
      {plan.warnings.map((w) => (
        <div key={w.code} role="alert" className="rounded-3xl bg-ink p-5 text-cream shadow-[0_24px_60px_-24px_rgb(4_22_28/0.8)] ring-2 ring-honey/70">
          <p className="flex gap-3 font-semibold leading-snug"><span aria-hidden className="text-xl leading-none text-honey">⚠</span>{warningText(w, lang)}</p>
        </div>
      ))}

      <Card still>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{t('Estimate', 'अनुमान')}</Badge>
          {plan.night.is_example && <Badge tone="example">{t('Example night', 'उदाहरण रात')}</Badge>}
          {plan.calibrated && !badFit && <Badge tone="good">{t('Fitted to your readings', 'आपकी रीडिंग से मिलाया')}</Badge>}
          {badFit && <Badge tone="warn">{t("Readings didn't fit", 'रीडिंग मेल नहीं खाईं')}</Badge>}
        </div>
        <p className="mt-4 text-ink-2">
          {plan.night.is_example
            ? t('Example cold night', 'उदाहरण: एक ठंडी रात')
            : t(`Tonight in ${city}`, `आज रात, ${city}`)} · {t(`${fmtC(plan.night.outdoor_min_c)} low`, `न्यूनतम ${fmtC(plan.night.outdoor_min_c)}`)}
        </p>
        <h2 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">
          {hasPlan
            ? t(<>Your plan: <em>{p.cost_inr === 0 ? 'free' : fmtInr(p.cost_inr)}</em></>, <>आपका प्लान: <em>{p.cost_inr === 0 ? 'मुफ़्त' : fmtInr(p.cost_inr)}</em></>)
            : t(<>No fix fits <em>{fmtInr(budget)}</em></>, <><em>{fmtInr(budget)}</em> में कोई उपाय नहीं</>)}
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-tile p-4">
            <p className="text-sm text-ink-2">{t('Heat loss', 'गर्मी का नुकसान')}</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{hasPlan ? `−${p.heat_loss_cut_pct.toFixed(0)}%` : '0%'}</p>
          </div>
          <div className="rounded-2xl bg-tile p-4">
            <p className="text-sm text-ink-2">{t('Room at 5 am', 'सुबह 5 बजे कमरा')}</p>
            <p className={`mt-1 text-4xl font-semibold tracking-tight tabular-nums ${hasPlan ? '' : 'text-cold'}`}>{fmtC(hasPlan ? p.at_report_hour_c.mid : base5.mid)}</p>
            {hasPlan && <p className="mt-1 text-sm text-ink-2">{fmtGain(p.gain_c.mid)}{p.gain_c.high >= 0.05 ? range(p.gain_c.low, p.gain_c.high) : ''}</p>}
          </div>
        </div>

        {base5.mid >= 20 && (
          <p className="mt-4 rounded-2xl bg-tile p-3 text-sm">
            {t("Tonight isn't cold here: your room should stay above 20°C. These fixes matter more on colder nights.",
              'आज रात यहाँ ज़्यादा ठंड नहीं है: कमरा 20°C से ऊपर रहना चाहिए। ये उपाय ठंडी रातों में ज़्यादा काम आएँगे।')}
          </p>
        )}
        {base5.mid < 5 && (
          <p className="mt-4 flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-amber-300">
            <span aria-hidden>⚠</span>
            {t(`Very cold night: your room may fall to ${fmtC(base5.mid)}. Fixes help, but not enough on their own. Sleep in layers with extra blankets.`,
              `बहुत ठंडी रात: कमरा ${fmtC(base5.mid)} तक गिर सकता है। उपाय मदद करेंगे, पर अकेले काफ़ी नहीं। कई परतें पहनकर और ज़्यादा कंबल ओढ़कर सोएँ।`)}
          </p>
        )}

        {hasPlan ? (
          <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white/70">
            {p.fixes.map((f, i) => (
              <li key={f.key}>
                <button type="button" onClick={() => openFix(f.key)}
                  className="focus-ring flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                  <span className="flex-1 font-medium">{fixTitle(f, room, lang)}</span>
                  <span className="font-semibold tabular-nums">{price(f.cost_inr)}</span>
                  <span aria-hidden className="text-ink-2">›</span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-ink-2">{t('Try the free tips below, or raise the budget.', 'नीचे दिए मुफ़्त टिप्स आज़माएँ, या बजट बढ़ाएँ।')}</p>
        )}

        {heater && <p className="mt-4 text-sm">{heater}</p>}
        {hasPlan && !explainOff && (
          <ExplainBox key={`${plan.generated_at}|${idx}|${budget}|${lang}`} body={explainBody(plan, p, budget, city, lang)} onUnavailable={() => setExplainOff(true)} />
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button kind="ghost" onClick={() => scrollTo('budget')}>{t('Change budget', 'बजट बदलें')}</Button>
          <Button kind="ghost" onClick={onEdit}>{t('Edit room', 'कमरा बदलें')}</Button>
        </div>
      </Card>

      <Card>
        <Heading>{t(<>Where heat <em>escapes</em></>, <>गर्मी कहाँ से <em>निकलती है</em></>)}</Heading>
        <EscapeChart items={plan.breakdown} combustion={plan.safety.combustion} room={room} />
      </Card>

      <Card id="budget">
        <Heading sub={t(`Best of ${plan.combinations_tested.toLocaleString('en-IN')} combinations`, `${plan.combinations_tested.toLocaleString('en-IN')} कॉम्बिनेशन में से सबसे अच्छा`)}>
          {t(<>Your <em>budget</em></>, <>आपका <em>बजट</em></>)}
        </Heading>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="budget-slider" className="text-4xl font-semibold tracking-tight tabular-nums">{fmtInr(budget)}</label>
          {hasPlan && <span className="text-sm text-ink-2">{t('plan costs', 'प्लान का ख़र्च')} <b className="text-ink">{fmtInr(p.cost_inr)}</b></span>}
        </div>
        <input id="budget-slider" type="range" min={0} max={sliderMax} step={10} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
          aria-label={t('Budget in rupees', 'रुपये में बजट')}
          aria-valuetext={hasPlan
            ? t(`${fmtInr(budget)}: ${p.n_items} fixes, heat loss cut ${p.heat_loss_cut_pct.toFixed(0)}%`, `${fmtInr(budget)}: ${p.n_items} उपाय, गर्मी का नुकसान ${p.heat_loss_cut_pct.toFixed(0)}% कम`)
            : t(`${fmtInr(budget)}: no fix`, `${fmtInr(budget)}: कोई उपाय नहीं`)}
          className="mt-3 h-8 w-full cursor-pointer" />

        <div className="mt-6"><NightChart plan={plan} point={p} /></div>

        <div className="mt-6 space-y-3">
          {p.fixes.map((f, i) => (
            <article key={f.key} id={`fix-${f.key}`} className="scroll-mt-4 rounded-2xl border border-line bg-white/70 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                <h3 className="flex-1 font-semibold leading-snug">{fixTitle(f, room, lang)}</h3>
                <p className="shrink-0 font-semibold tabular-nums">{price(f.cost_inr)}</p>
              </div>
              <details className="group mt-1 pl-10">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 font-semibold text-amber-ink">
                  <span aria-hidden className="transition group-open:rotate-90">›</span> {t('How to do it', 'कैसे करें')}
                </summary>
                <ol className="mt-1 list-decimal space-y-1.5 pl-5">{fixSteps(f, lang).map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            </article>
          ))}
        </div>
      </Card>

      <Card>
        <Heading sub={t('Tap a dot to choose', 'चुनने के लिए किसी बिंदु पर टैप करें')}>{t(<>Cost vs <em>warmth</em></>, <>ख़र्च बनाम <em>गर्माहट</em></>)}</Heading>
        <FrontierChart frontier={plan.frontier} selected={idx} onSelect={(i) => setBudget(plan.frontier[i].cost_inr)} />
      </Card>

      <Card>
        <Heading>{t(<>Free <em>tips</em></>, <>मुफ़्त <em>टिप्स</em></>)}</Heading>
        <ul className="space-y-2.5">
          {plan.free_tips.map((tip) => (
            <li key={tip.title} className="flex gap-3"><span aria-hidden className="text-amber-ink">✓</span><span>{tipText(tip, lang)}</span></li>
          ))}
        </ul>
      </Card>

      <ReminderBox room={{ ...room, budget_inr: budget }} />
      <CalibrateBox room={room} demo={demo} onPlan={onPlan} />

      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button kind="ghost" onClick={onEdit}>{t('Edit room', 'कमरा बदलें')}</Button>
        <Button kind="ghost" onClick={onNew}>{t('New room', 'नया कमरा')}</Button>
      </div>
    </div>
  )
}
