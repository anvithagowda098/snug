# What has been checked, and what hasn't

Written on 30 December 2026, after the hackathon. Only the docs changed; the app's code and every number in it are the ones submitted on 20 December.

## Not checked: a real room

Nobody has compared Snug's prediction with a thermometer in a real room yet. Until someone does, treat every temperature as an estimate.

To do it: with no heater on, read the room temperature at bedtime and again in the morning, then enter both under **Have a thermometer?** on the results screen. Snug fits the room's air leakage to the two readings.

## Checked: the calculation

69 tests pass (`cd backend && python -m pytest -q`). Among other things they check that:

- a room worked out by hand gives the same heat loss,
- the best plan for a budget is the one found by trying every combination,
- adding a fix never makes the room colder,
- a room with a coal, gas or kerosene heater is never told to seal its door or vents,
- calibration recovers a leakage rate that was planted in made-up readings.

These show the code does what the model says. They don't show that the model matches a real room.

## Checked: 15 of the 28 unsourced values

28 values in `backend/data/*.json` are still marked `TODO: verify`. These 15 were compared with published figures. None of them was changed.

U-value is heat lost per square metre per degree (W/m²K), so lower is better. R is thermal resistance (m²K/W), so higher is better.

| Value | Snug | Published | Source |
|---|---|---|---|
| 230 mm brick wall, plastered | U 2.0 | 2.2 | [1] |
| 115 mm brick wall, plastered | U 3.1 | 3.0 | [1] |
| 150 mm concrete wall | U 3.5 | 3.3 plastered, 3.8 bare | [1] |
| 200 mm AAC block wall, plastered | U 0.8 | 0.8 | [1] |
| **150 mm concrete roof, bare** | **U 3.2** | **4.3 on a cold night, 3.3 in warm climates** | [1] |
| Tin roof | U 6.0 | 7.1 on a cold night, 4.8 in warm climates | [1] |
| Single glass, aluminium frame | U 5.8 | 6.0 | [2] |
| Single glass, wooden frame | U 4.8 | 4.8 | [2] |
| Metal door | U 5.8 | 5.9 (uninsulated metal garage door) | [2] |
| Heat stored by masonry | 1.5 MJ/m³K | 1.5 brick, 2.0 concrete | [3] |
| Heat from a sleeping person | 70 W | 72 W, part of it as moisture | [4] |
| Sealing window gaps | stops 80% of the leak | 78% | [5] |
| Thick curtain, closed | cuts window heat loss 32–37% | 41% | [5] |
| 25 mm thermocol panel | R 0.60 | 0.66 | [1] |
| 20–25 mm thermocol ceiling | R 0.50 | 0.53–0.66 | [1] |

The wall and roof figures from [1] are calculated from the code's conductivities and surface resistances, with 15 mm plaster on both sides of plastered walls. The 78% in [5] is calculated from 120 m³/h before sealing and 26 m³/h after, on one old wooden sash window tested in a lab. Foam tape at home may do worse.

### What this turned up

**The concrete roof value looks too low for a cold night.** Snug probably understates how much heat a bare top-floor slab loses. A roof with a terrace finish on top would lose less than a bare slab.

To see how much it matters, the four sample rooms were run again on the app's example night (3.9°C low) with the published roof (4.26) and brick (2.24) values:

| Room | Heat loss cut, as submitted | With published values | Room at 5 am with the plan |
|---|---|---|---|
| Hostel, ₹180 plan | 17.0% | 16.2% | 12.4 → 12.3°C |
| PG, ₹170 plan | 14.8% | 13.9% | 11.5 → 11.3°C |
| Top floor, ₹490 plan | 23.8% | 20.7% | 10.4 → 9.9°C |
| Parents' room, ₹270 plan | 24.3% | 23.1% | 13.8 → 13.7°C |

**The recommended fixes are the same in all four rooms.** The top-floor room is where the numbers move most: about 3 points less heat loss cut, and half a degree colder at 5 am.

## Still not checked: 13 values

- **Air leakage:** the background rate, window gaps, door gaps, open vents and the minimum fresh-air rate. A quick search found no measurements for Indian rooms like these. The thermometer check above is the best way to replace them for one room.
- **Fix effects:** the towel, the door stopper, covering vents, bubble wrap and window film.
- **Materials:** the concrete roof with a false ceiling, the wooden door, and how deep into the wall heat is stored overnight.

Fix prices are typical guesses, not a survey.

## Sources

1. Bureau of Energy Efficiency, [Eco-Niwas Samhita 2024](https://www.beeindia.gov.in/sites/default/files/BEE_ENS_2024.pdf), Table 45 (surface resistance) and Table 46 (conductivity), pages 62–64.
2. Sustainable Energy Authority of Ireland, [DEAP guide: default U-values for windows and doors](https://deapguide.seai.ie/fabric/windows-and-doors/default-u-values-for-windows-doors-and-roof-windows). The aluminium figure is a metal frame with no thermal break.
3. [BEEP Camp 2020 slides](https://www.slideshare.net/ShreeSowmyaChinta/heat-exchange-in-buildingpptx), citing Eco-Niwas Samhita 2018: density × specific heat for brick (1920 × 0.80) and reinforced concrete (2288 × 0.88).
4. Penn State, [Thermal comfort and heat stress](https://www.me.psu.edu/cimbala/me405web_Fall_2006/Lectures/Chapter_03_Thermal_comfort_and_Heat_stess.pdf), Table 3.6, abstracted from ASHRAE 1997.
5. Wood, Bordass and Baker for English Heritage, 2009, [Research into the thermal performance of traditional windows: timber sash windows](https://historicengland.org.uk/research/results/reports/7272/ResearchintotheThermalPerformanceofTraditionalWindows_Timbersashwindows), executive summary.
