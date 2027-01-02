import { formatTallies as money } from '../currency.js';
import { companyOffer } from './CompanyWork.js';
import { portPanorama } from './WorldArt.js';
import { portraitIdentity } from '../engine/Appearance.js';
import { avatar } from './art.js';
import { investigationPanel, profileLink } from './IntelligenceUI.js';
import { COMPANY_OFFICES } from '../data/companyOffices.js';
import { RIVAL } from '../data/reach.js';
import { jobBoundary } from '../engine/Characters.js';
import { bestRole } from '../engine/Growth.js';
import { careQuote } from '../engine/PortCare.js';
import { trainingView } from '../engine/CrewCareer.js';
import { pronounsOf } from '../data/derelict.js';
import { ARCLIGHT_DECK, COLUMNS, ROWS, TILE, STOPS, beside, deckPath, paintDeck, stopAt, walkable } from './DeckArt.js';
import { STATION_DECKS } from './StationDecks.js';

export const MARROW_GREETING = 'intro-marrow';
export const canVisitDeck = (s) => Object.hasOwn(STATION_DECKS, s.ship.location) && !s.ship.travelPlan && !s.isOver;

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const DIRECTION = {
  up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0]
};
const MOVE_KEYS = {
  ArrowUp: 'up', w: 'up', ArrowLeft: 'left', a: 'left',
  ArrowDown: 'down', s: 'down', ArrowRight: 'right', d: 'right'
};

// Put real applicants near the people who know them. Never seal a doorway
// or cut off a counter, even when the player is standing in the room.
export function withApplicants(deck, hosts, candidates, player = deck.airlock) {
  const stops = [...hosts];
  const layout = { ...deck, stops };
  const width = deck.plan[0].length;
  const key = (x, y) => y * width + x;
  const directions = Object.values(DIRECTION);
  function connected() {
    const queue = [deck.airlock];
    const seen = new Set([key(deck.airlock.x, deck.airlock.y)]);
    for (const { x, y } of queue) {
      for (const [dx, dy] of directions) {
        const id = key(x + dx, y + dy);
        if (!seen.has(id) && walkable(x + dx, y + dy, layout)) {
          queue.push({ x: x + dx, y: y + dy });
          seen.add(id);
        }
      }
    }
    return seen.has(key(player.x, player.y)) &&
      stops.every(({ x, y }) => directions.some(([dx, dy]) => seen.has(key(x + dx, y + dy))));
  }
  for (const applicant of candidates) {
    const { c, index } = applicant;
    const present = stops.find(p => p.portrait === c);
    if (present) {
      present.recruit = true;
      continue;
    }
    const duty = c.attributes && bestRole(c).id;
    const workplace = { engineer:'dock', captain:'contracts', pilot:'sim', security:'navy' }[duty];
    const host = hosts.find(p => c.rescueMemory ? p.pool === 'rescue' || p.care :
      p.named?.includes(c.characterId) || p.trades?.includes(c.archetype)) ??
      hosts.find(p => p.id === workplace || (duty === 'engineer' && p.id === 'teo')) ??
      hosts.find(p => p.pool === 'general' || p.id === 'bar') ?? hosts[index % hosts.length];
    const spots = [];
    deck.plan.forEach((row, y) => [...row].forEach((_, x) => {
      if (!walkable(x, y, layout) || (x === player.x && y === player.y) ||
          (x === deck.airlock.x && y === deck.airlock.y)) return;
      const score = Math.abs(x - host.x) + 2 * Math.abs(y - host.y) +
        (stops.some(p => beside(p, { x, y })) ? 4 : 0) + (y === 1 ? 4 : 0);
      spots.push({ x, y, score });
    }));
    const seed = portraitIdentity(c).seed;
    for (const { x, y } of spots.sort((a,b) => a.score - b.score)) {
      stops.push({ x, y, applicant, recruit: true, portrait: c, name: c.name, room: host.room,
        id: 'applicant-' + seed + '-' + index, color: ['#eaa267','#72daca','#b59de8'][seed % 3] });
      if (connected()) break;
      stops.pop();
    }
  }
  return stops;
}

export function stationDirectory(s){
  if(!canVisitDeck(s)||s.comeback.job)return [];
  const pool=s.recruitSystem===s.ship.location?s.company.availableCrew.map((c,index)=>({c,index})):[];
  return stationPeople(s,pool,STATION_DECKS[s.ship.location]).filter(p=>p.id&&p.name);
}

