import { useEffect, useState } from 'react'
import { ApiError, getPlan } from './api'
import { Footer } from './components/Extras'
import { Results } from './components/Results'
import { RoomForm } from './components/RoomForm'
import { Button } from './components/ui'
import { DEFAULT_ROOM, PRESETS } from './presets'
import type { Plan, Room } from './types'

type Stage = 'landing' | 'form' | 'results'
const params = new URLSearchParams(window.location.search)
const TITLES: Record<Stage, string> = {
  landing: 'Snug: a warmer room tonight',
  form: 'Describe your room · Snug',
  results: 'Your plan for tonight · Snug',
}

const HOW = [
  { t: 'Describe one room', d: 'Size, walls, window, the gap under the door. About a minute.' },
  { t: 'See where the heat escapes', d: "A physics model of your room, run against tonight's hourly forecast." },
  { t: 'Get the warmest plan for your budget', d: 'We test every combination of cheap fixes, from ₹0 up.' },
]

export default function App() {
  const [stage, setStage] = useState<Stage>('landing')
  const [room, setRoom] = useState<Room>(DEFAULT_ROOM)
  const [demo, setDemo] = useState(params.get('demo') === '1')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [weatherDown, setWeatherDown] = useState(false)
  const [formKey, setFormKey] = useState(0)

  useEffect(() => { window.scrollTo(0, 0); document.title = TITLES[stage] }, [stage])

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
    <div className={`mx-auto px-4 ${stage === 'landing' ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <header className="flex items-center justify-between py-4">
        <button type="button" onClick={() => setStage('landing')} aria-label="Snug home"
          className="flex min-h-11 items-center gap-2 rounded-lg text-xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-dark">
          <img src="/favicon.svg" alt="" className="h-8 w-8" /> Snug
        </button>
        {stage !== 'landing' && (
          <button type="button" onClick={() => setStage('landing')}
            className="min-h-11 rounded-lg px-2 text-sm font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ember-dark">
            New room
          </button>
        )}
      </header>

      {stage === 'landing' && (
        <main className="space-y-12 py-6 sm:py-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
            <div>
              <p className="text-sm font-semibold text-ember-dark">For cold rooms in North India, no heater needed</p>
              <h1 className="mt-2 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">Make your room warmer tonight, on a ₹200 budget.</h1>
              <p lang="hi" className="mt-3 text-lg text-ink-2">आज रात कमरा गर्म, ₹200 में।</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button onClick={() => start({ ...DEFAULT_ROOM, city: '' })}>Check my room →</Button>
                <span className="text-sm text-ink-2">About a minute. No sign-up.</span>
              </div>
            </div>
            <ol className="space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
              {HOW.map((h, i) => (
                <li key={h.t} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-sm font-bold text-ember-dark">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{h.t}</p>
                    <p className="text-sm text-ink-2">{h.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <section aria-labelledby="presets">
            <h2 id="presets" className="text-lg font-semibold">Or start from a typical room</h2>
            <p className="mb-4 text-sm text-ink-2">Everything is filled in. Change what's different about yours.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => start(p.room)}
                  className="group flex min-h-11 flex-col rounded-2xl border border-line bg-white p-4 text-left transition hover:border-ember-dark hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-dark">
                  <span className="font-semibold group-hover:text-ember-dark">{p.label}</span>
                  <span lang="hi" className="text-sm text-ink-2">{p.label_hi}</span>
                  <span className="mt-2 text-sm">{p.blurb}</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {stage === 'form' && (
        <main className="py-2">
          <h1 className="mb-4 text-2xl font-bold">Tell us about the room</h1>
          <RoomForm key={formKey} room={room} setRoom={setRoom} demo={demo} setDemo={setDemo} onSubmit={() => analyse()}
            onExit={() => setStage('landing')} loading={loading} serverErrors={weatherDown ? [] : errors} />
          {weatherDown && (
            <div role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
              <p className="font-semibold">The live forecast isn't available right now.</p>
              <p className="mt-1 text-sm">{errors[0]}</p>
              <div className="mt-3">
                <Button kind="ghost" busy={loading} onClick={() => analyse(true)}>Use an EXAMPLE cold night instead</Button>
              </div>
            </div>
          )}
        </main>
      )}

      {stage === 'results' && plan && (
        <main className="py-2">
          <h1 className="sr-only">Your plan for tonight</h1>
          <Results key={plan.generated_at + plan.calibrated} plan={plan} room={room} demo={demo}
            onEdit={() => setStage('form')} onNew={() => setStage('landing')} onPlan={setPlan} />
        </main>
      )}

      <Footer />
    </div>
  )
}
