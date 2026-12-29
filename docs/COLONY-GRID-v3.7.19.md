# Colony works · v3.7.19

## First extension

From the Bridge open a settled frontier project's **District map**. The landing hub at A1 supplies 12 MW. Seven plots start connected. Previous saves receive connections to existing buildings and enough extra capacity to keep the old layout working.

1. Select B3 and choose **Lay all services**. A new shared corridor costs 1,600 GT, four metals and two parts. Its road, cable and pipe go live tomorrow. Each line can also run independently. Extend only from a live neighbour across a shared edge.
2. Build on the road. The plot stays available above the lines. Try a solar array on sunny B2 for 10 MW, compared with 6 elsewhere. Solar needs road and power connections. Other districts also need a pipe. Water comes from actual surface stores. Pipes model reach, with no separate pressure or volume limit.
3. Open **Roads**, **Power** or **Water** to trace each network. A red branch is isolated. Inspect a line before removing it. Rebuilding costs time and materials. The grid reserves power for homes and essential services first. Pause a processor to release power, workers and its ore reservation.
4. Pair housing on C1 with a staffed farm on B1. Keep a farm, grow beds, clinic or infirmary adjacent and active heavy industry away. Growth needs an online station, live utilities, no shortages, 60% health, 65% habitat and 65% approval. At 16 residents the first seven qualifying days grow a neighbourhood. From 24 residents, 14 further qualifying days grow a town centre. Each stage adds four beds. Immigration and booked flights still provide the people. Broken connections halt growth, lower approval and suspend automatic arrivals. Residents keep existing beds.
5. Open a shaft on rock to supply workshops and foundries. It takes three workers, four MW, two water and one part to lift up to 12 ore every three days. Veins are finite even if a shaft is cleared. The existing quarry continues its own small output. The extraction switch controls both. Excess ore can travel up by shuttle and sell on fleet returns. The production log counts material actually stored by that building since this version or its construction, whichever is later.

## Design references

[Cities: Skylines II](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/city-services-districts-policies) connects a street network with utilities. Here a player can share a corridor or lay an independent branch. [Captain of Industry](https://store.steampowered.com/app/1594320/Captain_of_Industry/) links extraction, processing and external trade. Here orbital shuttles compete with local processors for the same ore. The grid and art are original.

## Verification

The UG suite exercises costs, pending lines across reload, a disconnected branch, solar capacity, lost approval, both growth stages, saved production, old saves and partial extraction from a depleted vein. The first trial exposed a forecast that modified real mines, factories and housing. Forecasts now copy those records. UG6 checks repeated forecasts leave the live colony unchanged.

Three 30-day simulations used the same staged 44-person Lark Sluice save with a stocked station, two shafts including one under construction, a separate quarry, workshop and foundry. Each reloaded midway. No manual restocking after launch.

| A3 cable | A3 ore lifted | All ore processed locally | Final health | Days short |
| --- | ---: | ---: | ---: | ---: |
| Connected | 48 | 44 | 100% | 0 |
| Cut throughout | 0 | 56 | 100% | 0 |
| Rebuilt after ten days | 12 | 24 | 100% | 0 |

The powered shaft filled its ore bins and competed for workers. Cutting it left more labour for processing ore from other sources. Restoring power restored competition for those workers. These are production trials with a prepared settlement and cash reserve. They do not establish long-term profitability.

Chrome ran the offline build at 320, 390 and 1366 CSS pixels. Browser checks included extending B3 on day 44, advancing to day 45, building solar, toggling a mine and cutting a cable. The gallery includes staged layouts and actual production reports. No physical phone was connected.
