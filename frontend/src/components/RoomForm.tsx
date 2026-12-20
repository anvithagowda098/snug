import { useEffect, useMemo, useRef, useState } from 'react'
import { HEATING_LABELS, ROOF_LABELS, WALL_LABELS } from '../presets'
import type { Room, WindowGroup } from '../types'
import { humanizeServerError, LIMITS, validateRoom } from '../validate'
import { Button, Card, Field, NumberInput, Segmented, Select, TextInput, Toggle, toOptions } from './ui'

const STEPS = ['Room', 'Windows & door', 'Heating & budget']

const NEW_WINDOW: WindowGroup = { count: 1, width_m: 1.2, height_m: 1.2, frame: 'aluminium', has_visible_gaps: true, needed_at_night: true }

type Props = {
  room: Room
  setRoom: (r: Room) => void
  demo: boolean
  setDemo: (d: boolean) => void
  onSubmit: () => void
  onExit: () => void
  loading: boolean
  serverErrors: string[]
}

export function RoomForm({ room, setRoom, demo, setDemo, onSubmit, onExit, loading, serverErrors }: Props) {
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const set = <K extends keyof Room>(k: K, v: Room[K]) => setRoom({ ...room, [k]: v })
  const setWin = (i: number, patch: Partial<WindowGroup>) =>
    set('window_groups', room.window_groups.map((w, j) => (j === i ? { ...w, ...patch } : w)))

  const issues = useMemo(() => validateRoom(room), [room])
  const err: Record<string, string> = tried ? Object.fromEntries(issues.map((i) => [i.field, i.message])) : {}
  const stepHasError = (s: number) => tried && issues.some((i) => i.step === s)
  const server = serverErrors.map(humanizeServerError)

  // A server error that belongs to one step opens that step.
  useEffect(() => {
    const s = server.find((e) => e.step != null)?.step
    if (s != null) setStep(s)
  }, [serverErrors]) // eslint-disable-line react-hooks/exhaustive-deps

  function go(s: number) {
    setStep(s)
    top.current?.scrollIntoView({ block: 'start' })
  }

  function next() {
    if (issues.some((i) => i.step === step)) { setTried(true); return }
    go(step + 1)
  }

  function submit() {
    setTried(true)
    if (issues.length) { go(issues[0].step); return }
    onSubmit()
  }

  const last = step === STEPS.length - 1

  return (
    <div ref={top} className="scroll-mt-4 space-y-4">
      <ol className="grid grid-cols-3 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
              className={`focus-ring flex h-full min-h-11 w-full items-center gap-2 rounded-full px-3 py-2 text-left text-xs font-medium transition sm:text-sm ${
                i === step ? 'bg-white text-ink' : 'glass-dark text-white/85 hover:bg-white/20'}`}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                stepHasError(i) ? 'bg-danger text-white' : i === step ? 'bg-ink text-white' : 'bg-white/20 text-white'}`}>
                {stepHasError(i) ? '!' : i + 1}
              </span>
              <span className="leading-tight">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <Card>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="City" error={err.city}>
                <TextInput value={room.city} onChange={(v) => set('city', v)} placeholder="e.g. Patna" autoComplete="address-level2" />
              </Field>
            </div>
            <Field label="Length" error={err.length_m}>
              <NumberInput value={room.length_m} onChange={(v) => set('length_m', v)} min={LIMITS.length_m[0]} max={LIMITS.length_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Width" error={err.width_m}>
              <NumberInput value={room.width_m} onChange={(v) => set('width_m', v)} min={LIMITS.width_m[0]} max={LIMITS.width_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Ceiling height" error={err.height_m}>
              <NumberInput value={room.height_m} onChange={(v) => set('height_m', v)} min={LIMITS.height_m[0]} max={LIMITS.height_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Wall type">
              <Select value={room.wall_type} onChange={(v) => set('wall_type', v)} options={toOptions(WALL_LABELS)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Walls facing outside" error={err.exterior_walls}>
                <Segmented ariaLabel="Walls facing outside" value={room.exterior_walls} onChange={(v) => set('exterior_walls', v)}
                  options={[0, 1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
              </Field>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Toggle checked={room.top_floor_exposed_roof} onChange={(v) => set('top_floor_exposed_roof', v)} label="Top floor (roof open to the sky)" />
              {room.top_floor_exposed_roof && (
                <Field label="Roof type"><Select value={room.roof_type} onChange={(v) => set('roof_type', v)} options={toOptions(ROOF_LABELS)} /></Field>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            {room.window_groups.map((w, i) => {
              const k = `window_groups[${i}]`
              return (
                <fieldset key={i} className="rounded-2xl border border-line bg-white/50 p-4">
                  <legend className="sr-only">{room.window_groups.length > 1 ? `Window group ${i + 1}` : 'Windows'}</legend>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-medium">{room.window_groups.length > 1 ? `Window group ${i + 1}` : 'Windows'}</span>
                    <button type="button" className="min-h-11 px-2 text-sm text-ink-2 underline" onClick={() => set('window_groups', room.window_groups.filter((_, j) => j !== i))}>
                      {room.window_groups.length > 1 ? 'Remove' : 'No windows'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="How many" error={err[`${k}.count`]}><NumberInput value={w.count} onChange={(v) => setWin(i, { count: v })} min={1} max={10} /></Field>
                    <Field label="Width" error={err[`${k}.width_m`]}><NumberInput value={w.width_m} onChange={(v) => setWin(i, { width_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                    <Field label="Height" error={err[`${k}.height_m`]}><NumberInput value={w.height_m} onChange={(v) => setWin(i, { height_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                  </div>
                  <div className="mt-3 space-y-1">
                    <Segmented ariaLabel="Frame" value={w.frame} onChange={(v) => setWin(i, { frame: v })}
                      options={[{ value: 'aluminium', label: 'Aluminium frame' }, { value: 'wood', label: 'Wooden frame' }]} />
                    <Toggle checked={w.has_visible_gaps} onChange={(v) => setWin(i, { has_visible_gaps: v })} label="Has air gaps" />
                    <Toggle checked={!w.needed_at_night} onChange={(v) => setWin(i, { needed_at_night: !v })} label="Can stay shut at night" />
                  </div>
                </fieldset>
              )
            })}
            {room.window_groups.length === 0 && <p className="text-sm text-ink-2">No windows.</p>}
            {room.window_groups.length < 4 && (
              <button type="button" onClick={() => set('window_groups', [...room.window_groups, NEW_WINDOW])}
                className="min-h-11 text-sm font-medium text-ink underline underline-offset-4">
                {room.window_groups.length ? '+ Add another window type' : '+ Add a window'}
              </button>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Gap under the door">
                  <Segmented ariaLabel="Gap under the door" value={room.door.gap_under_door} onChange={(v) => set('door', { ...room.door, gap_under_door: v })}
                    options={[{ value: 'none', label: 'None' }, { value: 'small', label: 'Small' }, { value: 'large', label: 'Finger-wide or more' }]} />
                </Field>
              </div>
              <Field label="Door material">
                <Segmented ariaLabel="Door material" value={room.door.material} onChange={(v) => set('door', { ...room.door, material: v })}
                  options={[{ value: 'wood', label: 'Wood' }, { value: 'metal', label: 'Metal' }]} />
              </Field>
              <Field label="Open vents or holes" error={err.open_vents}>
                <NumberInput value={room.open_vents} onChange={(v) => set('open_vents', v)} min={0} max={10} />
              </Field>
              <div className="sm:col-span-2">
                <Toggle checked={room.door.is_exterior} onChange={(v) => set('door', { ...room.door, is_exterior: v })} label="Door opens to outside" />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="People sleeping here" error={err.occupants}><NumberInput value={room.occupants} onChange={(v) => set('occupants', v)} min={0} max={10} /></Field>
            <Field label="Budget" error={err.budget_inr}>
              <NumberInput value={room.budget_inr} onChange={(v) => set('budget_inr', v)} min={0} max={10000} step={50} prefix="₹" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Heating">
                <Segmented ariaLabel="Heating" value={room.heating} onChange={(v) => set('heating', v)} options={toOptions(HEATING_LABELS)} />
              </Field>
            </div>
            {(room.heating === 'electric_1kw' || room.heating === 'electric_2kw') && (
              <>
                <Field label="Heater hours per night" error={err.heater_hours}>
                  <NumberInput value={room.heater_hours} onChange={(v) => set('heater_hours', v)} min={0} max={11} step={0.5} suffix="h" />
                </Field>
                <Field label="Electricity price" error={err.tariff_inr_per_kwh}>
                  <NumberInput value={room.tariff_inr_per_kwh} onChange={(v) => set('tariff_inr_per_kwh', v)} min={0} max={50} step={0.5} prefix="₹" suffix="/unit" />
                </Field>
              </>
            )}
            {room.heating === 'combustion' && (
              <p role="note" className="rounded-2xl bg-red-50 p-3 text-sm font-medium text-danger sm:col-span-2">
                Never sleep in a sealed room with a fire. We'll keep fresh air coming in.
              </p>
            )}
            <Field label="Room temp at 6 pm (optional)" error={err.indoor_temp_at_sunset_c}>
              <NumberInput value={room.indoor_temp_at_sunset_c ?? NaN} onChange={(v) => set('indoor_temp_at_sunset_c', Number.isFinite(v) ? v : null)} min={-10} max={40} step={0.5} suffix="°C" />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={demo} onChange={setDemo} label="Use an example cold night" />
            </div>
          </div>
        )}
        {tried && issues.length > 0 && (
          <p role="alert" className="mt-5 rounded-2xl bg-red-50 p-3 text-sm text-danger">
            Fix the {issues.length === 1 ? 'field' : `${issues.length} fields`} in red{issues.some((i) => i.step !== step) && <> (steps marked <b>!</b>)</>}.
          </p>
        )}
        {server.length > 0 && issues.length === 0 && (
          <div role="alert" className="mt-5 rounded-2xl bg-red-50 p-3 text-sm text-danger">
            {server.length === 1 ? <p>{server[0].message}</p> : <ul className="list-disc pl-5">{server.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
          <Button kind="ghost" onClick={() => (step === 0 ? onExit() : go(step - 1))}>Back</Button>
          <div className="flex flex-wrap items-center justify-end gap-x-2">
            {!last && !loading && <Button kind="link" onClick={submit}>Skip to plan</Button>}
            {last || loading
              ? <Button onClick={submit} busy={loading}>{loading ? 'Finding your plan…' : 'Show my plan'}</Button>
              : <Button onClick={next}>Next</Button>}
          </div>
        </div>
      </Card>
      <p className="sr-only" aria-live="polite">{loading ? 'Working out your plan. This takes a few seconds.' : ''}</p>
    </div>
  )
}
