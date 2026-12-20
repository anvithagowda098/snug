import type { ReactNode } from 'react'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-dark'

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`scroll-mt-4 rounded-2xl border border-line bg-white p-4 sm:p-6 ${className}`}>{children}</section>
}

export function Heading({ en, hi, sub }: { en: string; hi?: string; sub?: ReactNode }) {
  return (
    <header className="mb-4">
      <h2 className="text-lg font-semibold leading-tight sm:text-xl">{en}</h2>
      {hi && <p lang="hi" className="text-sm text-ink-2">{hi}</p>}
      {sub && <p className="mt-1 text-sm text-ink-2">{sub}</p>}
    </header>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'example' | 'good' | 'warn' }) {
  const cls = {
    neutral: 'bg-sand text-ink-2',
    example: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
    good: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
    warn: 'bg-red-50 text-danger ring-1 ring-red-200',
  }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${cls}`}>{children}</span>
}

/** A labelled control. `hint` sits under the control; `error` replaces it and turns the control's border red. */
export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className={`mt-1 ${error ? '[&_.box]:border-danger [&_.box]:bg-red-50/40' : ''}`}>{children}</div>
      {error
        ? <span className="mt-1 block text-xs font-medium text-danger">{error}</span>
        : hint && <span className="mt-1 block text-xs text-ink-2">{hint}</span>}
    </label>
  )
}

export function NumberInput({ value, onChange, min, max, step = 1, suffix, prefix, label }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number
  suffix?: string; prefix?: string; label?: string
}) {
  return (
    <div className="box flex items-center rounded-xl border border-line bg-white focus-within:ring-2 focus-within:ring-ember-dark/40">
      {prefix && <span className="pl-3 text-base text-ink-2">{prefix}</span>}
      <input
        type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        aria-label={label}
        onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        className={`w-full min-w-0 rounded-xl bg-transparent py-2.5 text-base outline-none ${prefix ? 'pl-1.5 pr-3' : 'px-3'}`}
      />
      {suffix && <span className="shrink-0 pr-3 text-sm text-ink-2">{suffix}</span>}
    </div>
  )
}

export function TextInput({ value, onChange, placeholder, type = 'text', required, autoComplete, label }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean; autoComplete?: string; label?: string
}) {
  return (
    <input type={type} value={value} required={required} placeholder={placeholder} autoComplete={autoComplete} aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className="box w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-ember-dark/40" />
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
          className={`min-h-11 min-w-11 rounded-xl border px-3 py-2 text-sm font-medium transition ${FOCUS} ${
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
    <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-ember-dark peer-focus-visible:ring-2 peer-focus-visible:ring-ember-dark peer-focus-visible:ring-offset-2 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      <span className="text-sm">{label}</span>
    </label>
  )
}

export function Select<T extends string | number>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label?: string
}) {
  return (
    <select
      value={String(value)} aria-label={label}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}
      className="box w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-ember-dark/40"
    >
      {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
    </select>
  )
}

export const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((k) => ({ value: k, label: labels[k] }))

export function Spinner() {
  return <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
}

export function Button({ children, onClick, kind = 'primary', disabled, type = 'button', busy, full }: {
  children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'link'; disabled?: boolean
  type?: 'button' | 'submit'; busy?: boolean; full?: boolean
}) {
  const cls = {
    primary: 'bg-ember-dark text-white hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-70 px-5 py-3',
    ghost: 'border border-line bg-white text-ink hover:border-ink-2 disabled:cursor-not-allowed disabled:opacity-50 px-5 py-3',
    link: 'px-2 py-3 text-ember-dark underline underline-offset-4 hover:text-orange-800',
  }[kind]
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} aria-busy={busy || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-base font-semibold transition ${FOCUS} ${cls} ${full ? 'w-full' : ''}`}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}

export const fmtC = (x: number) => `${x.toFixed(1)}°C`
export const fmtGain = (x: number) => (x < 0.05 ? '<0.1°C' : `+${x.toFixed(1)}°C`)
export const fmtInr = (x: number) => `₹${Math.round(x).toLocaleString('en-IN')}`
export const fmtFeet = (m: number) => {
  if (!Number.isFinite(m) || m <= 0) return undefined
  const inches = Math.round(m * 39.3701)
  return `≈ ${Math.floor(inches / 12)} ft ${inches % 12} in`
}
