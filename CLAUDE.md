# Snug: Project Context for Claude Code

> "Make your room warmer tonight, on a ₹200 budget."
> Hackathon build for **WeMakeDevs × AWS Builder Center: Winter Hacks** (Bharat Builds Tour). Theme: *"Build for winter, run it on AWS."*

Name: **Snug**. Snug means warm and cosy. A snug fit also means no gaps, and closing gaps is the core fix this app recommends.

---

## 0. Hard constraints (read first)

- **Deadline:** the form closes **Sunday 20 Dec 2026, midnight IST**. Our own target is **submitted by 23:00**, with a **feature freeze at 21:00**.
- **Time left:** the event started Thu 17 Dec, 08:00 IST. We start Sat 19 Dec at 21:00, which leaves about 26 hours including sleep. Cut scope before you cut quality.
- **Eligibility:** you must be a university student in India, aged 18 or over, with a WeMakeDevs account and an AWS Builder Center profile whose student status is verified (SheerID). **Verify tonight.** The Amazon fast-track checks this before the event closes.
- **What gets submitted (exactly three things):**
  1. A **public** GitHub repo.
  2. A demo video of **up to 3 min** on YouTube, set to public or unlisted. Check that the link opens in a signed-out browser.
  3. A short writeup covering the problem, the build, where AWS fits, and **the AI coding tools used** (Claude Code).
- **Judges see only what is submitted.** There is no live demo and no call. *"If the video does not show it, it does not count"*, and a feature that exists only in the writeup does not count either.
- **AWS is mandatory, and the video must show it.** Naming AWS in the writeup alone is not enough.
- **Judging:** five criteria, with **no published weights**, so treat them as equal: (1) idea & impact, (2) built on AWS, (3) design & usability, (4) execution (*"one feature that runs beats five that almost do"*), (5) demo video.
- **Disqualification:** an old project, copied work, or **a repo history that doesn't match the event dates**. Run `git init` now and make small, frequent commits. Don't import anything pre-written.
- **Credits:** anything third-party needs a credit and a licence that permits use. **Open-Meteo data is CC BY 4.0**, so show the attribution in the UI footer and the README.
- **Honesty rule:** every number the app shows is a **model estimate**, and the UI says so. Never claim measured savings. Any demo data that isn't live gets a visible `SIMULATED` / `EXAMPLE` badge. **Never tune constants to make the demo look better.**
- **Prizes:** paid in AWS credits: $3,000 for 1st, $1,000 each for 2nd–8th. The top 10 students also get an Amazon fast-track interview, judged on separate criteria.

---

## 1. Product in one paragraph

Snug helps someone in a cold North Indian room (a student in a hostel or PG, a low-income family, a top-floor flat) keep warmer **tonight** with cheap fixes instead of an expensive heater. The user describes one room. Snug fetches tonight's forecast and runs a small building-physics model of the room. It shows **where the heat escapes** and builds the **best plan for any budget** from ₹0 to ₹1000, with each fix's cost, estimated effect and how-to. At 4 pm on cold days it sends a reminder: *"Cold night (4°C). Seal the window gap and close the curtain before bed."*

**User:** a student in a hostel or PG where heaters are banned or unaffordable. Secondary: someone setting this up for their elderly parents' room.
**Moment:** a 3–5°C night, a draughty single-pane window, a gap under the door.

### Headline outputs, in this order
1. **Heat loss cut by the plan, in %**, for example "cuts your room's heat loss by 40%". This is the most robust number the model produces.
2. **Room temperature at 5 am:** "est. X°C → Y°C (likely A to B)".
3. **Heater comparison:**
   - Electric heater in use: "cut heater time by ≈ N h for the same warmth (≈ ₹M per night). The plan pays for itself in ≈ K cold nights."
   - No heater: "same warmth as running a 1 kW heater for ≈ N h". This is a comparison, not a saving.

**Why this order:** a sanity check on 19 Dec, with the §3 constants, showed that thermal mass dominates a single night:
- PG room (two exterior brick walls), cheap leak fixes: heat loss −11%, about **+0.5°C** at 5 am.
- Top-floor room, best ₹1000 plan (window + ceiling thermocol): heat loss −40%, about **+1.5°C**. The heater power needed to hold 18°C drops from about 1.2 kW to about 0.7 kW.

A headline of "+2°C" would overpromise. The demo script (§10) takes its numbers from model output.

