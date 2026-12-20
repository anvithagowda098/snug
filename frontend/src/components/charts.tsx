import {
  Area, CartesianGrid, ComposedChart, LabelList, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { breakdownLabel } from '../hi'
import { clockLabel, useLang, useT } from '../i18n'
import type { BreakdownItem, FrontierPoint, Plan, Room } from '../types'
import { fmtC, fmtGain, fmtInr } from './ui'

// Validated pair (dataviz validator, light surface #e9f0f1): CVD ΔE 27.5, both ≥ 3:1 contrast.
const COLD = '#257de0'
const WARM = '#b86e00'
const OUTSIDE = '#7b9298'
const GRID = '#d9e4e6'
const AXIS = { fontSize: 12, fill: '#48626b' }

function outdoorAt(hourly: number[], hoursFromStart: number) {
  const i = Math.floor(hoursFromStart)
  if (i >= hourly.length - 1) return hourly[hourly.length - 1]
  return hourly[i] + (hourly[i + 1] - hourly[i]) * (hoursFromStart - i)
}

function Swatch({ color, dashed, band }: { color: string; dashed?: boolean; band?: boolean }) {
  if (band) return <span className="inline-block h-3 w-5 rounded-sm" style={{ background: color, opacity: 0.25 }} />
  return <span className="inline-block w-5 border-t-2" style={{ borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }} />
}

export function NightChart({ plan, point }: { plan: Plan; point: FrontierPoint }) {
  const { lang } = useLang()
  const t = useT()
  const step = 0.5 // chart points are every 30 minutes
  const data = plan.curve_times.map((tm, i) => {
    const a = point.curves.low[i], b = point.curves.high[i]
    return {
      t: tm,
      outdoor: Math.round(outdoorAt(plan.night.outdoor_hourly_c, i * step) * 10) / 10,
      base: plan.baseline.curves.mid[i],
      plan: point.curves.mid[i],
      band: [Math.min(a, b), Math.max(a, b)] as [number, number],
    }
  })
  const last = data[data.length - 1]
  const apart = Math.abs(last.plan - last.base) >= 0.6
  const all = data.flatMap((d) => [d.outdoor, d.base, d.band[0], d.band[1]])
  const lo = Math.floor(Math.min(...all)) - 1, hi = Math.ceil(Math.max(...all)) + 1
  const hasPlan = point.fixes.length > 0
  const clock = (tm: string) => clockLabel(parseInt(tm, 10), lang)

  const endLabel = (name: string, color: string, dy: number) => (props: any) =>
    props.index === data.length - 1 ? (
      <text x={props.x + 8} y={props.y + dy} fill="#0e2730" fontSize={12} fontWeight={600} dominantBaseline="middle">
        <tspan fill={color}>● </tspan>{name}
      </text>
    ) : null

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-hidden>
        <span className="flex items-center gap-1.5"><Swatch color={COLD} /> {t('Your room as it is', 'आपका कमरा अभी')}</span>
        {hasPlan && <span className="flex items-center gap-1.5"><Swatch color={WARM} /> {t('With this plan', 'इस प्लान के साथ')}</span>}
        {hasPlan && <span className="flex items-center gap-1.5"><Swatch color={WARM} band /> {t('Likely range', 'संभावित दायरा')}</span>}
        <span className="flex items-center gap-1.5"><Swatch color={OUTSIDE} dashed /> {t('Outside', 'बाहर')}</span>
      </div>
      <div className="h-64 sm:h-72" role="img" aria-label={t(
        `Night temperature curve. Room as it is reaches ${fmtC(plan.baseline.at_report_hour_c.mid)} at 5 am; with this plan ${fmtC(point.at_report_hour_c.mid)}.`,
        `रात के तापमान का ग्राफ़। सुबह 5 बजे कमरा अभी ${fmtC(plan.baseline.at_report_hour_c.mid)} पर; इस प्लान के साथ ${fmtC(point.at_report_hour_c.mid)}।`)}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 92, bottom: 0, left: -18 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="t" tick={AXIS} tickLine={false} axisLine={{ stroke: '#bfcfd3' }} interval={5} tickFormatter={clock} />
            <YAxis domain={[lo, hi]} tick={AXIS} tickLine={false} axisLine={false} unit="°" allowDecimals={false} />
            <Tooltip content={<NightTooltip hasPlan={hasPlan} clock={clock} />} />
            {hasPlan && <Area dataKey="band" stroke="none" fill={WARM} fillOpacity={0.18} isAnimationActive={false} activeDot={false} />}
            <Line dataKey="outdoor" stroke={OUTSIDE} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false}>
              <LabelList content={endLabel(t('Outside', 'बाहर'), OUTSIDE, 0)} />
            </Line>
            <Line dataKey="base" stroke={COLD} strokeWidth={2} dot={false} isAnimationActive={false}>
              <LabelList content={endLabel(t('As it is', 'अभी'), COLD, apart || !hasPlan ? 0 : 9)} />
            </Line>
            {hasPlan && (
              <Line dataKey="plan" stroke={WARM} strokeWidth={2.5} dot={false} isAnimationActive={false}>
                <LabelList content={endLabel(t('With plan', 'प्लान से'), WARM, apart ? 0 : -9)} />
              </Line>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function NightTooltip({ active, payload, label, hasPlan, clock }: any) {
  const t = useT()
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold">{clock(label)}</div>
      <div className="flex justify-between gap-4"><span>{t('Room as it is', 'कमरा अभी')}</span><span className="font-semibold">{fmtC(d.base)}</span></div>
      {hasPlan && <div className="flex justify-between gap-4"><span>{t('With plan', 'प्लान के साथ')}</span><span className="font-semibold">{fmtC(d.plan)}</span></div>}
      {hasPlan && <div className="flex justify-between gap-4 text-ink-2"><span>{t('Likely range', 'संभावित दायरा')}</span><span>{d.band[0].toFixed(1)}–{d.band[1].toFixed(1)}°C</span></div>}
      <div className="flex justify-between gap-4 text-ink-2"><span>{t('Outside', 'बाहर')}</span><span>{fmtC(d.outdoor)}</span></div>
    </div>
  )
}

const AIR_GAPS = new Set(['door_gap', 'vents'])

export function EscapeChart({ items, combustion, room }: { items: BreakdownItem[]; combustion: boolean; room: Room }) {
  const { lang } = useLang()
  const t = useT()
  const max = Math.max(...items.map((i) => i.share))
  const note = (it: BreakdownItem) =>
    it.fixable ? null
      : combustion && (AIR_GAPS.has(it.id) || it.id.startsWith('window_gap') || it.id === 'safety_ventilation') ? t('kept open for safety', 'सुरक्षा के लिए खुला')
      : t('no cheap fix', 'कोई सस्ता उपाय नहीं')
  return (
    <ul className="space-y-3">
      {items.map((it) => {
        const label = breakdownLabel(it, room, lang)
        const pct = (it.share * 100).toFixed(0)
        return (
          <li key={it.id} title={t(`${label}: ${pct}% of heat loss, about ${Math.round(it.watts_at_coldest)} W at the coldest hour`,
            `${label}: गर्मी के नुकसान का ${pct}%, सबसे ठंडे समय लगभग ${Math.round(it.watts_at_coldest)} W`)}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span>{label}{note(it) && <span className="ml-2 text-xs text-ink-2">{note(it)}</span>}</span>
              <span className="font-semibold tabular-nums">{pct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-tile">
              <div className="grow h-2.5 rounded-full" style={{ width: `${Math.max(2, (it.share / max) * 100)}%`, background: it.fixable ? WARM : '#a9bcc1' }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function FrontierChart({ frontier, selected, onSelect }: {
  frontier: FrontierPoint[]; selected: number; onSelect: (i: number) => void
}) {
  const t = useT()
  const data = frontier.map((p, i) => ({ i, cost: p.cost_inr, gain: p.gain_c.mid, cut: p.heat_loss_cut_pct }))
  const sel = data[selected]
  return (
    <div className="h-56 sm:h-64" role="img" aria-label={t(`Cost versus warmth for ${frontier.length} best plans`, `${frontier.length} सबसे अच्छे प्लान: ख़र्च बनाम गर्माहट`)}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: -12 }}
          onClick={(s: any) => { if (s && s.activeIndex != null) onSelect(Number(s.activeIndex)) }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="cost" type="number" domain={[0, 'dataMax']} tick={AXIS} tickLine={false} axisLine={{ stroke: '#bfcfd3' }}
            tickFormatter={(v) => `₹${v}`} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v: number) => `+${v.toFixed(1)}°`} width={52} />
          <Tooltip content={({ active, payload }: any) => active && payload?.length ? (
            <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-md">
              <div className="font-semibold">{t(`${fmtInr(payload[0].payload.cost)} plan`, `${fmtInr(payload[0].payload.cost)} का प्लान`)}</div>
              <div>{t(`${fmtGain(payload[0].payload.gain)} at the coldest hour`, `सबसे ठंडे समय ${fmtGain(payload[0].payload.gain)}`)}</div>
              <div className="text-ink-2">{t(`cuts heat loss ${payload[0].payload.cut}%`, `गर्मी का नुकसान ${payload[0].payload.cut}% कम`)}</div>
            </div>) : null} />
          <Line dataKey="gain" type="stepAfter" stroke={WARM} strokeWidth={2} isAnimationActive={false}
            dot={{ r: 4, fill: '#fff', stroke: WARM, strokeWidth: 2 }} activeDot={{ r: 6, fill: WARM, stroke: '#fff', strokeWidth: 2 }} />
          {sel && <ReferenceDot x={sel.cost} y={sel.gain} r={7} fill={WARM} stroke="#fff" strokeWidth={2} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
