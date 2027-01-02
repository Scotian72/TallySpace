# Mothlight carrier playtest

The Mothlight preset costs **519,000 Galactic Tallies** new and takes 52 days to build at Arclight Yard. The carrier has four racks and requires eight fit hands aboard even while the wing is out. A deck chief and technician run the powered flight deck. A Flint takes one pilot. A Gull needs a pilot and systems officer.

Open **Ship → Flight deck** for a flagship carrier, or the carrier's ship card in **Fleet**. Assign the deck posts and flight seats. Choose a target from the adjacent open lanes, check the arrival day and fuel budget, and launch. An auxiliary carrier can hold its recovery position while the flagship flies elsewhere. The carrier can cross gates once the wing returns.

- **Flint screen.** Flints on station help protect loaded tows and ore shipments on that lane. They can deter a raider or help the crew keep its cargo under attack. A screen can still be breached.
- **Gull scout.** A successful return provides an advance contact reading for the next seven days and records any unresolved survey fixes the lane contains.
- **Gull rescue.** The Gull must find the pods before their air expires or someone else reaches them. It carries a maximum of two survivors per trip. They appear in Former crew after it lands.
- **Recovery.** Recall before the flight runs down its return reserve. A damaged or understaffed deck can force the flight to hold. If a craft runs out of fuel, the hull is lost and its crew can be recovered injured in emergency pods.

## Browser results

These were prepared mid-career Normal saves so the browser runs could concentrate on carrier operations.

| Run | Observed outcome |
| --- | --- |
| Shipyard | Selected the carrier preset, paid 51,900 GT, and received a day-53 delivery promise. |
| Three craft together | Assigned deck posts and flight seats, then launched a Flint and two Gulls on the Arclight–Hollow Drift lane. Reloaded with all three aircraft returning. The recalled Flint landed with 16 fuel. Both Gulls landed with 22 fuel each. One filed a lane report and the other delivered two named survivors. |
| Loaded tow | A Flint deterred a pirate interception and landed with 11 fuel. The tug delivered its casualty and received 15,500 GT. The tow receipt reported **11,880 GT net on the tug job** and listed carrier support. The job receipt excludes the carrier's standing payroll and the fuel transferred to the Flint. |
| Missed recovery | Extended a patrol until the recovery estimate was four fuel short. The Flint ran dry, the pilot survived injured, and the empty rack became available again. |

The flight deck fit at 1280 and 390 pixels without horizontal overflow. Automated cases also check rack limits, duplicate assignments, gate-range restrictions, an auxiliary deck operating away from the flagship, the expiration of scout intel, and loss persistence.

Six 12-day carrier bot runs each launched one screen, one scout and one rescue. They completed without invariant failures or lost craft. Six 30-day Kittiwake regressions logged 22 combat sorties and 14 scout flights without losing a craft.

The four standard sweeps ran 18 careers each. Compared with the historical v3.5 baseline, the one-year careful Normal sweep recorded 11 payoffs versus 16, and the two-year careful Hard sweep recorded 15 versus 14. The Normal Derelict sweep rescued 13 ships versus 17. The reckless sweep lost no careers outright versus about 12 in the old baseline, but ended with 13 open defaults and no payoffs. This compares releases that differ in many systems and does not isolate the carrier's effect.