### In scope (MVP)
1. Room assessment form, with presets.
2. Night-time room temperature model (§3).
3. "Where your heat escapes" breakdown.
4. Budget optimiser: exact search over fix combinations, a cost-vs-warmth frontier, and a **client-side** budget slider.
5. Tonight's forecast (Open-Meteo).
6. Scheduled cold-night alert (EventBridge Scheduler → Lambda → SNS email).

### Stretch, in this order, only once the MVP is deployed and tested
1. Calibration from two real thermometer readings (§3.6). It doubles as the writeup's validation section.
2. "Explain my plan" with Bedrock, in English or Hindi. It may only explain the computed JSON (§5.4).

### Out of scope
- Photo-based window measurement. Cut: there's no time.
- An open-ended chat assistant: too generic, and a safety liability.
- Payments, shopping links, accounts with passwords. Use an anonymous room ID plus an optional email for alerts.
- Advice on heater safety beyond the fixed rule in §3.7.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Frontend | React + Vite + TypeScript + Tailwind + Recharts, on **AWS Amplify Hosting** connected to the GitHub repo. This is the one documented console step, about 3 min. |
| API | **Amazon API Gateway (HTTP API)** |
| Compute | **AWS Lambda**, Python 3.12. **No third-party dependencies:** `urllib` for HTTP, `boto3` from the runtime. The engine is a pure Python package with no AWS imports, and handlers are thin wrappers. |
| Storage | **Amazon DynamoDB**, single table |
| Scheduling | **Amazon EventBridge Scheduler**: `cron(0 16 * * ? *)` with `ScheduleExpressionTimezone: Asia/Kolkata`, which also reads clearly in the console on camera |
| Notifications | **Amazon SNS**, one topic with email subscriptions. Each subscription carries a **filter policy on the `room_id` message attribute**, so each person gets only their own room's alert. No SMS: Indian SMS needs DLT registration. |
| Optional AI | **Amazon Bedrock** (a small Anthropic model, model ID set by env var), used only for "Explain my plan" |
| Weather | **Open-Meteo**: free, no key, CC BY 4.0 (attribution required) |
| IaC | **AWS SAM** (`template.yaml`) |
| Deploy | **Recommended:** GitHub Actions runs `sam build && sam deploy` using an OIDC role. There are no long-lived keys, and Claude can ship by pushing. One-time setup: the user launches `infra/github-oidc.yaml` in CloudFormation. **Fallback:** `sam deploy --guided` from the user's laptop. |
| Region | `ap-south-1` (Mumbai). If the Bedrock model isn't available there, use a cross-region inference profile for that one call. |

Open-Meteo endpoints:
- Geocoding: `https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1`
- Forecast: `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m&daily=temperature_2m_min,temperature_2m_max&timezone=Asia/Kolkata&forecast_days=2&past_days=1`. `past_days=1` supplies last night's outdoor temperatures for calibration.

---

## 3. The hard core: room thermal model + optimiser

Everything in this section lives in `engine/` as pure, unit-tested Python. **No LLM is involved in any number.**

### 3.1 Inputs (`RoomInput`)
```
city: str
length_m, width_m, height_m: float           # default 3.5, 3.0, 3.0
exterior_walls: int                          # walls facing outside (0–4)
wall_type: "brick_230" | "brick_115" | "concrete_150" | "aac_200"
top_floor_exposed_roof: bool
roof_type: "rcc_150" | "rcc_with_false_ceiling" | "tin_sheet"
window_groups: [ { count, width_m, height_m, frame: "aluminium"|"wood",
                   has_visible_gaps: bool, needed_at_night: bool } ]
door: { material: "wood"|"metal", gap_under_door: "none"|"small"|"large" }
open_vents: int                              # unused exhaust holes, vents, broken panes
occupants: int                               # default 2
heating: "none" | "electric_1kw" | "electric_2kw" | "combustion"   # combustion = angithi/coal/kerosene/gas
heater_hours: float                          # if electric
indoor_temp_at_sunset_c: float | null        # optional; else estimated (§3.5)
budget_inr: int
tariff_inr_per_kwh: float                    # default 7.0
```
Presets: **Hostel room**, **PG room**, **Top-floor bedroom**, **Elderly parents' ground-floor room**.

### 3.2 Conductance (heat loss per degree, W/K)
```
UA_total = Σ (U_i × A_i)   over exterior walls (net of window/door area), windows, door (if exterior), roof (if exposed)
H_inf    = 0.33 × ACH × V           # 0.33 Wh/(m³·K) ≈ ρ·cp of air; V = room volume
H        = UA_total + H_inf
```
Air leakage is built from **named leak components**, so the breakdown can name them and fixes can remove them:
```
ACH = ACH_base(0.5)
    + Σ_windows_with_gaps 0.4 per window
    + door_gap: none 0, small 0.3, large 0.6
    + 0.3 per open vent
```
Floor and interior walls are ignored in v1. Write that in the writeup's "assumptions" section.

