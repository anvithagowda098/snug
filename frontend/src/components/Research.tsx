import type { ReactNode } from 'react'
import { Button, Card } from './ui'

/** Sources, numbered in order of first use on the page. Every figure below cites one. */
const SOURCES = [
  { title: 'Global study of deaths linked to non-optimal temperatures. India figures as reported by IndiaSpend [5].', pub: 'The Lancet Planetary Health, 2021', url: 'https://doi.org/10.1016/S2542-5196(21)00081-4' },
  { title: 'Fu, Gasparrini, Rodriguez & Jha. Mortality attributable to hot and cold ambient temperatures in India: a nationally representative case-crossover study.', pub: 'PLOS Medicine, 2018', url: 'https://doi.org/10.1371/journal.pmed.1002619' },
  { title: 'In 2013–2022, over 800 died every year on average due to exposure to cold (NCRB, Accidental Deaths & Suicides in India).', pub: 'The Wire, Jan 2024', url: 'https://m.thewire.in/article/environment/over-800-died-every-year-average-exposure-to-the-cold' },
  { title: 'Deadly winters: traditional braziers claim 15 lives in Delhi in January so far.', pub: 'IANS, 30 Jan 2024', url: 'https://ianslive.in/deadly-winters-traditional-braziers-claim-15-lives-in-delhi-in-january-so-far--20240130103905' },
  { title: "The human cost of India's extreme temperatures.", pub: 'IndiaSpend, Mar 2023', url: 'https://www.indiaspend.com/data-viz/human-cost-of-indias-extreme-temperatures-854784' },
  { title: 'Guin, Bhan & Sethi. Mortality due to heatstroke and exposure to cold: evidence from India.', pub: 'Temperature, 2025', url: 'https://doi.org/10.1080/23328940.2025.2475420' },
]

function Ref({ n }: { n: number }) {
  return <a href={`#src-${n}`} className="focus-ring ml-0.5 rounded align-super text-xs font-semibold text-ember-dark no-underline" aria-label={`Source ${n}`}>[{n}]</a>
}

const STATS: { value: string; label: string; note: string; src: number }[] = [
  { value: '6.55 lakh', label: 'Deaths a year in India linked to cold', note: 'Heat: 83,700', src: 1 },
  { value: '6.3%', label: 'Of deaths from illness linked to moderate cold', note: 'Ordinary cold days, not cold waves', src: 2 },
  { value: '810', label: 'Cold deaths officially recorded a year', note: 'NCRB average, 2013–2022', src: 3 },
  { value: '15', label: 'Killed by angithi smoke in Delhi', note: 'January 2024 alone', src: 4 },
]

const BARS = [
  { label: 'Cold', value: 655400, color: '#257de0' },
  { label: 'Heat', value: 83700, color: '#e8601c' },
]

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6 first:border-0 first:pt-0">
      <h2 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h2>
      <div className="mt-3 space-y-3 text-lg leading-relaxed">{children}</div>
    </section>
  )
}

