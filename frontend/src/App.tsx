import { useEffect, useState } from 'react'
import { ApiError, getPlan } from './api'
import { Backdrop } from './components/Backdrop'
import { Footer } from './components/Extras'
import { Research } from './components/Research'
import { Results } from './components/Results'
import { RoomForm } from './components/RoomForm'
import { Button, Card } from './components/ui'
import { DEFAULT_ROOM, PRESETS } from './presets'
import type { Plan, Room } from './types'

type Stage = 'landing' | 'form' | 'results' | 'research'
const params = new URLSearchParams(window.location.search)
const TITLES: Record<Stage, string> = {
  landing: 'Snug: a warmer room tonight',
  form: 'Your room · Snug',
  results: 'Your plan · Snug',
  research: 'Cold deaths in India · Snug',
}
const STEPS = ['Describe your room', 'See where heat escapes', 'Get your plan']
const HOOKS = ['Heater banned in your hostel?', 'Tight budget this winter?', "Just can't take the cold?"]

/** Same URL with ?page=research set or removed; other params (e.g. demo) are kept. */
function researchUrl(on: boolean) {
  const u = new URL(window.location.href)
  if (on) u.searchParams.set('page', 'research'); else u.searchParams.delete('page')
  u.hash = ''
  return u.toString()
}

export default function App() {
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

  useEffect(() => { window.scrollTo(0, 0); document.title = TITLES[stage] }, [stage])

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
    setRoom(r); setErrors([]); setWeatherDown(false); setFormKey((k) => k + 1); setStage('form')
  }

  async function analyse(useDemo = demo) {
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

  return (
    <div className="min-h-dvh">
      <Backdrop />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5 sm:px-5">
        <button type="button" onClick={() => setStage('landing')} aria-label="Snug home"
          className="focus-ring flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-white">
          <img src="/favicon.svg" alt="" className="h-10 w-10 drop-shadow-[0_0_14px_rgba(255,170,90,0.35)]" />
          <span className="font-display text-3xl leading-none text-cream">Snug</span>
        </button>
        <nav aria-label="Main" className="flex items-center gap-2">
          <button type="button" onClick={openResearch} aria-current={stage === 'research' ? 'page' : undefined}
            className={`focus-ring min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-medium sm:px-5 ${stage === 'research' ? 'bg-white text-ink' : 'glass-dark text-white hover:bg-white/20'}`}>
            Research
          </button>
          {(stage === 'form' || stage === 'results') && (
            <button type="button" onClick={() => setStage('landing')}
              className="glass-dark focus-ring min-h-11 whitespace-nowrap rounded-full px-4 text-sm font-medium text-white hover:bg-white/20 sm:px-5">
              New room
            </button>
          )}
        </nav>
      </header>

      {stage === 'landing' && (
        <>
          <main className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-4xl flex-col items-center justify-center px-5 pb-24 text-center">
            <h1 className="font-display text-[clamp(3.4rem,11vw,7.5rem)] leading-[0.92] text-cream">
              A warmer room,<br /><em>tonight.</em>
            </h1>
            <ul aria-label="Snug is for you if" className="mt-7 flex max-w-2xl flex-wrap justify-center gap-2">
              {HOOKS.map((h) => <li key={h} className="glass-dark rounded-full px-4 py-1.5 text-sm text-white">{h}</li>)}
            </ul>
            <p className="mt-6 max-w-lg text-lg text-white/90 [text-shadow:0_1px_14px_rgba(6,24,30,0.7)]">
              Do more than tuck in. Snug finds where your room loses heat, and the best fixes for ₹200 or less.
            </p>
            <form onSubmit={(e) => { e.preventDefault(); start({ ...DEFAULT_ROOM, city: city.trim() }) }}
              className="mt-9 flex w-full max-w-md items-center gap-2 rounded-full border border-white/25 bg-[#0b2128]/60 p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.7)] backdrop-blur-md focus-within:border-white/60">
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" aria-label="Your city" autoComplete="address-level2"
                className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-base text-white outline-none placeholder:text-white/70" />
              <Button type="submit">Check my room</Button>
            </form>
          </main>

          <section className="glass rounded-t-[50%_4rem] pt-16 sm:rounded-t-[50%_6rem] sm:pt-24">
            <div className="mx-auto max-w-5xl px-5">
              <h2 className="text-center font-display text-4xl sm:text-5xl">How it <em>works</em></h2>
              <ol className="mt-8 grid gap-3 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                  <li key={s} className="relative overflow-hidden rounded-3xl border border-white/70 bg-white/60 p-6">
                    <span aria-hidden className="absolute -top-3 right-3 font-display text-8xl text-ink/10">0{i + 1}</span>
                    <p className="relative mt-10 text-lg font-semibold">{s}</p>
                  </li>
                ))}
              </ol>

              <h2 className="mt-16 text-center font-display text-4xl sm:text-5xl">Or pick a <em>typical room</em></h2>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" onClick={() => start(p.room)}
                    className="focus-ring group rounded-3xl border border-white/70 bg-white/60 p-6 text-left transition hover:bg-white">
                    <span className="block text-lg font-semibold">{p.label}</span>
                    <span className="mt-1 block text-ink-2">{p.room.city}</span>
                    <span aria-hidden className="mt-6 block text-ember-dark transition group-hover:translate-x-1">→</span>
                  </button>
                ))}
              </div>

              <button type="button" onClick={openResearch}
                className="focus-ring group mt-16 block w-full rounded-3xl bg-ink p-7 text-left text-white sm:p-10">
                <span className="text-sm font-medium text-white/75">Research</span>
                <span className="mt-2 block max-w-2xl font-display text-3xl leading-tight sm:text-5xl">
                  For every death in India linked to heat, about <em>8</em> are linked to cold.
                </span>
                <span className="mt-6 inline-flex items-center gap-2 font-medium text-[#ffc074]">
                  Read why <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                </span>
              </button>
            </div>
            <Footer />
          </section>
        </>
      )}

      {stage === 'form' && (
        <main className="mx-auto max-w-3xl px-4 pb-4">
          <h1 className="mb-5 font-display text-5xl text-cream">Your <em>room</em></h1>
          <RoomForm key={formKey} room={room} setRoom={setRoom} demo={demo} setDemo={setDemo} onSubmit={() => analyse()}
            onExit={() => setStage('landing')} loading={loading} serverErrors={weatherDown ? [] : errors} />
          {weatherDown && (
            <Card className="mt-4">
              <p role="alert" className="font-semibold">The live forecast is down right now.</p>
              <div className="mt-3"><Button kind="ghost" busy={loading} onClick={() => analyse(true)}>Use an example cold night</Button></div>
            </Card>
          )}
        </main>
      )}

      {stage === 'results' && plan && (
        <main className="mx-auto max-w-3xl px-4 pb-4">
          <h1 className="sr-only">Your plan for tonight</h1>
          <Results key={plan.generated_at + plan.calibrated} plan={plan} room={room} demo={demo}
            onEdit={() => setStage('form')} onNew={() => setStage('landing')} onPlan={setPlan} />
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