### 3.3 Default material values
These go in `data/materials.json`. **They are engineering approximations.** Every entry gets a `source` field set to `"TODO: verify (ECBC / ISO 6946 / CIBSE Guide A)"`. Don't invent citations: the human fills in sources.

| Element | U (W/m²K), approx. |
|---|---|
| 230 mm brick, plastered | 2.0 |
| 115 mm brick, plastered | 3.1 |
| 150 mm concrete wall | 3.5 |
| 200 mm AAC block | 0.8 |
| 150 mm RCC roof, exposed | 3.2 |
| RCC roof + false ceiling | 2.0 |
| Tin sheet roof | 6.0 |
| Single glazing, aluminium frame | 5.8 |
| Single glazing, wood frame | 4.8 |
| Wooden door | 2.6 |
| Metal door | 5.8 |

### 3.4 Fix catalogue (`data/fixes.json`)
Each fix changes model parameters. Layers combine **in series**: `1/U_new = 1/U_old + Σ R_added`. Leak fixes remove a share of their named component. Effect sizes are assumptions with `source: "TODO"`.

| id | applies when | effect | cost (₹, editable) | exclusivity group |
|---|---|---|---|---|
| `seal_window_gaps` | window group has gaps | removes 80% of that group's gap ACH | 80–150 per window | — |
| `door_towel` | door gap ≠ none | DIY rolled towel: removes 60% of door-gap ACH | 0 | `door` |
| `door_draft_stopper` | door gap ≠ none | bought stopper: removes 80% of door-gap ACH | 150 | `door` |
| `cover_vents` | open_vents > 0 | removes 80% of vent ACH | 50 | — |
| `bubble_wrap_glass` | any window | glazing R + 0.12 | 120 per m² of glass | `glazing:{group}` |
| `insulation_film` | any window | glazing R + 0.18 | 300 per window | `glazing:{group}` |
| `thick_curtain` | any window | window R + 0.10 (closed at night); also removes 30% of remaining gap ACH | 500 per window | `cover:{group}` |
| `thermocol_panel` | window not needed at night | window R + 0.60 (25 mm EPS) | 100 per window | `cover:{group}` |
| `thermocol_ceiling` | exposed roof | roof R + 0.50 | 60 per m² | — |

The towel and the bought stopper have different effects on purpose: if they had the same effect at different costs, the dearer one would never be chosen.

Also show **free, unmodelled tips** separately, clearly marked "not included in estimate": move the bed away from the window or exterior wall, open curtains to the sun by day and close them at sunset, layer bedding, use a hot-water bottle.

Rules:
- Apply a fix to **a whole window group**, not to single windows. This keeps the search small.
- Floor for ACH: never below 0.3.

### 3.5 Overnight model (lumped 1R1C)
```
C · dT_in/dt = H · (T_out(t) − T_in) + Q_gain(t)
C   ≈ ρc_eff × d_eff × A_inner      # ρc_eff ≈ 1.5e6 J/(m³K) (masonry), d_eff ≈ 0.05 m, A_inner = all interior surface area
Q_gain = occupants × 70 W (sleeping) + heater_W during heater_hours
```
- Integrate with forward Euler, dt = 10 min, from **18:00 to 07:00**, using hourly `T_out` from Open-Meteo, linearly interpolated.
- `T_in(18:00)` = user input if given, else `(T_max + T_min)/2 + 2` from today's forecast. Mark it **"assumed"** prominently. It drives the 5 am number more than any fix does, and calibration replaces it.
- **Outputs:** the night curve, the overnight minimum, the temperature at 05:00, and the % reduction in H.
- **Uncertainty band:** three scenarios:
  - `low`: U×1.2, ACH×1.4, **C×0.7**
  - `mid`: the defaults
  - `high`: U×0.8, ACH×0.7, **C×1.3**

  Show results as a range: "**+1.2°C (likely +0.8 to +1.7)**". Thermal mass is the least certain input, which is why C is in the band.
- Known model behaviour: the time constant C/H is about 20 h for a typical room, so one night's gains are modest. That is expected; don't "fix" it.

