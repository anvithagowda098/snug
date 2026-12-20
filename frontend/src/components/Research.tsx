import type { ReactNode } from 'react'
import { useT } from '../i18n'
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
  return <a href={`#src-${n}`} className="focus-ring ml-0.5 rounded align-super text-xs font-semibold text-amber-ink no-underline" aria-label={`Source ${n}`}>[{n}]</a>
}

const BARS = [
  { en: 'Cold', hi: 'ठंड', value: 655400, color: '#257de0' },
  { en: 'Heat', hi: 'गर्मी', value: 83700, color: '#b86e00' },
]

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="reveal border-t border-line pt-6 first:border-0 first:pt-0">
      <h2 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h2>
      <div className="mt-3 space-y-3 text-lg leading-relaxed">{children}</div>
    </section>
  )
}

function Bullet({ children }: { children: ReactNode }) {
  return <li className="flex gap-3"><span aria-hidden className="text-amber-ink">•</span><span>{children}</span></li>
}

export function Research({ onStart }: { onStart: () => void }) {
  const t = useT()
  const max = Math.max(...BARS.map((b) => b.value))
  const stats: { value: string; label: string; note: string; src: number }[] = [
    { value: t('6.55 lakh', '6.55 लाख'), label: t('Deaths a year in India linked to cold', 'भारत में हर साल ठंड से जुड़ी मौतें'), note: t('Heat: 83,700', 'गर्मी: 83,700'), src: 1 },
    { value: '6.3%', label: t('Of deaths from illness linked to moderate cold', 'बीमारी से होने वाली मौतें, जो हल्की-मध्यम ठंड से जुड़ी हैं'), note: t('Ordinary cold days, not cold waves', 'आम ठंडे दिन, शीतलहर नहीं'), src: 2 },
    { value: '810', label: t('Cold deaths officially recorded a year', 'हर साल सरकारी रिकॉर्ड में ठंड से मौतें'), note: t('NCRB average, 2013–2022', 'NCRB औसत, 2013–2022'), src: 3 },
    { value: '15', label: t('Killed by angithi smoke in Delhi', 'दिल्ली में अंगीठी के धुएँ से मौतें'), note: t('January 2024 alone', 'सिर्फ़ जनवरी 2024 में'), src: 4 },
  ]
  return (
    <div className="space-y-4">
      <header className="px-1 pb-6 pt-4 text-center">
        <span className="glass-dark rise inline-block rounded-full px-4 py-1.5 text-xs font-medium tracking-wide text-white/90">{t('Research', 'शोध')}</span>
        <h1 className="rise mt-6 font-display text-[clamp(3rem,9vw,5.5rem)] leading-[0.95] text-cream" style={{ '--d': '80ms' } as React.CSSProperties}>
          {t(<>Cold is India's <em>quiet</em> killer.</>, <>ठंड, भारत की <em>ख़ामोश</em> क़ातिल।</>)}
        </h1>
        <p className="rise mx-auto mt-5 max-w-lg text-lg text-white/90" style={{ '--d': '180ms' } as React.CSSProperties}>
          {t('Heatwaves make the news. Cold kills far more Indians, and most of those deaths are never counted as cold.',
            'लू की ख़बरें बनती हैं। पर ठंड कहीं ज़्यादा भारतीयों की जान लेती है, और इनमें से ज़्यादातर मौतें ठंड के नाम दर्ज ही नहीं होतीं।')}
        </p>
      </header>

      <Card>
        <ul className="grid grid-cols-2 gap-3">
          {stats.map((s, i) => (
            <li key={s.src} className="rise rounded-2xl bg-tile p-4" style={{ '--d': `${250 + i * 90}ms` } as React.CSSProperties}>
              <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-4xl">{s.value}</p>
              <p className="mt-1 font-medium leading-snug">{s.label}<Ref n={s.src} /></p>
              <p className="mt-1 text-sm text-ink-2">{s.note}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="font-display text-3xl sm:text-4xl">{t(<>Cold vs <em>heat</em></>, <>ठंड बनाम <em>गर्मी</em></>)}</h2>
        <p className="mt-1 text-sm text-ink-2">{t('Estimated deaths a year in India', 'भारत में हर साल अनुमानित मौतें')}<Ref n={1} /></p>
        <ul className="mt-5 space-y-4" aria-label={t('Estimated deaths a year in India linked to cold and to heat', 'भारत में ठंड और गर्मी से जुड़ी अनुमानित सालाना मौतें')}>
          {BARS.map((b) => (
            <li key={b.en} title={`${t(b.en, b.hi)}: ${b.value.toLocaleString('en-IN')}`}>
              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                <span className="font-medium">{t(b.en, b.hi)}</span>
                <span className="font-semibold tabular-nums">{b.value.toLocaleString('en-IN')}</span>
              </div>
              <div className="h-4 w-full rounded-r bg-white/70">
                <div className="grow h-4 rounded-r" style={{ width: `${Math.max(1.5, (b.value / max) * 100)}%`, background: b.color }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-medium">{t('About 8 cold deaths for every heat death.', 'गर्मी से हर एक मौत पर, ठंड से लगभग 8 मौतें।')}</p>
      </Card>

      <Card>
        <div className="space-y-8">
          <Section title={t(<>Most cold deaths aren't <em>counted</em> as cold</>, <>ज़्यादातर मौतें ठंड के नाम <em>गिनी</em> ही नहीं जातीं</>)}>
            <p>{t('Official records list about 810 deaths a year from "exposure to cold".', 'सरकारी रिकॉर्ड में हर साल लगभग 810 मौतें "ठंड लगने" से दर्ज होती हैं।')}<Ref n={3} />{' '}
              {t('Studies that match daily temperature to every death find far more.', 'जो अध्ययन हर मौत को उस दिन के तापमान से मिलाते हैं, उन्हें कहीं ज़्यादा मौतें मिलती हैं।')}</p>
            <p>{t(<>In 2015 alone, about <b>1.97 lakh</b> deaths from stroke, heart disease and lung disease, at ages 30–69, were linked to moderately cold weather.</>,
              <>सिर्फ़ 2015 में, 30–69 साल की उम्र में स्ट्रोक, दिल और फेफड़ों की बीमारी से हुई लगभग <b>1.97 लाख</b> मौतें हल्के-मध्यम ठंडे मौसम से जुड़ी थीं।</>)}<Ref n={2} /></p>
          </Section>
          <Section title={t(<>It's the <em>ordinary</em> cold nights</>, <>असली ख़तरा <em>आम</em> ठंडी रातें</>)}>
            <p>{t(<>Extreme cold waves are not the main killer. Moderately cold days were linked to <b>12 times</b> more of those deaths than extremely cold days, and <b>42 times</b> more than extremely hot ones.</>,
              <>सबसे ज़्यादा जान कड़ी शीतलहर नहीं लेती। हल्के-मध्यम ठंडे दिन इन मौतों से बहुत ठंडे दिनों के मुक़ाबले <b>12 गुना</b> और बहुत गर्म दिनों के मुक़ाबले <b>42 गुना</b> ज़्यादा जुड़े थे।</>)}<Ref n={2} /></p>
          </Section>
          <Section title={t(<>Even official counts <em>disagree</em></>, <>सरकारी आँकड़े भी <em>मेल नहीं खाते</em></>)}>
            <p>{t("For 2015, the NCRB recorded 1,149 cold deaths. The government's EnviStats report recorded 18.", '2015 के लिए NCRB ने ठंड से 1,149 मौतें दर्ज कीं। सरकार की EnviStats रिपोर्ट ने 18।')}<Ref n={5} /></p>
          </Section>
          <Section title={t(<>Who it hits <em>hardest</em></>, <>सबसे ज़्यादा <em>किस पर</em> असर</>)}>
            <ul className="space-y-2">
              <Bullet>{t(<>Men die of cold exposure <b>4–7 times</b> more often than women.</>, <>ठंड लगने से पुरुषों की मौत महिलाओं से <b>4–7 गुना</b> ज़्यादा होती है।</>)}<Ref n={6} /></Bullet>
              <Bullet>{t('The north carries most of it: Uttar Pradesh, Punjab and Jharkhand recorded the most in 2022.', 'सबसे ज़्यादा बोझ उत्तर भारत पर है: 2022 में सबसे ज़्यादा मौतें उत्तर प्रदेश, पंजाब और झारखंड में दर्ज हुईं।')}<Ref n={3} /></Bullet>
              <Bullet>{t(<>India recorded <b>15,197</b> cold-exposure deaths from 2001 to 2019.</>, <>2001 से 2019 के बीच भारत में ठंड लगने से <b>15,197</b> मौतें दर्ज हुईं।</>)}<Ref n={6} /></Bullet>
            </ul>
          </Section>
          <Section title={t(<>Warming up can <em>kill</em> too</>, <>गरम होने की कोशिश भी <em>जानलेवा</em> हो सकती है</>)}>
            <p>{t('An angithi or coal fire in a closed room fills it with carbon monoxide. In January 2024, angithi smoke killed 15 people in Delhi.',
              'बंद कमरे में अंगीठी या कोयले की आग कमरे को कार्बन मोनोऑक्साइड से भर देती है। जनवरी 2024 में दिल्ली में अंगीठी के धुएँ से 15 लोगों की जान गई।')}<Ref n={4} /></p>
            <p>{t("Delhi Fire Service's advice: keep a window or door slightly open.", 'दिल्ली फ़ायर सर्विस की सलाह: खिड़की या दरवाज़ा थोड़ा खुला रखें।')}<Ref n={4} />{' '}
              {t('Snug follows the same rule. It never suggests sealing a room with a fire in it.', 'Snug भी यही नियम मानता है। आग वाले कमरे को बंद करने की सलाह वह कभी नहीं देता।')}</p>
          </Section>
        </div>
      </Card>

      <section className="reveal rounded-3xl bg-ink p-6 text-center text-white sm:p-8">
        <p className="mx-auto max-w-md font-display text-3xl leading-tight sm:text-4xl">
          {t(<>Snug won't stop a cold wave. It helps your room hold its warmth <em>tonight</em>.</>,
            <>Snug शीतलहर नहीं रोक सकता। पर <em>आज रात</em> आपके कमरे की गर्मी बचाने में मदद करता है।</>)}
        </p>
        <div className="mt-6"><Button onClick={onStart}>{t('Check my room', 'मेरा कमरा जाँचें')}</Button></div>
      </section>

      <Card>
        <h2 className="font-display text-3xl">{t('Sources', 'स्रोत')}</h2>
        <ol className="mt-4 space-y-3 text-sm">
          {SOURCES.map((s, i) => (
            <li key={s.url} id={`src-${i + 1}`} className="flex scroll-mt-6 gap-3">
              <span className="font-semibold tabular-nums text-ink-2">{i + 1}.</span>
              <span>{s.title} <i>{s.pub}</i>.{' '}
                <a href={s.url} target="_blank" rel="noreferrer" className="focus-ring whitespace-nowrap rounded text-ink underline underline-offset-4">{t('Link', 'लिंक')}</a></span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
