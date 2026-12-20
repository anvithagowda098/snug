import { useEffect, useMemo, useRef, useState } from 'react'
import { HEATING_LABELS, ROOF_LABELS, WALL_LABELS } from '../presets'
import type { Room, WindowGroup } from '../types'
import { humanizeServerError, LIMITS, validateRoom } from '../validate'
import { Button, Card, Field, NumberInput, Segmented, Select, TextInput, Toggle, fmtFeet, toOptions } from './ui'

const STEPS = [
  { en: 'Room', hi: 'कमरा' },
  { en: 'Windows & door', hi: 'खिड़की और दरवाज़ा' },
  { en: 'Heating & budget', hi: 'हीटर और बजट' },
]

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
          <li key={s.en}>
            <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
              className={`flex h-full w-full flex-col rounded-xl border px-2.5 py-2 text-left text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-dark sm:text-sm ${
                i === step ? 'border-ember-dark bg-white font-semibold' : 'border-line text-ink-2 hover:border-ink-2'}`}>
              <span className="flex items-center gap-1.5">
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  stepHasError(i) ? 'bg-danger text-white' : i === step ? 'bg-ember-dark text-white' : 'bg-sand text-ink-2'}`}>
                  {stepHasError(i) ? '!' : i + 1}
                </span>
                {s.en}
              </span>
              <span lang="hi" className="mt-0.5 hidden text-[11px] font-normal text-ink-2 sm:block">{s.hi}</span>
            </button>
          </li>
        ))}
      </ol>

      <Card>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="City" hint="We fetch tonight's forecast for it." error={err.city}>
                <TextInput value={room.city} onChange={(v) => set('city', v)} placeholder="e.g. Patna" autoComplete="address-level2" />
              </Field>
            </div>
            <Field label="Length" hint={fmtFeet(room.length_m)} error={err.length_m}>
              <NumberInput value={room.length_m} onChange={(v) => set('length_m', v)} min={LIMITS.length_m[0]} max={LIMITS.length_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Width" hint={fmtFeet(room.width_m)} error={err.width_m}>
              <NumberInput value={room.width_m} onChange={(v) => set('width_m', v)} min={LIMITS.width_m[0]} max={LIMITS.width_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Ceiling height" hint={fmtFeet(room.height_m)} error={err.height_m}>
              <NumberInput value={room.height_m} onChange={(v) => set('height_m', v)} min={LIMITS.height_m[0]} max={LIMITS.height_m[1]} step={0.1} suffix="m" />
            </Field>
            <Field label="Wall type">
              <Select value={room.wall_type} onChange={(v) => set('wall_type', v)} options={toOptions(WALL_LABELS)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Walls facing outside" hint="Walls with open air on the other side, not another room." error={err.exterior_walls}>
                <Segmented ariaLabel="Walls facing outside" value={room.exterior_walls} onChange={(v) => set('exterior_walls', v)}
                  options={[0, 1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
              </Field>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Toggle checked={room.top_floor_exposed_roof} onChange={(v) => set('top_floor_exposed_roof', v)} label="Top floor: the roof above is open to the sky" />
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
                <fieldset key={i} className="rounded-xl border border-line p-3">
                  <legend className="sr-only">{room.window_groups.length > 1 ? `Window group ${i + 1}` : 'Windows'}</legend>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-medium">{room.window_groups.length > 1 ? `Window group ${i + 1}` : 'Windows'}</span>
                    <button type="button" className="min-h-11 px-2 text-sm text-ink-2 underline" onClick={() => set('window_groups', room.window_groups.filter((_, j) => j !== i))}>
                      {room.window_groups.length > 1 ? 'Remove' : 'No windows'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="How many" error={err[`${k}.count`]}><NumberInput value={w.count} onChange={(v) => setWin(i, { count: v })} min={1} max={10} /></Field>
                    <Field label="Width" error={err[`${k}.width_m`]} hint={fmtFeet(w.width_m)}><NumberInput value={w.width_m} onChange={(v) => setWin(i, { width_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                    <Field label="Height" error={err[`${k}.height_m`]} hint={fmtFeet(w.height_m)}><NumberInput value={w.height_m} onChange={(v) => setWin(i, { height_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                  </div>
                  <div className="mt-3 space-y-1">
                    <Segmented ariaLabel="Frame" value={w.frame} onChange={(v) => setWin(i, { frame: v })}
                      options={[{ value: 'aluminium', label: 'Aluminium frame' }, { value: 'wood', label: 'Wooden frame' }]} />
                    <Toggle checked={w.has_visible_gaps} onChange={(v) => setWin(i, { has_visible_gaps: v })} label="I can see light or feel air through gaps" />
                    <Toggle checked={!w.needed_at_night} onChange={(v) => setWin(i, { needed_at_night: !v })} label="I don't need to open it at night" />
                  </div>
                </fieldset>
              )
            })}
            {room.window_groups.length === 0 && <p className="rounded-xl bg-sand p-3 text-sm">No windows in this room.</p>}
            {room.window_groups.length < 4 && (
              <button type="button" onClick={() => set('window_groups', [...room.window_groups, NEW_WINDOW])}
                className="min-h-11 text-sm font-medium text-ember-dark underline">
                {room.window_groups.length ? '+ Add a different kind of window' : '+ Add a window'}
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
              <Field label="Unused vents, exhaust holes, broken panes" error={err.open_vents}>
                <NumberInput value={room.open_vents} onChange={(v) => set('open_vents', v)} min={0} max={10} />
              </Field>
              <div className="sm:col-span-2">
                <Toggle checked={room.door.is_exterior} onChange={(v) => set('door', { ...room.door, is_exterior: v })} label="The door opens straight to outside" />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="People sleeping in the room" error={err.occupants}><NumberInput value={room.occupants} onChange={(v) => set('occupants', v)} min={0} max={10} /></Field>
            <Field label="Budget for fixes" hint="You can change it on the results too." error={err.budget_inr}>
              <NumberInput value={room.budget_inr} onChange={(v) => set('budget_inr', v)} min={0} max={10000} step={50} prefix="₹" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Heating">
                <Segmented ariaLabel="Heating" value={room.heating} onChange={(v) => set('heating', v)} options={toOptions(HEATING_LABELS)} />
              </Field>
            </div>
            {(room.heating === 'electric_1kw' || room.heating === 'electric_2kw') && (
              <>
                <Field label="Hours you run it each night" hint="Counted from 8 pm." error={err.heater_hours}>
                  <NumberInput value={room.heater_hours} onChange={(v) => set('heater_hours', v)} min={0} max={11} step={0.5} suffix="h" />
                </Field>
                <Field label="Electricity price" hint="Per unit (kWh). Most homes pay ₹5–9." error={err.tariff_inr_per_kwh}>
                  <NumberInput value={room.tariff_inr_per_kwh} onChange={(v) => set('tariff_inr_per_kwh', v)} min={0} max={50} step={0.5} prefix="₹" suffix="per unit" />
                </Field>
              </>
            )}
            {room.heating === 'combustion' && (
              <p role="note" className="rounded-xl bg-red-50 p-3 text-sm text-danger sm:col-span-2">
                Never sleep in a closed room with an angithi, coal or gas heater. We will only suggest fixes that keep fresh air coming in.
              </p>
            )}
            <Field label="Room temperature at about 6 pm (optional)" hint="Only if you have a thermometer. It makes the estimate much better." error={err.indoor_temp_at_sunset_c}>
              <NumberInput value={room.indoor_temp_at_sunset_c ?? NaN} onChange={(v) => set('indoor_temp_at_sunset_c', Number.isFinite(v) ? v : null)} min={-10} max={40} step={0.5} suffix="°C" />
            </Field>
            <div className="rounded-xl bg-sand p-3 sm:col-span-2">
              <Toggle checked={demo} onChange={setDemo} label="Use an EXAMPLE cold night instead of the live forecast" />
            </div>
          </div>
        )}
      </Card>

      {tried && issues.length > 0 && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger">
          Please fix the {issues.length === 1 ? 'highlighted field' : `${issues.length} highlighted fields`}
          {issues.some((i) => i.step !== step) && <> (see the steps marked <b>!</b>)</>}.
        </p>
      )}
      {server.length > 0 && issues.length === 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger">
          {server.length === 1 ? <p>{server[0].message}</p> : <ul className="list-disc pl-5">{server.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button kind="ghost" onClick={() => (step === 0 ? onExit() : go(step - 1))}>Back</Button>
        <div className="flex flex-wrap items-center justify-end gap-x-2">
          {!last && !loading && <Button kind="link" onClick={submit}>Skip to plan</Button>}
          {last || loading
            ? <Button onClick={submit} busy={loading}>{loading ? 'Finding your plan…' : 'Show my plan'}</Button>
            : <Button onClick={next}>Next</Button>}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{loading ? 'Working out your plan. This takes a few seconds.' : ''}</p>
    </div>
  )
}
