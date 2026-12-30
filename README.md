# Snug

**Make your room warmer tonight, on a ₹200 budget.**

Live app: **https://snug.amplify.app** · Demo video: **https://youtu.be/-IW2Y0MQZT0**

Snug helps someone in a cold North Indian room (a student in a hostel or PG where heaters are banned, a family in a top-floor flat, elderly parents) stay warmer tonight with cheap fixes instead of an expensive heater. Describe one room. Snug fetches tonight's forecast, runs a small building-physics model of that room, shows **where the heat escapes**, and searches **every combination** of cheap fixes for the warmest plan at any budget from ₹0 to ₹1000+. At 4 pm on cold days it emails a reminder naming that room's own weak spot.

The whole app also works **in Hindi** (the हिंदी button, or `?lang=hi`), city names can be typed in Hindi or by their old names (दिल्ली, Bangalore, Gurgaon, Banaras), and a short **research page** (`?page=research`) covers why cold matters in India. **Explain in simple words** has Amazon Bedrock reword the plan for someone who doesn't read charts, and **Listen** has Amazon Polly read it aloud in an Indian English or Hindi voice.

> Every number Snug shows is an **estimate from a simplified physics model**, not a measurement. The app says so on every screen.

![Snug's plan for a top-floor room in Lucknow: ₹490, 24% less heat loss, 15.2°C at 5 am](docs/plan.jpg)

*The live app on 30 December 2026: a top-floor room in Lucknow, on a ₹500 budget.*

## Why a weather app isn't enough

A forecast tells you it will be 1°C tonight. It doesn't tell you that in a typical hostel room the window gaps and the gap under the door are a quarter of the heat loss, that a free rolled towel beats a ₹150 stopper per rupee, or that ₹490 of tape, thermocol panels and vent covers cuts a top-floor room's heat loss by about a quarter. Snug answers "what should I do about my room, tonight, with the money I have?"

## How it works

![Snug architecture](docs/architecture.png)

**The engine** (`backend/engine/`, pure Python, no AWS imports; 69 tests cover it and the handlers):

- **Heat loss.** `H = Σ U·A + 0.33 · ACH · V` (W/K). Air leakage is built from **named leaks** (window gaps, the door gap, open vents, background), so the breakdown can name them and fixes can remove them.
- **Night model.** A lumped 1R1C model, `C · dT/dt = H · (T_out(t) − T) + Q`, integrated every 10 minutes from 18:00 to 07:00 against tonight's hourly forecast. Sleeping people add 70 W each; an electric heater adds its rating while it is on.
- **Uncertainty.** Three scenarios vary U-values, air leakage and thermal mass, so every result is a range ("+0.9°C, likely 0.7 to 1.0").
- **Exact budget optimiser.** It returns the same answer as trying every valid combination (a test checks this against brute force), respecting options that exclude each other, such as film vs bubble wrap on the same window. Fixes on different parts of the room are grouped into independent units, and a partial plan that costs more yet removes less heat loss than another is dropped before any simulation. Fixes interact through H, so gains are **never added up**: every surviving plan is re-simulated. Even a 1.2-million-combination hall comes back in about 6 s on Lambda.
- **Safety rule.** With an angithi, coal or gas heater, the model forces at least 1.5 air changes an hour, removes every sealing fix, and shows a carbon-monoxide warning. This is unit-tested.
- **Explain my plan (Amazon Bedrock).** The server builds a small fact sheet from the plan on screen (fix names and leak names come from our own catalogue, never from the browser), and Amazon Nova Lite on Bedrock rewrites it in three or four plain sentences, in English or Hindi. The model computes nothing. Every number in its reply must appear in the fact sheet, or the reply is thrown away; the carbon-monoxide line and the "no cheap fix" note are decided in code, not by the model. Amazon Polly (neural voice Kajal, in `en-IN` or `hi-IN`) then reads that same checked text aloud, for elderly parents or anyone who would rather listen; it never speaks text from the browser. If Bedrock is unavailable, the button disappears; if Polly is, the text still shows.
- **Calibration.** Two thermometer readings (bedtime and morning, no heater) fit the room's air leakage by bisection on the same night model.

**Why each AWS service is there:**

| Service | Job |
|---|---|
| **AWS Lambda** (Python 3.12, arm64) | Runs the engine for `/plan`, `/calibrate`, `/forecast`, `/rooms`, and the alert job. No servers to run, pay per request. |
| **Amazon API Gateway** (HTTP API) | Public HTTPS API with CORS locked to the site and request throttling. |
| **Amazon DynamoDB** | One table: saved rooms (`ROOM#id / PROFILE`), plans (`PLAN#ts`), and an alert log (`ALERT#date`) so nobody is emailed twice a day. |
| **Amazon EventBridge Scheduler** | Fires the cold-night check every day at 16:00 `Asia/Kolkata`. |
| **Amazon SNS** | Sends the email. Each subscription carries a **filter policy on `room_id`**, so each person only gets their own room's alert. |
| **Amazon Bedrock** (Amazon Nova Lite) | Rewrites the computed plan in plain English or Hindi for `/explain`. Called through the Converse API with the model ID as a stack parameter. No numbers come from it. |
| **Amazon Polly** | Reads the explanation aloud in Indian English or Hindi (neural voice, standard voice as fallback). |
| **AWS Amplify Hosting** | Builds and serves the React app from this repo on every push. |
| **AWS SAM / CloudFormation + IAM OIDC** | All infrastructure is code (`template.yaml`). GitHub Actions runs the tests and deploys with a short-lived OIDC role (`infra/github-oidc.yaml`), no stored AWS keys. |

## What has been checked

| | Status |
|---|---|
| **The calculation** | 69 tests pass, including a room worked out by hand and a comparison with trying every combination. |
| **The material and fix values** | 28 are still marked `TODO: verify` in `backend/data/*.json`. 15 have now been compared with published figures. Most are close, but the bare concrete roof looks too low for cold nights. Using published roof and brick values, the four sample rooms still get the same recommended fixes. |
| **A real room** | **Not checked yet.** No prediction has been compared with a thermometer. |

The figures, sources and gaps are in [docs/CHECKS.md](docs/CHECKS.md).

## Assumptions and limitations

- Material U-values, air-leakage rates, fix effects and fix prices are approximations. Leakage rates are the least certain: a quick search found no measurements for Indian rooms like these.
- Heat lost through the floor and to neighbouring rooms is ignored. Windows are assumed to be in outside walls.
- If no indoor reading is given, the room at 18:00 is **assumed** to be 2°C above the day's mean outdoor temperature (or above the 18:00 outdoor temperature, if higher). This assumption moves the 5 am number more than any fix, so the app labels it and asks for a thermometer reading.
- Walls and furniture hold a lot of heat, so one night's gain is modest: about +0.1 to +1°C at the 5 am low for the preset rooms at their budgets (less on the very coldest nights when the room starts cold). The share of heat loss cut is steadier, 15–25% within budget and up to 46% with every fix. That is why the headline is the **% of heat loss cut**, with degrees second.
- The Bedrock explanation's numbers are checked against the plan, but its wording is not: it can still phrase something clumsily. It is labelled as an AI summary.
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
- Fonts: Instrument Serif, Inter, Tiro Devanagari Hindi and Noto Sans Devanagari (SIL Open Font License), via Fontsource.
- City search by Open-Meteo Geocoding, based on GeoNames (CC BY 4.0).
- Built with the help of **Claude Code** (AI coding assistant) for code, tests and docs.
