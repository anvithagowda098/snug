import type { ReactNode } from 'react'

/** Frosted card. Fades up as it scrolls into view unless `still` (for cards whose content swaps in place). */
export function Card({ children, className = '', id, still }: { children: ReactNode; className?: string; id?: string; still?: boolean }) {
  return <section id={id} className={`glass ${still ? '' : 'reveal'} scroll-mt-4 rounded-3xl p-5 sm:p-7 ${className}`}>{children}</section>
}

export function Heading({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-4">
      <h2 className="font-display text-3xl leading-tight sm:text-4xl">{children}</h2>
      {sub && <p className="mt-1 text-sm text-ink-2">{sub}</p>}
    </header>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'example' | 'good' | 'warn' }) {
  const cls = {
    neutral: 'bg-tile text-ink-2',
    example: 'bg-amber-100 text-amber-900',
    good: 'bg-emerald-100 text-emerald-900',
    warn: 'bg-amber-100 text-amber-900',
  }[tone]
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${cls}`}>{children}</span>
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className={`mt-1.5 ${error ? '[&_.box]:border-danger [&_.box]:bg-red-50' : ''}`}>{children}</div>
      {error && <span className="mt-1 block text-sm text-danger">{error}</span>}
    </label>
  )
}

const BOX = 'box rounded-2xl border border-line bg-white/90 focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/15'

export function NumberInput({ value, onChange, min, max, step = 1, suffix, prefix, label }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number
  suffix?: string; prefix?: string; label?: string
}) {
  return (
    <div className={`flex items-center ${BOX}`}>
      {prefix && <span className="pl-4 text-base text-ink-2">{prefix}</span>}
      <input
        type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        aria-label={label}
        onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        className={`w-full min-w-0 rounded-2xl bg-transparent py-3 text-base outline-none ${prefix ? 'pl-1.5 pr-4' : 'px-4'}`}
      />
      {suffix && <span className="shrink-0 pr-4 text-sm text-ink-2">{suffix}</span>}
    </div>
  )
}

export function TextInput({ value, onChange, placeholder, type = 'text', required, autoComplete, label }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean; autoComplete?: string; label?: string
}) {
  return (
    <input type={type} value={value} required={required} placeholder={placeholder} autoComplete={autoComplete} aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-4 py-3 text-base outline-none placeholder:text-ink-2/70 ${BOX}`} />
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
          className={`focus-ring min-h-11 min-w-11 rounded-full border px-4 py-2 text-sm font-medium transition ${
            o.value === value ? 'border-ink bg-ink text-white' : 'border-line bg-white/80 hover:border-ink-2'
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
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-ink peer-focus-visible:ring-offset-2 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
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
      className={`w-full px-4 py-3 text-base outline-none ${BOX}`}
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
    primary: 'bg-honey text-ink shadow-[0_10px_34px_-10px_rgba(255,170,80,0.9)] hover:bg-honey-hover hover:shadow-[0_12px_40px_-8px_rgba(255,180,92,1)] disabled:cursor-not-allowed disabled:opacity-70 px-6 py-3',
    ghost: 'border border-line bg-white/90 text-ink hover:bg-white hover:border-ink-2 disabled:cursor-not-allowed disabled:opacity-50 px-6 py-3',
    link: 'px-3 py-3 text-ink-2 underline underline-offset-4 hover:text-ink',
  }[kind]
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} aria-busy={busy || undefined}
      className={`focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-base font-semibold transition ${cls} ${full ? 'w-full' : ''}`}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}

export const fmtC = (x: number) => `${x.toFixed(1)}°C`
export const fmtGain = (x: number) => (x < 0.05 ? '<0.1°C' : `+${x.toFixed(1)}°C`)
export const fmtInr = (x: number) => `₹${Math.round(x).toLocaleString('en-IN')}`
