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

export default function App() {
  const [stage, setStage] = useState<Stage>('landing')
  const [room, setRoom] = useState<Room>(DEFAULT_ROOM)
  const [demo, setDemo] = useState(params.get('demo') === '1')
  const [plan, setPlan] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [weatherDown, setWeatherDown] = useState(false)

  useEffect(() => { window.scrollTo(0, 0) }, [stage])

  function start(r: Room) {
    setRoom(r); setErrors([]); setStage('form')
  }

  async function analyse(useDemo = demo) {
    setLoading(true); setErrors([]); setWeatherDown(false)
    try {
      setPlan(await getPlan(room, useDemo))
      setDemo(useDemo)
      setStage('results')
    } catch (e) {
      setErrors(e instanceof ApiError ? e.messages : ['Something went wrong. Please try again.'])
      setWeatherDown(e instanceof ApiError && e.status === 502)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4">
      <nav className="flex items-center justify-between py-4">
        <button type="button" onClick={() => setStage('landing')} className="flex items-center gap-2 text-xl font-bold">
          <img src="/favicon.svg" alt="" className="h-8 w-8" /> Snug
        </button>
        <span className="text-xs text-ink-2">warmer tonight, for ₹200</span>
      </nav>

      {stage === 'landing' && (
        <main className="space-y-8 py-6">
          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">Make your room warmer tonight, on a ₹200 budget.</h1>
            <p className="mt-2 text-lg text-ink-2">आज रात कमरा गर्म, ₹200 में।</p>
            <p className="mt-4 max-w-xl text-base">
              Describe one room. Snug checks tonight's forecast, shows where the heat escapes, and tests every combination
              of cheap fixes to find the warmest plan for your budget.
            </p>
            <div className="mt-6"><Button onClick={() => start(DEFAULT_ROOM)}>Check my room</Button></div>
          </div>
          <div>
            <p className="mb-3 text-sm font-medium text-ink-2">Or start from a typical room</p>
            <div className="grid grid-cols-2 gap-3">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => start(p.room)}
                  className="rounded-2xl border border-line bg-white p-4 text-left transition hover:border-ember-dark">
                  <span className="block font-semibold">{p.label}</span>
                  <span className="block text-sm text-ink-2">{p.label_hi}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-ink-2">Every number is an estimate from a simple physics model, not a measurement.</p>
        </main>
      )}

      {stage === 'form' && (
        <main className="py-2">
          <h1 className="mb-4 text-2xl font-bold">Tell us about the room</h1>
          <RoomForm room={room} setRoom={setRoom} demo={demo} setDemo={setDemo} onSubmit={() => analyse()} loading={loading} errors={errors} />
          {weatherDown && (
            <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">
              <p>The live forecast isn't available right now.</p>
              <button type="button" onClick={() => analyse(true)} className="mt-2 font-semibold text-ember-dark underline">
                Use an EXAMPLE cold night instead
              </button>
            </div>
          )}
        </main>
      )}

      {stage === 'results' && plan && (
        <main className="py-2">
          <Results key={plan.generated_at + plan.calibrated} plan={plan} room={room} demo={demo}
            onEdit={() => setStage('form')} onPlan={setPlan} />
        </main>
      )}

      <Footer />
    </div>
  )
}
