import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react'
import { ApiError, getPlan } from './api'
import { Backdrop } from './components/Backdrop'
import { Footer } from './components/Extras'
import { Research } from './components/Research'
import { RoomForm } from './components/RoomForm'
import { Button, Card } from './components/ui'
import { useLang, useT } from './i18n'
import { cityName, DEFAULT_ROOM, PRESETS } from './presets'
import type { Plan, Room } from './types'

type Stage = 'landing' | 'form' | 'results' | 'research'
const params = new URLSearchParams(window.location.search)
const TITLES: Record<Stage, [string, string]> = {
  landing: ['Snug: a warmer room tonight', 'Snug: आज रात गरम कमरा'],
  form: ['Your room · Snug', 'आपका कमरा · Snug'],
  results: ['Your plan · Snug', 'आपका प्लान · Snug'],
  research: ['Cold deaths in India · Snug', 'भारत में ठंड से मौतें · Snug'],
}
// Charts (Recharts) are the bulk of the bundle: load them after the landing page, while the form is open.
const loadResults = () => import('./components/Results')
const Results = lazy(() => loadResults().then((m) => ({ default: m.Results })))
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** Same URL with ?page=research set or removed; other params (lang, demo) are kept. */
function researchUrl(on: boolean) {
  const u = new URL(window.location.href)
  if (on) u.searchParams.set('page', 'research'); else u.searchParams.delete('page')
  u.hash = ''
  return u.toString()
}

