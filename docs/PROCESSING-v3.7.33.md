# Processing, rations and crew in v3.7.33

## The decision at Arclight

If you can fill the hold, compare three lots of repair kits for New Canaan with three lots of provisions. If you can only afford one lot, look for other work on the way home. The empty return erased most single-lot margins.

Go to **Market → Processing and galley** at a staffed port. Book one order at a time. Pay the inputs and fee immediately, then wait or do other work and return to the same desk. The engineer sets the yield at booking. Leave with the flagship once you have a funded buyer. Giving up the batch forfeits both inputs and fee.

| Input per lot | Output before engineering | Fee in GT | Days for one / three lots |
|---|---|---:|---:|
| 20 ore or assayed concentrate | 9 forged repair kits | 1,250 | 3 / 5 |
| 10 metals | 9 precision repair kits | 790 | 2 / 4 |
| 20 food | 14 vacuum-packed provisions | 620 | 2 / 4 |

Refineries and shipyards take mineral work. Food producers and shipyards pack provisions. For concentrate the desk uses the refinery bid you decline as the material cost. The sale or processing of each unit can happen only once.

Connected staffed ports in the same region bid when they can use the whole load. Shortages and downturns change prices. Quotes can disappear while the processor works. The regional board reserves the full bid at departure, pays no advance and releases unused funds. Full deliveries add the whole batch to parts or food inventory. Partial deliveries add half rounded down and pay 55%. Failure costs the batch. The ledger compares payment with the original planned costs. It cannot know what you earned elsewhere during processing.

## 240 pairs, 480 attempts

Run `node tools/processing-study.mjs 20`. The [CSV](PROCESSING-v3.7.33.csv) includes both outbound and round-trip results. Each pair starts from the same staged, recovered Kittiwake at Arclight Yard with full fuel. Twenty long-campaign seeds per cell start at 50 and increment by 113. Both ships buy the inputs. One travels and sells directly. The other waits at berth, processes and takes the delivery. Both try to fill the tank at the buyer, sail home without paying freight and refill. The simulator pays off threats when possible, otherwise chooses the first available event option and attempts escape in combat.

| Input | Lots | Buyer | Raw round trip GT | Processed one way GT | Processed round trip GT | Positive / completed processed returns |
|---|---:|---|---:|---:|---:|---:|
| Ore | 1 | New Canaan | −6,740 | +265 | −3,176 | 1/19 |
| Ore | 3 | New Canaan | −7,582 | +11,860 | +7,931 | 17/20 |
| Metals | 1 | New Canaan | −6,600 | +2,770 | −1,008 | 5/20 |
| Metals | 3 | New Canaan | −7,152 | +11,048 | +8,196 | 15/19 |
| Food | 1 | New Canaan | −6,376 | +2,183 | −1,594 | 2/20 |
| Food | 3 | New Canaan | −6,642 | +9,888 | +6,876 | 15/19 |
| Ore | 1 | Hollow Drift | −9,811 | −1,220 | −7,064 | 0/18 |
| Ore | 3 | Hollow Drift | −10,819 | +5,895 | +346 | 12/19 |
| Metals | 1 | Hollow Drift | −9,768 | −353 | −6,117 | 1/20 |
| Metals | 3 | Hollow Drift | −10,637 | +3,222 | −1,002 | 8/18 |
| Food | 1 | Hollow Drift | −9,334 | −1,239 | −7,003 | 0/20 |
| Food | 3 | Hollow Drift | −9,444 | +1,505 | −3,130 | 8/18 |

Figures are mean cash changes in Galactic Tallies. The one-way sample includes all attempts through the outbound decision or settlement, before refilling at the buyer. Of 240 processed attempts, 164 paid in full, 38 partially and 29 failed outright. Eight were held and one lacked a bid. One partial shipment did not complete the return and refill. Blank return fields are excluded from return averages. All 240 raw runs completed the return. Unsold goods, unfinished orders, depreciation and future repairs have no residual value in the comparison. Launch estimates value fuel consumed and current rates. Actuals include incidents and changes along the way.

