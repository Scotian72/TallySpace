# Crew careers · v3.7.37

Open **Crew → Company personnel** or **View profile** on a named crew card in Crew or Fleet. Search by name, ship, port, traits or a skill rated 60+. Filter by posting, duty status or strongest department.

[Noor](crew37/noor-390.png) · [Mara](crew37/mara-390.png) · [Skills](crew37/skills-1280.png) · [Academy](crew37/academy-1280.png) · [Exam result](crew37/result-390.png) · [Service](crew37/service-390.png)

### Reading a profile

**Overview** shows the three highest rated posts using current performance, pay, personality, potential when known, morale, fatigue, loyalty, job boundaries and available relationships. Existing wage estimates still use the general market model. The highest rated post might already be filled. Check the replacement warning in the post selector.

**Skills** covers 20 ratings. The first number is base ability. The second includes current performance modifiers. A star marks a talent with double specialty practice from service. A person's strongest base skill determines the department badge. Employees can change departments as they learn.

**Service** contains command readiness, equipment for ship crews, posting history, qualifications, promotions and transfer controls where eligible. A First Officer learns command on watch. Naming a deputy separately decides who has priority when command falls vacant.

### What each post uses

| Post | Ratings | Examples of effects |
|---|---|---|
| Pilot | Navigation, Piloting | Speed, fuel, Survey and Emergency Delivery |
| Navigator | Navigation | Jump fuel, event checks and Scouting |
| Chief Engineer | Engineering, Salvage, Fabrication | Wear, repair cost and Salvage Lead |
| Security Chief | Tactics, Gunnery | Incidents, damage and Escort |
| First Officer | Leadership, Administration | Watch fatigue, Freight and Passenger |
| Science Officer | Research, Geology | Scan, Survey, Scouting and Prospecting |
| Quartermaster | Logistics | Fuel use, Freight and Passenger |
| Medic | Medicine, Surgery | Healing, injury risk and Emergency Delivery |
| Negotiator | Negotiation, Diplomacy | Direct counters, funded fleet work, Freight and Passenger |
| Rescue Lead | Rescue, Medicine | Emergency Delivery and injury risk. A fit lead rated 65+ removes one day from a fleet escape-pod pickup |
| Boarding Chief | Boarding, Tactics | Bounty Hunt and Piracy. A chief on the boarding team with a team rating of 60+ adds three points to the cutter attempt |
| Signals Officer | Signals | Scan, Scouting and Smuggling |
| Chief Steward | Hospitality, Administration | Passenger and fatigue |

These are 13 officer posts in addition to command. Medicine and Science now work independently of engine repair and navigation. General experience, practice, equipment, existing mission leads and officer rank still matter. Most blended posts use 70% primary skill and 30% supporting skills. A pilot's navigation sets the limits on how much piloting can help or hurt. Ordinary post modifiers start above 45 and scale up to rating 85 and with rank. People who are unfit provide no officer bonus.

Review the captain's recommendations under Crew or on a fleet ship. **Let captain fill vacancies** assigns the highest eligible pairs first, once. A captain cannot replace an existing appointment or take a second post. This prioritizes individual matches and may miss a better team combination. Manual appointments remain available, including for inexperienced trainees.

For direct company freight, a fit negotiator takes the call or the captain covers it. Their skills can add up to five percentage points to the existing 8% counter. Access and broker funding still apply. A tiered career's fleet ships can also secure up to 5% on eligible funded public work, with the rate locked when the buyer commits funds. Low morale can erode the premium. Fixed contracts and processing orders keep their own pricing.

The Hiring exchange applies a 15% signing premium below 15 reputation, an 8% discount at 50 and a 15% discount at 75. Flagship morale averaging under 45 adds ten percentage points. The actual signing charge uses the displayed terms. Ordinary station hires retain their day-of-pay signing rules.

### Academy electives