function stationPeople(s, candidates, deck) {
  if (deck !== ARCLIGHT_DECK) return deck.stops.map((stop) => {
    const speaker = stop.speaker && candidates.find(({ c }) => c.characterId === stop.speaker)?.c;
    return { ...stop, name: speaker?.name ?? stop.name, portrait: speaker, greeting: speaker ? stop.presentGreeting : stop.greeting };
  });
  const teo = candidates.find(({ c }) => c.characterId === 'teo')?.c;
  const names = {
    office: COMPANY_OFFICES.vesta.contact,
    dessa: s.reach.rival.status === 'gone' ? 'Iona Pell' : RIVAL.owner,
    teo: teo ? 'Teo Brannock' : 'Ruth Anik',
    bar: 'Vik Serrat',
    clinic: 'Nurse Lale Venn',
    dock: 'Dockmaster Nia Soren',
    contracts: 'Clerk Em Orlov',
    market: 'Chandler Evi Chan'
  };
  return STOPS.map((stop) => ({ ...stop, name: names[stop.id], portrait: stop.id === 'teo' ? teo : null }));
}

function link(label, tab) {
  return `<button type="button" class="btn-secondary" data-action="goto-tab" data-arg="${tab}">${label}</button>`;
}

import {states,authority} from '../data/sovereigns.js';
import {systemById as portIds} from '../data/systems.js';
import {orbital,insignia} from './Heraldry.js';
export class StationDeck {
  constructor(root, onGreeting) {
    this.root = root;
    this.onGreeting = onGreeting;
    this.deck = ARCLIGHT_DECK;
    this.reset();
    root.innerHTML = `
      <header class="deck-head">
        <div class="pier-mark"></div><div><h2></h2><p>Public deck</p></div>
        <button type="button" data-action="goto-tab" data-arg="bridge">Back to Bridge</button>
      </header>
      <div class="deck-layout">
        <div class="deck-play">
          <div class="deck-window" aria-hidden="true"></div>
          <div class="deck-viewport"><canvas width="${COLUMNS * TILE}" height="${ROWS * TILE}" tabindex="0" aria-label="Arclight Yard walking map" aria-describedby="deck-instructions"></canvas></div>
          <div class="deck-controls">
            <div class="deck-pad" role="group" aria-label="Walk a step">
              <button type="button" data-step="up" aria-label="Walk up">▲</button>
              <button type="button" data-step="left" aria-label="Walk left">◀</button>
              <button type="button" data-step="down" aria-label="Walk down">▼</button>
              <button type="button" data-step="right" aria-label="Walk right">▶</button>
            </div>
            <button type="button" class="deck-zoom" aria-pressed="false">Zoom</button>
            <button type="button" class="deck-talk" disabled>Talk</button>
          </div>
          <p id="deck-instructions">Gold marks you. Mint marks available crew. Tap a person or directory entry to walk over. Keyboard uses arrows or WASD and E to talk.</p>
        </div>
        <aside class="deck-aside">
          <section class="deck-conversation" aria-label="Deck conversation"></section>
          <nav aria-label="Arclight directory"><h3>Port directory</h3><ul class="deck-directory"></ul></nav>
        </aside>
      </div>`;
    this.canvas = root.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.viewport = this.canvas.parentElement;
    const zoom = root.querySelector('.deck-zoom');
    zoom.addEventListener('click', () => {
      const enlarged = this.viewport.classList.toggle('enlarged');
      zoom.setAttribute('aria-pressed', String(enlarged));
      zoom.textContent = enlarged ? 'Fit' : 'Zoom';
      this.draw();
    });
    this.talk = root.querySelector('.deck-talk');
    this.dialogue = root.querySelector('.deck-conversation');
    this.directory = root.querySelector('.deck-directory');
    this.talk.addEventListener('click', () => this.interact(this.nearby()));
    this.canvas.addEventListener('keydown', (e) => this.onKey(e));
    this.canvas.addEventListener('click', (e) => this.onMapClick(e));
    root.addEventListener('click', (e) => {
      const direction = e.target.closest('[data-step]')?.dataset.step;
      if (direction) {
        this.pause();
        this.move(direction);
      }
      const stop = e.target.closest('[data-stop]')?.dataset.stop;
      if (stop) this.visitStop(stop);
    });
  }

  pause() {
    clearTimeout(this.timer);
  }

  visitStop(id) {
    const person = this.people?.find((item) => item.id === id);
    if (person) this.go(person, person);
  }

  reset() {
    this.pause();
    this.player = { ...this.deck.airlock, player: true, color: '#5cd4de', hair: '#372c4a', facing: 'up', step: 0 };
    this.speaking = null;
  }