export default function App() {
  const { lang, setLang } = useLang()
  const t = useT()
  const [stage, setStageRaw] = useState<Stage>(params.get('page') === 'research' ? 'research' : 'landing')
  const [prev, setPrev] = useState<Stage>('landing')
  const [room, setRoom] = useState<Room>(DEFAULT_ROOM)
  const [demo, setDemo] = useState(params.get('demo') === '1')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [weatherDown, setWeatherDown] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [city, setCity] = useState('')

  useEffect(() => { window.scrollTo(0, 0) }, [stage])
  useEffect(() => { document.title = TITLES[stage][lang === 'hi' ? 1 : 0] }, [stage, lang])

  // Browser Back from the research page returns to wherever the reader came from.
  useEffect(() => {
    const onPop = () => setStageRaw(new URLSearchParams(window.location.search).get('page') === 'research' ? 'research' : prev)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [prev])

  function setStage(s: Stage) {
    if (stage === 'research' && s !== 'research') window.history.replaceState(null, '', researchUrl(false))
    setStageRaw(s)
  }

  function openResearch() {
    if (stage === 'research') return
    setPrev(stage)
    window.history.pushState(null, '', researchUrl(true))
    setStageRaw('research')
  }

  function start(r: Room) {
    void loadResults()
    setRoom(r); setErrors([]); setWeatherDown(false); setFormKey((k) => k + 1); setStage('form')
  }

  async function analyse(useDemo = demo) {
    if (loading) return
    setLoading(true); setErrors([]); setWeatherDown(false)
    try {
      setPlan(await getPlan(room, useDemo))
      setDemo(useDemo)
      setStage('results')
    } catch (e) {
      setErrors(e instanceof ApiError ? e.messages : ["We couldn't reach Snug. Check your connection and try again."])
      setWeatherDown(e instanceof ApiError && e.status === 502)
    } finally {
      setLoading(false)
    }
  }

  const HOOKS = [t('Heater banned in your hostel?', 'हॉस्टल में हीटर मना है?'), t('Tight budget this winter?', 'इस सर्दी बजट तंग है?'), t("Just can't take the cold?", 'ठंड बर्दाश्त नहीं होती?')]
  const STEPS = [t('Describe your room', 'अपना कमरा बताइए'), t('See where heat escapes', 'देखिए गर्मी कहाँ से निकलती है'), t('Get your plan', 'अपना प्लान पाइए')]
  const pill = 'focus-ring min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-medium sm:px-5'

  return (
    <div className="min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5 sm:px-5">
        <button type="button" onClick={() => setStage('landing')} aria-label={t('Snug home', 'Snug होम')}
          className="focus-ring flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-white">
          <img src="/favicon.svg" alt="" className="h-10 w-10 drop-shadow-[0_0_14px_rgba(255,170,90,0.35)]" />
          <span className="font-display text-3xl leading-none text-cream">Snug</span>
        </button>
        <nav aria-label={t('Main', 'मुख्य')} className="flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')} lang={lang === 'hi' ? 'en' : 'hi'}
            aria-label={lang === 'hi' ? 'Switch to English' : 'हिंदी में देखें'}
            className={`${pill} glass-dark text-white hover:bg-white/20`}>
            {lang === 'hi' ? 'EN' : 'हिंदी'}
          </button>
          <button type="button" onClick={openResearch} aria-current={stage === 'research' ? 'page' : undefined}
            className={`${pill} ${stage === 'results' ? 'hidden sm:inline-block' : ''} ${stage === 'research' ? 'bg-white text-ink' : 'glass-dark text-white hover:bg-white/20'}`}>
            {t('Research', 'शोध')}
          </button>
          {stage === 'results' && (
            <button type="button" onClick={() => setStage('landing')} className={`${pill} glass-dark text-white hover:bg-white/20`}>
              {t('New room', 'नया कमरा')}
            </button>
          )}
        </nav>
      </header>

      {stage === 'landing' && (
        <>
          <main className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-4xl flex-col items-center justify-center px-5 pb-24 text-center">
            <h1 className="rise font-display text-[clamp(3.4rem,11vw,7.5rem)] leading-[0.92] text-cream">
              {t(<>A warmer room,<br /><em>tonight.</em></>, <>कमरा गरम,<br /><em>आज रात।</em></>)}
            </h1>
            <ul aria-label={t('Snug is for you if', 'Snug आपके लिए है अगर')} className="mt-7 flex max-w-2xl flex-wrap justify-center gap-2">
              {HOOKS.map((h, i) => <li key={i} className="glass-dark rise rounded-full px-4 py-1.5 text-sm text-white" style={delay(160 + i * 90)}>{h}</li>)}
            </ul>
            <p className="rise mt-6 max-w-lg text-lg text-white/90 [text-shadow:0_1px_14px_rgba(6,24,30,0.7)]" style={delay(420)}>
              {t('Do more than tuck in. Snug finds where your room loses heat, and the best fixes for ₹200 or less.',
                'सिर्फ़ रज़ाई काफ़ी नहीं। Snug बताता है कि आपके कमरे से गर्मी कहाँ निकलती है, और ₹200 या कम में सबसे अच्छे उपाय।')}
            </p>
            <form onSubmit={(e) => { e.preventDefault(); start({ ...DEFAULT_ROOM, city: city.trim() }) }} style={delay(540)}
              className="rise mt-9 flex w-full max-w-md items-center gap-2 rounded-full border border-white/25 bg-[#0b2128]/60 p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md focus-within:border-white/60">
              <input value={city} onChange={(e) => setCity(e.target.value.slice(0, 80))} placeholder={t('Your city', 'आपका शहर')} aria-label={t('Your city', 'आपका शहर')} autoComplete="address-level2"
                className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-base text-white outline-none placeholder:text-white/70" />
              <Button type="submit">{t('Check my room', 'मेरा कमरा जाँचें')}</Button>
            </form>
          </main>

          <section className="glass rounded-t-[50%_4rem] pt-16 sm:rounded-t-[50%_6rem] sm:pt-24">
            <div className="mx-auto max-w-5xl px-5">
              <h2 className="reveal text-center font-display text-4xl sm:text-5xl">{t(<>How it <em>works</em></>, <>कैसे <em>काम करता है</em></>)}</h2>
              <ol className="mt-8 grid gap-3 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                  <li key={i} className="reveal relative overflow-hidden rounded-3xl border border-white/70 bg-white/60 p-6">
                    <span aria-hidden className="absolute -top-3 right-3 font-display text-8xl text-ink/10">0{i + 1}</span>
                    <p className="relative mt-10 text-lg font-semibold">{s}</p>
                  </li>
                ))}
              </ol>

              <h2 className="reveal mt-16 text-center font-display text-4xl sm:text-5xl">{t(<>Or pick a <em>typical room</em></>, <>या कोई <em>आम कमरा</em> चुनें</>)}</h2>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {PRESETS.map((p) => (
                  <div key={p.id} className="reveal">
                    <button type="button" onClick={() => start(p.room)}
                      className="focus-ring lift group h-full w-full rounded-3xl border border-white/70 bg-white/60 p-6 text-left hover:bg-white hover:shadow-[0_18px_40px_-20px_rgba(4,22,28,0.45)]">
                      <span className="block text-lg font-semibold">{t(p.label, p.label_hi)}</span>
                      <span className="mt-1 block text-ink-2">{cityName(p.room.city, lang)}</span>
                      <span aria-hidden className="mt-6 block text-amber-ink transition group-hover:translate-x-1">→</span>
                    </button>
                  </div>
                ))}
              </div>

              <button type="button" onClick={openResearch}
                className="reveal focus-ring group mt-16 block w-full rounded-3xl bg-ink p-7 text-left text-white sm:p-10">
                <span className="text-sm font-medium text-white/75">{t('Research', 'शोध')}</span>
                <span className="mt-2 block max-w-2xl font-display text-3xl leading-tight sm:text-5xl">
                  {t(<>For every death in India linked to heat, about <em>8</em> are linked to cold.</>,
                    <>भारत में गर्मी से जुड़ी हर एक मौत पर, लगभग <em>8</em> मौतें ठंड से जुड़ी हैं।</>)}
                </span>
                <span className="mt-6 inline-flex items-center gap-2 font-medium text-honey">
                  {t('Read why', 'पूरा पढ़ें')} <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                </span>
              </button>
            </div>
            <Footer />
          </section>
        </>
      )}

      {stage === 'form' && (
        <main className="mx-auto max-w-3xl px-4 pb-4">
          <h1 className="rise mb-5 font-display text-5xl text-cream">{t(<>Your <em>room</em></>, <>आपका <em>कमरा</em></>)}</h1>
          <RoomForm key={formKey} room={room} setRoom={setRoom} demo={demo} setDemo={setDemo} onSubmit={() => analyse()}
            onExit={() => setStage('landing')} loading={loading} serverErrors={weatherDown ? [] : errors} />
          {weatherDown && (
            <Card className="mt-4" still>
              <p role="alert" className="font-semibold">{t('The live forecast is down right now.', 'मौसम का लाइव पूर्वानुमान अभी उपलब्ध नहीं है।')}</p>
              <div className="mt-3"><Button kind="ghost" busy={loading} onClick={() => analyse(true)}>{t('Use an example cold night', 'उदाहरण वाली ठंडी रात इस्तेमाल करें')}</Button></div>
            </Card>
          )}
        </main>
      )}

      {stage === 'results' && plan && (
        <main className="mx-auto max-w-3xl px-4 pb-4">
          <h1 className="sr-only">{t('Your plan for tonight', 'आज रात के लिए आपका प्लान')}</h1>
          <Suspense fallback={<p className="py-20 text-center text-white/80">{t('Loading…', 'लोड हो रहा है…')}</p>}>
            <Results key={plan.generated_at + plan.calibrated} plan={plan} room={room} demo={demo}
              onEdit={() => setStage('form')} onNew={() => setStage('landing')} onPlan={setPlan} />
          </Suspense>
        </main>
      )}

      {stage === 'research' && (
        <main className="mx-auto max-w-3xl px-4 pb-4">
          <Research onStart={() => start({ ...DEFAULT_ROOM })} />
        </main>
      )}

      {stage !== 'landing' && <Footer onDark />}
    </div>
  )
}