Use the **Academy** page on a ship or office employee. Choose any of the twenty subjects, including leadership, and a standard or intensive workload. Existing dockside endorsement courses remain under Service. A person can attend one course at a time.

| Format | Attendance | Tuition | Grade and work |
|---|---|---:|---|
| Campus | 7 days at any training port | 1,650 GT before local discounts | Up to +5. Keep the ship at the port. Moving away forfeits tuition |
| Online | 14 days, including travel | 850 GT | Up to +4. Can continue on an active ship |

Tuition is charged once. The displayed salary is the ordinary wage over the minimum duration. There is no second wage debit. Ship officers can still work while studying. Standard study adds one fatigue per class day and intensive adds four. Injuries or fatigue of 80 pause study. Intellect, discipline, morale, rest, effort, talent, campus instruction, an eligible HQ instructor and an exam roll affect grades. Pass at 55%. A failed exam gives no points. The last six results stay in the profile. Reloading before the exam does not reroll it.

### Scope

The company can already appoint an instructor in an existing leased office. Building and selling courses at a private academy is future work. Crew have working relationships and personalities. Family trees, a penalty for ignoring a captain's suggestions, guaranteed employment terms and an open poaching market remain future work. The profiles cover individually tracked staff, excluding anonymous bulk hands and civilian populations.

### Checks

- Browser checks used the offline HTML file in Chrome at 390 and 1280 pixels. The same generated medic from the earlier profile review was hired in a prepared Classic save. With the crew assigned by the captain, Noor's medic post gave +10% healing speed, −5% injury chance and +2 points on Emergency Delivery. The old build gave +4%, −2% and +0.9 points respectively.
- After three days of intensive campus Surgery, the browser reloaded the save. Noor completed on day 8 with 100%, raising Surgery from 69 to 74. Tuition was 1,650 GT and ordinary wages for those seven days were 1,001 GT. The Navigation filter found Mara and she enrolled online. A fresh long Derelict opening and a separate fleet fixture both enrolled staff in online Leadership.
- A 1,000-person general recruit sample from seed 37037 turned up just three people rated 65+ for Science Officer. Adding backgrounds in gate survey labs, ore assay and signals brought this to 89. Intelligence became the primary department for 48. The sample included all eleven departments. Individual ports have their own hiring mixes.
- The first broad regression pass after extending fleet negotiation caught an undefined fleet view when the flagship reserved funds. The booking code now defaults to the company session for flagship work.

### First-year comparison

The careful bot played 18 pairs of fresh Normal Derelict games on long pacing. Each group included six starts per friend specialty (engineer, pilot, security). Run `node tools/run-bot.mjs 365 6 careful normal derelict` with `BOT_LONG_CAMPAIGN=1`, then repeat with `BOT_ACADEMY=1` as well. The latter changes both how the bot fills posts and how it uses electives.

| Policy | Finished | Mean closing cash | Successful missions | Recent course passes in end reports |
|---|---:|---:|---:|---:|
| Usual bot appointments | 18/18 | 572,572 GT | 1,764 | 0 |
| Captain recommendations and electives | 18/18 | 620,886 GT | 1,688 | 117 |

Both groups recovered the Kittiwake every time and lost no ships. The second policy ended ahead in 10 of 18 pairs. Its 48,314 GT mean advantage is closing cash, not profit or an isolated estimate of tuition value. The runs can diverge in hiring, fleet investment and job mix. The sample is too forgiving to measure the risks of failure for new players. These runs preceded the final change to the instructor premium forecast, covered by a separate payroll regression.

### Release checks

All 964 automated checks passed. The offline ZIP entries matched the tested files. In a temporary browser context, an immediate file reload occasionally returned empty storage and the test script reinserted the starting save. With automatic reinsertion disabled, 10/10 offline reloads in a persistent Chrome profile retained the three completed lessons and the correct balance. Keep a Download backup when playing from disk, especially before switching browsers or moving the game.