Single lots earned cash on 9/117 completed returns, averaging −4,290 GT. Three lots earned cash on 75/113, averaging +3,338 GT. The test uses dedicated small commodity trips with purchased goods. It says little about filling spare space on an existing contract or mining your own inventory. Each trial resets the market. Sustained saturation and paid backloads are open questions.

## Verification

The automated suite passed 929/929 checks. After separating empty-return costs from the cash forecast, the 49 relevant processing, forecast, mining, design and watch checks passed again. Offline Chrome ran at 390 and 1280 pixels. One run timed out locating the panel after reload. The saved order was present in both instrumented reruns, and four further immediate reloads showed the correct day and order. All four delivered five of eleven repair kits on day five. The receipt was 5,372 GT, or 1,589 GT below planned costs, with six galley packs left. The timeout was not reproduced. Both files in the offline ZIP matched the built files.

## Who earns the money over 30 years?

Run `node tools/power-careers.mjs 3 10950 ../QA-Factions/long33 0 5 7 1 9`. These are fresh Normal career replays of the [v3.7.32 sample](COMMAND-v3.7.32.md). The player-controlled processor was not used in these runs. No simulation invariant failures were reported.

| Policy | Seed | v3.7.32 last day | v3.7.33 last day | v3.7.33 closing cash GT | Outcome |
|---|---:|---:|---:|---:|---|
| Mixed | 3731001 | 1,232 | 10,951 | 7,633,101 | Reached horizon |
| Skiff | 3732224 | 184 | 184 | 0 | Bankrupt |
| Freight | 3737116 | 5,606 | 8,555 | 0 | Bankrupt |
| Mining | 3739562 | 10,951 | 10,951 | 10,596,289 | Reached horizon |
| Reckless | 3742008 | 102 | 102 | −6,899 | Bankrupt |

The mining ship sold 1,190 ore for 213,990 GT. Expenses of 167,762 GT and setup of 1,260 GT left **44,968 GT**. Its 1,316 other contracts earned 6,624,312 GT after voyage costs. Standby consumed 17,368,338 GT, leaving **−10,699,058 GT** across the assignment before shared patrol. The company remained solvent thanks to other activity. In the prior build, the same claim earned 28,963 GT, other voyages earned 9,059,510 GT and standby cost 3,896,860 GT. Future tests should cap standby under explicit orders and measure the resulting ship utilization. Five replays cannot establish a survival rate or isolate the effect of one balance change.

## What the crew change

With ship, job and risk held fixed within each roster, selecting different fit leads on a risk-55 test changed the displayed full-success odds as follows. These are forecast ranges. The two rosters have different ships, histories and reputation, so comparing their absolute scores does not measure training alone.

| Job | Recovered Kittiwake, seed 50 | Mining career on day 10,951 |
|---|---:|---:|
| Freight | 46–60% | 72–94% |
| Survey | 58–71% | 83–95% |
| Mining | 48–61% | 70–86% |

- Ten effective points in the relevant skill add 4.5 percentage points before rounding and caps. Ten in captain command add two. Freight can benefit from both. Credentials, morale, readiness and equipment also matter.
- For risk 50 or higher on ordinary long-campaign flagship and independent captain jobs, and processed deliveries, a different fit specialist with at least 65 effective skill and fatigue below 70 can save a partial result. At 95% full success, an uncovered miss gives 1% partial and 4% total failure. A rested backup changes that to 4% partial and 1% total failure. Other mission-specific resolution systems keep their own rules.
- Processing uses the highest fit score aboard, 80% engineering and 20% command. At 45, 65 and 85 each lot gains another unit. An expert can turn a three-lot order of 60 food into 51 provisions instead of 42.
- Meals use ten food plus the packing fee for ten packs. Fresh trays cost 40 GT and last seven days with +1 morale. Dry bricks cost 90 GT and keep 180 days. Galley packs cost 350 GT and keep 45 days with +1 morale and −2 fatigue. A full serving takes one pack per four named crew per travel day. Packs supplement short voyages and count toward long-leg food. Water and bulk watch supplies remain separate. Only prepared ship meals have a shelf life. The cargo desk can stock another ship at the same berth.

The biggest remaining crew opportunity is giving relief specialists credit in the debrief and allowing a captain to train a replacement. The highest business priority is dispatching profitable batches under a return-margin floor and a maximum number of idle days.
