import { useState } from 'react'
import { HEATING_LABELS, ROOF_LABELS, WALL_LABELS } from '../presets'
import type { Room, WindowGroup } from '../types'
import { Button, Card, Field, NumberInput, Segmented, Select, Toggle } from './ui'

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
  loading: boolean
  errors: string[]
}

export function RoomForm({ room, setRoom, demo, setDemo, onSubmit, loading, errors }: Props) {
  const [step, setStep] = useState(0)
  const set = <K extends keyof Room>(k: K, v: Room[K]) => setRoom({ ...room, [k]: v })
  const setWin = (i: number, patch: Partial<WindowGroup>) =>
    set('window_groups', room.window_groups.map((w, j) => (j === i ? { ...w, ...patch } : w)))

  return (
    <div className="space-y-4">
      <ol className="flex gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s.en} className="flex-1">
            <button type="button" onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}
              className={`w-full rounded-xl border px-2 py-2 text-left text-xs sm:text-sm ${i === step ? 'border-ember-dark bg-white font-semibold' : 'border-line text-ink-2'}`}>
              <span className="block">{i + 1}. {s.en}</span>
              <span className="block text-[11px] text-ink-2">{s.hi}</span>
            </button>
          </li>
        ))}
      </ol>

      <Card>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="City" hint="for tonight's forecast">
                <input value={room.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Patna"
                  className="w-full rounded-xl border border-line px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-ember-dark/40" />
              </Field>
            </div>
            <Field label="Length"><NumberInput value={room.length_m} onChange={(v) => set('length_m', v)} min={1.5} max={15} step={0.1} suffix="m" /></Field>
            <Field label="Width"><NumberInput value={room.width_m} onChange={(v) => set('width_m', v)} min={1.5} max={15} step={0.1} suffix="m" /></Field>
            <Field label="Ceiling height"><NumberInput value={room.height_m} onChange={(v) => set('height_m', v)} min={2} max={6} step={0.1} suffix="m" /></Field>
            <Field label="Wall type"><Select value={room.wall_type} onChange={(v) => set('wall_type', v)} options={WALL_LABELS} /></Field>
            <div className="sm:col-span-2">
              <Field label="Walls facing outside">
                <Segmented ariaLabel="Walls facing outside" value={room.exterior_walls} onChange={(v) => set('exterior_walls', v)}
                  options={[0, 1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
              </Field>
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Toggle checked={room.top_floor_exposed_roof} onChange={(v) => set('top_floor_exposed_roof', v)} label="Top floor: the roof above is open to the sky" />
              {room.top_floor_exposed_roof && (
                <Field label="Roof type"><Select value={room.roof_type} onChange={(v) => set('roof_type', v)} options={ROOF_LABELS} /></Field>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            {room.window_groups.map((w, i) => (
              <div key={i} className="rounded-xl border border-line p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium">{room.window_groups.length > 1 ? `Window group ${i + 1}` : 'Windows'}</span>
                  <button type="button" className="text-sm text-ink-2 underline" onClick={() => set('window_groups', room.window_groups.filter((_, j) => j !== i))}>Remove</button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="How many"><NumberInput value={w.count} onChange={(v) => setWin(i, { count: v })} min={1} max={10} /></Field>
                  <Field label="Width"><NumberInput value={w.width_m} onChange={(v) => setWin(i, { width_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                  <Field label="Height"><NumberInput value={w.height_m} onChange={(v) => setWin(i, { height_m: v })} min={0.2} max={4} step={0.1} suffix="m" /></Field>
                </div>
                <div className="mt-3 space-y-1">
                  <Segmented ariaLabel="Frame" value={w.frame} onChange={(v) => setWin(i, { frame: v })}
                    options={[{ value: 'aluminium', label: 'Aluminium frame' }, { value: 'wood', label: 'Wooden frame' }]} />
                  <Toggle checked={w.has_visible_gaps} onChange={(v) => setWin(i, { has_visible_gaps: v })} label="I can see light or feel air through gaps" />
                  <Toggle checked={!w.needed_at_night} onChange={(v) => setWin(i, { needed_at_night: !v })} label="I don't need to open it at night" />
                </div>
              </div>
            ))}
            {room.window_groups.length < 4 && (
              <button type="button" onClick={() => set('window_groups', [...room.window_groups, NEW_WINDOW])}
                className="text-sm font-medium text-ember-dark underline">+ Add a different kind of window</button>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Gap under the door">
                <Segmented ariaLabel="Gap under the door" value={room.door.gap_under_door} onChange={(v) => set('door', { ...room.door, gap_under_door: v })}
                  options={[{ value: 'none', label: 'None' }, { value: 'small', label: 'Small' }, { value: 'large', label: 'Finger-wide or more' }]} />
              </Field>
              <Field label="Door material">
                <Segmented ariaLabel="Door material" value={room.door.material} onChange={(v) => set('door', { ...room.door, material: v })}
                  options={[{ value: 'wood', label: 'Wood' }, { value: 'metal', label: 'Metal' }]} />
              </Field>
              <Toggle checked={room.door.is_exterior} onChange={(v) => set('door', { ...room.door, is_exterior: v })} label="The door opens straight to outside" />
              <Field label="Unused vents, exhaust holes, broken panes">
                <NumberInput value={room.open_vents} onChange={(v) => set('open_vents', v)} min={0} max={10} />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="People sleeping in the room"><NumberInput value={room.occupants} onChange={(v) => set('occupants', v)} min={0} max={10} /></Field>
            <Field label="Budget for fixes"><NumberInput value={room.budget_inr} onChange={(v) => set('budget_inr', v)} min={0} max={10000} step={50} suffix="₹" /></Field>
            <div className="sm:col-span-2">
              <Field label="Heating">
                <Segmented ariaLabel="Heating" value={room.heating} onChange={(v) => set('heating', v)}
                  options={(Object.keys(HEATING_LABELS) as Room['heating'][]).map((k) => ({ value: k, label: HEATING_LABELS[k] }))} />
              </Field>
            </div>
            {(room.heating === 'electric_1kw' || room.heating === 'electric_2kw') && (
              <>
                <Field label="Hours you run it each night" hint="from 8 pm"><NumberInput value={room.heater_hours} onChange={(v) => set('heater_hours', v)} min={0} max={11} step={0.5} suffix="h" /></Field>
                <Field label="Electricity price"><NumberInput value={room.tariff_inr_per_kwh} onChange={(v) => set('tariff_inr_per_kwh', v)} min={0} max={50} step={0.5} suffix="₹/kWh" /></Field>
              </>
            )}
            {room.heating === 'combustion' && (
              <p className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-sm text-danger">
                Never sleep in a closed room with an angithi, coal or gas heater. We will only suggest fixes that keep fresh air coming in.
              </p>
            )}
            <Field label="Room temperature at about 6 pm" hint="optional, if you have a thermometer">
              <NumberInput value={room.indoor_temp_at_sunset_c ?? NaN} onChange={(v) => set('indoor_temp_at_sunset_c', Number.isFinite(v) ? v : null)} min={-10} max={40} step={0.5} suffix="°C" />
            </Field>
            <div className="sm:col-span-2 rounded-xl bg-sand p-3">
              <Toggle checked={demo} onChange={setDemo} label="Use an EXAMPLE cold night instead of the live forecast" />
            </div>
          </div>
        )}
      </Card>

      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger">
          <ul className="list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button kind="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>Back</Button>
        <div className="flex gap-3">
          {step < 2 && <Button kind="ghost" onClick={() => setStep(step + 1)}>Next</Button>}
          <Button onClick={onSubmit} disabled={loading}>{loading ? 'Testing every combination…' : 'Show my plan'}</Button>
        </div>
      </div>
    </div>
  )
}