### 3.6 Calibration (stretch 1): two readings
A single reading can't be used with the steady-state formula, because the room isn't at equilibrium (the time constant is about 20 h). Use **two readings** instead: one at bedtime (`t1`, `T1`) and one in the morning (`t2`, `T2`), with no heater running in between.
- Take outdoor temperatures for that night from Open-Meteo (`past_days=1`).
- Start the simulation at `t1` with `T_in = T1`. Bisect ACH in [0.3, 5] until the simulated `T_in(t2)` equals `T2`.
- Re-run everything with the fitted ACH and show a "Calibrated to your readings ✓" badge.
- Test: recovers a known ACH from synthetic data within 5%.

### 3.7 Safety rule (non-negotiable)
If `heating == "combustion"` (angithi, coal, kerosene, gas heater):
- Force `ACH ≥ 1.5` after any fixes, and **exclude** `cover_vents` and every door fix. Allow only the curtain and glazing fixes.
- Show a red banner at the top of results: **"Never sleep in a closed room with an angithi, coal or gas heater. It can cause carbon monoxide poisoning. Keep a window slightly open."**
- Unit-test this rule.

### 3.8 Heat-escape breakdown
At the mid scenario, compute each element's share of total heat loss at tonight's minimum:
- each wall group, each window group (conduction), the roof and the door
- each **named leak**: window gaps, door gap, vents

Show a horizontal bar chart titled **"Where your heat escapes"**. Mark the elements no catalogue fix can reach (for example walls) as "no cheap fix, see tips", so the chart doesn't imply otherwise.

### 3.9 Budget optimiser (exact)
- Build the candidate fix set for the room, then **enumerate every valid subset**, respecting exclusivity groups and the safety rule. Typical rooms have about 200–4,000 subsets.
- For each subset: cost = Σ cost, and gain = (overnight minimum with fixes) − (baseline overnight minimum), from the **mid scenario only**. Compute `low` and `high` afterwards, for frontier points only.
- **Answer for budget B:** the subset with maximum gain where cost ≤ B. Ties go to lower cost, then fewer items.
- **Pareto frontier:** all non-dominated (cost, gain) points. Return **every frontier point with its full plan** (fixes, gain range, mid curve, % heat-loss cut), so the slider snaps client-side with no network call while dragging.
- **Heater equivalence:** binary-search how many baseline heater-hours (1 kW, starting at 18:00) reproduce the plan's overnight minimum. Phrase the result as §1 describes.
- **Never assume gains add up.** Always re-simulate the combination, because fixes interact through H.

---

## 4. API (API Gateway → Lambda)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/forecast?city=` | — | location, tonight's hourly temps, min/max |
| POST | `/plan` | `RoomInput` | baseline night curves (3 scenarios), breakdown, frontier (each point with its full plan), index of the best plan for `budget_inr`, heater equivalence, warnings, free tips |
| POST | `/calibrate` | `RoomInput` + two readings | fitted ACH + a full `/plan` result |
| POST | `/rooms` | `RoomInput` + optional email | `room_id`; saves to DynamoDB; subscribes the email to SNS with a `room_id` filter policy |
| POST | `/admin/run-alerts` | — (`x-api-key` header) | runs the cold-night job now, for the demo |
| POST | `/explain` *(stretch)* | `/plan` result JSON + `lang` | plain-language explanation |

`/plan` replaces the earlier separate `/analyze` and `/optimize`: one round trip, and the slider is instant.

Every response includes `"estimate": true`, an `assumptions` list, and `generated_at`.

Per-fix output (drives the plan cards):
`{ id, title, what_to_do (how-to steps), why (which leak or element it targets), cost_inr, est_gain_c: {mid, low, high}, confidence: "low"|"medium"|"high" }`

---

## 5. AWS details

### 5.1 DynamoDB, single table `Snug`
- `PK = ROOM#<id>`, `SK = PROFILE`: the RoomInput, the city's lat/lon, email (optional), created_at
- `PK = ROOM#<id>`, `SK = PLAN#<ts>`: the last plan result
- `PK = ALERT#<yyyy-mm-dd>`, `SK = ROOM#<id>`: alert log, so the same room isn't alerted twice in a day

The alert job scans for `SK = PROFILE`, which is fine at hackathon scale. Say so in the limitations section.

