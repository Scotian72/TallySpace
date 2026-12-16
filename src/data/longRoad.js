export const LONG_ROAD = {
  archives: ['quorum-radio', 'archive-berth'],
  relay: 'ninefold-signal',
  fee: 450,
  sites: {
    'quorum-gap': {
      band: 'archive', from: 'signal-steps', to: 'quorum-radio',
      lead: 'Record the old Free Fleet handshake', detail: 'Three timed pulses and an encrypted harbor identifier. The civilian registry associates it with Long Road.'
    },
    'old-baseline': {
      band: 'archive', from: 'dawn-gauge', to: 'lantern-vault',
      lead: 'Record the old Free Fleet handshake', detail: 'A heading with a harbor identifier that repeats on the band the Kittiwake used. The heading leads to Longward’s receiver chain.'
    },
    'nine-receipts': {
      band: 'watch', from: 'far-berth', to: 'ninefold-signal',
      lead: 'Compare a present-day relay response', detail: 'The old call receives a reply timestamped this watch. Its transmitter is on the Ninefold relay chain.'
    },
    'light-of-return': {
      band: 'watch', from: 'last-survey', to: 'ninefold-signal',
      lead: 'Compare a present-day relay response', detail: 'A range keeper answers a weather check with the same closing phrase as the old recording. The range log gives the address of their watch desk.'
    }
  }
};

export const LONG_ROAD_CALL = {
  keeper: 'Amal Beaton',
  hail: 'Long Road, this is a ship on the old band. Is the porch light yours?',
  reply: 'It is on our watch. We keep the callsign. That voice you heard belongs to an evacuation tender. We play the recording for ships whose receivers still need it.',
  history: 'Beaton brings up a manifest. The tender took civilians and stragglers aboard during the Long Withdrawal. It left copies of their names at Ninefold so families could trace each other. The last sheet records the tender heading out again with empty bunks. Beaton finishes the watch roll and leaves the receiver open.'
};

export const LONG_ROAD_RESOLUTIONS = {
  chart: { label: 'Publish the bearings', detail: 'Share the relay coordinates and rescue protocol. Leave the family names sealed.' },
  archive: { label: 'Return the sealed copy', detail: 'Ask the Longward keepers to preserve the record at Ninefold and answer families in private.' }
};
