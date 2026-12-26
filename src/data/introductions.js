// First meetings happen when the flagship uses a port. Replying creates no contract.
export const INTRODUCTIONS = [
  {
    id: 'intro-marrow', port: 'arclight-yard',
    eligible: (s) => s.reach.rival.status !== 'gone',
    title: 'Marrow Line at the Yard',
    text: ({ ctx }) => `${ctx.rivalOwner} catches you by the pressure doors while her crew readies a tug. “If you want Vesta freight, the farm keeps its own books. They remember the load you got there, and every load you left on the quay.” She puts out a hand.`,
    options: [
      { label: 'Shake her hand and exchange call signs', hint: 'Improve relations with Marrow Line',
        effects: { rivalRelation: 5 }, text: () => 'She gives you the company dispatch channel and goes back to her tug.' },
      { label: 'Tell her you plan to bid against her', hint: 'Cooler relations with Marrow Line',
        effects: { rivalRelation: -3 }, text: () => '“Then keep a copy of your receipts,” she says. “They’ll want to see them.”' },
      { label: 'Acknowledge her and get back to work',
        text: () => 'You add Marrow’s dispatch channel to the radio log. The pressure doors close and both crews get back to work.' }
    ]
  },
  {
    id: 'intro-cinder', region: 'cinder-belt',
    title: 'Windlass on the Cinder Channel',
    text: () => 'Windlass Freight answers the belt’s traffic call. Ember Wells loads ore, Tern Kilns makes plate, and Bellows takes delivery. “We cover work that falls off the board. If you can’t make a pickup, let the mill know before it cools.”',
    options: [
      { label: 'Send Tern your approach log', hint: 'Improve standing at Tern Kilns',
        effects: { standingAt: { id: 'tern-kilns', amount: 4 } },
        text: () => 'The weighmaster adds your approach bearings to the dispatch board. Tern signs for ore. The active pickup and carrier are on the Cinder Belt chart.' },
      { label: 'Ask what happens if you turn down a load',
        text: () => 'Windlass can take it after the deadline, if the lane is open. The chart keeps the carrier’s name and the delivery result.' },
      { label: 'Thank traffic control and clear the channel',
        text: () => 'Traffic leaves you to your own orders. Windlass keeps its place on the call sheet.' }
    ]
  },
  {
    id: 'intro-penny', port: 'penny-ferry',
    title: 'The Ferry Watch',
    text: () => 'The Pilgrim Ferry Cooperative asks which call sign to put on the arrivals board. Trays of medicine are stacked beside the waiting room. One drawer is marked Sela Mercer, with a hand-written note about a berth.',
    options: [
      { label: 'Ask which clinic could use a carrier',
        text: () => 'Little Haven makes medicine for Penny Ferry. When supplies run short, its tender appears on the Pilgrim chart. Look under Factory inputs to see what the clinic buys.' },
      { label: 'Ask about Mercer',
        text: () => 'Sela used to dispatch ferries here. If she’s still looking for a ship, she’ll be listed under Crew at this port.' },
      { label: 'Give the clinic hands a hand unloading', hint: 'A little crew fatigue, better standing at Penny Ferry',
        effects: { standing: 4, fatigue: 3 }, text: () => 'The duty nurse gets the cold boxes inside before the next ferry comes alongside.' },
      { label: 'Register your call sign and go about your business',
        text: () => 'The clerk pencils your ship onto the board and calls the next ferry.' }
    ]
  }
];

export const INTRODUCTION_EVENTS = INTRODUCTIONS.map(({ id, title, text, options }) =>
  ({ id, title, text, options, scripted: true, context: 'docked', weight: 0 }));