  focus() {
    this.canvas.focus({ preventScroll: true });
  }

  render(s) {
    this.session = s;
    const deck = STATION_DECKS[s.ship.location];
    if (this.deck !== deck) {
      this.deck = deck;
      this.reset();
    }
    if (this.root.querySelector('h2').textContent !== deck.name) {
      this.root.querySelector('h2').textContent = deck.name;
      this.root.querySelector('.deck-head p').textContent = deck.style.label + ' · ' + deck.deckName;
      this.root.style.setProperty('--port-ink', deck.style.accent);
      const g=states[authority[portIds[s.ship.location].region]];
      this.root.querySelector('.pier-mark').innerHTML=g?'<button data-action="atlas" data-arg="treaties|'+g.id+'" aria-label="'+g.name+' customs">'+orbital(g)+insignia(g,true)+'</button>':'';
      this.root.querySelector('.deck-window').innerHTML = portPanorama(deck.port);
      this.canvas.width = deck.plan[0].length * TILE;
      this.canvas.height = deck.plan.length * TILE;
      this.canvas.setAttribute('aria-label', `${deck.name} walking map`);
      this.directory.parentElement.setAttribute('aria-label', `${deck.name} directory`);
    }
    this.candidates = s.recruitSystem === s.ship.location ? s.company.availableCrew.map((c, index) => ({ c, index })) : [];
    this.people = withApplicants(deck, stationPeople(s, this.candidates, deck), this.candidates, this.player);
    this.layout = { ...deck, stops: this.people };
    if (this.speaking?.applicant) {
      this.speaking = this.people.find(p => p.portrait === this.speaking.portrait && beside(this.player,p)) ?? null;
    }
    const directory = [...this.people].sort((a,b) => Number(!!b.recruit) - Number(!!a.recruit)).map((person) => `<li><button class="${person.recruit ? 'seeking-berth' : ''}" type="button" data-stop="${person.id}"><span>${person.recruit ? 'Hire · ' : ''}${esc(person.room)}</span><small>${esc(person.name)}</small></button></li>`).join('');
    if (this.directoryHtml !== directory) {
      this.directoryHtml = directory;
      this.directory.innerHTML = directory;
    }
    this.renderConversation();
    this.draw();
  }

  nearby() {
    const [dx, dy] = DIRECTION[this.player.facing];
    return this.people.find(({ x, y }) => x === this.player.x + dx && y === this.player.y + dy)
      ?? this.people.find((person) => beside(this.player, person));
  }

  draw() {
    if (this.viewport.classList.contains('enlarged')) {
      const x = (this.player.x + 0.5) / this.deck.plan[0].length * this.canvas.clientWidth;
      this.viewport.scrollLeft = x - this.viewport.clientWidth / 2;
    }
    const nearby = this.nearby();
    if (this.ctx) paintDeck(this.ctx, this.player, this.people, nearby, this.deck);
    this.talk.disabled = !nearby;
    this.talk.textContent = nearby ? `Talk to ${nearby.name}` : 'Talk';
  }

  move(direction) {
    const [dx, dy] = DIRECTION[direction];
    const { x, y, step } = this.player;
    const next = { x: x + dx, y: y + dy };
    this.player.facing = direction;
    if (walkable(next.x, next.y, this.layout)) {
      Object.assign(this.player, next, { step: 1 - step });
      if (this.speaking && !beside(this.player, this.speaking)) {
        this.speaking = null;
        this.renderConversation();
      }
    }
    this.draw();
  }

  onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const direction = MOVE_KEYS[key];
    if (direction) {
      e.preventDefault();
      this.pause();
      this.move(direction);
    } else if ((key === 'e' || key === 'Enter') && !e.repeat) {
      e.preventDefault();
      this.pause();
      this.interact(this.nearby());
    }
  }

  onMapClick(e) {
    const hit = this.canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - hit.left) * this.deck.plan[0].length / hit.width);
    const y = Math.floor((e.clientY - hit.top) * this.deck.plan.length / hit.height);
    const person = stopAt(x, y, this.layout);
    this.focus();
    if (person || walkable(x, y, this.layout)) this.go({ x, y }, person);
  }

  go(target, person) {
    this.pause();
    const route = deckPath(this.player, target, Boolean(person), this.layout);
    let index = 0;
    const walk = () => {
      const next = route[index++];
      if (!next) {
        if (person && beside(this.player, person)) this.interact(this.people.find(({ id }) => id === person.id));
        return;
      }
      const direction = next.x > this.player.x ? 'right' : next.x < this.player.x ? 'left'
        : next.y > this.player.y ? 'down' : 'up';
      this.move(direction);
      this.timer = setTimeout(walk, 75);
    };
    walk();
  }

  interact(person) {
    if (!person) return;
    this.speaking = person;
    this.player.facing = Object.keys(DIRECTION).find(dir => {
      const [dx,dy] = DIRECTION[dir];
      return this.player.x+dx === person.x && this.player.y+dy === person.y;
    }) ?? this.player.facing;
    this.draw();
    this.renderConversation();
    if (person.id === 'dessa' && this.session.pendingEvent?.id === MARROW_GREETING) {
      this.onGreeting();
    } else {
      this.dialogue.querySelector('h3')?.focus();
    }
  }

  recruitCards(candidates) {
    const s = this.session;
    return candidates.map(({ c, index }) => {
      const pay = s.crewDailyPay(c);
      const role = bestRole(c);
      const blocker = s.guard()?.message ?? (s.company.crew.length >= s.ship.maxCrew ? 'Every bunk is taken.'
        : s.company.cash < pay ? 'Insufficient cash for the signing bonus.' : '');
      const boundary = jobBoundary(c);
      return `<li>
        <div class="intel-person">${avatar(c, 68)}<div><strong>${esc(c.name)}</strong><span>${c.pronouns ? esc(pronounsOf(c).label) + ' · ' : ''}${esc(c.archetype)} · ${esc(role.name)} ${role.rating}</span></div></div>
        ${c.pitch || c.rescueMemory ? `<p>${esc(c.pitch ?? c.personalHistory)}</p>` : ''}
        ${boundary ? `<p>${esc(boundary)}</p>` : ''}
        ${c.traits.length ? `<span>${esc(c.traits.join(' · '))}</span>` : ''}
        <span>${money(pay)}/day · ${money(pay)} to sign</span>
        <button type="button" class="btn-secondary" data-action="hire" data-arg="${index}" ${blocker ? 'disabled' : ''}>Hire ${esc(c.name)}</button>
        ${blocker ? `<p>${esc(blocker)}</p>` : ''}
      </li>`;
    }).join('');
  }

  renderConversation() {
    const person = this.people.find(({ id }) => id === this.speaking?.id);
    const s = this.session;
    const blocked = Boolean(s.guard());
    let html;
    if (!person) {
      html = `<h3>Airlock to ${esc(this.deck.deckName.toLowerCase())}</h3><p>${esc(this.deck.welcome)}</p>`;
    } else if (person.applicant) {
      html = `<h3 tabindex="-1">${esc(person.room)} · Seeking a berth</h3><ul class="deck-recruits">${this.recruitCards([person.applicant])}</ul>`;
    } else {
      let line;
      let actions = '';
      let candidates = [];
      let offer = '';
      switch (person.id) {
        case 'office':
          line = 'The Cooperative buys for Vesta. We load the parts at New Canaan. Tell me what terms you can sail under.';
          actions = profileLink('company', 'vesta-farm', 'Open Vesta’s company profile');
          offer = companyOffer(s, s.getDirectWorkView().find(({ id }) => id === 'vesta'), { inOffice: true }) + investigationPanel(s, { inOffice: true });
          break;
        case 'dessa':
          line = s.reach.rival.status === 'gone'
            ? 'The Marrow office has closed. The Yard posts open freight on the station board.'
            : 'If Vesta calls, get back to them even when you can’t make the run. They remember who left them standing on the quay.';
          actions = link('View freight lanes', 'bridge') + profileLink('company', 'marrow', 'Open Marrow Line profile');
          break;
        case 'teo': {
          candidates = this.candidates.filter(({ c }) => c.characterId === 'teo');
          line = candidates.length
            ? 'Teodor Brannock. Teo, if we’re going to share a watch. Got anything with an engine that needs looking after?'
            : 'Teo isn’t taking offers here right now. I can send you through to the yard if you need work on your ship.';
          const hull = s.getRepairQuote('HULL');
          actions = link('Shipyard', 'shipyard');
          if (hull.damage) actions += `<button type="button" data-action="repair" data-arg="HULL" ${blocked || !hull.points ? 'disabled' : ''}>Patch hull (${money(hull.points * hull.costPerPoint)})</button>`;
          break;
        }
        case 'bar': {
          candidates = this.candidates.filter(({ c }) => !c.characterId && !c.rescueMemory);
          line = candidates.length ? 'Looking to fill a bunk? These are the people who’ve asked me to put their names up.' : 'Nobody’s left a name with me today.';
          const rest = s.getRestCost();
          actions = link('Crew tab', 'crew');
          actions += `<button type="button" data-action="rest" ${blocked || s.lastRestDay === s.day || s.company.cash < rest ? 'disabled' : ''}>${s.lastRestDay === s.day ? 'Shore leave used today' : `Shore leave (${money(rest)})`}</button>`;
          break;
        }
        case 'clinic':
          candidates = this.candidates.filter(({ c }) => c.rescueMemory);
          line = candidates.length
            ? 'These are the people you brought in who asked about a berth. Ask what work they’re comfortable taking before you sign.'
            : 'When a pickup asks about work aboard your ship, we’ll leave word here.';
          break;
        case 'dock': {
          line = 'Ship on the berth manifest? I can clear a fuel transfer. Yard handles anything that needs welding.';
          const capacity = s.getFuelCapacity();
          const fuel = Math.max(0, capacity - s.ship.fuel);
          actions = `<button type="button" data-action="refuel" ${blocked || !fuel ? 'disabled' : ''}>${fuel ? `Refuel at ${money(s.fuelPriceAt(s.ship.location))}/unit` : 'Tanks full'}</button>${s.currentSystem.yard ? link('Shipyard', 'shipyard') : ''}`;
          break;
        }
        case 'contracts':
          line = 'The public board is where most independent crews start. A freight broker might talk terms once they’ve seen you keep a schedule.';
          actions = link('Public contract board', 'contracts');
          break;
        case 'market':
          candidates = this.candidates.filter(({ c }) => c.characterId === 'alma');
          line = candidates.length
            ? 'Alma Jeong is at the end of the counter. Navy stores, years ago. Said she’d talk to a captain who lets the crew see the ration books.'
            : 'I can show you what’s on the shelves and what we’re paying for cargo. It changes with the last ship in.';
          actions = link('Open Market', 'market');
          break;
      }
      if (person.id === 'training' || (s.ship.location === 'arclight-yard' && person.id === 'dock')
        || (s.ship.location === 'kejik-gate' && person.id === 'sim')) {
        actions += link('Review crew and training', 'crew');
        if (s.officeRoster()?.ship.location === s.ship.location) actions += link('Company office', 'finances');
        actions += s.company.crew.map((member, index) => {
          const school = trainingView(s, s.ship, member);
          if (!school || school.blocker || school.course) return '';
          return `<button type="button" data-action="crew-training" data-arg="flagship|${index}|enroll" ${blocked ? 'disabled' : ''}>Enroll ${esc(member.name)} (${money(school.fee)})</button>`;
        }).join('');
      }
      if (person.id === 'clinic') {
        const care = s.company.crew.map((member, index) => {
          const quote = careQuote(s, s.ship, member);
          return quote ? `<button type="button" data-action="crew-care" data-arg="flagship|${index}" ${blocked || quote.blocker ? 'disabled' : ''}
            ${quote.blocker ? 'title="' + esc(quote.blocker) + '"' : ''}>Treat ${esc(member.name)} · ${money(quote.fee)}</button>` : '';
        }).join('');
        actions += care;
      }
      if (person.id === 'directory') actions += link('Public contract board', 'contracts') + link('Company registry', 'reach');
      if (this.deck !== ARCLIGHT_DECK) {
        candidates = this.candidates.filter(({ c }) => {
          if (c.rescueMemory) return person.pool === 'rescue';
          if (c.characterId) return person.named?.includes(c.characterId);
          return person.trades?.includes(c.archetype) || (person.pool === 'general' && !person.except?.includes(c.archetype));
        });
        line = person.greeting;
        if (person.company) offer = companyOffer(s, s.getDirectWorkView().find(({ id }) => id === person.company), { inOffice: true });
      }
      const heading = `<div class="intel-person">${avatar({ ...(person.portrait ?? {}), name: person.name }, 112)}<div><h3 tabindex="-1">${esc(person.name)}</h3><p class="deck-room">${esc(person.room)}</p></div></div>`;
      const roster = candidates.length ? `<ul class="deck-recruits">${this.recruitCards(candidates)}</ul>` : '';
      html = `${heading}<p>${esc(line)}</p>${actions ? `<div class="deck-actions">${actions}</div>` : ''}${roster}${offer}`;
    }
    if (this.conversationHtml !== html) {
      this.conversationHtml = html;
      this.dialogue.innerHTML = html;
    }
  }
}
