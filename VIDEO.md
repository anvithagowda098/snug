# Demo video: shot list and voiceover (target 2:50, hard limit 3:00)

**Rules:** numbers on screen come from the app, never from this script. If tonight isn't cold where you record, turn on **"Use an example cold night"** in the form; the `Example night` badge must stay visible. Only type a 6 pm room temperature if you actually measured it.

**Before you record**
- Phone: subscribed through "Cold-night reminder" on https://snug.amplify.app, and the AWS SNS confirmation link clicked.
- Browser tabs, in order: (1) snug.amplify.app, (2) AWS console → EventBridge → Scheduler → `snug-cold-night-check`, (3) DynamoDB → Tables → the `snug-Table-…` table → Explore items, (4) CloudShell with the admin `curl` typed but not run, (5) `docs/architecture.png`.
- Zoom the browser to 110–125% so text reads on YouTube. Record at 1080p.

| Time | Screen | Voiceover |
|---|---|---|
| 0:00–0:12 | Title card: "1°C tonight in Srinagar. 4°C in Lucknow." then "No heater allowed." | "Tonight, millions of students in North India sleep in rooms that slowly sink toward the outside temperature. Heaters are banned in most hostels. Weather apps tell you how cold it'll be, not what to do about your room." |
| 0:12–0:30 | Landing → scroll → tap **Top-floor bedroom** → change city → step through the 3 steps (pause on the window gaps and door gap questions) → **Show my plan**. | "Snug asks about one room in under a minute: size, walls, roof, window, the gap under the door. It pulls tonight's hourly forecast and runs a small physics model of that room through the night." |
| 0:30–0:55 | Results top: the `ESTIMATE` badge, the 5 am temperature with its range, % heat loss cut. Scroll to **Where heat escapes**. | "This is where your heat goes. Here the roof is the biggest leak, then the walls, which no cheap fix can touch, and the app says so. Every number is a model estimate with a range, and it says so." |
| 0:55–1:30 | Night chart (as-it-is vs with-plan). Drag the **budget slider** to ₹1000 → ₹200 → ₹0. Stop on the plan cards (how-to steps). | "Now the budget. At ₹1000 you get this plan; at ₹200 a different one; at zero, roll a towel against the door and close the curtain. Each card says what to buy and how to fit it tonight." |
| 1:30–1:47 | **Frontier chart**: tap two points. Point at "Best of N combinations" under "Your budget". | "Fixes interact, so we never add up their gains. Snug checks every combination and keeps the warmest plan for every budget. That's this curve." |
| 1:47–2:04 | Edit room → heating = **Angithi / coal / gas** → Show my plan: the carbon-monoxide warning, and the sealing fixes are gone. | "Safety first: if you burn coal or gas, Snug refuses to seal the room, keeps ventilation, and warns you about carbon monoxide." |
| 2:04–2:14 | Tap **हिंदी** in the header: the same plan in Hindi. Tap **आसान शब्दों में समझाएँ**: the explanation appears. | "Everything works in Hindi too. And Amazon Bedrock explains the plan in plain words, with every number checked against our model." |
| 2:14–2:38 | Architecture image (3 s) → Scheduler console (16:00 Asia/Kolkata) → CloudShell: run the admin `curl` → phone screen: the email arrives → DynamoDB item for the room. Keep the Amplify URL visible once. | "It all runs on AWS. Lambda runs the engine behind API Gateway; Amplify hosts the app. Every day at 4 pm, EventBridge Scheduler re-checks each saved room against tonight's forecast and SNS emails a reminder naming that room's weak spot. Rooms live in DynamoDB. Everything is defined in SAM and deployed from GitHub." |
| 2:38–2:50 | End card: "Snug: a warmer room tonight, for ₹200." small: "Estimates, not measurements · Weather data: Open-Meteo (CC BY 4.0)". | "Snug. A warmer room tonight, for two hundred rupees." |

**Admin trigger (CloudShell):** replace the key with your `ADMIN_API_KEY` secret. Don't let the key show on screen: blur it, or cut that frame.

```bash
curl -s -X POST https://3yvcr84z2m.execute-api.ap-south-1.amazonaws.com/admin/run-alerts -H "x-api-key: YOUR_KEY" -H "content-type: application/json" -d '{"force": true}'
```

**After recording:** upload to YouTube as **Unlisted**, open the link in a private/incognito window to check it plays, and paste it into README.md and the submission form.