export function Research({ onStart }: { onStart: () => void }) {
  const max = Math.max(...BARS.map((b) => b.value))
  return (
    <div className="space-y-4">
      <header className="px-1 pb-6 pt-4 text-center">
        <span className="glass-dark rounded-full px-4 py-1.5 text-xs font-medium tracking-wide text-white/90">Research</span>
        <h1 className="mt-6 font-display text-[clamp(3rem,9vw,5.5rem)] leading-[0.95] text-cream">Cold is India's <em>quiet</em> killer.</h1>
        <p className="mx-auto mt-5 max-w-lg text-lg text-white/90">Heatwaves make the news. Cold kills far more Indians, and most of those deaths are never counted as cold.</p>
      </header>

      <Card>
        <ul className="grid grid-cols-2 gap-3">
          {STATS.map((s) => (
            <li key={s.label} className="rounded-2xl bg-tile p-4">
              <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-4xl">{s.value}</p>
              <p className="mt-1 font-medium leading-snug">{s.label}<Ref n={s.src} /></p>
              <p className="mt-1 text-sm text-ink-2">{s.note}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="font-display text-3xl sm:text-4xl">Cold vs <em>heat</em></h2>
        <p className="mt-1 text-sm text-ink-2">Estimated deaths a year in India<Ref n={1} /></p>
        <ul className="mt-5 space-y-4" aria-label="Estimated deaths a year in India linked to cold and to heat">
          {BARS.map((b) => (
            <li key={b.label} title={`${b.label}: ${b.value.toLocaleString('en-IN')} deaths a year`}>
              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                <span className="font-medium">{b.label}</span>
                <span className="font-semibold tabular-nums">{b.value.toLocaleString('en-IN')}</span>
              </div>
              <div className="h-4 w-full rounded-r bg-white/70">
                <div className="h-4 rounded-r" style={{ width: `${Math.max(1.5, (b.value / max) * 100)}%`, background: b.color }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-medium">About 8 cold deaths for every heat death.</p>
      </Card>

      <Card>
        <div className="space-y-8">
          <Section title={<>Most cold deaths aren't <em>counted</em> as cold</>}>
            <p>Official records list about 810 deaths a year from "exposure to cold".<Ref n={3} /> Studies that match daily temperature to every death find far more.</p>
            <p>In 2015 alone, about <b>1.97 lakh</b> deaths from stroke, heart disease and lung disease, at ages 30–69, were linked to moderately cold weather.<Ref n={2} /></p>
          </Section>
          <Section title={<>It's the <em>ordinary</em> cold nights</>}>
            <p>Extreme cold waves are not the main killer. Moderately cold days were linked to <b>12 times</b> more of those deaths than extremely cold days, and <b>42 times</b> more than extremely hot ones.<Ref n={2} /></p>
          </Section>
          <Section title={<>Even official counts <em>disagree</em></>}>
            <p>For 2015, the NCRB recorded 1,149 cold deaths. The government's EnviStats report recorded 18.<Ref n={5} /></p>
          </Section>
          <Section title={<>Who it hits <em>hardest</em></>}>
            <ul className="space-y-2">
              <li className="flex gap-3"><span aria-hidden className="text-ember-dark">•</span><span>Men die of cold exposure <b>4–7 times</b> more often than women.<Ref n={6} /></span></li>
              <li className="flex gap-3"><span aria-hidden className="text-ember-dark">•</span><span>The north carries most of it: Uttar Pradesh, Punjab and Jharkhand recorded the most in 2022.<Ref n={3} /></span></li>
              <li className="flex gap-3"><span aria-hidden className="text-ember-dark">•</span><span>India recorded <b>15,197</b> cold-exposure deaths from 2001 to 2019.<Ref n={6} /></span></li>
            </ul>
          </Section>
          <Section title={<>Warming up can <em>kill</em> too</>}>
            <p>An angithi or coal fire in a closed room fills it with carbon monoxide. In January 2024, angithi smoke killed 15 people in Delhi.<Ref n={4} /></p>
            <p>Delhi Fire Service's advice: keep a window or door slightly open.<Ref n={4} /> Snug follows the same rule. It never suggests sealing a room with a fire in it.</p>
          </Section>
        </div>
      </Card>

      <section className="rounded-3xl bg-ink p-6 text-center text-white sm:p-8">
        <p className="mx-auto max-w-md font-display text-3xl leading-tight sm:text-4xl">Snug won't stop a cold wave. It helps your room hold its warmth <em>tonight</em>.</p>
        <div className="mt-6"><Button onClick={onStart}>Check my room</Button></div>
      </section>

      <Card>
        <h2 className="font-display text-3xl">Sources</h2>
        <ol className="mt-4 space-y-3 text-sm">
          {SOURCES.map((s, i) => (
            <li key={s.url} id={`src-${i + 1}`} className="flex scroll-mt-6 gap-3">
              <span className="font-semibold tabular-nums text-ink-2">{i + 1}.</span>
              <span>{s.title} <i>{s.pub}</i>.{' '}
                <a href={s.url} target="_blank" rel="noreferrer" className="focus-ring whitespace-nowrap rounded text-ink underline underline-offset-4">Link</a></span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
