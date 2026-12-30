# Snug: a warmer room tonight, for ₹200

Live app: **https://snug.amplify.app** · Demo video: **https://youtu.be/-IW2Y0MQZT0** · Code: **https://github.com/anvithagowda098/snug**

## The problem

In a North Indian winter, a student in a hostel or PG room often can't run a heater: it's banned, or the electricity is too expensive. The room has a single-pane aluminium window with gaps, a finger-wide gap under the door and an old exhaust hole. On a 1–5°C night, the room slowly sinks toward the outside temperature. Weather apps say how cold it will be, not what to do about *this* room with ₹200.

Cold is not a minor problem in India. Studies that match daily temperature to every death estimate about 6.55 lakh deaths a year linked to cold, against about 83,700 linked to heat. Official records count only about 810 a year. In January 2024, angithi smoke in closed rooms killed 15 people in Delhi. Sources are on the app's research page.

**Who it's for:** students in hostels and PGs, families in top-floor flats, and anyone setting up a room for elderly parents. **The moment:** 4 pm on a cold day, deciding what to do before bed.

## What we built

Snug takes a 60-second description of one room (presets: hostel, PG, top-floor, parents' room) and:

1. Fetches tonight's hourly forecast for the city (Open-Meteo).
2. Runs a lumped building-physics model of the room through the night (18:00–07:00, 10-minute steps), with named air leaks (window gaps, door gap, vents) and conduction through walls, glass and roof.
3. Shows **where the heat escapes** as a ranked chart, and marks what no cheap fix can reach.
4. **Searches every valid combination** of nine cheap fixes, exactly (sealing tape, a rolled towel, a draught stopper, bubble wrap, film, curtains, thermocol panels, a thermocol ceiling, covering vents), respecting options that exclude each other. It then draws the cost-vs-warmth frontier. A budget slider snaps to the best plan for any amount, with how-to steps for each fix.
5. Reports honest headline numbers: % of heat loss cut, the 5 am room temperature with a range, and, for heater users, the heater hours and rupees saved per night with a payback period.
6. Enforces a **safety rule**: with an angithi, coal or gas heater, it never suggests sealing the room and shows a carbon-monoxide warning.
7. Emails a reminder at 4 pm on cold days that names the room's own biggest leak and its two most useful fixes.
8. Optionally calibrates the model to two real thermometer readings.
9. **Explains the plan in plain words** with **Amazon Bedrock** (Amazon Nova Lite), in English or Hindi, for people who don't read charts. The model only rewrites a fact sheet built from the computed plan; any reply containing a number that isn't in the plan is rejected. **Amazon Polly** then reads it aloud in an Indian English or Hindi voice, for elderly parents or anyone who would rather listen than read.
10. Works fully **in Hindi**, including how-to steps and errors, and accepts city names in Hindi or by old names (Bangalore, Gurgaon, Banaras).

No LLM produces any number: the engine is deterministic Python with 69 tests (hand-calculated room, monotonicity, optimiser = brute force, safety, calibration recovery, geocoding). We also swept 446 plans across random and extreme rooms and nights (−25°C Leh, a 25°C night, a start below outdoor temperature) for crashes, over-budget plans and safety violations, and found none.

## Where AWS fits

- **AWS Lambda** runs the physics engine and optimiser behind **API Gateway** (HTTP API, throttled, CORS locked to the site).
- **Amazon DynamoDB** stores saved rooms, their latest plans and an alert log.
- **Amazon EventBridge Scheduler** runs the cold-night check every day at 16:00 IST. It re-runs each saved room against tonight's forecast and publishes to **Amazon SNS**, where a `room_id` filter policy makes sure each subscriber only gets their own room's email.
- **Amazon Bedrock** (Amazon Nova Lite, Converse API) turns the finished plan into a short explanation in English or Hindi. We chose Nova because it needs no extra model-access forms on a new account, and kept the model ID a stack parameter.
- **Amazon Polly** reads that explanation aloud (neural Indian English and Hindi voice).
- **AWS Amplify Hosting** serves the React app from GitHub.
- **AWS SAM / CloudFormation** defines all of it. **GitHub Actions** runs the tests and deploys through an **IAM OIDC** role, with no stored keys.

## Honesty and limits

Every number is labelled as a model estimate. Walls hold a lot of heat, so one night's gain is modest: about +0.1 to +1°C at the 5 am low for our preset rooms at their budgets, against a 15–25% cut in heat loss (up to 46% with every fix). So we lead with the steadier "% of heat loss cut" and never claim measured savings. The 6 pm indoor temperature is assumed unless the user enters a reading, and the app says so. U-values and fix effects are approximations with sources still to verify. Floors and neighbouring rooms are not modelled.

## Validation

Snug has not been compared with a thermometer in a real room yet, so its temperatures are estimates only.

What has been checked: 69 tests pass, including a room worked out by hand and a comparison with trying every combination. After the event, 15 of the 28 unsourced values were compared with published figures. Most are close, but the bare concrete roof value looks too low for cold nights. With published roof and brick values, the four sample rooms still get the same recommended fixes, and the heat-loss cut drops by about 1 to 3 points. Details and sources are in [docs/CHECKS.md](docs/CHECKS.md).

## AI tools used

Inside the app, Amazon Bedrock (Amazon Nova Lite) writes the plain-language explanation, as above.

To build it, Claude Code (AI coding assistant) helped write the engine, tests, Lambda handlers, infrastructure templates, frontend and these docs, working with me in this repo.

## What's next

Photo-based window measurement, more Indian languages, and a hostel-warden / NGO mode that ranks fixes across many rooms.
