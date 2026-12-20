# Snug

**Make your room warmer tonight, on a ₹200 budget.**

Live app: **https://snug.amplify.app** · Demo video: _add YouTube link_

Snug helps someone in a cold North Indian room (a student in a hostel or PG where heaters are banned, a family in a top-floor flat, elderly parents) stay warmer tonight with cheap fixes instead of an expensive heater. Describe one room. Snug fetches tonight's forecast, runs a small building-physics model of that room, shows **where the heat escapes**, and tests **every combination** of cheap fixes to find the warmest plan for any budget from ₹0 to ₹1000+. At 4 pm on cold days it emails a reminder naming that room's own weak spot.

> Every number Snug shows is an **estimate from a simplified physics model**, not a measurement. The app says so on every screen.

## Why a weather app isn't enough

A forecast tells you it will be 1°C tonight. It doesn't tell you that in a typical hostel room the window gaps and the gap under the door are a quarter of the heat loss, that a free rolled towel beats a ₹150 stopper per rupee, or that ₹490 of thermocol cuts heat loss by a quarter. Snug answers "what should I do about my room, tonight, with the money I have?"

## How it works

![Snug architecture](docs/architecture.png)

**The engine** (`backend/engine/`, pure Python, no AWS imports, 63 tests):

- **Heat loss.** `H = Σ U·A + 0.33 · ACH · V` (W/K). Air leakage is built from **named leaks** (window gaps, the door gap, open vents, background), so the breakdown can name them and fixes can remove them.
- **Night model.** A lumped 1R1C model, `C · dT/dt = H · (T_out(t) − T) + Q`, integrated every 10 minutes from 18:00 to 07:00 against tonight's hourly forecast. Sleeping people add 70 W each; an electric heater adds its rating while it is on.
- **Uncertainty.** Three scenarios vary U-values, air leakage and thermal mass, so every result is a range ("+0.9°C, likely 0.7 to 1.0").
- **Exact budget optimiser.** Every valid combination of fixes is simulated (exclusive options such as "film" vs "bubble wrap" on the same window are respected). We keep the cost-vs-warmth frontier and pick the warmest plan within budget. Fixes interact through H, so gains are **never added up**; each combination is re-simulated.
- **Safety rule.** With an angithi, coal or gas heater, the model forces at least 1.5 air changes an hour, removes every sealing fix, and shows a carbon-monoxide warning. This is unit-tested.
- **Calibration.** Two thermometer readings (bedtime and morning, no heater) fit the room's air leakage by bisection on the same night model.

**Why each AWS service is there:**

| Service | Job |
|---|---|
| **AWS Lambda** (Python 3.12, arm64) | Runs the engine for `/plan`, `/calibrate`, `/forecast`, `/rooms`, and the alert job. No servers to run, pay per request. |
| **Amazon API Gateway** (HTTP API) | Public HTTPS API with CORS locked to the site and request throttling. |
| **Amazon DynamoDB** | One table: saved rooms (`ROOM#id / PROFILE`), plans (`PLAN#ts`), and an alert log (`ALERT#date`) so nobody is emailed twice a day. |
| **Amazon EventBridge Scheduler** | Fires the cold-night check every day at 16:00 `Asia/Kolkata`. |
| **Amazon SNS** | Sends the email. Each subscription carries a **filter policy on `room_id`**, so each person only gets their own room's alert. |
| **AWS Amplify Hosting** | Builds and serves the React app from this repo on every push. |
| **AWS SAM / CloudFormation + IAM OIDC** | All infrastructure is code (`template.yaml`). GitHub Actions runs the tests and deploys with a short-lived OIDC role (`infra/github-oidc.yaml`), no stored AWS keys. |

## Assumptions and limitations

- Material U-values and fix effects are engineering approximations; each value in `backend/data/*.json` carries a `source` field, several still marked `TODO: verify`.
- Heat lost through the floor and to neighbouring rooms is ignored. Windows are assumed to be in outside walls.
- If no indoor reading is given, the room at 18:00 is **assumed** to be 2°C above the day's mean outdoor temperature (or above the 18:00 outdoor temperature, if higher). This assumption moves the 5 am number more than any fix, so the app labels it and asks for a thermometer reading.
- Walls and furniture hold a lot of heat, so one night's gain is modest: about +0.1 to +1°C at the 5 am low for the preset rooms at their budgets (less on the very coldest nights when the room starts cold). The share of heat loss cut is steadier, 15–25% within budget and up to 46% with every fix. That is why the headline is the **% of heat loss cut**, with degrees second.
- Heat from combustion heaters is not modelled. The alert job scans the table, which is fine at hackathon scale.

## Run it

```bash
# engine + handler tests
cd backend && python -m pytest -q
# local API (plan/forecast/calibrate) on :3001, then the app on :5173
python scripts/local_api.py 3001
cd frontend && npm ci && VITE_API_URL=http://localhost:3001 npm run dev
```

Deploy: push to `main`. GitHub Actions runs the tests, then `sam build && sam deploy` (stack `snug`, `ap-south-1`) and smoke-tests the live API. One-time setup: launch `infra/github-oidc.yaml` in CloudFormation and add the `AWS_DEPLOY_ROLE_ARN` and `ADMIN_API_KEY` repository secrets. Amplify Hosting is connected to the repo with app root `frontend`.

Trigger the alert job by hand (demo):

```bash
curl -X POST "$API/admin/run-alerts" -H "x-api-key: $ADMIN_API_KEY" -d '{"force": true}'
```

## Repo layout

```
backend/engine     physics model, fixes, optimiser, breakdown, safety, calibration
backend/data       constants, materials, fix catalogue, presets (every value has a "source")
backend/app        Open-Meteo client, DynamoDB, alert composition
backend/functions  Lambda handlers
backend/tests      pytest
frontend           React + Vite + Tailwind + Recharts
infra              one-time GitHub OIDC deploy role
template.yaml      SAM: API, Lambdas, DynamoDB, SNS, Scheduler
```

## Credits

- Weather data by [Open-Meteo.com](https://open-meteo.com/), licensed CC BY 4.0.
- React, Vite, Tailwind CSS and Recharts (MIT).
- Built with the help of **Claude Code** (AI coding assistant) for code, tests and docs.
