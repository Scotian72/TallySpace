# 100 changes in the dry dock and colony watch

This is a release checklist. It counts discrete player-facing changes, artwork and test-player behaviour. Related changes share implementation and regression coverage. The individual hulls and component icons are grouped by feature. [Play guide, tests and limitations](DRYDOCK.md).

## Hull art and recognition

1. Give all 17 buildable or recoverable frame families their own overhead silhouette.
2. Separate the carrier’s long launch rails from the compact flight-deck hull.
3. Show exterior freight racks on the bulk transports.
4. Give the tractor its own towing booms and recovery fixtures.
5. Move the mounting points to match each hull family.
6. Render gantry light and contact shadows to separate raised plating.
7. Light ships in transit under cold running lights.
8. Give stationary ship inspections a low-sun view.
9. Switch critical hulls to emergency lighting automatically.
10. Keep ship art available offline without an external image host.

## Fitting a ship

11. Select systems by pressing their mounts on the ship.
12. Provide named buttons for the same mounts on a narrow screen.
13. Show the active mount both on the drawing and in the list.
14. Show hull silhouettes in the frame catalogue.
15. Show physical length and tier with each frame.
16. Draw a distinct pixel icon for each of the 62 component choices.
17. Display component tier and fitting-point cost before selection.
18. Show power draw by component and output by reactor.
19. Show the price difference before swapping a component.
20. Show fitting and power overages immediately.

## Planning and refit

21. Show cargo, bunks and speed alongside the current build price.
22. Preview fuel capacity and consumption changes separately.
23. Preview changes in damage taken.
24. Preview the number of small craft racks.
25. Preview ordnance, drone and probe capacity changes.
26. Keep yard and clearance requirements visible before purchase.
27. Undo draft changes, including preset changes.
28. Redo changes until the player starts a different branch.
29. Jump from the fitting board to the actual order and deposit.
30. Keep ordinary component selectors available as a quick alternative.

## Service and flight decks

31. Preview a refit on the flagship drawing before paying.
32. Show the actual component quote and work time.
33. Book the selected refit through the yard and keep it through reload.
34. List the systems installed on the flagship by compartment.
35. Show fleet ships with their actual fittings.
36. Mark worn and critically damaged compartments separately.
37. Match utility shop art to the corresponding equipment on board.
38. Give the Flint a single cockpit, two engines and twin gun pods.
39. Give the Gull a paired cabin, rescue lockers and a sensor boom.
40. Show hull scars and emergency lighting on damaged carrier craft.

## Decisions on the flight line

41. Show the pilots actually assigned to each flight.
42. Show the systems officer beside the pilot on crewed utility craft.
43. Keep portraits visible on a local sortie.
44. Show individual aircrew fatigue.
45. Show separate hull and fuel gauges for small craft.
46. Show fuel burn per flight day.
47. Show the recovery reserve explicitly.
48. Calculate the day a flight can get back if recalled now.
49. Compare fuel on immediate recall against staying on mission.
50. Require opening a risk warning before extending a watch into the reserve.

## Crew identity and kit

51. Choose portrait backgrounds from stable appearance data.
52. Give human crew individually seeded details such as scars, glasses and caps.
53. Show older crew with greying hair.
54. Show visible fatigue on overworked human crew.
55. Let expressions reflect low morale.
56. Use role colours to distinguish watch assignments.
57. Reflect protective equipment on the portrait.
58. Distinguish standard and salvaged crew equipment by material and trim.
59. Draw all 12 personal gear items in the company locker.
60. Use the matching illustration when issuing or returning equipment.

## Keeping an isolated station alive

61. Let surface crews restart an idle depot by delivering essential supplies.
62. Keep four days of resident food and water on the surface during relief.
63. Hold enough medicine for two rounds of treatment.
64. Keep spare surface parts and outstanding emergency supplies back.
65. Respect inbound cargo when calculating orbital storage room.
66. Charge relief flights fuel and the normal shuttle turnaround.
67. Keep relief flights grounded for unpaid staff or unsafe docking.
68. Exclude commercial freight and ore from emergency flights.
69. Simulate emergency lifts in the surface forecast.
70. Explain when fuel, arrears or damage are blocking the next flight.

## Supply planning and construction

71. Request a materials kit for a specific building without ordering construction.
72. Raise the import target for the requested parts and metals.
73. Allow two extra units for maintenance, within storage capacity.
74. Preserve a building request when loading a save.
75. Clear an outstanding request or replace it with another building.
76. Clear the request when the matching building starts.
77. Keep paused imports paused even with an active request.
78. Let the station workshop replenish the protected parts reserve.
79. Use the higher protected stock targets when company ships load.
80. Show quantities needed, on hand and the construction price together.

## Governor authority

81. Delegate maintenance separately from building and freight.
82. Set a 28-day repair cap of 1,800, 4,500 or 9,000 GT.
83. Keep spent funds counted through budget changes and reloads.
84. Return repairs to manual control when the governor leaves.
85. Respect both the company reserve and the local cash floor.
86. Use real parts and the ordinary repair ledger for station repairs.
87. Repair failed local systems with resident supplies, even during an outage.
88. Leave outside aid commitments to the player.
89. Record the official’s repair decisions and the reason a repair is waiting.
90. Prioritize emergency tenders over empty warehouse space.

## Supply watch and evaluation

91. Compare orbital stock, surface stock and inbound cargo in one view.
92. Show routine consumption coverage in days, including booked settlers.
93. Distinguish food, water, medicine, parts, metals and fuel with pixel art.
94. Open the warning panel automatically when the station needs attention.
95. Invite bids directly for an uncovered shortage.
96. Offer repair actions from the shortage display.
97. Show how much of operating expense comes from freight and guard duty.
98. Scale automated freight lots to unmet needs and skip duplicate invitations.
99. Teach the test captain to request materials and conserve parts during settlement.
100. Test delegating freight and releasing suppliers while preserving a fuel run.