### 5.2 Cold-night alert
- EventBridge Scheduler → `coldNightCheck` Lambda, daily at 16:00 Asia/Kolkata.
- For each saved room: fetch tonight's minimum and re-run the model with the saved plan. Alert if tonight's outdoor minimum is ≤ 7°C or the predicted room minimum is ≤ 12°C.
- Publish to SNS with the message attribute `room_id`. The message names the room's own weak spot (*"Your biggest leak is the door gap."*) and its top 2 fixes.
- Write an alert log entry.
- The UI tells the user that AWS sends a confirmation email first, and that they must click it.
- `POST /admin/run-alerts`, protected by an API key passed as a NoEcho SAM parameter, triggers the job on camera.

### 5.3 Infrastructure as code
- `template.yaml` (SAM) defines: HttpApi, all Lambdas (with the `engine` package shared), the DynamoDB table, the SNS topic, the Scheduler schedule with its IAM role, and least-privilege IAM. Its output is the API URL.
- `infra/github-oidc.yaml` creates the GitHub OIDC provider and deploy role. The user launches it once.
- `.github/workflows/deploy.yml` deploys on every push to `main`.
- Amplify Hosting is connected to the repo in the console, with the frontend reading `VITE_API_URL`.

### 5.4 Bedrock "Explain my plan" (stretch 2)
- Input: only the `/plan` JSON.
- System prompt: explain this plan in simple English (or Hindi if `lang=hi`); use **only the numbers present**; introduce no new numbers or advice; keep it under 120 words; always restate that the figures are estimates.
- No free-form chat. If the model call fails, the UI hides the button and nothing else breaks.
- A new account may need a one-time Anthropic use-case form in Bedrock. Submit it on Saturday night if we want this feature.

---

## 6. Frontend screens

