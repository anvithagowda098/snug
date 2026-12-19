import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white p-4 sm:p-6 ${className}`}>{children}</section>
}

export function Heading({ en, hi, sub }: { en: string; hi?: string; sub?: ReactNode }) {
  return (
    <header className="mb-4">
      <h2 className="text-lg font-semibold leading-tight sm:text-xl">
        {en}
        {hi && <span className="ml-2 text-base font-normal text-ink-2">· {hi}</span>}
      </h2>
      {sub && <p className="mt-1 text-sm text-ink-2">{sub}</p>}
    </header>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'example' | 'good' }) {
  const cls = {
    neutral: 'bg-sand text-ink-2',
    example: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
    good: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${cls}`}>{children}</span>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      {hint && <span className="ml-1 text-xs text-ink-2">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  )
}

export function NumberInput({ value, onChange, min, max, step = 1, suffix }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; suffix?: string
}) {
  return (
    <div className="flex items-center rounded-xl border border-line bg-white focus-within:ring-2 focus-within:ring-ember-dark/40">
      <input
        type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        className="w-full rounded-xl bg-transparent px-3 py-2.5 text-base outline-none"
      />
      {suffix && <span className="pr-3 text-sm text-ink-2">{suffix}</span>}
    </div>
  )
}

export function Segmented<T extends string | number>({ value, options, onChange, ariaLabel }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; ariaLabel: string
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)} type="button" role="radio" aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
            o.value === value ? 'border-ember-dark bg-ember-dark text-white' : 'border-line bg-white hover:border-ink-2'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-ember-dark peer-focus-visible:ring-2 peer-focus-visible:ring-ember-dark/40 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      <span className="text-sm">{label}</span>
    </label>
  )
}

export function Select<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: Record<T, string>
}) {
  return (
    <select
      value={value} onChange={(e) => onChange(e.target.value as T)}
      className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-ember-dark/40"
    >
      {(Object.keys(options) as T[]).map((k) => <option key={k} value={k}>{options[k]}</option>)}
    </select>
  )
}

export function Button({ children, onClick, kind = 'primary', disabled, type = 'button' }: {
  children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost'; disabled?: boolean; type?: 'button' | 'submit'
}) {
  const cls = kind === 'primary'
    ? 'bg-ember-dark text-white hover:bg-orange-800 disabled:opacity-60'
    : 'border border-line bg-white text-ink hover:border-ink-2'
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-semibold transition ${cls}`}>
      {children}
    </button>
  )
}

export const fmtC = (x: number) => `${x.toFixed(1)}°C`
export const fmtGain = (x: number) => (x < 0.05 ? '<0.1°C' : `+${x.toFixed(1)}°C`)
export const fmtInr = (x: number) => `₹${Math.round(x).toLocaleString('en-IN')}`
