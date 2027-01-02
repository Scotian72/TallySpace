import { ARCLIGHT_DECK } from './DeckArt.js';
import { systemById } from '../data/systems.js';
import { portStyle } from './WorldArt.js';
import { missingDecks, CAMPUS_DECKS, OUTER_DECKS } from './OuterDecks.js';

export const STATION_DECKS = {
  ...OUTER_DECKS,
  ...CAMPUS_DECKS,
  'arclight-yard': ARCLIGHT_DECK,
  'hollow-drift': {
    name: 'Hollow Drift', deckName: 'Tank Concourse',
    welcome: 'The Second Shift is open above the freight stair. The aid room keeps a berth list for people brought in off the lane.',
    airlock: { x: 10, y: 11 }, floor: 'rust',
    plan: [
      '######################',
      '#..........#.........#',
      '#.ccc......#...rrm...#',
      '#..t.......#.........#',
      '#.......t............#',
      '###..##########..#####',
      '#....................#',
      '#....................#',
      '####..#####...###..###',
      '#.........#..........#',
      '#.........#...bbb....#',
      '#....................#',
      '######################'
    ],
    rooms: [
      { area: [1, 1, 10, 4], tone: 'bar' },
      { area: [12, 1, 20, 4], tone: 'repair' },
      { area: [12, 9, 20, 11], tone: 'clinic' }
    ],
    signs: [['SECOND SHIFT', 2, 0, 'bar'], ['DOCK', 17, 0, 'rust'], ['CONTRACTS', 1, 8, 'dispatch'], ['AID ROOM', 16, 8, 'clinic']],
    doors: [[3, 5, 2], [15, 5, 2], [4, 8, 2], [17, 8, 2]],
    stops: [
      { id: 'bar', room: 'The Second Shift Tavern', name: 'Rin Farrow', x: 6, y: 3, color: '#d07a58', hair: '#452b39',
        named: ['nadia'], pool: 'general', greeting: 'Pull up a stool. I’ve got riggers between shifts and hands who used to work security. They’ll tell you their own rates.' },
      { id: 'dock', room: 'Tank Control', name: 'Lenn Caro', x: 17, y: 3, color: '#c0a986', hair: '#6e493a',
        greeting: 'Give me your berth number and I’ll open the tank valve. Keep the line clear for the slag hauler.' },
      { id: 'contracts', room: 'Job Exchange', name: 'Ilo Parry', x: 6, y: 10, color: '#97a9d9', hair: '#403044',
        greeting: 'Cargo and tug work are on the exchange. Clients pull their own listings when someone comes to collect.' },
      { id: 'clinic', room: 'Visitors’ Aid Room', name: 'Mina Kwon', x: 17, y: 9, color: '#91bbae', hair: '#59424c',
        pool: 'rescue', greeting: 'A few people come through here with their whole life in a suit bag. Anyone you brought in who wants a berth can leave word with me.' }
    ]
  },
  'kejik-gate': {
    name: 'Kejik Gate Terminal', deckName: 'Old Patrol Annex',
    welcome: 'The decommissioned service post is down the watch corridor. The old training booth still takes tokens. Public work is posted by Gate Control.',
    airlock: { x: 2, y: 6 }, floor: 'navy',
    plan: [
      '######################',
      '#........#...........#',
      '#.mmm....#..rrmm.....#',
      '#........#...........#',
      '###..######.....######',
      '#....................#',
      '#....................#',
      '######..######..######',
      '#.........#..........#',
      '#.ccc.....#..cct.....#',
      '#....................#',
      '######################'
    ],
    rooms: [
      { area: [1, 1, 8, 3], tone: 'office' },
      { area: [10, 1, 20, 3], tone: 'navy' },
      { area: [1, 8, 9, 10], tone: 'dispatch' },
      { area: [11, 8, 20, 10], tone: 'bar' }
    ],
    signs: [['SIM BOOTH', 1, 0, 'office'], ['OLD SERVICE POST', 12, 0, 'navy'], ['GATE CONTROL', 5, 7, 'dispatch'], ['WATCH BELL', 16, 7, 'bar']],
    doors: [[3, 4, 2], [11, 4, 5], [6, 7, 2], [14, 7, 2]],
    stops: [
      { id: 'navy', room: 'Old Navy Service Post', name: 'Quartermaster Ren Iles', x: 16, y: 3, color: '#829fc5', hair: '#453b52',
        named: ['remy'], trades: ['Ex-Navy Officer', 'Veteran Pilot'], greeting: 'The navy took the insignia off the wall. It left the people. The ones who want civilian work list their rates here.' },
      { id: 'sim', room: 'Retired Simulator Booth', name: 'Simulator Attendant Len Yeh', x: 5, y: 3, color: '#d9ae75', hair: '#3f3246',
        named: ['juno'], speaker: 'juno', greeting: 'The old approach simulator still lights up. The apprentices run it until the tokens run out.',
        presentGreeting: 'I can fly the old gate approach by heart. A real helm’s a different thing. If you can give me the hours, I’ll put them in.' },
      { id: 'contracts', room: 'Gate Control', name: 'Controller Gil Arun', x: 7, y: 9, color: '#ad9ddd', hair: '#3b3b56',
        greeting: 'Civil listings are on this side of the window. Gate clearances still go through the Bridge.' },
      { id: 'bar', room: 'The Watch Bell Tavern', name: 'Sal Eno', x: 17, y: 9, color: '#dd936f', hair: '#655146',
        pool: 'general', except: ['Ex-Navy Officer', 'Veteran Pilot'], greeting: 'Most of the late watch comes in here when the booth closes. A few are looking for a different ship.' }
    ]
  },
  'penny-ferry': {
    name: 'Penny Ferry Terminal', deckName: 'Co-op Landing',
    welcome: 'The clinic is across the ferry waiting room. Find the dispatch desk on the other side of the loading ramp.',
    airlock: { x: 11, y: 12 }, floor: 'ferry',
    plan: [
      '#######################',
      '#.........#...........#',
      '#.bbb.....#..cccc.....#',
      '#.....................#',
      '#.....................#',
      '####..#########..######',
      '#.....................#',
      '#.....................#',
      '#.....................#',
      '###..############..####',
      '#.........#...........#',
      '#..ctt....#..mmrr.....#',
      '#.....................#',
      '#######################'
    ],
    rooms: [
      { area: [1, 1, 9, 4], tone: 'clinic' },
      { area: [11, 1, 21, 4], tone: 'dispatch' },
      { area: [1, 10, 9, 12], tone: 'bar' },
      { area: [11, 10, 21, 12], tone: 'repair' }
    ],
    signs: [['AID CLINIC', 2, 0, 'clinic'], ['FERRY DESK', 15, 0, 'dispatch'], ['WAITING ROOM', 0, 9, 'bar'], ['LOAD BOARD', 18, 9, 'ferry']],
    doors: [[4, 5, 2], [15, 5, 2], [3, 9, 2], [17, 9, 2]],
    stops: [
      { id: 'clinic', room: 'Penny Ferry Aid Clinic', name: 'Nurse Kit Anwar', x: 6, y: 3, color: '#99c4a6', hair: '#3e4e56',
        trades: ['Frontier Medic'], pool: 'rescue', company: 'pilgrim',
        greeting: 'The ward takes people off the ferries and off the distress tugs. I keep the list of medics between berths, too. Ask them what work they’ll take.' },
      { id: 'training', room: 'Ferry Ward Training Pier', name: 'Instructor Farah Savoie', x: 8, y: 3, color: '#91b5d1', hair: '#394451',
        greeting: 'On a patient transfer, the first officer runs the handoff. We practice with the ward crew before anyone takes a stretcher down the ramp.' },
      { id: 'ferry', room: 'Ferry Dispatch', name: 'Dispatcher Len Fong', x: 16, y: 3, color: '#cbb273', hair: '#4c3453',
        named: ['sela'], speaker: 'sela', trades: ['Gate Technician'], greeting: 'Most of our deckhands already have a rota. The gate techs on the loose sheet are taking offers.',
        presentGreeting: 'Sela Mercer. I’ve still got a copy of the old departures board. Tell me how your company keeps a berth open when the fuel tender is late.' },
      { id: 'bar', room: 'The Waiting Room Café', name: 'Maja Durran', x: 5, y: 10, color: '#e19172', hair: '#4a3d5b',
        pool: 'general', except: ['Frontier Medic', 'Gate Technician'], greeting: 'There’s always one more pot when the late ferry comes in. These people are between ships.' },
      { id: 'contracts', room: 'Co-op Load Board', name: 'Clerk Orin Dast', x: 18, y: 11, color: '#82aed1', hair: '#5c403a',
        greeting: 'These are the public runs. If the aid station needs a carrier in a hurry, the clinic also handles its direct bookings.' }
    ]
  }
};

Object.assign(STATION_DECKS, missingDecks(STATION_DECKS));
for (const [id, deck] of Object.entries(STATION_DECKS)) {
  deck.port = systemById[id];
  deck.style = portStyle(deck.port);
}