1. **Landing:** one sentence plus a "Check my room" button, and a preset picker (Hostel / PG / Top-floor / Parents' room).
2. **Room form:** a 3-step stepper (Room → Windows & door → Heating & budget), with sensible defaults filled in so a user can finish in under 60 seconds.
3. **Results (the hero screen):**
   - Header: "Tonight in {city}: low {T_min}°C". Then the §1 headline: % heat loss cut, the 5 am temperature with its range, and the heater comparison.
   - **Night curve chart:** baseline vs. with plan, plus the uncertainty band.
   - **"Where your heat escapes"** bar chart.
   - **Budget slider** ₹0–₹1000, snapping client-side to frontier points, with **plan cards** below (what, why, cost, estimated gain, confidence, how-to).
   - **Frontier chart** (cost vs. warmth).
   - Safety banner if heating is combustion.
   - "Remind me on cold nights" email box, with the confirmation-email note.
4. Always-visible footer: "Estimates from a simplified physics model, not measurements. Assumptions →" · "Weather data: Open-Meteo.com (CC BY 4.0)".

Design: warm palette, large numbers, mobile-first, and Hindi labels where cheap (headings only).

---

## 7. Repo structure
```
/backend           # the one Lambda code package (SAM CodeUri)
  /engine          # pure Python: model.py, fixes.py, optimiser.py, breakdown.py, calibrate.py, safety.py, types.py, plan.py
  /data            # model.json, materials.json, fixes.json, presets.json, assumptions.json, demo_night.json ("source" on every value)
  /app             # AWS-facing helpers: http.py, weather.py (Open-Meteo), store.py (DynamoDB), alerts.py
  /functions       # Lambda handlers: forecast, plan, calibrate, rooms, cold_night_check, admin, explain
  /tests           # pytest (run from /backend: python -m pytest -q)
/frontend          # React + Vite app
/infra             # github-oidc.yaml (one-time bootstrap)
/scripts           # sanity.py (preset numbers), demo seeding, manual alert trigger
/.github/workflows # deploy.yml
template.yaml
README.md          # problem, demo GIF, architecture diagram, how to run, assumptions, limitations, credits
WRITEUP.md         # hackathon writeup draft
```

---

## 8. Tests (must pass before the UI work)
- Hand-calculated room: UA, H_inf and steady-state ΔT match within 1%.
- **Monotonicity:** adding any fix never lowers the overnight minimum.
- The optimiser never exceeds the budget and respects exclusivity groups.
- The optimiser's result equals the brute-force best on small fixtures.
- A dominated option is never chosen.
- **Safety:** with combustion heating, ACH stays ≥ 1.5 and no vent or door fix ever appears.
- Two-reading calibration recovers a known ACH from synthetic data within 5%.
- Night curve: T_in stays between T_out and the steady-state equilibrium, and the curve is smooth (no NaN, no explosion at dt = 10 min).
- Handlers return helpful 400s on bad input. The alert publish carries the `room_id` attribute (checked with a stub SNS client).

---

## 9. Build order (IST)

**Sat 19 Dec**
| Time | Claude | You |
|---|---|---|
| 21:00–21:30 | Scaffold, data JSON, `scripts/sanity.py` | Verify student status on Builder Center. Create the public GitHub repo. Confirm your AWS account and credits. Choose the deploy route. |
| 21:30–01:30 | Engine + tests, committing after each test group. Lock the demo numbers from the sanity output. | Launch `infra/github-oidc.yaml` once. If you want Bedrock, submit its use-case form. |
| tonight | — | **Validation:** if you can get a ₹150–300 digital thermometer tonight (Blinkit / Zepto), log the room temperature at bedtime and around 06:00, and note the window and door state. This is the only night left for real data. |
| 01:30–03:00 | Lambdas + SAM + workflow. Deploy a skeleton first, then the real API, and curl every endpoint. | Sleep. With the OIDC route, Claude can deploy without you. |

**Sun 20 Dec**
| Time | Claude | You |
|---|---|---|
| 09:00–14:00 | Frontend: results screen first, then form and presets | Connect Amplify to the repo (about 3 min) |
| 14:00–16:00 | Scheduler, SNS filter policy, admin trigger | Confirm the SNS email on your phone |
| 16:00–17:30 | Two-reading calibration with your thermometer data. Bedrock only if everything above is green. | Send the readings |
| 17:30–21:00 | Shot list, voiceover script, demo seed data. Draft README, WRITEUP and the architecture diagram. | Record and edit the video. Edit the writeup. |
| **21:00** | **Feature freeze** | |
| 21:00–23:00 | Fix anything the video exposes | Upload the video as unlisted, check it signed-out, **submit by 23:00** |

---

## 10. Demo video plan (2:50)
**Numbers come from model output, not from this script.** Bracketed values are placeholders. If the live forecast isn't cold enough on recording day, use a fixed cold-night profile with a visible `EXAMPLE` badge. Pick the hero preset after the sanity run; the top-floor room is likely, since a roof plus a window gives the clearest honest win.

| Time | Shot |
|---|---|
| 0:00–0:15 | Text cards: "[4]°C tonight in [Patna]." / "A top-floor PG room. Single-pane window. Gap under the door. No heater allowed." |
| 0:15–0:35 | Pick the preset, adjust two fields, tap Analyse. |
| 0:35–1:00 | **"Where your heat escapes":** the roof and window dominate. Night curve: the room reaches about [X]°C at 5 am. |
| 1:00–1:35 | **Budget slider:** ₹1000 → "cuts heat loss [40]%"; drag to ₹200 → a different plan; ₹0 → DIY towel plus closing the curtain. Show the range and the heater comparison. |
| 1:35–1:55 | Frontier chart: "We test every combination. Fixes interact, so we never just add them up." |
| 1:55–2:15 | Switch heating to "angithi": red safety banner, and the plan drops the sealing fixes. |
| 2:15–2:35 | **AWS proof:** the Scheduler in the console (16:00 Asia/Kolkata) → admin trigger → the email arrives on the phone, naming this room's weak spot. Show the DynamoDB item, the Amplify URL in the address bar, and the architecture slide. |
| 2:35–2:50 | "Snug: warmer tonight, for ₹200." Small text: "Estimates, not measurements." |

---

## 11. Writeup checklist
- [ ] Who it's for and the winter moment (one paragraph)
- [ ] Why weather apps aren't enough: they tell you the temperature, not what to do about your room
- [ ] Hard core: 1R1C night model, named leaks, exact budget optimiser, safety rule
- [ ] Why the headline is % heat loss cut (honest about how thermal mass limits one night's gain)
- [ ] Architecture diagram, and why each AWS service is there
- [ ] Assumptions and limitations: simplified model, approximate material values, no floor or interior-wall model, estimates only, alert job scans the table
- [ ] Validation: the real thermometer readings compared with the model, clearly labelled
- [ ] **AI tools used:** Claude Code
- [ ] Credits: Open-Meteo (CC BY 4.0) and the open-source libraries used
- [ ] What's next: photo measurement, full Hindi UI, an NGO and hostel-warden mode for many rooms

## 12. Coding conventions
- Python: type hints, dataclasses for I/O, no AWS imports in `engine/`, no third-party runtime deps.
- Units are always SI internally (m, W, K, J, s). Convert only at the edges.
- Every constant lives in `data/*.json` with a `source` field. No magic numbers in code.
- Keep handlers under 50 lines each. Validate input and return helpful 400s.
- Commit after each passing test group with a clear message.
