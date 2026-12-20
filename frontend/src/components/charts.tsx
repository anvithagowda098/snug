import {
  Area, CartesianGrid, ComposedChart, LabelList, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { BreakdownItem, FrontierPoint, Plan } from '../types'
import { fmtC, fmtGain, fmtInr } from './ui'

const COLD = '#257de0'
const EMBER = '#f47230'
const OUTSIDE = '#8f857c'
const GRID = '#efe6da'
const AXIS = { fontSize: 12, fill: '#6b625b' }

function outdoorAt(hourly: number[], hoursFromStart: number) {
  const i = Math.floor(hoursFromStart)
  if (i >= hourly.length - 1) return hourly[hourly.length - 1]
  return hourly[i] + (hourly[i + 1] - hourly[i]) * (hoursFromStart - i)
}

function clock(t: string) {
  const h = parseInt(t, 10)
  return `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? 'pm' : 'am'}`
}

function Swatch({ color, dashed, band }: { color: string; dashed?: boolean; band?: boolean }) {
  if (band) return <span className="inline-block h-3 w-5 rounded-sm" style={{ background: color, opacity: 0.25 }} />
  return <span className="inline-block w-5 border-t-2" style={{ borderColor: color, borderStyle: dashed ? 'dashed' : 'solid' }} />
}

export function NightChart({ plan, point }: { plan: Plan; point: FrontierPoint }) {
  const step = 0.5 // chart points are every 30 minutes
  const data = plan.curve_times.map((t, i) => {
    const a = point.curves.low[i], b = point.curves.high[i]
    return {
      t,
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

  const endLabel = (name: string, color: string, dy: number) => (props: any) =>
    props.index === data.length - 1 ? (
      <text x={props.x + 8} y={props.y + dy} fill="#1f1a17" fontSize={12} fontWeight={600} dominantBaseline="middle">
        <tspan fill={color}>● </tspan>{name}
      </text>
    ) : null

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-hidden>
        <span className="flex items-center gap-1.5"><Swatch color={COLD} /> Your room as it is</span>
        {hasPlan && <span className="flex items-center gap-1.5"><Swatch color={EMBER} /> With this plan</span>}
        {hasPlan && <span className="flex items-center gap-1.5"><Swatch color={EMBER} band /> Likely range</span>}
        <span className="flex items-center gap-1.5"><Swatch color={OUTSIDE} dashed /> Outside</span>
      </div>
      <div className="h-64 sm:h-72" role="img" aria-label={`Night temperature curve. Room as it is reaches ${fmtC(plan.baseline.at_report_hour_c.mid)} at 5 am; with this plan ${fmtC(point.at_report_hour_c.mid)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 92, bottom: 0, left: -18 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="t" tick={AXIS} tickLine={false} axisLine={{ stroke: '#d8cbb9' }} interval={5} tickFormatter={clock} />
            <YAxis domain={[lo, hi]} tick={AXIS} tickLine={false} axisLine={false} unit="°" allowDecimals={false} />
            <Tooltip content={<NightTooltip hasPlan={hasPlan} />} />
            {hasPlan && <Area dataKey="band" stroke="none" fill={EMBER} fillOpacity={0.18} isAnimationActive={false} activeDot={false} />}
            <Line dataKey="outdoor" stroke={OUTSIDE} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false}>
              <LabelList content={endLabel('Outside', OUTSIDE, 0)} />
            </Line>
            <Line dataKey="base" stroke={COLD} strokeWidth={2} dot={false} isAnimationActive={false}>
              <LabelList content={endLabel('As it is', COLD, apart || !hasPlan ? 0 : 9)} />
            </Line>
            {hasPlan && (
              <Line dataKey="plan" stroke={EMBER} strokeWidth={2.5} dot={false} isAnimationActive={false}>
                <LabelList content={endLabel('With plan', EMBER, apart ? 0 : -9)} />
              </Line>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function NightTooltip({ active, payload, label, hasPlan }: any) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-sm">
      <div className="mb-1 font-semibold">{label}</div>
      <div className="flex justify-between gap-4"><span>Room as it is</span><span className="font-semibold">{fmtC(d.base)}</span></div>
      {hasPlan && <div className="flex justify-between gap-4"><span>With plan</span><span className="font-semibold">{fmtC(d.plan)}</span></div>}
      {hasPlan && <div className="flex justify-between gap-4 text-ink-2"><span>Likely range</span><span>{d.band[0].toFixed(1)} to {d.band[1].toFixed(1)}°C</span></div>}
      <div className="flex justify-between gap-4 text-ink-2"><span>Outside</span><span>{fmtC(d.outdoor)}</span></div>
    </div>
  )
}

const AIR_GAPS = new Set(['door_gap', 'vents'])

export function EscapeChart({ items, combustion }: { items: BreakdownItem[]; combustion: boolean }) {
  const max = Math.max(...items.map((i) => i.share))
  const note = (it: BreakdownItem) =>
    it.fixable ? null
      : combustion && (AIR_GAPS.has(it.id) || it.id.startsWith('window_gap') || it.id === 'safety_ventilation') ? 'kept open for safety'
      : 'no cheap fix'
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.id} title={`${it.label}: ${(it.share * 100).toFixed(0)}% of heat loss, about ${Math.round(it.watts_at_coldest)} W at the coldest hour`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span>{it.label}{note(it) && <span className="ml-2 text-xs text-ink-2">{note(it)}</span>}</span>
            <span className="font-semibold tabular-nums">{(it.share * 100).toFixed(0)}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-sand">
            <div className="h-3 rounded-full" style={{ width: `${Math.max(2, (it.share / max) * 100)}%`, background: it.fixable ? EMBER : '#c9bfb3' }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function FrontierChart({ frontier, selected, onSelect }: {
  frontier: FrontierPoint[]; selected: number; onSelect: (i: number) => void
}) {
  const data = frontier.map((p, i) => ({ i, cost: p.cost_inr, gain: p.gain_c.mid, cut: p.heat_loss_cut_pct }))
  const sel = data[selected]
  return (
    <div className="h-56 sm:h-64" role="img" aria-label={`Cost versus warmth for ${frontier.length} best plans`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: -12 }}
          onClick={(s: any) => { if (s && s.activeIndex != null) onSelect(Number(s.activeIndex)) }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="cost" type="number" domain={[0, 'dataMax']} tick={AXIS} tickLine={false} axisLine={{ stroke: '#d8cbb9' }}
            tickFormatter={(v) => `₹${v}`} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v: number) => `+${v.toFixed(1)}°`} width={52} />
          <Tooltip content={({ active, payload }: any) => active && payload?.length ? (
            <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-sm">
              <div className="font-semibold">{fmtInr(payload[0].payload.cost)} plan</div>
              <div>{fmtGain(payload[0].payload.gain)} at the coldest hour</div>
              <div className="text-ink-2">cuts heat loss {payload[0].payload.cut}%</div>
              <div className="mt-1 text-ink-2">Tap to choose</div>
            </div>) : null} />
          <Line dataKey="gain" type="stepAfter" stroke={EMBER} strokeWidth={2} isAnimationActive={false}
            dot={{ r: 4, fill: '#fff', stroke: EMBER, strokeWidth: 2 }} activeDot={{ r: 6, fill: EMBER, stroke: '#fff', strokeWidth: 2 }} />
          {sel && <ReferenceDot x={sel.cost} y={sel.gain} r={7} fill={EMBER} stroke="#fff" strokeWidth={2} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
