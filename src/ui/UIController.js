import { historyView, expenseView } from '../engine/OperatingAccounts.js';
import { live as liveReport, replyForecast, stamp as mailStamp } from '../engine/Dispatches.js';
import { officeView } from '../engine/CompanyHQ.js';
import { companyRooms } from '../engine/Wardroom.js';
import { commandRoom, mountCommand, roomAction } from './CommandRoom.js';
import { boardDesk, boardNotice } from './BoardDesk.js';
import { legacyDesk, legacyNotice } from './LegacyDesk.js';
import { expansionPanel } from './ExpansionPanel.js';
import { dispatchPanel } from './DispatchPanel.js';
import { millControls, trainingNote } from './MillControls.js';
import { processingPanel, pantryLine } from './ProcessingPanel.js';
import { shiftPreview } from '../engine/ColonyDistricts.js';
import { regionalBrief, tacticalBrief } from './Operations.js';
import { dutyGoal } from '../engine/CrewCareer.js';
import { watchControls } from './WatchOrders.js';
import { manifestPanel } from './ManifestPanel.js';
import { distressFuel } from '../engine/FleetCalls.js';
import { plotConsole, plotInput, playTurn } from './TacticalUI.js';
import { helm, standingPanel, boardingAlert } from './CommandUI.js';
import { recordPanel } from './CompanyRecordUI.js';
// Renders a GameSession into the page. Buttons carry data-action attributes;
// one delegated listener hands them to main.js, which calls the engine,
// autosaves and re-renders. Nothing here changes game state directly.
import { carrierBranches, carrierOperation } from '../engine/CompanyMarket.js';
import {lines as industrialLines} from '../data/fabrication.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_TIERS } from '../data/companies.js';
import { companyOffer } from './CompanyWork.js';
import { informedBid, investigationPanel, profileLink, profilesPanel } from './IntelligenceUI.js';
import { tugPanel } from './TugUI.js';
import { SPECIALIST_CAREERS } from '../data/specialistWork.js';
import { regionalJobDirectory } from '../engine/SpecialistWork.js';
import { salvageCompanyPanel } from './SalvageCompanyUI.js';
import {screenPanel,recoveryPanel,refreshRecovery} from './PrizeControls.js';
import { boardingEstimate, convoyBoardingModal, crewEmergenciesPanel, salvageDeskPanel } from './SalvageDeskUI.js';
import { towCapacity } from '../engine/TugOperations.js';
import {rankingControl,personnelLabel,compareWatches} from './WatchComparison.js';
import {stations,mountDeck,jumpSection} from './DeckScenes.js';
import {counter,lotControl,refreshLot} from './CargoCounter.js';
import { previewOrders,orderConflicts } from './AccordDutyUI.js';
import { pilotNotes,refreshPassage } from './PilotNotesUI.js';
import {atlas,badge} from './Atlas.js';
import { stamp } from './PixelStamps.js';
import { MAP_LOOKUPS, searchMap } from './MapIndex.js';
import { DEPARTMENTS, suitability, SUBJECTS } from '../engine/Professions.js';
import { dossier, captainPlan, summary as crewSpecialty, profileLink as crewFileLink } from './Dossier.js';
import { newApplication } from '../engine/Forge.js';
import { forgeDesk, rivalNotice } from './ForgeDesk.js';
import { securityAlert } from './SecurityDesk.js';
import { dispatchDesk, mailMatch, mailShortcut, witnessAlert } from './DispatchDesk.js';
import { requestDesk, requestBanner, riskNote } from './RequestDesk.js';
import { payDesk, updateQuote } from './PayDesk.js';
import { negotiations } from '../engine/Employment.js';
import { PERSONNEL_FILTERS, personnelIndex } from './PersonnelIndex.js';
import { LONG_ROAD_CALL, LONG_ROAD_RESOLUTIONS } from '../data/longRoad.js';
import { CASH_RESERVE_DAYS, reserveBalance } from '../engine/CashPlan.js';
import { ITINERARY_LIMIT, pendingStops } from '../engine/DispatchItinerary.js';
import { planetaryOffice } from './PlanetaryOffice.js';
import { lockerIcon } from './LockerArt.js';
import { floraPanel } from './FloraPanel.js';
import { districtMap, services, landPanel, exhaust } from './DistrictMap.js';
import { teamLog } from './DeepSurveyPanel.js';
import { chartable, systemChart, chartIcons } from './SystemChart.js';
import { chartPosition, colonyHorizon, atlasWorld, atlasSky } from './WorldArt.js';
import { StationDeck, MARROW_GREETING, canVisitDeck } from './StationDeck.js';
import { CURRENCY_CODE, CURRENCY_PLURAL, formatTallies as money, formatSignedTallies as signed } from '../currency.js';
import { systems, systemById, systemsIn } from '../data/systems.js';
import { REGIONS, REGIONAL_WORK, GATES, GATE_RULES } from '../data/regions.js';
import { gateBetween, gateOnChart, gateBlocker, tollBlocker, isGateLane, isGateStation, regionOf } from '../engine/Regions.js';
import { BORDER, EXCHANGE } from '../data/contact.js';
import { chartKnown, contactTraffic, destinationAccess, isContactRegion } from '../engine/Contacts.js';
import { demandTraffic, fleetAssignment } from '../engine/Demand.js';
import { crewNameLocked } from '../engine/CrewNames.js';
import { jobKnown, reviewStatement, REVIEW_DAYS, safetyView } from '../engine/CrewSafety.js';
import { describeCrewJob, jobResponsibility } from '../engine/CrewJobMemory.js';
import { survivorBondNotes } from '../engine/SurvivorBonds.js';
import { jobBoundary, rescueMemoryLine, rescueNotice } from '../engine/Characters.js';
import { populationLink } from './IntelligenceUI.js';
import { species } from '../data/species.js';
import { specialistOf } from '../data/robotics.js';
import { CONTRACT_TYPES, CONTRACT_FAMILIES, MODULES, TRAIT_EFFECTS, DIFFICULTIES, LAW, familyOf } from '../data/rules.js';
import { describeModifierSources, formatEffect } from '../engine/Modifiers.js';
import { renderCareerDesk } from './ComebackUI.js';
import { REPAIR_LABELS } from '../engine/GameSession.js';
import * as Course from '../engine/Course.js';
import { GOODS, TRADE_RULES } from '../data/trade.js';
import { FACTIONS, FACTION_RULES } from '../data/factions.js';
import { ENCOUNTERS, APPROACHES, PLACES, PLACE_KINDS } from '../data/sectors.js';
import { battleScene, bridgeShip } from './BattleScene.js';
import { lastExchange } from '../engine/Combat.js';
import { badge as shipBadge,coloursForm } from './ShipColours.js';
import { rescueBoard, dockCommand, installedView, workshop, utilityIcon } from './Drydock.js';
import { avatar, icon, sectorMap, smallCraftProfile, shipSchematic, shipProfile, shipLook, typeBadge, conditionColor, securityColor, COMPARTMENT_LABELS } from './art.js';
import { FRAMES, COMPONENTS, COMPONENT_SLOTS, SHIP_CLASSES, SHIPYARD_RULES, FLEET_RULES } from '../data/shipyard.js';
import { designYardBlocker, hullClearance } from '../engine/Shipyard.js';
import { renderAssets } from './AssetsPanel.js';
import { accordsPanel, accordNotice } from './AccordsUI.js';
import { diplomacyPanel } from './DiplomacyUI.js';
import { streetPanel,streetNotice } from './StreetWarUI.js';
import { ringPanel,crateNotice } from './UnderworldUI.js';
import { brokerPanel,cargoNotice } from './BrokerUI.js';
import { breakEven } from '../engine/FrontierAccounts.js';
import { COLONY_RULES as landingRules } from '../data/frontierColony.js';
import { designOfficePanel, officeCommand, officeDraft } from './DesignOfficePanel.js';
import { WATCHES, MESS, COMPLEMENTS } from '../data/shipCompanies.js';
import { policies,populationReview,weeklyReview } from '../engine/CivicLife.js';
import { componentFit, hullTier, HULL_LAYOUTS, HULL_TIERS } from '../data/hullTiers.js';
import { BOARDING_ARMOUR, BOARDING_MODES, SURGE_CELL } from '../data/boardingGear.js';
import { capitalPanel, charterPanel, specialistMarket } from './CapitalPanel.js';
import { specialistPanel } from './SpecialistPanel.js';
import { fleetAcquisition, usedWatch, yardComparison } from '../engine/YardComparison.js';
import { assignmentCrew } from '../engine/AssignmentCrew.js';
import { watches } from '../engine/FleetUtilization.js';
import { millView } from '../engine/ResourceDesk.js';
import { millCard, careerCard, resourcePanel } from './ResourcePanel.js';
import { MINE_POLICIES, MINE_MARGINS, MINE_EXPOSURE } from '../data/mining.js';
import { headquartersView } from '../engine/Headquarters.js';
import { careerDateLabel, DAYS_PER_YEAR, ORBITAL_YEAR, SETTLEMENT_YEAR } from '../engine/Campaign.js';
import { DEFAULT_DESIGN, normalizeDesign, designStats, designOptions, averageCondition, shipAge, tradeInValue } from '../engine/ShipBuilder.js';
import { MAX_LEVEL, xpToNextLevel } from '../engine/CrewMember.js';
import { fieldPanel, personalEquipment } from './FieldUI.js';
import { CACHE_ODDS, equipmentOf } from '../data/fieldEquipment.js';
import { hireImpact } from '../engine/HireImpact.js';
import { SERVICE_DUTIES, TRAINING_PORTS } from '../data/crewCareer.js';
import { availableCommandReview, commandReadiness, trainingView } from '../engine/CrewCareer.js';
import { credentialView } from '../engine/CrewCredentials.js';
import { FIELD_ASSESSMENT } from '../data/crewCredentials.js';
import { careQuote } from '../engine/PortCare.js';
import { RISK_POLICIES, STAFFING, REPAIR_THRESHOLDS, CALL_POLICIES, focusBlocker, internalCaptainBlocker, recruitmentCash, shipJobCrew } from '../engine/Fleet.js';
import { focusLabel, focusOptionsFor } from '../data/companyWork.js';
import { TEMPERAMENTS, temperamentOf, trustLabel } from '../engine/FleetCalls.js';
import { REACH_RULES, RIVAL, CONDITIONS, standingLabel, relationLabel, rivalMood } from '../data/reach.js';
import { BID_TERMS, SERVICE_ROUTE, isCorridorTrial } from '../data/serviceRoutes.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { MINING_RULES, ORE_FIELDS } from '../data/mining.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { serviceAccounts } from '../engine/ServiceRoutes.js';
import { RECOVERY_PORTS, SHADOW_PORTS } from '../data/debtRecovery.js';
import { BATTLE_POLICIES, CAPTAIN_SPENDING_LIMITS, COMMAND_AUTHORITY, COMMAND_MANDATES, COMMAND_RISK_LIMITS, DISPATCH_MODES, FLEET_DISPATCH_MODES, FLEET_JOBS, FLEET_LOSS_POLICIES, MAX_DAILY_PAY_RATE, PATROL_RESPONSE, PAY_GRADES, REMOTE_SHIP_ORDERS, RESCUE_DUTIES, TASK_FLEET_RULES, TRAINING_ODDS_FLOORS, operatorHullLimit } from '../data/fleetCommand.js';
import { FLAGSHIP, FLEET_ROLES, formationLimit, formationPoints } from '../engine/FleetCommand.js';
import { POSTS, POST_IDS, OFFICER_RULES, potentialLabel } from '../data/officers.js';
import { postOf, rankOf, officerProgress, officerEffects, officersOf, potentialKnown, mentorshipOptions } from '../engine/Officers.js';
import { CHARACTERS, CHARACTER_BY_ID, RESCUE_RECRUIT } from '../data/characters.js';
import { PORT_RECRUITMENT, SURVIVOR_BERTH_DAYS } from '../data/crewArchetypes.js';
import { GROWTH_RULES, SKILLS, SKILL_LABELS, SKILL_SHORT as SKILL_ABBR } from '../data/growth.js';
import { roleRatings, bestRole, marketWage, valueLabel, specialtyNames, skillCeiling, practiceProgress } from '../engine/Growth.js';
import * as Derelict from '../engine/Derelict.js';
import { SKIFF, DERELICT_RULES, DERELICT_SYSTEMS, SYSTEM_ORDER, DERELICT_SALVAGE, DERELICT_LORE, pronounsOf } from '../data/derelict.js';

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
export { money };
const pct = (n) => `${Math.round(n)}%`;
const SKILL_SHORT = { command: 'Cmd', navigation: 'Nav', engineering: 'Eng' };
const titleCase = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const captainSpendOptions = () => [['', 'Company account'], ...CAPTAIN_SPENDING_LIMITS.map((value) => [value, `${money(value)}/day`])];

function crewPayRequest(s, crew, index, entry = null) {
  if (crew.leavingForPay) return '<p class="warning">Leaving for a better-paying berth at the next port.</p>';
  if (!crew.raiseAsk) return '';
  const rate = s.crewDailyPay(crew, entry);
  const arg = `${esc(entry?.id ?? FLAGSHIP)}|${index}`;
  const days = Math.max(0, GROWTH_RULES.raiseAnswerDays - (s.day - crew.raiseAsk.day));
  const disabled = s.isOver ? 'disabled' : '';
  return `<div class="raise-ask">
    <p><strong>Raise request</strong> · ${money(crew.raiseAsk.amount)}/day, up from ${money(rate)} · answer within ${days} day(s)${(crew.raiseRefusals ?? 0) >= 2 ? ' · refused twice' : ''}</p>
    <div class="controls">
      <button type="button" data-action="crew-pay" data-arg="${arg}|accept" ${disabled}>Agree</button>
      <button type="button" class="btn-ghost btn-ghost--danger" data-action="crew-pay" data-arg="${arg}|refuse" ${disabled}>Refuse</button>
    </div>
    ${crew.raiseAsk.amount - rate > 1 ? `<div class="dispatch-fields"><label>Counteroffer · ${CURRENCY_CODE}/day
      <input type="number" min="${rate + 1}" max="${crew.raiseAsk.amount}" step="1" ${disabled}></label>
      <button type="button" data-action="crew-pay" data-arg="${arg}|counter" ${disabled}>Offer</button></div>` : ''}
  </div>`;
}

const factionMarks = { union: 'loan', consortium: 'yard', freeholds: 'crew', orthean: 'hull', tessaran: 'cash', breakwater: 'injury', 'keel-syndic': 'wrench' };
const menuMarks = { bridge: 'radio', derelict:'wrench',deck:'Passenger',help:'radio',contracts: 'module', freight: 'Freight', market: 'luxuries', reach: 'star', ship: 'ship', fleet: 'hull', assets: 'module',
  headquarters: 'loan', shipyard: 'yard', crew: 'crew', finances: 'cash', log: 'day' };

function mark(symbol, color = 'var(--accent)') {
  return `<span class="identity-mark" aria-hidden="true" style="--mark-color:${color}">${icon(symbol)}</span>`;
}

function regionMark(region) {
  return stamp(region.id,'sector-crest');
}

function companyMark(company) {
  const industry = company.industry.toLowerCase();
  if (/heal|medic|clinic|aid/.test(industry)) return mark('injury', '#9bf4db');
  if (/escort|protect|security/.test(industry)) return mark('hull', '#f4bb8d');
  if (/survey|relay|research|navig|archive/.test(industry)) return mark('radio', '#c7b7ff');
  if (/ore|extract|found|fabri|mining|metal/.test(industry)) return mark('yard', '#f6d995');
  if (/repair|salvage|spar|part/.test(industry)) return mark('wrench', '#add8fc');
  if (/finance/.test(industry)) return mark('loan', '#f0d1ff');
  return mark('ship', '#7cd4f4');
}

function initialsOf(name) {
  return name.trim().split(/\s+/).filter((word) => word.toLowerCase() !== 'the').slice(0, 2)
    .map((word) => word[0]).join('').toUpperCase();
}

const factionChip = (f) => (f ? ` <span class="chip chip--faction" style="--fc:${FACTIONS[f].color}">${icon(factionMarks[f])}${esc(FACTIONS[f].label)}</span>` : '');

function bar(value, { max = 100, color = null, cls = '' } = {}) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return `<span class="bar ${cls}"><span style="width:${w.toFixed(1)}%;${color ? `background:${color}` : ''}"></span></span>`;
}

// Jump-gate portals on one region's map.
function mapGates(s, region) {
  return GATES.filter((gate) => gateOnChart(s, gate)).flatMap((g) => [[g.a, g.b, g], [g.b, g.a, g]])
    .filter(([station]) => regionOf(station) === region)
    .map(([station, to, gate]) => {
      const p = gate.portal[station];
      const blocker = gateBlocker(s, station, to);
      return { station, to, x: p.x, y: p.y, label: p.label, locked: Boolean(blocker), blocker };
    });
}

// The Gate Authority desk at a gate station.
function gateCard(s) {
  const from = s.ship.location;
  const gates = GATES.filter((gate) => (gate.a === from || gate.b === from) && gateOnChart(s, gate));
  const destination = (gate) => systemById[gate.a === from ? gate.b : gate.a];
  const describe = (gate) => {
    const dest = destination(gate);
    return `${dest.short} in ${REGIONS[dest.region].name} (${gate.days} ${gate.days === 1 ? 'day' : 'days'})`;
  };
  const wild = gates.filter((gate) => gate.wild);
  const maintained = gates.filter((gate) => !gate.wild);
  const unmaintained = wild.length ? `<p class="subtext gate-card">${icon('route')} Unmaintained jump to ${esc(wild.map(describe).join(' and '))}. No licence or toll.</p>` : '';
  if (!maintained.length) return unmaintained;
  const connections = esc(maintained.map(describe).join(' and '));
  if (s.hasGateLicence()) {
    return `<p class="subtext gate-card">${icon('route')} Gate connections to ${connections}. Transit licence held. ${money(s.gateTollTo(destination(maintained[0]).id))} a jump for this hull.</p>${unmaintained}`;
  }
  const blocker = s.getLicenceBlocker();
  return `<div class="gate-card card--inset">
    <strong>${esc(maintained[0].authority)}</strong>
    <p class="subtext">Connects to ${connections}. A ${money(GATE_RULES.licencePrice)} transit licence requires reputation ${GATE_RULES.licenceMinRep} and covers every ship and maintained gate. Each maintained jump carries a toll.</p>
    <button type="button" data-action="buy-licence" ${blocker ? 'disabled' : ''}>Buy transit licence (${money(GATE_RULES.licencePrice)})</button>${blocker ? ` <span class="subtext">${esc(blocker)}</span>` : ''}
  </div>${unmaintained}`;
}

function drawAtlas(s, route) {
  const world = mapWorld(s);
  const licensed = s.hasGateLicence();
  const visible = (region) => !REGIONS[region].wild || chartKnown(s, region);
  const links = GATES.filter((gate) => gateOnChart(s, gate) && visible(regionOf(gate.a)) && visible(regionOf(gate.b))).map(({ a, b, survey, wild }) => {
    const [x1, y1] = chartPosition(REGIONS[regionOf(a)]);
    const [x2, y2] = chartPosition(REGIONS[regionOf(b)]);
    const condition = world.lane(a, b);
    const kind = !licensed && !wild ? 'locked' : condition ?? 'open';
    const selected = route.includes([a, b].sort().join('|'));
    return `<line class="atlas-line atlas-line--${kind}${survey ? ' atlas-line--survey' : ''}${selected ? ' atlas-line--route' : ''}" vector-effect="non-scaling-stroke" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
  }).join('');
  const buttons = Object.values(REGIONS).filter(({ id }) => visible(id)).map((region) => {
    const [x, y] = chartPosition(region);
    const here = region.id === s.region;
    const ports = systemsIn(region.id);
    const visited = ports.filter((p) => s.market.seen[p.id]).length;
    const known = chartKnown(s, region.id);
    const detail = !known ? 'unconfirmed report' : `${visited} of ${ports.length} ${region.wild ? 'sites' : 'stations'} visited`;
    return `<button type="button" class="atlas-node${here ? ' atlas-node--here' : ''}${known ? '' : ' atlas-node--unconfirmed'}" style="--x:${x}%;--y:${y}%;--system-color:${region.nebula[1]}" data-action="map-region" data-arg="${region.id}" aria-label="View ${esc(region.name)}, ${detail}${here ? ', your region' : ''}">
      ${known ? atlasWorld(region.id) : regionMark(region)}<span>${esc(region.short.replace(/^The /, ''))}</span>${here ? '<small>Your ship</small>'
        : !known ? '<small>Unconfirmed</small>' : region.id === CINDER_CHAIN.region ? '<small>Supply chain</small>'
          : visited ? `<small>${visited}/${ports.length} visited</small>` : ''}
    </button>`;
  }).join('');
  const overview=Object.values(REGIONS).filter(r=>visible(r.id)).map(r=>{
    const [x,y]=chartPosition(r),here=r.id===s.region;
    const planned=GATES.some(g=>(regionOf(g.a)===r.id||regionOf(g.b)===r.id)&&route.includes([g.a,g.b].sort().join('|')));
    return `<circle cx="${x}" cy="${y}" r="${here?2.15:planned?1.6:1.18}" fill="${here?'#ffbc51':planned?'#78f3d9':'#88acd2'}"><title>${esc(r.short)}</title></circle>`;
  }).join('');
  return `<div class="atlas-inset">
    <svg viewBox="0 0 100 100" role="img" aria-label="Gate network. Amber marks your current region.">${links}${overview}</svg>
    <div><strong>${esc(REGIONS[s.region].short)}</strong><small>Amber dot · You are here</small>
    ${populationLink(s.region)}
    <small>${route.length?'Mint · planned course':'Lines connect regions by gate'}</small>
    <button data-action="map-home" type="button">Find my ship</button></div>
    </div><div class="atlas-scroll" role="group" aria-label="Star atlas" tabindex="0"><div class="atlas-map">${atlasSky()}
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${links}</svg>${buttons}
  </div></div>
  <div class="map-key"><span class="key-home">Your region</span><span class="key-lane">Gate link</span><span class="key-plan">Plotted route</span><span class="key-lock">Locked crossing</span></div>
  <p class="subtext map-note"><span class="pan-note">Swipe across the chart or use the region menu. </span>${licensed?'Amber links have restrictions.':'Maintained gates require a transit licence.'} Unconfirmed regions need a relay report.</p>`;
}

function chartLanes(s, region) {
  const rows = systemsIn(region).flatMap((port) => {
    return port.connectedSystems.filter((to) => (regionOf(to) !== region || port.id < to) && gateOnChart(s, gateBetween(port.id, to))).map((to) => {
      const next = systemById[to];
      const isGate = next.region !== region;
      const places = Course.lanePlaces(port.id, to).map((id) => esc(capFirst(Course.placeName(id))));
      return `<li><strong>${esc(port.short)} ↔ ${esc(next.short)}</strong><span class="subtext">${isGate ? 'Jump gate · ' : ''}${places.join(' · ')}</span></li>`;
    });
  });
  return `<details class="chart-stations"><summary>Named areas along the lanes</summary><ul>${rows.join('')}</ul></details>`;
}

// What the map needs to know about the living Reach right now.
function mapWorld(s) {
  return {
    security: (id) => s.securityOf(id),
    fuel: (id) => s.fuelPriceAt(id),
    lane: (a, b) => {
      const conds = s.conditionsOnLane(a, b);
      if (conds.some((c) => CONDITIONS[c.type].closed)) return 'closed';
      if (destinationAccess(s, a, b) || destinationAccess(s, b, a)) return 'restricted';
      return conds.length ? 'slow' : null;
    },
    owner: (id) => FACTIONS[s.factionOf(id)],
    marks: (id) => s.conditionsAt(id).map((c) => ({ label: CONDITIONS[c.type].label, tone: CONDITIONS[c.type].tone }))
  };
}

// Chips for the conditions at a station (and on the lane from `from`).
function conditionChips(s, id, from = null) {
  const items = s.conditionsAt(id).map((c) => ({ c, where: '' }));
  if (from) s.conditionsOnLane(from, id).forEach((c) => items.push({ c, where: ' on this lane' }));
  if (!items.length) return '';
  return `<div class="chip-row">${items.map(({ c, where }) => {
    const def = CONDITIONS[c.type];
    const label = def.boom ? `${c.data?.type ?? ''} boom` : def.label;
    return `<span class="chip chip--${def.tone}" title="Until day ${c.until}">${esc(label)}${esc(where)} · to day ${c.until}</span>`;
  }).join('')}</div>`;
}

const signedPct = (x) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)}%`;

// "Refuel (1,240 GT)", or what you can actually afford when cash is short.
function refuelLabel(s, m, short = false) {
  const price = s.fuelPriceAt(s.ship.location);
  const missing = Math.max(0, m.fuelCapacity - s.ship.fuel);
  const affordable = Math.min(missing, Math.floor(Math.max(0, s.company.cash) / price));
  const text = affordable < missing ? `${affordable} of ${missing} units, ${money(affordable * price)}` : money(missing * price);
  return short ? text : `Refuel (${text})`;
}

function riskTag(risk) {
  const level = risk >= 60 ? 'high' : risk >= 35 ? 'moderate' : 'low';
  return `<span class="tag risk-${level}">Risk ${risk}</span>`;
}

function chanceClass(chance) {
  return chance >= 75 ? 'good' : chance >= 55 ? 'warn' : 'bad';
}

function onWayControl(entry, disabled) {
  const choices = [['focus','Match work focus'], ['allow','Allow outside focus'], ['off','Fly empty']];
  return `<label>Freight on the way
    <select data-action="fleet-order" data-ship="${esc(entry.id)}" data-field="backload" ${disabled ? 'disabled' : ''}>
      ${choices.map(([key,label]) => `<option value="${key}" ${entry.orders.backload === key ? 'selected' : ''}>${label}</option>`).join('')}
    </select>
    <small>${entry.orders.authority === 'approval' ? 'Automatic loads paused while you approve jobs.' :
      'Only on planned legs with no extra stops or days. Partial loads can offset costs even on a losing trip.'}
      Earned so far · ${money(entry.totals.backloadIncome ?? 0)} before trip costs.</small></label>`;
}

import { POLICY as POWER_POLICY } from '../data/powerIndustry.js';
import { insolvencyView } from '../engine/Solvency.js';
import { industrialDesk, powerCard, creditNotice, territoryAt, operatorLabel, dockTender, extraFreight, stationCoverage, surveyDispatch } from './IndustrialRelations.js';

export default class UIController {
  constructor() {
    this.el = (id) => document.getElementById(id);
    this.activeTab = 'bridge';
    this.mapSelection = null;
    this.mapDispatch = '';
    this.mapArrivalOrder = 'hold';
    this.itineraryDraft = [];
    this.mapRegion = null; // null: follow the ship
    this.mapOverview = false;
    this.chartScope = '';
    this.chartPage = 0;
    this.chartQuery = '';
    this.chartCategory = 'all';
    this.chartLookup = null;
    this.colonyPlot = null;
    this.townLayer = 'city';
    this.personnel = { query: '', filter: 'all', posting: 'all', offset: 0, selected: null };
    this.contractLeads = new Map();
    this.commissionFilter = null;
    this.wingTargets = new Map();
    this.onAction = () => {};
    this.endModalClosed = false;
    this.modalHtml = '';
    this.design = { ...DEFAULT_DESIGN };
    this.designName = '';
    this.deckGreetingShown = false;
    this.stationDeck = new StationDeck(this.el('panel-deck'), () => {
      this.deckGreetingShown = true;
      this.onAction('render');
    });
  }

  setTitle(text) { this.el('game-title').textContent = text; document.title = `${text} · TallySpace`; }
  setBuild(version) { this.el('build-status').textContent = `TallySpace ${version}`; }
  setStatus(message) { if (message) this.el('status-message').textContent = message; }

  // ------------------------------------------------------------ bindings

  bind(onAction) {
    this.onAction = onAction;
    const tabs = document.getElementById('tabs');
    // Tab semantics: each tab names its panel, and only the active tab is in the Tab order.
    tabs.querySelectorAll('[data-tab]').forEach((b) => {
      const panel = document.querySelector(`.tab-panel[data-panel="${b.dataset.tab}"]`);
      b.id = `tab-${b.dataset.tab}`;
      if (menuMarks[b.dataset.tab]) b.insertAdjacentHTML('afterbegin', icon(menuMarks[b.dataset.tab]));
      if (panel) {
        panel.id ||= `panel-${b.dataset.tab}`;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', b.id);
        b.setAttribute('aria-controls', panel.id);
      }
      b.tabIndex = b.classList.contains('active') ? 0 : -1;
    });
    const guide = document.querySelector('[data-panel="help"]');
    if (guide && !guide.querySelector('#guide-find')) {
      const search = document.createElement('input');
      search.id = 'guide-find';
      search.placeholder = 'Search the manual';
      search.setAttribute('aria-label', search.placeholder);
      search.type = 'search';
      const chapters = [];
      for (const heading of guide.querySelectorAll(':scope > h3')) {
        const chapter = document.createElement('details');
        const label = document.createElement('summary');
        label.textContent = heading.textContent;
        chapter.append(label);
        heading.replaceWith(chapter);
        while (chapter.nextElementSibling && chapter.nextElementSibling.tagName !== 'H3') {
          chapter.append(chapter.nextElementSibling);
        }
        chapters.push(chapter);
      }
      guide.querySelector('h2').after(search);
      search.addEventListener('input', () => {
        const needle = search.value.trim().toLowerCase();
        for (const chapter of chapters) {
          chapter.hidden = !chapter.textContent.toLowerCase().includes(needle);
          chapter.open = Boolean(needle) && !chapter.hidden;
        }
      });
    }
    const more = this.el('nav-more');
    const find = this.el('nav-find');
    const filterTabs = () => {
      for (const b of tabs.querySelectorAll('[data-tab]')) b.classList.toggle('filtered-out',
        !find.value.toLowerCase().trim().split(/\s+/).every(word=>(b.textContent+' '+(stations[b.dataset.tab]?.[2]??'')).toLowerCase().includes(word)));
    };
    this.expandMenu = (open) => {
      tabs.classList.toggle('expanded', open);
      this.el('game-shell').classList.toggle('nav-expanded', open);
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? 'Close menu ×' : 'Menu & saves ▾';
      find.hidden = !open;
      find.value = '';
      filterTabs();
    };
    more.addEventListener('click', () => this.expandMenu(find.hidden));
    find.addEventListener('input', filterTabs);
    find.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.expandMenu(false);
      if (e.key === 'Enter') tabs.querySelector('[data-tab]:not([hidden]):not(.filtered-out)')?.click();
    });
    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (btn) this.showTab(btn.dataset.tab);
    });
    // Arrow keys, Home and End move between tabs.
    tabs.addEventListener('keydown', (e) => {
      const list = [...tabs.querySelectorAll('[data-tab]')].filter((b) => b.offsetParent !== null);
      const at = list.indexOf(document.activeElement);
      if (at < 0) return;
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = list[(to + list.length) % list.length];
      this.showTab(next.dataset.tab);
      next.focus();
    });
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target || target.disabled) return;
      if (target.tagName === 'SELECT' || target.tagName === 'INPUT') return;
      e.preventDefault();
      if (target.dataset.action === 'tp-point') {
        plotInput(this,'point',target.dataset.arg,target,e);
        return;
      }
      this.dispatch(target.dataset.action, target.dataset.arg, target);
    });
    document.addEventListener('submit', (e) => {
      if(e.target.matches('[data-transport]')){
        e.preventDefault();
        const form=new FormData(e.target);
        this.onAction('transport-prize',{mode:e.submitter?.value,port:form.get('berth'),crew:form.getAll('crew')});
        return;
      }
      if (e.target.matches('[data-cutter-boarding]')) {
        e.preventDefault();
        const form = new FormData(e.target);
        this.onAction(e.target.hasAttribute('data-convoy')?'board-convoy':'board-cutter', { id: e.target.dataset.case, team: form.getAll('boarder'), mode: form.get('boardingMode') });
        return;
      }
      if (e.target.matches('[data-salvage-desk]')) {
        e.preventDefault();
        this.onAction('configure-salvage-desk', Object.fromEntries(new FormData(e.target)));
        return;
      }
      if (e.target.matches('[data-tug-quote]')) {
        e.preventDefault();
        this.tugDraft = Object.fromEntries(new FormData(e.target));
        this.onAction('render');
        return;
      }
      if (e.target.matches('[data-colony-supply-budget]')) {
        e.preventDefault();
        this.onAction('colony-supply-budget', Object.fromEntries(new FormData(e.target)));
        return;
      }
      if (e.target.matches('[data-colony-supply]')) {
        e.preventDefault();
        this.onAction('colony-supply-save', Object.fromEntries(new FormData(e.target)));
        return;
      }
      if (e.target.matches('[data-frontier-freight]')) {
        e.preventDefault();
        this.onAction('frontier-freight-post', Object.fromEntries(new FormData(e.target)));
        return;
      }
      if (e.target.matches('[data-ship-record]')) {
        e.preventDefault();
        this.onAction('ship-record', Object.fromEntries(new FormData(e.target)));
        return;
      }
      if (e.target.matches('[data-pirate-patrol]')) {
        e.preventDefault();
        const form = new FormData(e.target);
        this.onAction('pirate-patrol', { base: form.get('base'), group: form.get('group'), policy: form.get('policy'), lanes: form.getAll('lane') });
        return;
      }
      const form = e.target.closest('[data-crew-rename]');
      if (!form) return;
      e.preventDefault();
      this.onAction('rename-crew', { roster: form.dataset.roster, index: Number(form.dataset.index), name: form.elements.crewName.value });
    });
    document.addEventListener('input', (e) => {
      if (e.target.matches?.('input[type=search][data-roster]')) {
        const list = e.target.closest('.roster-tools').nextElementSibling;
        const needle = e.target.value.toLocaleLowerCase().trim();
        let shown = 0;
        for (const row of list.children) {
          const searchable = row.dataset.search ?? row.querySelector('[data-person] > summary')?.textContent ?? row.textContent;
          row.hidden = !searchable.toLocaleLowerCase().includes(needle);
          if (!row.hidden) shown++;
        }
        e.target.nextElementSibling.textContent = shown + ' matching';
      }
      if (e.target.dataset.officeName && this.officeDraft) this.officeDraft[e.target.dataset.officeName] = e.target.value;
      if (e.target.id === 'design-name') this.designName = e.target.value;
      if(e.target.id==='rival-search'){
        const query=e.target.value.trim().toLowerCase();
        const cards=this.el('rival-staff').querySelectorAll('article');
        let found=0;
        for(const card of cards){
          card.hidden=!card.textContent.toLowerCase().includes(query);
          if(!card.hidden)found++;
        }
        this.el('rival-staff').querySelector('.rival-count').textContent=found+' contacts';
      }
      if(e.target.matches?.('.pay-rate,.pay-years'))updateQuote(e.target.closest('.pay-fields'));
      if (e.target.id === 'personnel-query') {
        this.personnel.query = e.target.value;
        this.personnel.offset = 0;
        this.refreshPersonnel();
      }
      if(e.target.id==='lot-units')refreshLot(this,this.renderedSession,e.target.valueAsNumber,esc);
      if (e.target.id === 'chart-query') {
        this.chartPage=0;
        this.chartQuery = e.target.value;
        this.refreshChartResults();
      }
      if (e.target.id === 'former-crew-query') {
        const query = e.target.value.trim().toLowerCase();
        const list = this.el('crew-departures');
        let shown = 0;
        for (const row of list.querySelectorAll('[data-former-crew]')) {
          const match = row.dataset.formerCrew.toLowerCase().includes(query);
          row.classList.toggle('former-crew-filtered', !match);
          shown += Number(match);
        }
        this.el('former-crew-results').textContent = shown ? `${shown} contact${shown === 1 ? '' : 's'}` : 'No matching contacts.';
      }
    });
    document.addEventListener('change', (e) => {
      const delivery=e.target.closest('[data-transport]');
      if(delivery){refreshRecovery(this.renderedSession,delivery);return;}
      const boarding = e.target.closest('[data-cutter-boarding]');
      if (boarding && ['boarder', 'boardingMode'].includes(e.target.name)) {
        const s = this.renderedSession;
        const form = new FormData(boarding);
        const mode = form.get('boardingMode');
        const convoy=boarding.hasAttribute('data-convoy');
        const quote = convoy?s.convoyBoardingQuote(form.getAll('boarder'),mode):s.getCutterBoardingQuote(boarding.dataset.case, form.getAll('boarder'), mode);
        boarding.querySelector('[data-boarding-mode-note]').textContent = BOARDING_MODES[mode].description;
        boarding.querySelector('output').textContent = boardingEstimate(quote,convoy);
        boarding.querySelector('button[type="submit"]').disabled = Boolean(quote.blocker || (!convoy&&s.guard()));
        return;
      }
      const terms=e.target.closest('.duty-terms');
      if(terms){
        for(const status of terms.querySelectorAll('.duty-samples + .duty-draft'))status.textContent='';
        orderConflicts(terms);
      }
      const target = e.target.closest('select[data-action]');
      if (target) this.dispatch(target.dataset.action, target.value, target);
      else if (e.target.matches('[data-hq-retain]')) this.dispatch('hq-retain-crew', e.target.value, e.target);
    });
    document.addEventListener('keydown', (e) => {
      const node = e.target.closest?.('[data-travel]');
      if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.selectMapNode(node.dataset.travel); }
      const typing = e.target.closest?.('input,select,textarea');
      const inGame = !document.getElementById('game-shell').hidden;
      const modalOpen = !document.getElementById('modal-root').hidden;
      if (e.key === 'n' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && inGame && !modalOpen) {
        this.dispatch('advance-1');
      }
      // Escape closes result screens (never a decision that needs an answer).
      if (e.key === 'Escape' && inGame && modalOpen) {
        const close = document.querySelector('#modal-root [data-action="dismiss-result"], #modal-root [data-action="dismiss-report"], #modal-root [data-action="close-modal"], #modal-root [data-action="close-opportunity"]');
        if (close) { e.preventDefault(); close.click(); }
      }
      // Keep keyboard focus inside an open dialog.
      if (e.key === 'Tab' && inGame && modalOpen) {
        const focusable = [...document.querySelectorAll('#modal-root button:not([disabled])')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!e.target.closest('#modal-root')) { e.preventDefault(); first.focus(); } else if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
      }
    });
    document.addEventListener('click', (e) => {
      const node = e.target.closest('[data-travel]');
      if (node) this.selectMapNode(node.dataset.travel);
    });
  }

  dispatch(action, arg, target) {
    if(action==='atlas'){
      const [section,key]=arg.split('|');
      this.reachView='atlas';this.atlasPage=section;this.atlasKey=key;
      if(this.activeTab==='reach')this.onAction('render');
      else this.showTab('reach');
      const node=this.el('cluster-atlas')?.querySelector('.atlas-node[aria-pressed=true]');
      if(node){
        const pane=node.closest('.atlas-scroll');
        pane.scrollLeft=node.offsetLeft-pane.clientWidth/2;
        pane.scrollTop=node.offsetTop-pane.clientHeight/2;
      }
      this.el('cluster-atlas')?.scrollIntoView({block:'start'});
      return;
    }
    if(action.startsWith('room-'))return roomAction(this,action.slice(5),arg);
    if(action==='map-inspect'||action==='map-target'||action==='open-body'){
      const body=action==='open-body'?arg.split('|')[1]:'port';
      if(action==='open-body')arg=arg.split('|')[0];
      if(!chartable(this.renderedSession,arg))return;
      this.mapOverview=false;
      this.mapRegion=systemById[arg].region;
      this.orbit=action==='map-target'?null:arg;
      this.orbitTab=body;
      this.chartLookup=null;
      this.mapSelection=arg;
      this.onAction('render');
      if(this.activeTab!=='bridge')this.showTab('bridge');
      const chart=this.el('bridge-navigation');
      if(chart?.closest?.('details'))chart.closest('details').open=true;
      chart?.scrollIntoView({block:'start'});
      return;
    }
    if(action==='orbit-detail'){
      this.orbitTab=arg;
      this.onAction('render');
      this.el('bridge-navigation')?.querySelector('.orbit-sky [aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='orbit-pin'){this.onAction('chart-pin',arg);return;}
    if(['map-view','map-region','map-home','map-clear','map-route','map-find','chart-lookup','show-on-chart',
      'company-port','direct-pickup','plot-supply-port','map-dispatch-target'].includes(action))this.orbit=null;
    if(action==='dispatch-choice'){
      if(target.dataset.choice==='field-send'){
        const panel=target.closest('.field-ship');
        arg=[arg,panel.querySelector('.field-port').value,panel.querySelector('.field-policy').value].join('|');
      }
      this.onAction(action,{choice:target.dataset.choice,key:arg});return;
    }
    if(action==='dispatch-open'){
      this.showTab('headquarters');
      this.dispatch('hq-jump',arg==='security-watch'?'security-watch':'dispatch-desk',target);return;
    }
    if (action === 'watch-desk' || action === 'inspect-job') {
      const job = action === 'inspect-job' ? this.renderedSession.findPostedContract(arg) : null;
      if (job?.commission) this.commissionFilter = job.commission.kind;
      if (action === 'watch-desk' && arg !== 'compare') this.commissionFilter = arg;
      if (this.activeTab !== 'contracts') this.showTab('contracts');
      else this.onAction('render');
      const desk = this.el('commission-desk');
      if (desk) desk.open = job ? Boolean(job.commission) : arg !== 'compare';
      const dest = job ? this.el('offer-' + arg) : arg === 'compare' ? this.el('work-compare') : desk;
      if (dest) {
        if (dest.tagName === 'DETAILS') dest.open = true;
        if(job)for(const sibling of dest.closest('ul')?.querySelectorAll('.offer-file')??[])sibling.open=sibling===dest;
        for(let p=dest.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
        dest.scrollIntoView({ block: 'start' });
        dest.focus({ preventScroll: true });
      }
      return;
    }
    if (action === 'combat-jump') {
      const dest = this.el('modal-root').querySelector('.tp-orders, .cm-tactics');
      dest?.scrollIntoView({block:'start'});
      dest?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
      return;
    }
    if (action === 'tp-replay') {
      playTurn(target.closest('.modal'), this.previousTurn);
      return;
    }
    if (action?.startsWith('tp-')) {
      plotInput(this,action.slice(3),arg,target);
      return;
    }
    if (action === 'command-order') {
      this.onAction(action, { key: target.dataset.field, value: arg });
      return;
    }
    if (action === 'asset-profile' || action === 'asset-page') {
      const browsing = target?.closest('.ap-picker');
      if (action === 'asset-profile') {
        this.assetKey = arg;
        this.assetRegistry = null;
        if (!browsing) this.assetPage = 'Overview';
      } else this.assetPage = arg;
      if (this.activeTab === 'assets') this.onAction('render');
      else this.showTab('assets');
      if (action === 'asset-page') {
        this.el('panel-assets').querySelector('[aria-pressed="true"]')?.focus({ preventScroll:true });
      } else {
        const nextFocus = !browsing ? this.el('asset-name') : target.tagName === 'SELECT' ? this.el('asset-choice')
          : this.el('panel-assets').querySelector('.ap-picker button:' + (target === browsing.querySelector('button') ? 'first-of-type' : 'last-of-type'));
        nextFocus?.focus({ preventScroll:true });
        if (!browsing) window.scrollTo(0,0);
      }
      return;
    }
    if (action === 'yard-frontier') {
      this.showTab('bridge');
      if(this.el('bridge-estates'))this.el('bridge-estates').open=true;
      this.el('panel-bridge').querySelector('[aria-label="Frontier outposts"]')?.scrollIntoView({block:'start'});
      return;
    }
    if (action === 'asset-yard') {
      this.officeDraft.port = arg;
      this.officeDraft.line = 0;
      this.showTab('shipyard');
      this.el('panel-shipyard').querySelector('.design-office')?.scrollIntoView({ block:'start' });
      return;
    }
    if (action === 'goto-tab') { this.showTab(arg); return; }
    if (action === 'salvage-sale-review') { this.salvageSale = arg; this.onAction('render'); return; }
    if (action === 'salvage-sell') this.salvageSale = null;
    if (action === 'intel-profile' || action === 'intel-profile-select') {
      this.reachView = 'profiles';
      this.intelProfile = arg;
      if (this.activeTab === 'reach') this.onAction('render');
      else this.showTab('reach');
      const panel = this.el('intel-profiles');
      if (action === 'intel-profile-select') panel?.querySelector('select')?.focus({ preventScroll: true });
      else {
        panel?.focus({ preventScroll: true });
        panel?.scrollIntoView({ block: 'start' });
      }
      return;
    }
    if (action === 'freight-region' || action === 'freight-open-region') {
      this.freightRegion = arg;
      if (this.activeTab === 'freight') {
        this.onAction('render');
        document.querySelector('[data-action="freight-region"]')?.focus({ preventScroll: true });
      } else this.showTab('freight');
      return;
    }
    if (action === 'reach-view') {
      this.reachView = arg;
      this.onAction('render');
      this.el('panel-reach').querySelector('[aria-pressed="true"][data-action="reach-view"]')?.focus({preventScroll:true});
      return;
    }
    if (action === 'region-directory') {
      this.regionDirectory = arg;
      this.onAction('render');
      document.querySelector('[data-action="region-directory"]')?.focus({ preventScroll: true });
      return;
    }
    if (action === 'town-layer' && ['city','road','power','water','air','jobs','flora'].includes(arg)) {
      this.townLayer = arg;
      this.onAction('render');
      document.querySelector('.town-layers [aria-pressed="true"]')?.focus({ preventScroll:true });
      return;
    }
    if (action === 'colony-plot') {
      this.colonyPlot = arg;
      this.onAction('render');
      document.querySelector('.colony-plot[aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (['inspect-group','inspect-accounts','hq-ship-orders','close-orders'].includes(action)) {
      const group = action === 'inspect-group';
      const account = action === 'inspect-accounts';
      const key = group ? 'groupPanel' : account ? 'selectedAccounts' : 'selectedOrder';
      this[key] = action === 'close-orders' || ((group || account) && this[key] === arg) ? null : arg;
      if (action === 'hq-ship-orders' && this.activeTab !== 'fleet') this.showTab('fleet');
      else this.onAction('render');
      if (group || account) {
        const target = this.el((group ? 'command-panel-' : 'account-panel-') + arg);
        target?.querySelector('button')?.focus({preventScroll:true});
        target?.scrollIntoView({block:'nearest'});
        return;
      }
      const card = this.el('fleet-entry-' + arg);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'hq-jump') {
      if(arg==='crew-requests')return this.dispatch('hq-personnel',arg);
      if(arg?.startsWith('residents-')){
        const port=arg.slice(10);
        if(!this.renderedSession.outposts.projects[port])return;
        if(this.renderedSession.outposts.selected!==port)this.onAction('frontier-outpost','select|'+port);
        this.showTab('bridge');
        return this.dispatch('hq-jump','resident-review');
      }
      if (arg === 'accord-desk' && this.activeTab !== 'market') this.showTab('market');
      if((arg?.startsWith('hq-jobs-')||arg?.startsWith('hq-crew-FS-'))&&this.activeTab!=='headquarters')this.showTab('headquarters');
      const row = /^hq-(?:ship|crew|jobs)-(.+)$/.exec(arg);
      if (row && !this.el(arg)) {
        this.selectedAccounts=row[1];
        this.onAction('render');
      }
      const target = this.el(arg);
      if (target?.tagName === 'DETAILS') target.open = true;
      for (let section = target?.parentElement.closest('details'); section; section = section.parentElement.closest('details')) section.open = true;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'hq-review-sale' || action === 'hq-review-dismantle' || action === 'hq-cancel-sale') {
      this.selectedAccounts = arg;
      const reviewing = action !== 'hq-cancel-sale';
      this.hqSaleReview = reviewing ? { id: arg, retain: null, dismantle: action === 'hq-review-dismantle' } : null;
      if (reviewing && this.activeTab !== 'headquarters') this.showTab('headquarters');
      else this.onAction('render');
      const card = this.el('hq-ship-' + arg);
      const sale = card?.querySelector('.hq-sale');
      if (sale) sale.open = true;
      sale?.querySelector(reviewing ? '[data-action="hq-cancel-sale"]' : '[data-action="hq-review-sale"]')?.focus({ preventScroll: true });
      if (reviewing) sale?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (action === 'hq-retain-crew' || action === 'hq-retain-none' || action === 'hq-retain-default') {
      const review = this.hqSaleReview;
      if (!review) return;
      review.retain = action === 'hq-retain-default' ? null : action === 'hq-retain-none' ? []
        : [...target.closest('fieldset').querySelectorAll('input:checked')].map((input) => input.value);
      const focus = target.id;
      this.onAction('render');
      this.el(focus)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'hq-confirm-sale') {
      if (this.hqSaleReview?.id !== arg) return;
      const { retain, dismantle } = this.hqSaleReview;
      this.hqSaleReview = null;
      this.onAction(action, { id: arg, retain, dismantle });
      this.el('hq-roster')?.focus({ preventScroll: true });
      return;
    }
    if (action === 'show-mining-claims') {
      if(this.el('bridge-charts'))this.el('bridge-charts').open=true;
      if (this.el('mine-tools')) this.el('mine-tools').open = true;
      this.el('mining-chart')?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'show-route-desk') {
      if(this.el('bridge-charts'))this.el('bridge-charts').open=true;
      if (this.el('route-tools')) this.el('route-tools').open = true;
      const desk = this.el('route-desk');
      desk?.scrollIntoView({ block: 'start' });
      desk?.focus({ preventScroll: true });
      return;
    }
    if (action === 'refuel-custom') {
      this.onAction('buy-fuel-units', this.el('refuel-units').value);
      return;
    }
    if (action === 'open-crew-review') {
      this.showTab(arg);
      const card=this.el(`panel-${arg}`).querySelector('[data-safety-panel]');
      for(let p=card;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
      card?.focus();
      return;
    }
    if (action === 'crew-review') {
      this.onAction(action, { ship: target.dataset.ship, name: target.dataset.crew, job: target.dataset.job, response: arg });
      return;
    }
    if (action === 'meet-on-deck') {
      this.deckGreetingShown = false;
      if (this.activeTab === 'deck') this.onAction('render');
      else this.showTab('deck');
      if (this.el('modal-root').hidden) this.stationDeck.focus();
      return;
    }
    if(action==='forge'||action==='crew-request'||action==='leave-pickup'){
      this.onAction(action,{key:arg,choice:target.dataset.choice});
      return;
    }
    if(action==='board-preview'){
      const mode=this.el('board-mode').value;
      const discount=this.el('board-discount').value;
      const ids=[...this.el('board-room').querySelectorAll('input:checked')].map(el=>el.value);
      this.onAction('board',['preview',mode,discount,ids.join(',')].join('|'));
      this.el('settlement')?.scrollIntoView({block:'center'});
      return;
    }
    if (action === 'crew-section' || action === 'hq-personnel') {
      if (action === 'hq-personnel') this.showTab('crew');
      const section = this.el(arg);
      for(let p=section;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
      if (['personnel-panel','forge-desk','family-register','board-room'].includes(arg) && section) section.open = true;
      if (section?.tagName === 'DETAILS') section.querySelector('summary')?.focus({ preventScroll: true });
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'review-opportunity' || action === 'close-opportunity') {
      this.reviewedOpportunity = action === 'review-opportunity' ? this.currentOpportunity : null;
      this.onAction('render');
      if (action === 'close-opportunity') this.el('alert-banners').querySelector('[data-action="review-opportunity"]')?.focus();
      return;
    }
    if (action === 'opening-derelict' || action === 'opening-contracts') {
      const tab = action === 'opening-derelict' ? 'derelict' : 'contracts';
      this.showTab(tab);
      const heading = document.querySelector(`#panel-${tab} [data-opening-contract]`) ?? document.querySelector(`#panel-${tab} h2`);
      if (heading) {
        for(let p=heading;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
      return;
    }
    if (['draft-keep','draft-open','draft-forget','draft-pin','inspect-bay','inspect-refit','mount-fit','mount-refit','dock-undo','dock-redo','dock-light','design-part'].includes(action)) {
      dockCommand(this,action,arg,target);
      return;
    }
    if (action === 'design-preset') {
      (this.dockUndo??=[]).push(this.design);
      if(this.dockUndo.length>80)this.dockUndo.shift();
      this.dockRedo=[];
      this.design = { ...SHIP_CLASSES[arg].design };
      this.onAction('render');
      return;
    }
    if (action === 'market-scan') {
      this.marketSelection=arg;
      this.onAction('render');
      const panel=this.el(arg.split('|')[0]);
      panel?.querySelector('select')?.focus({preventScroll:true});
      panel?.scrollIntoView({block:'start'});
      return;
    }
    if (action === 'acquisition-hull') {
      this.acquisitionHull = arg;
      this.onAction('render');
      this.el(target.id)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'yard-compare-contract' || action === 'yard-compare-build') {
      if (action === 'yard-compare-contract') this.yardContract = arg;
      else this.yardCompareTo = arg;
      this.onAction('render');
      this.el(target.id)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'yard-pin-build') {
      const design = normalizeDesign(this.design);
      this.yardPinned = { design, name: 'Pinned · ' + (this.designName.trim() || FRAMES[design.frame].name) };
      this.yardCompareTo = 'pinned';
      this.onAction('render');
      this.el('yard-compare-build')?.focus();
      return;
    }
    if (action === 'refit-part') {
      this.refitSelection = arg;
      this.serviceBay=arg.split('|')[0]||'drive';
      this.onAction('render');
      return;
    }
    if (action === 'office-control') return officeCommand(this,arg,target);
    if (action === 'order-ship') {
      this.designName = document.getElementById('design-name')?.value ?? '';
      this.onAction('order-ship', { design: { ...this.design }, name: this.designName });
      return;
    }
    if (action === 'office-transfer') {
      const selected = target.closest('.office-transfer').querySelector('select').value;
      if (!selected) return;
      if (arg === 'to-office') {
        const [from, index] = selected.split('|');
        this.onAction(action, { from, to: 'office', index: Number(index) });
      } else this.onAction(action, { from: 'office', to: selected, index: Number(arg) });
      return;
    }
    if (action === 'close-company-office' && Number(target.dataset.staff) > 0) {
      const refund = money(Number(target.dataset.refund));
      const severance = money(Number(target.dataset.severance));
      if (window.confirm(`Close this lease and release the shore crew? Deposit refund ${refund}. Severance ${severance}.`)) this.onAction(action);
      return;
    }
    if (action === 'crew-hiring-board' || action === 'rehire-crew') {
      const targetShip = target.closest('.recruit').querySelector('select')?.value;
      if (targetShip) this.onAction(action, { id: arg, target: targetShip });
      return;
    }
    if (action === 'fleet-transfer-between') {
      const to = target.closest('.crew-transfer').querySelector('select').value;
      if (to) this.onAction(action, { from: target.dataset.ship, index: Number(target.dataset.index), to });
      else target.closest('.crew-transfer').querySelector('select').focus();
      return;
    }
    if (action === 'mine-order') {
      this.onAction('mining', target.dataset.field + '|' + target.dataset.claim + '|' + arg);
      return;
    }
    if (action === 'fleet-order' && target.tagName === 'SELECT') { this.onAction('fleet-order', `${target.dataset.ship}|${target.dataset.field}|${arg}`); return; }
    if (action === 'pay-scales') {
      const fields = this.el('pay-scales').querySelectorAll('[data-pay-grade]');
      this.onAction('pay-scales', Object.fromEntries([...fields].map((field) => [field.dataset.payGrade, field.valueAsNumber])));
      return;
    }
    if (action === 'crew-pay' && arg.endsWith('|counter')) {
      this.onAction('crew-pay', { args: arg.split('|'), amount: target.closest('.raise-ask').querySelector('input').valueAsNumber });
      return;
    }
    if (action === 'map-dispatch-target' || action === 'map-arrival-order') {
      if (action === 'map-dispatch-target') {
        this.mapDispatch = arg;
        this.itineraryDraft = [];
      } else this.mapArrivalOrder = arg;
      this.onAction('render');
      return;
    }
    if (action === 'map-add-stop') {
      if (this.itineraryDraft.length < ITINERARY_LIMIT && arg !== this.itineraryDraft.at(-1)) this.itineraryDraft.push(arg);
      this.mapSelection = null;
      this.onAction('render');
      this.el('chart-query')?.focus();
      return;
    }
    if (action === 'map-remove-stop' || action === 'map-clear-stops') {
      if (action === 'map-clear-stops') this.itineraryDraft = [];
      else this.itineraryDraft.splice(Number(arg), 1);
      this.onAction('render');
      this.el('chart-query')?.focus();
      return;
    }
    if (action === 'map-issue-itinerary') {
      const ports = this.itineraryDraft;
      this.itineraryDraft = [];
      this.mapSelection = null;
      this.onAction('fleet-command', { command: 'itinerary', args: [this.mapDispatch, ports, arg] });
      return;
    }
    if (action === 'company-call') {
      this.showTab('contracts');
      this.el('company-call')?.focus();
      return;
    }
    if ((action === 'direct-pickup' || action === 'company-port') && Object.hasOwn(systemById, arg)) {
      this.mapDispatch = '';
      this.mapSelection = arg;
      this.mapOverview = false;
      this.mapRegion = systemById[arg].region;
      this.showTab('bridge');
      return;
    }
    if (action === 'show-on-chart') {
      if (this.mapDispatch !== arg) this.itineraryDraft = [];
      this.mapDispatch = arg;
      this.mapSelection = null;
      this.mapOverview = false;
      const nextRegion = target.dataset.region;
      if (nextRegion) this.mapRegion = nextRegion;
      if (this.activeTab === 'bridge') this.onAction('render');
      else this.showTab('bridge');
      return;
    }
    if (action === 'recovery-chart' && Object.hasOwn(systemById, arg)) {
      this.mapDispatch = '';
      this.mapSelection = arg;
      this.mapOverview = false;
      this.mapRegion = systemById[arg].region;
      if (this.activeTab === 'bridge') this.onAction('render');
      else this.showTab('bridge');
      return;
    }
    if (action === 'fleet-create') {
      this.onAction('fleet-command', { command: 'create', args: [this.el('fleet-group-name').value] });
      return;
    }
    if (action === 'office-route-plan') {
      const plans = target.closest('[data-office-route]');
      this.onAction('office-desk', 'lane|' + plans.querySelector('[data-lane]').value + '|' + plans.querySelector('[data-hull]').value);
      return;
    }
    if (action === 'fleet-assign') {
      this.onAction('fleet-command', { command: 'assign', args: [target.dataset.ship, arg || null] });
      return;
    }
    if (action === 'combat-relief-dispatch') {
      const responder = target.closest('.dispatch-fields')?.querySelector('select')?.value;
      if (responder) this.onAction('fleet-command', { command: 'combat-relief', args: [arg, 'assist', responder] });
      return;
    }
    if (action === 'radio-order') {
      const [order, recipient] = arg.split('|');
      if (order) this.onAction('fleet-command', { command: 'radio-order', args: [target.dataset.group, target.dataset.ship, order, recipient] });
      return;
    }
    if (action === 'relief-ship') {
      if (arg) this.onAction('fleet-command', { command: 'relief-ship', args: [target.dataset.ship, arg] });
      return;
    }
    if (action === 'fleet-successor') {
      this.onAction('fleet-command', { command: 'successor', args: [target.dataset.ship, arg] });
      return;
    }
    if (action === 'fleet-group-setting') {
      this.onAction('fleet-command', { command: 'order', args: [target.dataset.group, target.dataset.field, arg, target.dataset.ship] });
      return;
    }
    if (action === 'flight-seat') {
      const args = [target.dataset.craft, target.dataset.role, arg];
      const carrier = target.dataset.carrier;
      this.onAction(carrier === FLAGSHIP ? 'fleet-command' : 'fleet-deck', { carrier, command: 'craft-seat', args });
      return;
    }
    if (action === 'flight-post') {
      const carrier = target.dataset.carrier;
      this.onAction(carrier === FLAGSHIP ? 'fleet-command' : 'fleet-deck',
        { carrier, command: 'deck-post', args: [target.dataset.role, arg] });
      return;
    }
    if (action === 'wing-target') {
      this.wingTargets.set(target.id, arg);
      this.onAction('render');
      this.el(target.id)?.focus({ preventScroll: true });
      return;
    }
    if (action === 'battle-order') {
      const [order, recipient] = arg.split('|');
      this.onAction('battle-order', { id: target.dataset.ship, order, target: recipient });
      return;
    }
    if (action === 'contract-lead') {
      if (arg) this.contractLeads.set(target.dataset.contract, decodeURIComponent(arg));
      else this.contractLeads.delete(target.dataset.contract);
      this.onAction('render');
      this.el('offer-'+target.dataset.contract)?.querySelector('[data-action="contract-lead"]')?.focus({preventScroll:true});
      return;
    }
    if (action === 'commission-terms') {
      this.fullOnly = arg === 'full';
      this.onAction('render');
      this.el('commission-terms')?.focus({preventScroll:true});
      return;
    }
    if (action === 'work-filter' || action === 'work-sort') {
      if(action==='work-filter')this.workFilter=arg;
      else this.workSort=arg;
      this.onAction('render');
      this.el(action)?.focus({preventScroll:true});
      return;
    }
    if(action==='broker-select'){
      this.brokerGood=arg;
      this.renderMarket(this.renderedSession);
      mountDeck(this.el('panel-market'),'market',this.renderedSession);
      this.el('broker-desk')?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    if (action === 'commission-filter') {
      this.commissionFilter = arg;
      this.onAction('render');
      this.el('commission-filter')?.focus({ preventScroll: true });
      return;
    }
    if (action === 'crew-mentor') { this.onAction('crew-mentor', `${target.dataset.roster}|${target.dataset.index}|${arg}`); return; }
    if (action === 'set-post') { this.onAction('set-post', `${target.dataset.index}|${arg}`); return; }
    if (action === 'fleet-post') { this.onAction('fleet-post', `${target.dataset.ship}|${target.dataset.index}|${arg}`); return; }
    if (action === 'map-clear') { this.mapSelection = null; this.onAction('render'); return; }
    if (['plot-supply-port', 'crew-rescue-chart'].includes(action) && Object.hasOwn(systemById, arg)) {
      if (action === 'crew-rescue-chart') this.mapDispatch = '';
      this.mapRegion = regionOf(arg);
      this.mapOverview = false;
      this.mapSelection = arg;
      if (this.activeTab === 'bridge') this.onAction('render');
      else this.showTab('bridge');
      const travel = this.el('panel-bridge').querySelector('.map-travel');
      travel?.setAttribute('tabindex', '-1');
      travel?.focus();
      return;
    }
    if (action === 'chain-pickup') {
      this.selectMapNode(arg);
      const travel = this.el('panel-bridge').querySelector('.map-travel');
      travel?.setAttribute('tabindex', '-1');
      travel?.focus();
      return;
    }
    if(['salary-offer','poach-staff','release-offer'].includes(action)){
      const box=target.closest('.pay-fields');
      const wage=Number(box?.querySelector('input').value),years=Number(box?.querySelector('.pay-years').value);
      const section=this.el('rival-staff');
      const wasOpen=section?.open;
      const [id,index]=arg.split('|');
      const offer=action==='poach-staff'?{id,token:Number(box.closest('article').dataset.token),
        target:box.closest('article').querySelector('.pay-ship').value,wage,years}:
        {id,index:Number(index),wage,years,release:action==='release-offer'};
      const result=this.onAction('employment',{action,offer});
      const rival=action==='poach-staff';
      if(wasOpen && this.el('rival-staff'))this.el('rival-staff').open=true;
      if(!rival)this.el('personnel-panel').open=true;
      const panel=rival?this.el('rival-staff'):this.el('personnel-detail');
      if(result?.message&&panel){
        const scope=rival?panel.querySelector('[data-token="'+offer.token+'"]'):panel;
        if(scope && result.counter){
          const fields=scope.querySelector('.pay-fields');
          fields.querySelector('input').value=result.counter;
          fields.querySelector('.pay-years').value=years;
          if(rival)scope.querySelector('.pay-ship').value=offer.target;
          updateQuote(fields);
        }
        const note=document.createElement('p');
        note.className='pay-bid';
        note.setAttribute('role','status');
        note.textContent=result.message;
        if(rival&&scope)scope.prepend(note);
        else panel.querySelector(rival?'summary':'.file-tabs')?.after(note);
        note.scrollIntoView({block:'center'});
      }
      return;
    }
    if(action==='family-hire'){
      const result=this.onAction(action,{id:arg,index:Number(target.dataset.index),seed:Number(target.dataset.seed),
        target:target.closest('section').querySelector('.family-ship').value});
      this.el('personnel-panel').open=true;
      const panel=this.el('personnel-detail');
      if(result?.message&&panel){
        const note=document.createElement('p');
        note.className='pay-bid';
        note.setAttribute('role','status');
        note.textContent=result.message;
        panel.querySelector('.file-tabs')?.after(note);
        note.scrollIntoView({block:'center'});
      }
      return;
    }
    if(action==='crew-file'||action==='open-pay'||action==='open-life'){
      this.personnel={selected:arg,offset:0,query:'',posting:'all',department:'all',filter:'all',tab:action==='open-pay'?'Pay':action==='open-life'?'Life':'Overview'};
      if(this.activeTab!=='crew')this.showTab('crew');
      else this.onAction('render');
      this.el('personnel-panel').open=true;
      this.el('personnel-detail')?.focus({preventScroll:true});
      this.el('personnel-detail')?.scrollIntoView({block:'start'});
      return;
    }
    if(action==='study-start'){
      const box=target.closest('.file-study');
      this.onAction('academy-study',[arg,box.querySelector('.study-topic').value,target.dataset.format,box.querySelector('.study-load').value].join('|'));
      return;
    }
    if(action==='crew-page'||action==='personnel-department'){
      if(action==='crew-page')this.personnel.tab=arg;
      else {this.personnel.department=arg;this.personnel.offset=0;}
      this.refreshPersonnel();
      this.el('personnel-detail')?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='watch-compare'||action==='watch-compare-clear'){
      const names=this.personnel.compare??[];
      this.personnel.compare=action==='watch-compare-clear'?[]:names.includes(arg)?names.filter(n=>n!==arg):[...names.slice(-1),arg];
      this.refreshPersonnel();
      if(this.personnel.compare.length===2)this.el('watch-compare')?.focus();
      else this.el('personnel-results')?.querySelector('[data-action="watch-compare"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='personnel-sort'){
      this.personnel.sort=arg;
      this.personnel.offset=0;
      this.refreshPersonnel();return;
    }
    if (action === 'personnel-posting' || action === 'personnel-filter') {
      this.personnel[action === 'personnel-filter' ? 'filter' : 'posting'] = arg;
      this.personnel.offset = 0;
      this.refreshPersonnel();
      return;
    }
    if (action === 'personnel-inspect') {
      this.personnel.tab='Overview';
      this.personnel.selected = arg;
      this.refreshPersonnel('personnel-detail');
      return;
    }
    if (action === 'personnel-page') {
      const step = Number(arg);
      this.personnel.offset = Math.max(0, this.personnel.offset + step);
      this.refreshPersonnel(step > 0 ? 'personnel-next' : 'personnel-previous');
      return;
    }
    if(action==='order-sample')return previewOrders(target,arg);
    if(action==='pilot-cost')return refreshPassage(this.renderedSession,target);
    if(action==='section-jump')return jumpSection(target);
    if(action.startsWith('lot-'))return lotControl(this,this.renderedSession,action,arg,esc);
    if(action==='chart-page'){
      this.chartPage=Number(arg);
      this.refreshChartResults();
      this.el('chart-results')?.querySelector('.chart-result-target')?.focus();
      return;
    }
    if(action==='chart-scope'){
      this.chartPage=0;
      this.chartScope=arg;
      this.refreshChartResults();
      return;
    }
    if(action==='chart-reset'){
      this.chartPage=0;
      this.chartCategory='all';
      this.chartScope=this.chartQuery='';
      this.el('chart-query').value='';
      this.el('chart-category').value='all';
      this.el('chart-scope').value='';
      this.refreshChartResults();
      this.el('chart-query').focus();
      return;
    }
    if (action === 'chart-category') {
      this.chartPage=0;
      this.chartCategory = Object.hasOwn(MAP_LOOKUPS, arg) ? arg : 'all';
      this.refreshChartResults();
      return;
    }
    if (action === 'chart-pin') {
      this.onAction(action, arg);
      this.el('chart-results')?.querySelector(`[data-action="chart-pin"][data-arg="${arg}"]`)?.focus();
      if (!this.el('chart-results')?.contains(document.activeElement)) this.el('chart-query')?.focus();
      return;
    }
    if (action === 'chart-lookup' && Object.hasOwn(systemById, arg)) {
      const other = target.dataset.other;
      this.chartLookup = { port: arg, other, label: target.dataset.label, facility: target.dataset.facility };
      this.mapRegion = systemById[arg].region;
      this.mapOverview = false;
      this.mapSelection = other ? null : arg;
      this.onAction('render');
      const notes=this.el('pilot-'+systemById[arg].region);
      if(notes&&target.dataset.guide){
        notes.open=true;
        notes.querySelector('summary').focus();
        notes.scrollIntoView({block:'center'});
        return;
      }
      const preview = document.querySelector('.bridge-map .map-travel');
      if (preview) {
        preview.tabIndex = -1;
        preview.focus({ preventScroll:true });
        preview.scrollIntoView({ block:'start' });
      } else this.el('chart-active-location')?.focus();
      return;
    }
    if (action === 'walk-facility') {
      const s = this.chartSession;
      const active = this.chartLookup;
      if (s && active?.facility === arg && active.port === s.ship.location && canVisitDeck(s)) {
        this.showTab('deck');
        if (this.activeTab === 'deck') this.stationDeck.visitStop(arg);
      }
      return;
    }
    if (action === 'chart-clear') {
      this.chartLookup = null;
      this.onAction('render');
      this.el('chart-query')?.focus();
      return;
    }
    if (action === 'map-home') {
      this.mapRegion = this.mapSelection = this.chartLookup = null;
      this.mapOverview = false;
      this.onAction('render');
      const button = document.querySelector('[data-action="map-home"]');
      button?.focus({ preventScroll: true });
      button?.closest('.bridge-map')?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'map-find' || action === 'map-route') {
      this.chartPage=0;
      this.chartScope='';
      this.chartCategory = action === 'map-route' ? 'port' : 'all';
      this.chartQuery = '';
      this.chartLookup = null;
      this.onAction('render');
      const input = this.el('chart-query');
      input?.focus({ preventScroll: true });
      input?.closest('.chart-lookup')?.scrollIntoView({ block: 'start' });
      return;
    }
    if (action === 'map-view') {
      this.mapOverview = arg === 'atlas';
      this.onAction('render');
      if(this.mapOverview){
        const box=this.el('bridge-navigation')?.querySelector('.atlas-scroll');
        const node=box?.querySelector('.atlas-node--here');
        if(node){
          box.scrollLeft=node.offsetLeft-box.clientWidth/2;
          box.scrollTop=node.offsetTop-box.clientHeight/2;
        }
      }
      return;
    }
    if (action === 'map-region' && Object.hasOwn(REGIONS, arg)) {
      this.chartLookup = null;
      if(systemById[this.mapSelection]?.region!==arg)this.mapSelection=null;
      this.mapRegion = arg;
      this.mapOverview = false;
      if (this.activeTab !== 'bridge') this.showTab('bridge');
      else this.onAction('render');
      this.dispatch('hq-jump','bridge-navigation');
      return;
    }
    if (action === 'pay-custom') {
      const input = document.getElementById('pay-extra-amount');
      const raw = (input?.value ?? '').trim();
      this.onAction('pay-loan', raw === '' ? 0 : Number(raw));
      return;
    }
    this.onAction(action, arg, target);
  }

  selectMapNode(id) {
    this.orbit=null;
    this.chartLookup = null;
    this.mapSelection = id;
    this.onAction('render');
  }

  showTab(name) {
    if (name === 'deck' && this.el('tab-deck')?.hidden) return;
    this.expandMenu?.(false);
    if (this.activeTab === 'deck' && name !== 'deck') {
      this.stationDeck.pause();
      this.deckGreetingShown = false;
    }
    const changed = this.activeTab !== name;
    this.activeTab = name;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === name);
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
      b.tabIndex = b.dataset.tab === name ? 0 : -1;
    });
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === name));
    if (changed) {
      this.onAction('render');
      window.scrollTo(0, 0);
    }
  }

  // ------------------------------------------------------------- render

  render(s) {
    if (s !== this.renderedSession) {
      this.watchRoom=null;this.currentRoom=null;clearInterval(this.roomTimer);
      this.orbit=this.mapSelection=this.mapRegion=null;
      this.mapOverview=false;
      this.officeDraft = officeDraft();
      this.brokerGood=null;
      this.contractLeads.clear();
      this.workFilter='all';this.workSort='daily';
      this.dockUndo=[];
      this.dockRedo=[];
      this.design={ ...DEFAULT_DESIGN };
      this.designName='';
      this.yardPinned=this.refitSelection=null;
      this.yardCompareTo=this.yardContract=undefined;
      this.assetKey = this.assetRegistry = null;
      this.assetPage = 'Overview';
      this.recoveryOpen = false;
    }
    this.renderedSession = s;
    const held = s.flagshipHeld();
    const docked = s.dockedForWork();
    if (!docked) this.recoveryOpen = false;
    else if (s.comeback.job) this.recoveryOpen = true;
    const ashore = (s.comeback.ashore || this.recoveryOpen) && !s.isOver;
    this.el('game-shell').classList.toggle('ashore',ashore);
    const desk = this.el('career-desk');
    const needsWork = docked && (s.company.cash < 0 || !s.ship.fuel || s.ship.integrity < 20 || s.activeCrew().length < s.ship.minCrew);
    desk.hidden = s.isOver || !(ashore || held || needsWork || s.comeback.lease || s.comeback.savings);
    desk.innerHTML = desk.hidden ? '' : renderCareerDesk(s,esc,this.recoveryOpen);
    if (ashore) {
      this.stationDeck.pause();
      this.el('advance-1-day').disabled = !s.canAdvance();
      this.renderModal(s);
      return;
    }
    const m = s.getMetrics();
    const classicOpening = s.getClassicOpening();
    this.currentOpportunity = s.opportunity ? s.pendingEvent : null;
    if (this.reviewedOpportunity !== this.currentOpportunity) this.reviewedOpportunity = null;
    this.renderOpening(s, classicOpening);
    this.renderHud(s, m);
    const directWork = s.getDirectWorkView();
    this.renderAlerts(m.alerts, s.getCopperheadAccess(), s.opportunity, directWork.find(({ callDay, quote, atPickup }) => callDay || (atPickup && quote)), s);
    this.el('contracts-badge').textContent = s.ship.travelPlan ? '–' : String(s.contractBoard.contracts.length);
    this.el('crew-badge').textContent = `${s.activeCrew().length}/${s.company.crew.length}`;
    const blocked = !s.canAdvance();
    this.el('advance-1-day').disabled = blocked;
    this.el('advance-10-days').disabled = blocked;
    this.el('advance-schedule').disabled = blocked;
    const order = s.shipOrder;
    const yardBadge = this.el('yard-badge');
    if (yardBadge) yardBadge.hidden = !(order && s.day >= order.readyDay);
    const marketBadge = this.el('market-badge');
    if (marketBadge) {
      const kinds = Object.keys(s.market?.hold ?? {}).length;
      marketBadge.hidden = !kinds;
      marketBadge.textContent = String(kinds);
      marketBadge.classList.toggle('badge--warn', s.hasIllegalGoods());
    }
    const reachBadge = this.el('reach-badge');
    if (reachBadge) {
      const conds = s.reach?.conditions ?? [];
      reachBadge.hidden = !conds.length;
      reachBadge.textContent = String(conds.length);
      const near = new Set([s.ship.location, ...(s.currentSystem?.connectedSystems ?? [])]);
      reachBadge.classList.toggle('badge--warn', conds.some((c) => CONDITIONS[c.type].tone === 'bad' && (c.station ? near.has(c.station) : c.lane.split('|').includes(s.ship.location))));
    }
    const fleetBadge = this.el('fleet-badge');
    if (fleetBadge) {
      fleetBadge.hidden = !s.fleet.length;
      const requests = s.getCaptainRequests().length;
      fleetBadge.textContent = String(s.fleet.length + 1);
      fleetBadge.title = requests ? requests + (requests === 1 ? ' captain request' : ' captain requests') : '';
      fleetBadge.classList.toggle('badge--warn', requests > 0 || s.fleet.some((e) => s.fleetStatus(e).code === 'stuck'));
    }
    const derelictTab = document.querySelector('[data-tab="derelict"]');
    if (derelictTab) {
      derelictTab.hidden = !s.derelict;
      const badge = this.el('derelict-badge');
      if (badge) {
        badge.hidden = !Derelict.isAdrift(s);
        badge.textContent = `${s.derelictDaysLeft}d`;
        badge.classList.toggle('badge--warn', Derelict.isAdrift(s) && s.derelictDaysLeft <= 15);
      }
      if (!s.derelict && this.activeTab === 'derelict') this.showTab('bridge');
    }
    const deckTab = this.el('tab-deck');
    deckTab.hidden = !canVisitDeck(s);
    if (deckTab.hidden) {
      this.stationDeck.reset();
      if (this.activeTab === 'deck') return this.showTab('bridge');
    }
    if (s.pendingEvent?.id !== MARROW_GREETING) this.deckGreetingShown = false;
    // Only the visible tab is rebuilt; switching tabs renders the new one.
    const panels = {
      bridge: () => this.renderBridge(s, m),
      freight: () => this.renderFreight(s),
      deck: () => this.stationDeck.render(s),
      derelict: () => this.renderDerelict(s),
      contracts: () => this.renderContracts(s, classicOpening?.recommendation?.contract.id, directWork),
      market: () => this.renderMarket(s),
      reach: () => this.renderReach(s),
      ship: () => this.renderShip(s, m),
      shipyard: () => this.renderShipyard(s),
      fleet: () => this.renderFleet(s, m),
      assets: () => renderAssets(this, s, esc),
      headquarters: () => this.renderHeadquarters(s),
      crew: () => this.renderCrew(s, m),
      finances: () => this.renderFinances(s, m),
      log: () => this.renderLog(s)
    };
    panels[this.activeTab]?.();
    if(Object.hasOwn(stations,this.activeTab))mountDeck(this.el('panel-'+this.activeTab),this.activeTab,s);
    this.renderModal(s);
  }

  renderOpening(s, classic) {
    const el = this.el('opening-guide');
    const adrift = Derelict.isAdrift(s) && !s.isOver;
    el.hidden = !adrift && !classic;
    if (adrift) {
      const remaining = Derelict.requiredLeft(s);
      const parts = remaining.filter((key) => !s.derelict.systems[key].parts).reduce((sum, key) => sum + Derelict.partsPrice(s, key), 0);
      const next = parts ? `Unbought flight parts ${money(parts)} at ${s.currentSystem.yard && !s.ship.travelPlan ? 'yard prices' : 'Hollow Drift prices'}.`
        : remaining.length ? Derelict.workforce(s) ? 'Repairs underway. Review the launch forecast before hiring.' : 'Repairs stopped. Return to Hollow Drift to work or hire a party.' : esc(Derelict.rescueBlocker(s) ?? 'Ready to fly. Take her out of orbit.');
      el.innerHTML = `<div><strong>Save the derelict · ${s.derelictDaysLeft} days left</strong><p>${next}</p></div>
        <button type="button" class="btn-primary" data-action="opening-derelict">Open repair checklist</button>`;
    } else if (classic) {
      const pick = classic.recommendation;
      const first = pick ? `Suggested job to ${esc(systemById[pick.contract.destination].short)} · ${pick.quote.chance}% success · ${signed(pick.net)} expected net.` : 'Compare the available jobs before launching.';
      const runway = classic.cashAfterPayment < 0 ? `${money(-classic.cashAfterPayment)} short if you stay docked.` : `${money(classic.cashAfterPayment)} left if you stay docked.`;
      el.innerHTML = `<div><strong>Find your first contract</strong><p>${first} Next payment ${money(classic.payment)} on day ${classic.paymentDay}. ${runway}</p></div>
        <button type="button" class="btn-primary" data-action="opening-contracts">${pick ? 'Review suggested job' : 'Open contracts'}</button>`;
    } else {
      el.replaceChildren();
    }
  }

  renderHud(s, m) {
    const { company, ship, loan } = s;
    const dueIn = loan.nextDueDay - s.day;
    const strikes = Array.from({ length: m.strikeLimit }, (_, i) => `<i class="pip ${i < loan.strikes ? 'pip--on' : ''}"></i>`).join('');
    const fuelPct = (ship.fuel / m.fuelCapacity) * 100;
    const noLoan = s.scenario === 'derelict' && loan.principal === 0;
    const loanCell = noLoan ? derelictHud(s) : loan.balance > 0
      ? `<span class="hud-value">${money(loan.balance)}</span><span class="hud-sub">${s.debtRecovery.opened ? 'In default' : money(Math.min(loan.weeklyPayment, loan.balance)) + (dueIn <= 0 ? ' due today' : ' due in ' + dueIn + 'd')} <span class="pips" title="Missed payments">${strikes}</span></span>`
      : '<span class="hud-value good">PAID OFF</span><span class="hud-sub">The ship is yours</span>';
    this.el('hud').innerHTML = `
      <div class="hud-cell">${icon('day')}<div><span class="hud-label">Day</span><span class="hud-value">${s.day}</span><span class="hud-sub">${careerDateLabel(s.day)} · ${esc(DIFFICULTIES[s.difficulty].label)}</span></div></div>
      <div class="hud-cell ${company.cash < 0 ? 'hud-cell--bad' : ''}">${icon('cash')}<div><span class="hud-label"><span class="money-long">${CURRENCY_PLURAL}</span><span class="money-short">Cash</span></span><span class="hud-value">${money(company.cash)}</span><span class="hud-sub">${money(-m.dailyBurn)}/day fixed</span></div></div>
      <div class="hud-cell ${loan.strikes || (Derelict.isAdrift(s) && s.derelictDaysLeft <= 10) ? 'hud-cell--warn' : ''}">${icon(noLoan ? 'ship' : 'loan')}<div><span class="hud-label">${noLoan ? (Derelict.isAdrift(s) ? 'The derelict' : 'Owned outright') : 'Ship loan'}</span>${loanCell}</div></div>
      <div class="hud-cell">${icon('rep')}<div><span class="hud-label">Reputation</span><span class="hud-value">${esc(m.reputationTier)}</span>${bar(s.reputation, { color: '#a78bfa' })}${(s.heat ?? 0) >= 1 ? `<span class="hud-sub law law--${s.legalStatus.id}" title="Heat ${Math.round(s.heat)} of 100">${esc(s.legalStatus.label)} · heat ${Math.round(s.heat)}</span>` : ''}</div></div>
      <div class="hud-cell ${fuelPct < 25 ? 'hud-cell--warn' : ''}">${icon('fuel')}<div><span class="hud-label">Fuel</span><span class="hud-value">${ship.fuel}<small>/${m.fuelCapacity}</small></span>${bar(fuelPct, { color: '#38bdf8' })}</div></div>
      <div class="hud-cell ${ship.integrity < 35 ? 'hud-cell--bad' : ''}">${icon('hull')}<div><span class="hud-label">Hull</span><span class="hud-value">${ship.integrity}%</span>${bar(ship.integrity, { color: conditionColor(ship.integrity) })}</div></div>
      <div class="hud-cell">${icon('crew')}<div><span class="hud-label">Crew</span><span class="hud-value">${s.activeCrew().length}<small> fit</small></span><span class="hud-sub watch-size">${ship.minCrew} min · ${ship.optimalCrew} ideal</span></div></div>`;
  }

  renderAlerts(alerts, copperhead, opportunity, companyCall, session) {
    const notice = copperhead.hasDispatch && !opportunity ? `<div class="alert alert--info">${icon('route')}<span>Tamsin Rook has sent a dispatch from Copperhead.</span>
      <button type="button" class="link-btn" data-action="copperhead-dispatch">Read Copperhead dispatch</button></div>` : '';
    const offer = opportunity ? `<div class="alert alert--info opportunity-alert">${icon('route')}
      <div><strong>${esc(opportunity.title)}</strong><div>${esc(opportunity.hint)} Passes when you advance a day or depart.</div>
      <button type="button" class="link-btn" data-action="review-opportunity">Review opportunity</button></div></div>` : '';
    const incoming = companyCall ? `<div class="alert alert--info">${icon('radio')}
      <span>${esc(companyCall.contact)} · ${esc(companyCall.broker)} · ${companyCall.quote ? 'Agreed terms' : companyCall.urgent ? 'Looking for urgent cover' : 'Calling about a load'}</span>
      <button type="button" class="link-btn" data-action="company-call">Open company dispatch</button></div>` : '';
    const safety = session && !session.isOver ? [['crew', session.company.crew.map((person) => ({ person }))],
      ['fleet', session.fleet.flatMap((entry) => entry.crew.map((person) => ({ person, entry })))]] : [];
    const debriefAlerts = safety.map(([tab, people]) => {
      const views = people.map(({ person, entry }) => ({ person, view: safetyView(session, person, entry) })).filter(({ view }) => view);
      if (!views.length) return '';
      const notices = views.filter(({ view }) => view.notice).map(({ person }) => person.name);
      const refusals = views.filter(({ view }) => view.refusing).map(({ person }) => person.name);
      const waiting = views.filter(({ view }) => view.jobs.length).length;
      const label = notices.length ? `${notices.join(', ')} gave notice.` : refusals.length ? `${refusals.join(', ')} won’t take risky work.`
        : `${waiting} crew ${waiting === 1 ? 'member wants' : 'members want'} a job debrief.`;
      return `<div class="alert alert--${notices.length || refusals.length ? 'warning' : 'info'}">${icon('radio')}<span>${esc(label)}</span>
        <button type="button" class="link-btn" data-action="open-crew-review" data-arg="${tab}">${tab === 'fleet' ? 'Check fleet crew' : 'Check crew'}</button></div>`;
    }).join('');
    const bid=session&&!session.isOver&&negotiations(session).find(({c})=>c.outsideOffer&&!c.outsideOffer.accepted&&c.outsideOffer.due>session.day);
    const staffAlert=bid?`<div class="alert alert--warning"><span>${esc(bid.c.name)} has an outside offer of ${money(bid.c.outsideOffer.rate)}/day · counter before day ${bid.c.outsideOffer.due}</span>
      <button type="button" class="link-btn" data-action="open-pay" data-arg="${esc(bid.c.name)}">Review pay</button></div>`:'';
    const startup=session&&!session.isOver&&newApplication(session);
    const bankAlert=startup?'<div class="alert alert--info"><span>A crew member has a startup proposal.</span><button type="button" class="link-btn" data-action="hq-personnel" data-arg="forge-desk">Visit the Forge</button></div>':'';
    const stack=this.el('alert-banners');
    const body=bankAlert + witnessAlert(session,esc) + securityAlert(session,esc) + requestBanner(session,esc) + staffAlert + offer + notice + incoming + debriefAlerts + alerts.map((a) => `<div class="alert alert--${a.level}">${icon(a.level === 'info' ? 'injury' : 'warning')}<span>${esc(a.message)}</span></div>`).join('');
    // New information always opens the watch. Critical and time-limited
    // messages stay directly accessible even on a crowded bridge.
    const count=(body.match(/class="alert alert--/g)??[]).length;
    const folded=body===this.previousBulletins&&stack.querySelector?.('.signal-fold')?.open===false;
    this.previousBulletins=body;
    if(count<2||opportunity||companyCall||body.includes('alert--critical')){
      stack.innerHTML=body;
      return;
    }
    const warnings=(body.match(/alert--warning/g)??[]).length;
    stack.innerHTML='<details class="signal-fold" '+(folded?'':'open')+'><summary>'+
      icon('radio')+' Watch log · '+count+' notices'+(warnings?' · '+warnings+' warning'+(warnings===1?'':'s'):'')+
      '</summary>'+body+'</details>';
  }

  // ------------------------------------------------------------- bridge

  supplyChainPanel(s, view, canTravelTo) {
    const { current, offer, nextDay, batch, reports, watchedBatch, watchedReports, fleet, oreRoute } = view;
    const canAct = !s.isOver && !s.hasBlockingEvent && !s.pendingCombat && !s.pendingFleetCall;
    const list = (entries) => `<ul class="chain-log">${entries.map((row) => `<li><span class="subtext">Day ${row.day} · Batch ${row.batch}</span> ${esc(row.text)}</li>`).join('')}</ul>`;
    let heading = `The yard is between orders. The next ore tender opens on day ${nextDay}.`;
    let actions = '';
    if (current) {
      const from = systemById[current.from].name;
      const to = systemById[current.to].name;
      if (current.phase === 'processing') {
        heading = `Tern Kilns is rolling ${current.quantity} units of ore into ${Math.floor(current.quantity / CINDER_CHAIN.orePerPlate)} plates. The Bellows tender opens on day ${current.readyDay}.`;
      } else {
        heading = `${current.quantity} units of ${current.cargo} · ${from} → ${to}`;
      }
      if (offer) {
        const atPickup = s.ship.location === current.from && !s.ship.travelPlan;
        const { contract, quote } = offer;
        const plan = canTravelTo.includes(current.from) ? `<button type="button" class="btn-primary" data-action="chain-pickup" data-arg="${current.from}">Plan trip to pickup</button>` : '';
        const pickup = plan ? s.plotCourse(current.from) : null;
        const pickupNote = pickup?.ok ? ` About ${pickup.days} days to pickup${s.day + pickup.days > contract.expiryDay ? ', after the claim window' : ''}.` : '';
        const take = `<button type="button" class="btn-primary" data-action="accept" data-arg="${esc(contract.id)}" ${!canAct || quote.blocker ? 'disabled' : ''}>Take shipment &amp; launch</button>`;
        actions = `<p>Claim by day ${contract.expiryDay} · deliver by day ${current.dueDay} · ${money(quote.payout)} on full delivery</p>
          <p class="subtext">${atPickup ? `${quote.chance}% success · ${quote.days} days · ${quote.fuel} fuel. ${quote.blocker ? esc(quote.blocker) : ''}` : `Pick up at ${esc(from)}.${pickupNote} `}${money(CINDER_CHAIN.lateFee)} late fee on delivery.</p>
          <div class="controls">${atPickup ? take : plan}
          <button type="button" class="btn-secondary" data-action="chain-pass" data-arg="${esc(contract.id)}" ${canAct ? '' : 'disabled'}>Pass to ${esc(CINDER_CHAIN.carrier)}</button></div>
          ${fleet.length ? `<ul class="chain-fleet">${fleet.map((entry) => `<li>
            <button type="button" class="btn-secondary" data-action="chain-assign" data-arg="${esc(contract.id)}|${esc(entry.id)}" ${canAct && !entry.blocker ? '' : 'disabled'}>Assign ${esc(entry.name)}</button>
            <span class="subtext">${entry.blocker ? esc(entry.blocker) : `${entry.chance}% success · ${entry.days} days`}</span></li>`).join('')}</ul>` : ''}
          <p class="subtext">The broker gives the load to ${esc(CINDER_CHAIN.carrier)} after day ${contract.expiryDay}.</p>`;
      } else if (current.phase === 'player' || current.phase === 'fleet') {
        actions = `<p>${esc(current.shipName)} has the load. Delivery is due on day ${current.dueDay}.</p>${current.phase === 'player' ? this.contractExit(s) : ''}`;
      } else if (current.phase === 'carrier') {
        actions = `<p>${esc(CINDER_CHAIN.carrier)} has the load. Expected on day ${current.readyDay} · due day ${current.dueDay}.</p>`;
      } else if (current.phase === 'waiting') {
        actions = `<p>${esc(CINDER_CHAIN.carrier)} is waiting for the lane to reopen. The pickup window closes on day ${current.waitUntil}.</p>`;
      }
    }
    const { assigned, candidates, deliveries } = oreRoute;
    const routeControls = assigned
      ? `<p><strong>${esc(assigned.name)}</strong> · ${esc(assigned.status)}</p>
        <button type="button" class="btn-secondary" data-action="ore-route-release" data-arg="${esc(assigned.id)}" ${canAct ? '' : 'disabled'}>End ore assignment</button>
        <p class="subtext">Payroll ${money(assigned.payroll)}/day. The ship finishes any voyage underway and holds at its next port when released.</p>`
      : candidates.length ? `<ul class="chain-fleet">${candidates.map((entry) => `<li>
        <button type="button" class="btn-secondary" data-action="ore-route-assign" data-arg="${esc(entry.id)}" ${canAct && !entry.blocker ? '' : 'disabled'}>Assign ${esc(entry.name)} to ore run</button>
        ${entry.blocker ? `<span class="subtext">${esc(entry.blocker)}</span>` : ''}</li>`).join('')}</ul>`
        : `<p>Add a second ship at a shipyard and appoint a captain.</p>
           <button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">Open Fleet ▸</button>`;
    return `<section class="chain-panel" aria-label="Cinder Belt supply chain">
      <div class="panel-head"><h2>${icon('route')} Cinder Belt supply chain</h2><span class="subtext">Batch ${batch} · ${esc(CINDER_CHAIN.client)}</span></div>
      <p class="chain-ports">Ember Wells → Tern Kilns → Bellows Station</p>
      <section class="chain-ore-route" aria-label="${esc(CINDER_CHAIN.oreRoute.name)}">
        <h3>${esc(CINDER_CHAIN.oreRoute.name)}</h3>
        <p>The captain collects each available ore tender at Ember Wells, delivers to Tern Kilns, then checks for paid freight on the return if authorized. Plate shipments go to a separate tender.</p>
        <p class="subtext">${money(CINDER_CHAIN.oreRoute.pay)} per full ore delivery on standing orders · ${CINDER_CHAIN.oreUnits} cargo space required${deliveries ? ` · ${deliveries} ore ${deliveries === 1 ? 'delivery' : 'deliveries'} made` : ''}</p>
        ${routeControls}
      </section>
      <p><strong>${esc(heading)}</strong></p>
      ${actions}
      ${reports.length ? `<details open><summary>Shipment reports</summary>${list(reports.slice(0, 8))}</details>` : ''}
      ${watchedReports.length ? `<details open><summary>Your last tracked batch · ${watchedBatch}</summary>${list(watchedReports)}</details>` : ''}
    </section>`;
  }

  dispatchPanel(s, selected, port, preview) {
    const ship = s.getFleetShip(selected);
    const group = s.fleetCommand.groups.find(({ id }) => id === selected);
    const modes = group ? FLEET_DISPATCH_MODES : DISPATCH_MODES;
    const arrivalOrder = Object.hasOwn(modes, this.mapArrivalOrder) ? this.mapArrivalOrder : 'hold';
    const disabled = s.isOver || s.hasBlockingEvent || s.pendingCombat || s.pendingFleetCall;
    const blocker = port ? ship ? s.shipDispatchBlocker(ship.id, port, arrivalOrder)
      : group ? s.groupDispatchBlocker(group.id, port, arrivalOrder) : 'Choose a ship or fleet.' : null;
    const scope = ship ? `<label>Captain’s authority <select data-action="fleet-order" data-ship="${esc(ship.id)}" data-field="authority" ${disabled ? 'disabled' : ''}>
      ${Object.entries(COMMAND_AUTHORITY).map(([key, item]) => `<option value="${key}" ${ship.orders.authority === key ? 'selected' : ''}>${esc(item.label)}</option>`).join('')}</select></label>
      <label>Daily spending limit <select data-action="fleet-order" data-ship="${esc(ship.id)}" data-field="spendLimit" ${disabled ? 'disabled' : ''}>
      ${captainSpendOptions().map(([value, label]) => `<option value="${value}" ${String(ship.orders.spendLimit ?? '') === String(value) ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>` : '';
    const status = ship ? s.fleetStatus(ship).text : group ? s.getFleetCommandView().groups.find(({ id }) => id === group.id).status : null;
    const currentOrder = ship?.orders.dispatch ?? group?.order;
    const draft = selected ? this.itineraryDraft ?? [] : [];
    return `<section class="dispatch-panel" aria-label="Map orders">
      <div class="dispatch-fields">
        <label>Chart orders for <select data-action="map-dispatch-target">
          <option value="">Flagship</option>
          ${s.fleetCommand.groups.map((item) => `<option value="${esc(item.id)}" ${selected === item.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}
          ${s.fleet.filter((entry) => !s.taskFleetFor(entry.id)).map((entry) => `<option value="${esc(entry.id)}" ${selected === entry.id ? 'selected' : ''}>${esc(entry.ship.name)}</option>`).join('')}
        </select></label>
        ${scope}
        ${selected ? `<label>${draft.length ? 'After final stop' : 'On arrival'} <select data-action="map-arrival-order">${Object.entries(modes).map(([key, label]) => `<option value="${key}" ${arrivalOrder === key ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>` : ''}
        ${group?.mandate && !group.mandate.legacy && (arrivalOrder === 'patrol' || group.patrol) ? '<p class="subtext">Distress response follows this commander’s mandate in HQ.</p>'
          : group && (arrivalOrder === 'patrol' || group.patrol) ? `<label>Patrol distress response <select data-action="fleet-group-setting" data-group="${esc(group.id)}" data-field="patrol-response" ${disabled ? 'disabled' : ''}>
          ${Object.entries(PATROL_RESPONSE).map(([key, label]) => `<option value="${key}" ${group.patrolResponse === key ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>` : ''}
      </div>
      ${status ? `<p><strong>${esc(status)}</strong>${currentOrder ? ` <span class="subtext">${esc(systemById[currentOrder.port].short)} · ${esc(modes[currentOrder.mode])}</span>` : ''}</p>` : ''}
      ${preview && !preview.stops ? preview.blocked ? '<p class="warning">A ship has no open course. You can leave the order in place while conditions change.</p>' : preview.days
        ? `<p class="subtext">Charted passage to ${esc(systemById[port ?? currentOrder.port].short)} · about ${preview.days} sailing day(s).</p>` : '' : ''}
      ${selected ? this.itineraryPanel(s, selected, currentOrder, draft, preview, arrivalOrder, disabled) : ''}
      ${selected && port ? `<div class="controls">
        ${!draft.length ? `<button type="button" class="btn-primary" data-action="fleet-command"
          data-arg="${ship ? 'ship-dispatch' : 'group-dispatch'}|${esc(selected)}|${esc(port)}|${arrivalOrder}" ${disabled || blocker ? 'disabled' : ''}>${arrivalOrder === 'patrol' ? 'Patrol from ' : 'Send to '}${esc(systemById[port].short)}</button>` : ''}
        <button type="button" class="btn-secondary" data-action="map-add-stop" data-arg="${esc(port)}"
          ${disabled || draft.length >= ITINERARY_LIMIT || draft.at(-1) === port ? 'disabled' : ''}>Add ${esc(systemById[port].short)} as stop</button>
        <button type="button" class="btn-ghost" data-action="map-clear">Clear destination</button></div>
        ${blocker && !draft.length ? `<p class="warning">${esc(blocker)}</p>` : ''}`
        : selected ? `<p class="subtext">${draft.length ? 'Select the next station on the chart.' : 'Select a station on the chart to give a destination or build an itinerary.'}</p>` : ''}
      ${ship ? this.shipWorkOffers(s, ship, disabled) : ''}
      ${group ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">Fleet contracts and formation ▸</button>' : ''}
    </section>`;
  }

  itineraryPanel(s, id, order, draft, preview, mode, disabled) {
    const trip = (order?.resume ?? order)?.itinerary;
    const blocker = draft.length >= 2 ? s.fleetItineraryBlocker(id, draft, mode) : null;
    const pending = pendingStops(order?.resume ?? order);
    if (!draft.length && !trip) return '';
    const entries = draft.length ? draft : trip.ports;
    return `<section class="dispatch-itinerary" aria-label="${draft.length ? 'Itinerary draft' : 'Standing itinerary'}">
      <h3>${draft.length ? 'Itinerary draft' : order?.resume ? 'Itinerary paused for distress response' : pending.length ? 'Standing itinerary' : 'Itinerary completed'}</h3>
      <ol>${entries.map((port, index) => {
        const stop = !draft.length && order?.resume ? null : preview?.stops?.[draft.length ? index : index - trip.next];
        const note = !draft.length && index < trip.next ? 'Checked in'
          : stop?.blocked ? 'Waiting for open course' : stop?.days != null ? `About ${stop.days} sailing days` : '';
        return `<li><span>${esc(systemById[port].name)}${note ? ` <span class="subtext">· ${note}</span>` : ''}</span>
          ${draft.length ? `<button type="button" class="btn-ghost" data-action="map-remove-stop" data-arg="${index}" aria-label="Remove stop ${index + 1} at ${esc(systemById[port].short)}">Remove</button>` : ''}</li>`;
      }).join('')}</ol>
      ${draft.length ? `<div class="controls">
        ${draft.length >= 2 ? `<button type="button" class="btn-primary" data-action="map-issue-itinerary" data-arg="${mode}" ${disabled || blocker ? 'disabled' : ''}>Order ${draft.length} stops</button>` : ''}
        <button type="button" class="btn-ghost" data-action="map-clear-stops">Clear draft</button></div>
        ${blocker ? `<p class="warning">${esc(blocker)}</p>` : ''}` : ''}
      ${pending.length ? `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="stand-down-itinerary|${esc(id)}" ${disabled ? 'disabled' : ''}>${order?.resume ? 'Cancel remaining stops' : 'Stand down itinerary'}</button>` : ''}
    </section>`;
  }

  shipWorkOffers(s, ship, disabled = s.isOver) {
    const offers = s.getShipJobOffers(ship.id);
    if (!offers.length) return '';
    return `<div class="captain-offers"><h3>Jobs for your approval</h3><ul>
      ${offers.map(({ contract, chance, payout }) => `<li><span>${esc(contract.type)} to ${esc(systemById[contract.destination].short)} · ${money(payout)} · ${chance}% odds · expires day ${contract.expiryDay}${contract.coachedLead ? ` · ${esc(contract.jobLead)} leads with the captain supervising` : ''}</span>
        ${this.assignmentCrewLine(shipJobCrew(s, ship, contract))}
        <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="ship-job|${esc(ship.id)}|${esc(contract.id)}" ${disabled ? 'disabled' : ''}>Approve job</button></li>`).join('')}
    </ul></div>`;
  }

  assignmentCrewLine(readiness) {
    const { lead, isLeadFit, skill, required, fit, concerns, alternates, injured, strained } = readiness;
    return `<div class="subtext assignment-crew">
      <p class="${fit < required || !isLeadFit ? 'warning' : ''}">${esc(SKILL_SHORT[skill] ?? skill)} lead · ${esc(lead ?? 'Unassigned')}${lead && !isLeadFit ? ' · injured' : ''}
        · ${fit} fit aboard / ${required} needed</p>
      ${concerns.length ? `<ul class="warning">${concerns.map((text) => `<li>${esc(text)}</li>`).join('')}</ul><p>Crew-wide refusals apply to every lead.</p>` : ''}
      ${injured.length || strained.length ? `<p>${esc([...injured.map(({ name, injuredDays }) => name + ' injured ' + injuredDays + 'd'),
        ...strained.map(({ name, fatigue }) => name + ' fatigue ' + fatigue + '%')].join(' · '))}</p>` : ''}
      ${alternates.length ? `<details><summary>Other fit leads aboard</summary><ul>${alternates.map(({ name, chance }) =>
        `<li>${esc(name)} · ${chance}% full-success estimate</li>`).join('')}</ul></details>` : ''}</div>`;
  }

  regionalOpportunities(s, region) {
    const premium = REGIONAL_WORK[region];
    if (!premium) return '';
    const locations = new Map();
    const add = (port, label) => locations.set(port, [...(locations.get(port) ?? []), label]);
    Object.values(SHIP_CLASSES).filter(({ yard }) => yard && regionOf(yard) === region).forEach(({ yard, name }) => add(yard, name));
    Object.values(COMPONENTS).flatMap(({ options }) => Object.values(options))
      .filter(({ yard }) => yard && regionOf(yard) === region).forEach(({ yard, name }) => add(yard, name));
    Object.values(MODULES).filter(({ yard }) => yard && regionOf(yard) === region).forEach(({ yard, name }) => add(yard, name));
    CHARACTERS.filter(({ station, id }) => regionOf(station) === region && !s.characters[id])
      .forEach(({ station, name, archetype }) => add(station, `${name}, ${archetype.toLowerCase()}`));
    Object.entries(TRAINING_PORTS).filter(([port]) => regionOf(port) === region)
      .forEach(([port, academy]) => add(port, academy.name));
    Object.entries(PORT_RECRUITMENT).filter(([port]) => regionOf(port) === region)
      .forEach(([port, roles]) => add(port, 'Hiring ' + roles.join(' and ')));
    return `<details class="chart-stations"><summary>Regional work, outfitting and training</summary>
      <p class="subtext">${esc(premium.types.join(' and '))} contracts posted here pay a further ${Math.round((premium.rate - 1) * 100)}%. Standing and local conditions still affect quotes.</p>
      <ul>${[...locations].map(([port, items]) => `<li><button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${port}">${esc(systemById[port].short)}</button> <span class="subtext">${esc(items.join(' · '))}</span></li>`).join('')}</ul>
    </details>`;
  }

  atlasFreight(s, routes) {
    if (!routes.length) return '';
    return `<section class="contact-reports demand-reports" aria-label="Freight corridors">
      <h2>Freight corridors</h2>
      <ul class="atlas-freight">${routes.map((route) => {
        const port = systemById[route.to];
        const status = route.tender?.phase === 'open' ? 'Tender open' : route.tender?.carrier
          ? `${route.tender.carrier} · due ${route.tender.due}` : route.shortage ? 'Shortage' : 'Stocked';
        return `<li><button type="button" class="link-btn" data-action="map-region" data-arg="${esc(port.region)}">${esc(systemById[route.from].short)} → ${esc(port.short)}</button>
          <span class="subtext">${esc(GOODS[route.good].short)} · ${esc(status)}${route.competition.owner === 'company' ? ' · your standing route' : ''}</span></li>`;
      }).join('')}</ul>
      <details><summary>All tender controls</summary>${this.demandPanel(s, routes, { heading: false })}</details>
    </section>`;
  }

  demandPanel(s, routes, { canTravelTo = [], heading = true } = {}) {
    if (!routes.length) return '';
    const blocked = Boolean(s.guard());
    const take = (contract, label, why, support = '') => `<button type="button" class="btn-secondary" data-action="demand-take"
      data-arg="${esc(contract.id)}|${esc(support)}" ${blocked || why ? 'disabled' : ''}${why ? ` title="${esc(why)}"` : ''}>${esc(label)}</button>`;
    const cards = routes.map((r) => {
      const { tender, receipt, haul, escort, connection } = r;
      const name = GOODS[r.good].short.toLowerCase();
      const receiptText = receipt ? receipt.units
        ? `${receipt.carrier} delivered ${receipt.units === r.qty ? receipt.units : `${receipt.units} of ${r.qty}`} units.`
        : `${receipt.carrier} ${receipt.result === 'missed' ? 'missed pickup' : 'lost the shipment'}.` : '';
      const status = !tender ? r.fundingBlocker ? 'Shortage · funding needed' : r.shortage ? 'Stocks running low' : 'Supplies available'
        : { open: 'Tender open', waiting: 'Waiting for pickup', player: 'Company shipment', carrier: 'Rival shipment' }[tender.phase];
      const why = r.routeBlocker ?? r.haulBlocker;
      const controls = haul && r.atPickup ? `<div class="controls">
        ${r.protectedOnly ? '' : take(haul, `Haul · ${money(haul.payout)}`, why)}
        ${take(haul, `Haul with hired escort · ${money(r.hire)} cost`, why ?? r.hireBlocker ?? (s.company.cash < r.hire ? 'Insufficient cash for the escort.' : null), 'hired')}
        ${escort ? take(escort, `Escort ${r.carrier ?? 'the freighter'} · ${money(escort.payout)}`, r.escortBlocker) : ''}
      </div>
      ${r.escorts.length ? `<details><summary>Haul with a company escort</summary><div class="controls">
         ${r.escorts.map((ship) => take(haul, `${ship.name} · about ${money(ship.cost)} ${ship.homeDays ? `round trip · ${ship.outDays} days outbound` : 'in wages and departure costs'}`, why, ship.id)).join('')}
        ${r.station && !r.hireBlocker ? `<p class="subtext">${r.escorts.map((ship) => `${esc(ship.name)} · ${money(Math.abs(r.hire - ship.cost))} ${r.hire >= ship.cost ? 'less' : 'more'} per trip than hired cover`).join('<br>')}</p>` : ''}
        ${r.station ? `<p class="subtext">The round-trip estimate includes fuel, wages and provisions. It excludes repairs, idle payroll, purchase costs and other jobs the ship could take.</p>` : ''}
      </div></details>` : ''}
      ${!why ? `<p class="subtext">${money(r.haulQuote.advance)} deposit · ${r.haulQuote.days} days · ${money(Math.max(0, r.haulQuote.payout - r.haulQuote.profitIfSuccess))} estimated costs for your ship, before escort</p>` : ''}
      ${r.haulBlocker ? `<p class="subtext">${esc(r.haulBlocker)}</p>` : ''}` : '';
      return `<article class="contact-dispatch demand-route" aria-label="${esc(systemById[r.to].short)} supply tender">
        <div class="panel-head"><h3>${esc(systemById[r.from].short)} → ${esc(systemById[r.to].short)}</h3><span class="subtext">${esc(status)}</span></div>
        <p class="subtext">${esc(r.broker)} · ${r.stock} units of ${esc(name)} on hand · uses ${r.draw} per day · ${money(r.funds)} available${r.patrolHeld ? ` · ${money(r.patrolHeld)} reserved for patrol` : ''}</p>
        <p class="subtext">${esc(systemById[r.from].short)} has ${r.pickupStock} units at pickup${r.supplierStalled ? ' · production paused for lack of funds' : ''}.</p>
        ${r.station ? `<p class="subtext">Lab ${r.stock < r.draw ? 'short on parts' : 'operational'} · ${money(r.station.research)} left in the sponsor’s research fund · ${r.station.workDays} staffed workdays · ${r.station.offline} days short of parts.</p>
          ${r.to === s.ship.location && !s.ship.travelPlan ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="market">Sell parts to the lab</button>' : ''}` : ''}
        ${connection ? `<details>
          <summary>Factory inputs · ${esc(GOODS[connection.good].short)} · ${connection.stock} reserved</summary>
          ${connection.from ? `<p class="subtext"><button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(connection.from)}">${esc(systemById[connection.from].short)}</button>
            sends ${esc(GOODS[connection.good].short.toLowerCase())} to <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(r.from)}">${esc(systemById[r.from].short)}</button>. ${esc(connection.use)}</p>`
            : '<p class="subtext">The regular export source is beyond your confirmed charts.</p>'}
          <p class="subtext">Sell this cargo through Trade at the receiving works. An input adds up to three extra units of finished stock when production has room and funds.</p>
          ${connection.shipment ? `<p>${esc(connection.shipment.carrier)} has ${connection.shipment.units} units inbound for day ${connection.shipment.due}.</p>` : ''}
          ${connection.receipt ? `<p class="subtext">Day ${connection.receipt.day} · ${esc(connection.receipt.carrier)} delivered ${connection.receipt.units} units · ${connection.added} extra units made to date.</p>` : ''}
        </details>` : ''}
        ${this.demandCompetition(r, blocked)}
        ${this.earnedFreight(r, blocked)}
        ${haul ? `<p>${r.qty} units · ${money(haul.payout)} total · ${riskTag(haul.risk)} · offers close day ${tender.closes}</p>
          ${r.protectedOnly ? '<p class="subtext">The broker requires protection for the freight on this passage.</p>' : ''}
          ${r.routeBlocker ? `<p class="subtext">${esc(r.routeBlocker)}</p>` : ''}
          ${controls}
          <div class="controls">${!r.atPickup && canTravelTo.includes(r.from) ? `<button type="button" class="link-btn" data-action="chain-pickup" data-arg="${esc(r.from)}">Chart the pickup</button>` : ''}
            <button type="button" class="btn-ghost" data-action="demand-pass" data-arg="${r.id}" ${blocked || r.passBlocker ? 'disabled' : ''}>Pass on shipment</button></div>`
          : tender?.phase === 'waiting' ? `<p>${esc(r.pickupBlocker ?? 'A carrier is arranging pickup.')}</p>`
            : tender ? `<p>${esc(tender.carrier)} is carrying ${tender.units} units of ${esc(name)}. Expected day ${tender.due}${tender.escort ? ` · escorted by ${esc(tender.escort)}` : tender.protection || tender.role === 'escort' ? ' · escorted' : ''}${tender.detour ? ' · diverted via ' + tender.detour.slice(0, -1).map(({ port }) => esc(systemById[port].short)).join(' → ') : ''}.</p>` : ''}
        ${r.fundingBlocker ? `<p>${esc(r.fundingBlocker)} ${r.station ? 'The lab uses its remaining stock while the sponsor has no funded load.' : 'The local market can still buy smaller deliveries it can afford.'}</p>` : ''}
        ${receiptText ? `<p class="subtext">Day ${receipt.day} · ${esc(receiptText)}${receipt.escort ? ` Escort by ${esc(receipt.escort)}.` : ''}${receipt.detour
          ? ' Diverted via ' + receipt.detour.slice(0, -1).map(({ port }) => esc(systemById[port].short)).join(' → ') + '.' : ''}${Number.isInteger(receipt.brokerSpent) ? ` Broker spent ${money(receipt.brokerSpent)}.` : ''}</p>` : ''}
      </article>`;
    }).join('');
    return `<section class="contact-reports demand-reports" aria-label="Supply tenders">${heading ? '<h2>Supply tenders</h2>' : ''}${cards}</section>`;
  }

  earnedFreight(route, blocked) {
    const { current, previous, candidates } = route.assignment;
    if (route.competition.owner !== 'company' && !current && !previous) return '';
    const fact = (label, value) => `<div class="kv"><span>${label}</span><strong>${money(value)}</strong></div>`;
    const margin = (label, value) => `<div class="kv"><span>${label}</span><strong class="${value < 0 ? 'bad' : 'good'}">${signed(value)}</strong></div>`;
    const ledger = (r, title) => `<section class="service-candidate" aria-label="${title}">
      <h4>${title} · ${esc(r.name)}</h4>
      <p>${esc(r.status ?? r.reason)} · day ${r.started}${r.ended ? ` to ${r.ended}` : ' onward'}</p>
      <div class="kv-grid">${margin('Cash margin', r.cash)}${fact('Freight paid', r.income)}${margin('Margin after fuel on hand', r.operating)}</div>
      <p class="subtext">${r.units} units delivered · ${r.onTime} on time · ${r.late} late · ${r.partial} partial · ${r.lost} lost · ${r.missed} missed</p>
      <details><summary>Operating costs</summary><div class="kv-grid">
        ${fact('Payroll', r.costs.wages)}${fact('Fuel purchased', r.costs.fuel)}${fact('Dock fees', r.costs.fees)}
        ${fact('Repairs', r.costs.repair)}${fact('Escort, tolls and other costs', r.costs.otherExpense)}
      </div><p class="subtext">Includes waiting, return costs and paid loads on the way. The fuel adjustment uses the station price at assignment. Hull purchase and company debt are outside these figures.</p></details>
    </section>`;
    return `<div class="earned-freight">
      ${current ? `${ledger(current, 'Assigned freight')}
        <button type="button" class="btn-secondary" data-action="demand-assign" data-arg="${route.id}|end" ${blocked || current.stopping ? 'disabled' : ''}>${current.stopping ? 'Ending after this voyage' : 'End ship assignment'}</button>` : ''}
      ${!current && route.competition.owner === 'company' ? `<div class="controls">${candidates.map(({ id, name, blocker }) => `<button type="button" class="btn-secondary"
        data-action="demand-assign" data-arg="${route.id}|${esc(id)}" ${blocked || blocker ? 'disabled' : ''} ${blocker ? `title="${esc(blocker)}"` : ''}>Assign ${esc(name)}</button>`).join('')}</div>
        ${candidates.filter(({ blocker }) => blocker).map(({ name, blocker }) => `<p class="subtext">${esc(name)} · ${esc(blocker)}</p>`).join('')}
        <p class="subtext">${candidates.length ? 'The captain can pick up paid freight on the way back and hires protection when required. The spending limit still applies.' : 'Add and staff a second ship at a shipyard to delegate this route.'}</p>` : ''}
      ${previous ? `<details><summary>Last assignment · ${signed(previous.cash)} cash margin</summary>${ledger(previous, 'Last assignment')}</details>` : ''}
    </div>`;
  }

  demandCompetition(route, blocked) {
    const rights = route.competition;
    const { player, incumbent, required, minimum, state } = rights.requirements;
    const owned = rights.owner === 'company';
    const act = (terms, label, disabled) => `<button type="button" class="btn-secondary" data-action="demand-bid"
      data-arg="${esc(route.id)}|${terms}" ${disabled ? `title="${esc(disabled)}"` : ''} ${blocked || disabled ? 'disabled' : ''}>${esc(label)}</button>`;
    return `<details ${state === 'vacant' ? 'open' : ''}>
      <summary>${owned ? 'Your company has first call' : rights.ownerName ? `${esc(rights.ownerName)} has first call`
        : rights.bidDay ? `Route review on day ${rights.bidDay}` : 'Route open to new carriers'}</summary>
      ${owned ? `<p>${rights.fee ? `${money(rights.fee)} per full load` : esc(rights.terms)} through day ${rights.expiry} · ${rights.onTime}/${rights.renewAt} on-time loads · ${rights.missed} missed, late or partial.</p>
        ${rights.challenge ? `<p class="warning">${esc(rights.challenge.name)} offers ${money(rights.challenge.fee)} per load at ${rights.challenge.reliability.percentage}% recent reliability. The broker can switch after this term.</p>` : ''}
        ${rights.counterFloor !== null ? `<p class="subtext">Approved renewal floor ${money(rights.counterFloor)} per load.</p>` : ''}
        <div class="controls">${act('release', 'Release first call', false)}
          ${rights.counterFloor !== null || rights.challenge?.matchable ? `<button type="button" class="btn-secondary" data-action="demand-counter" data-arg="${esc(route.id)}"
            ${blocked ? 'disabled' : ''}>${rights.counterFloor === null ? 'Authorize match · ' + money(rights.challenge.fee) : 'Cancel approved match'}</button>` : ''}</div>`
        : `<p class="subtext">Your record ${player.onTime}/${player.total} on time · need ${required} on time and at least ${minimum}%${rights.bidDay ? ` · review day ${rights.bidDay}` : ''}.</p>
        <p class="subtext">${incumbent ? `Incumbent ${incumbent.percentage}% on time${incumbent.observed < incumbent.total ? ' with prior service included' : ''} · ${state === 'troubled' ? 'broker seeking cover' : 'agreement working'}` : 'No incumbent'} · reference freight rate ${money(rights.referenceFee)} per full load.</p>
        ${rights.applicationsUntil ? `<p class="subtext">The broker is taking bids. Qualified rivals can be awarded the route from day ${rights.applicationsUntil}.</p>` : ''}
        ${rights.blocker ? `<p class="subtext">${esc(rights.blocker)}</p>` : ''}
        <ul>${rights.bids.map(({ terms, label, fee, reason, fundingBlocker }) => `<li>${act(terms, `${label} · ${money(fee)}`, rights.blocker ?? fundingBlocker)}
          ${!rights.blocker && (fundingBlocker || reason) ? ` <span class="subtext">${esc(fundingBlocker ?? reason)}</span>` : ''}</li>`).join('')}</ul>${informedBid(rights, blocked)}`}
      ${rights.lastBid ? `<p class="subtext">Day ${rights.lastBid.day} · ${rights.lastBid.intelligence ? 'Register-backed bid' : 'Bid'} ${rights.lastBid.won ? 'accepted' : 'declined'}${rights.lastBid.reason ? ` · ${esc(rights.lastBid.reason)}` : ''}.</p>` : ''}
      ${rights.update ? `<p class="subtext">Day ${rights.update.day} · ${esc(rights.update.text)}</p>` : ''}
      <ul class="carrier-bids">${rights.firms.map((firm) => `<li>
        <strong><span class="firm-monogram" aria-hidden="true">${esc(initialsOf(firm.name))}</span>${esc(firm.name)}</strong> · ${esc(firm.tierLabel)} · ${{ freight: 'Freight', escort: 'Convoy escorts', closed: 'Closed' }[firm.model]}
        ${firm.active ? ' · First call' : ''}${firm.branch ? ` · ${esc(firm.branch)} branch` : ''}
        ${firm.model === 'closed' ? '' : `<p class="subtext">${money(firm.cash)} operating cash${firm.model === 'freight' ? ` · ${money(firm.fee)} quoted per load` : ''}
          · ${firm.ships} ${firm.ships === 1 ? 'ship' : 'ships'} · ${firm.full} full loads${firm.invested ? ` · ${money(firm.invested)} invested in expansion` : ''}
          ${firm.lossPeriods ? ` · ${firm.lossPeriods} unprofitable review${firm.lossPeriods === 1 ? '' : 's'}` : ''}</p>`}
      </li>`).join('')}</ul>
    </details>`;
  }

  renderFreight(s) {
    const circuits = s.getFreightCircuits();
    const regions = [...new Set(circuits.map(({ ports }) => regionOf(ports[0])))];
    const sailing = circuits.filter(({ active }) => active);
    const selected = this.freightRegion ?? (sailing.length ? '' : regionOf(s.ship.location));
    const visible = selected ? circuits.filter(({ ports }) => regionOf(ports[0]) === selected) : circuits;
    const guard = Boolean(s.guard());
    const port = (id) => `<button type="button" class="link-btn" data-action="company-port" data-arg="${esc(id)}">${esc(systemById[id].short)}</button>`;
    const margin = (n) => `<strong class="${n < 0 ? 'bad' : 'good'}">${signed(n)}</strong>`;
    this.el('panel-freight').innerHTML = `<section class="panel freight-desk">
      <div class="panel-head"><div><h2>Freight circuits</h2><p class="subtext">Carry a different load at each stop. The final shipment pays for the trip home.</p></div>
        <label>Region <select data-action="freight-region"><option value="" ${selected ? '' : 'selected'}>All known regions</option>
          ${[...new Set([...(selected ? [selected] : []), ...regions])].map((id) => `<option value="${esc(id)}" ${selected === id ? 'selected' : ''}>${esc(REGIONS[id].name)}</option>`).join('')}</select></label></div>
      ${sailing.length && selected ? `<div class="controls">${sailing.map(({ name, ports, active }) =>
        `<button type="button" class="btn-secondary" data-action="freight-region" data-arg="${esc(regionOf(ports[0]))}">${esc(name)} · leg ${active.step + 1}/${ports.length}</button>`).join('')}</div>` : ''}
      <div class="freight-board">${visible.map(({ id, name, legs, season, active, crews, cash, retry, history }) => {
        const gross = legs.reduce((sum, leg) => sum + leg.fee, 0);
        const captain = active && s.getFleetShip(active.ship);
        const result = history[0];
        return `<article class="freight-manifest">
          <div class="panel-head"><h3>${esc(name)}</h3><span class="chip">${esc(season)}</span></div>
          <p class="freight-manifest__total"><strong>${money(gross)}</strong> full delivery fees · ${active ? `due day ${active.due}` : s.day < retry ? `reopens day ${retry}` : `${money(cash)} buyer cash`}</p>
          <ol class="freight-stops">${legs.map((leg, i) => {
            const home = i === legs.length - 1;
            const receipt = active?.results[i];
            return `<li class="${home ? 'freight-stop--return' : ''}" ${active?.step === i ? 'aria-current="step"' : ''}>
              <div>${port(leg.from)} <span aria-hidden="true">→</span> ${port(leg.to)} ${home ? '<span class="chip">Paid return</span>' : ''}</div>
              <span class="subtext">${leg.units} ${esc(GOODS[leg.good].short.toLowerCase())} · ${money(leg.fee)}${receipt ? ` · delivered ${receipt.units}, paid ${money(receipt.paid)}` : active?.step === i ? ' · current leg' : ''}</span></li>`;
          }).join('')}</ol>
          ${active ? `<p><strong>${esc(captain?.ship.name ?? active.name)}</strong> · ${money(active.paid)} paid · ${money(active.operating)} operating costs · ${margin(active.paid - active.operating)}</p>
            ${captain?.supplyBlocker?.day >= s.day - 1 ? `<p class="warning">${esc(captain.supplyBlocker.text)}</p>` : ''}
            <button type="button" class="btn-secondary" data-action="freight-circuit" data-arg="${esc(id)}|cancel" ${guard || active.stop ? 'disabled' : ''}>${active.stop ? 'Recall ordered' : 'Recall at next berth'}</button>`
            : crews.length ? `<ul class="freight-quotes">${crews.map((crew) => `<li><strong>${esc(crew.name)}</strong> · about ${crew.days} days · ${money(crew.operating)} estimated costs · ${margin(crew.margin)} expected net
                ${crew.blocker ? `<p class="subtext">${esc(crew.blocker)}</p>` : ''}
                <button type="button" class="btn-secondary" data-action="freight-circuit" data-arg="${esc(id)}|${esc(crew.id)}" ${guard || crew.blocker ? 'disabled' : ''}>Book ${esc(crew.name)}</button></li>`).join('')}</ul>`
              : `<p class="subtext">Dock a staffed fleet freighter at ${port(legs[0].from)} to get a quote and book.</p>`}
          ${result ? `<details><summary>Last run · ${esc(result.outcome)} · ${signed(result.paid - result.operating)}</summary>
            <p>Day ${result.day} · ${esc(result.name)} · ${esc(result.season)} · ${money(result.paid)} paid · ${money(result.operating)} operating costs, including fuel inventory · ${money(result.costs)} cash spent</p>
            <ol>${legs.map((leg, i) => `<li>${esc(systemById[leg.to].short)}${i === legs.length - 1 ? ' (return)' : ''} · ${result.results[i] ? `${result.results[i].units} delivered, ${money(result.results[i].paid)} paid` : 'No delivery'}</li>`).join('')}</ol></details>` : ''}
        </article>`;
      }).join('') || '<p>No accessible circuits in this region. Select All known regions to see other boards.</p>'}</div>
    </section>`;
  }

  cutterYardPanel(prize, orders) {
    const { yard, id, name, port } = prize;
    return `<article class="card" aria-label="Captured cutter yard">
      <h4>${esc(name)} · ${yard.titleDay ? 'Registered' : 'Pending title'}</h4>
      <p>${prize.berthed ? 'Berthed at' : 'Under tow to'} ${esc(systemById[port].short)}${prize.due ? ` · ETA day ${prize.due}` : ''}
        · hull ${yard.hull}% · drive ${yard.drive}% · weapons ${yard.weapons}%</p>
      <p>Tow ${money(prize.recovery?.tow ?? 0)} · ${yard.titleDay ? `title paid ${money(yard.titleFee)}` : `registration ${money(prize.fee)}`}${yard.repair ? ` · refit and berth ${money(yard.repair + yard.upkeep)}` : ''}.</p>
      ${yard.berthBlocker ? `<p class="subtext">${esc(yard.berthBlocker)}</p>
        <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(port)}">Find the yard on the chart</button>` : `
        ${yard.refitDue ? `<p>Refit under way · ready day ${yard.refitDue}.</p>`
          : !yard.refitted && yard.refit.points ? `<p>Refit to 82% or better · ${money(yard.refit.total)} with berth · ${yard.refit.days} days.
            Projected yard offer ${money(yard.refit.projected)}.</p>` : ''}
        ${yard.titleDay ? `<p>Yard offer ${money(yard.sale.value)} · ${money(yard.sale.cash)} to the company${yard.sale.toLender ? ` · ${money(yard.sale.toLender)} to the lender` : ''}${yard.sale.forWages ? ` · ${money(yard.sale.forWages)} to unpaid wages` : ''}.</p>
          <p class="subtext">Project margin before debt repayment ${signed(yard.margin)}.</p>` : ''}
        <div class="controls">${!yard.titleDay ? orders('register-cutter', id, 'Register cutter · ' + money(prize.fee), yard.registerBlocker) : ''}
          ${!yard.refitted && !yard.refitDue && yard.refit.points ? orders('refit-cutter', id, 'Order cutter refit · ' + money(yard.refit.total), yard.refitBlocker) : ''}
          ${yard.titleDay ? orders('sell-cutter', id, 'Sell cutter · ' + money(yard.sale.value), yard.sellBlocker)
            + orders('commission-cutter', id, 'Add cutter to fleet', yard.commissionBlocker) : ''}
          ${!yard.refitDue ? orders('abandon', id, 'Relinquish claim') : ''}</div>
        ${[...new Set([yard.titleDay ? yard.sellBlocker : yard.registerBlocker, yard.titleDay ? yard.commissionBlocker : null,
          yard.refit.points && !yard.refitDue ? yard.refitBlocker : null].filter(Boolean))].map((why) => `<p class="subtext">${esc(why)}</p>`).join('')}
      `}</article>`;
  }

  wreckRegistryPanel(s, region) {
    const wrecks = s.getSalvageRegistry(region);
    const { prize, custody } = s.getPrizeRecovery();
    if (!wrecks.length && !prize && !custody.length) return '';
    const orders = (action, id, label, blocked = false) => `<button type="button" class="btn-secondary" data-action="prize-action"
      data-arg="${esc(action + '|' + id)}" ${s.guard() || blocked ? 'disabled' : ''}>${esc(label)}</button>`;
    return `<section class="contact-dispatch" id="wreck-registry" aria-label="Wrecks and prizes">
      <h3>Wrecks and prizes</h3>
      ${custody.length ? `<h4>Custody aboard the flagship</h4><ul class="intel-evidence">${custody.map((row) => `<li>
        <div class="intel-person">${avatar(row.person, 56)}<div><strong>${esc(row.person.name)}</strong><p>${esc(row.person.archetype)} · From ${esc(row.name)}</p></div></div>
        <p>Temporary custody through day ${row.due}. Occupies two hold units.</p>
        <p class="subtext">${row.person.prizeMemory.legalWork ? 'Will only consider licensed work. ' : ''}${esc(row.offerBlocker ?? '')}</p>
        <div class="controls">${orders('offer', row.id, `Offer a berth · ${money(row.bonus)} · ${row.chance}%`, row.offerBlocker)}
          ${orders('release', row.id, 'Release ashore', !row.docked)}
          ${orders('handover', row.id, 'Hand over to port authorities', !row.official)}</div></li>`).join('')}</ul>` : ''}
      ${prize?.yard ? this.cutterYardPanel(prize, orders) : prize ? `<div class="card"><h4>${esc(prize.name)} · ${prize.licensed ? 'Salvage claim' : 'Stolen prize'}</h4>
        <p>${prize.berthed ? 'Secured at' : prize.delivery?.mode==='fly'?'Prize crew flying to':'Under tow to'} ${esc(systemById[prize.port].short)}${prize.due ? ` · ETA day ${prize.due}` : ''} · Hull ${prize.hull}% · Drive ${prize.drive}%</p>
        <p class="subtext">${esc(prize.blocker ?? 'Your fleet will receive a damaged hull that needs repairs and a captain.')}</p>
        <div class="controls">${orders('claim', prize.id, (prize.licensed ? 'Register salvaged hull · ' : 'Commission off-book · ') + money(prize.fee), prize.blocker)}
          ${prize.transfer ? orders('transfer', prize.id, `Hire a tug to ${systemById[prize.transfer.port].short} · ${prize.transfer.days} days · ${money(prize.transfer.fee)}`, s.company.cash < prize.transfer.fee) : ''}
          ${prize.at ? orders('abandon', prize.id, 'Relinquish claim') : ''}
          <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(prize.port)}">Find berth on chart</button></div></div>` : ''}
      ${wrecks.map((wreck) => `<details ${wreck.nearby && !wreck.recovered ? 'open' : ''}>
        <summary>${esc(wreck.name)} · ${wreck.recovered?.kind === 'tow' ? 'Taken in tow' : wreck.recovered ? 'Recovery attempted' : s.day > wreck.expires ? 'Bearing lost' : `Through day ${wreck.expires}`}</summary>
        <p>${esc(systemById[wreck.from].short)}${wreck.from === wreck.to ? ' approach' : ` → ${esc(systemById[wreck.to].short)}`}
          ${wreck.registered ? ' · registered claim, salvage raises local heat' : ''}.
          <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(wreck.from)}">Find on chart</button></p>
        ${!wreck.recovered && wreck.people && s.day <= wreck.day + 3 ? `<p>${orders('board', wreck.id, 'Take one survivor into custody', wreck.boarding)}
          <span class="subtext">${esc(wreck.boarding ?? `${wreck.people} aboard · requires two free hold units per person`)}</span></p>` : ''}
        ${!wreck.recovered && wreck.tow ? `<p>${orders('tow', wreck.id, wreck.tow.yard ? `Hire yard tow · ${money(wreck.tow.yard.fee)}`
          : wreck.capture ? 'Hire yard tow' : 'Take the hull in tow', wreck.tow.blocker)}
          <span class="subtext">${esc(wreck.tow.blocker ?? (wreck.tow.yard
            ? `Delivery to ${systemById[wreck.tow.yard.port].short} on day ${s.day + wreck.tow.yard.days}. Company tugs can also collect it from Tug dispatch.`
            : `${wreck.tow.chance}% · adds one day · title fee at port`))}</span></p>` : ''}
        ${!wreck.recovered ? wreck.cuts.map((cut) => `<p><button type="button" class="btn-secondary" data-action="wreck-recover" data-arg="${wreck.id}|${cut.id}" ${s.guard() || cut.blocker ? 'disabled' : ''}>${esc(wreck.capture && cut.id === 'machinery' ? 'Strip cutter for parts and metals' : cut.label)}</button>
          <span class="subtext">${cut.blocker ? esc(cut.blocker) : cut.id==='serial'?`${cut.chance}% · one day · +13 heat · four cargo units · failure costs 5 hull. Fence the crate or pay restitution to fit it.`:`${cut.chance}% · ${cut.parts} parts${cut.metal ? ` + ${cut.metal} metals` : ''}${cut.delay ? ' · adds one day' : ''} · failure −${cut.delay ? 5 : 2} hull. On success · ${CACHE_ODDS[cut.id].standard}% standard gear, ${CACHE_ODDS[cut.id].rare}% rare gear.`}</span></p>`).join('') : ''}
      </details>`).join('')}
    </section>`;
  }

  raidWarrantsPanel(s, region) {
    const warrants = s.getRaidResponse(region);
    if (!warrants.length) return '';
    return `<section class="contact-dispatch"><h3>Regional raid warrants</h3><ul>${warrants.map((warrant) =>
      `<li><strong>${esc(warrant.name)}</strong> · ${esc(REGIONS[warrant.region].name)} · ${money(warrant.fine)} to settle
        <p class="subtext">Armed patrols check approaches from day ${warrant.patrol}. Warrant expires after day ${warrant.until} if there are no further raids.</p>
        ${warrant.canPay ? `<button type="button" class="btn-secondary" data-action="pay-raid-warrant" data-arg="${esc(warrant.region)}" ${s.guard() ? 'disabled' : ''}>Settle warrant</button>` : ''}</li>`).join('')}</ul></section>`;
  }

  pirateProtectionPanel(s, region = null) {
    const posts = s.getPirateProtection(region);
    const patrols = s.getProtectionPatrolOptions(region).filter(({ options }) => options.filter(({ blocker }) => !blocker).length >= 2);
    if (!posts.length && !patrols.length && (region || !s.fleetCommand.groups.some(({ duty }) => duty === 'raid'))) return '';
    const disabled = Boolean(s.guard());
    const action = (id, group, policy, label, blocker = null) => `<button type="button" class="btn-secondary"
      data-action="pirate-watch" data-arg="${esc(id)}|${esc(group)}|${policy}" ${blocker || disabled ? 'disabled' : ''}>${esc(label)}</button>`;
    return `<section class="panel pirate-protection">
      <div class="panel-head"><h2>${icon('warning')} Pirate protection</h2></div>
      <p class="subtext">Gather two armed ships at a freight pickup for a single watch, or at a junction for a shared patrol. Carriers can divert or hire escorts. Each interception burns three fuel from the command ship.</p>
      ${patrols.map(({ group, name, base, options, daily }) => `<form data-pirate-patrol class="contact-dispatch">
        <h3>${esc(name)} · ${esc(systemById[base].short)}</h3>
        <p class="subtext">${money(daily)} per day in wages and berthing. Fuel and the costs of naval contact are additional.</p>
        <input type="hidden" name="base" value="${esc(base)}"><input type="hidden" name="group" value="${esc(group)}">
        <fieldset><legend>Choose two to four freight lanes</legend>
          ${options.map(({ id, lane, blocker, traffic }) => `<label class="pirate-lane"><input type="checkbox" name="lane" value="${esc(id)}" ${disabled || blocker ? 'disabled' : ''}>
            ${esc(lane)} <small>· ${esc(blocker ?? traffic)}</small></label>`).join('')}
        </fieldset>
        <div class="controls"><label>Demand rate <select name="policy"><option value="measured">24% of freight fee</option><option value="heavy">38% · faster naval response</option></select></label>
          <button class="btn-primary" type="submit" ${disabled ? 'disabled' : ''}>Start shared patrol</button></div>
      </form>`).join('')}
      ${posts.map(({ id, lane, post, candidates, reports }) => {
        const hunt = post?.hunt;
        const offer = post?.offer;
        return `<article class="contact-dispatch">
          <h3>${post?.lanes ? esc(systemById[post.base].short) + ' · Shared patrol' : esc(lane)}</h3>
          ${post ? `<p><strong>${esc(post.name)}</strong> · ${post.watch ? 'On watch' : 'Watch ended'} · ${money(post.income)} collected · ${money(post.runningCosts)} fleet operating costs · <strong class="${post.income >= post.runningCosts ? 'good' : 'bad'}">${signed(post.income - post.runningCosts)} net</strong></p>
            ${post.lanes ? `<ul class="fleet-reports">${post.lanes.map((row) => `<li><strong>${esc(row.lane)}</strong> · ${row.paid} paid (${money(row.income)}) · ${row.diverted} diverted · ${row.escorted} escorted · ${row.refused} sailed without cover</li>`).join('')}</ul>` : ''}
            ${post.watch ? action(id, post.group, 'end', post.lanes ? 'End shared patrol' : 'End protection watch') : ''}` : ''}
          ${hunt ? `<p class="warning">${esc(FACTIONS[hunt.faction].name)} · ${hunt.phase === 'contact' ? 'squadron in contact' : hunt.next ? `sailing to ${esc(systemById[hunt.next].short)}, ETA day ${hunt.due}` : `at ${esc(systemById[hunt.port].short)}, next move day ${hunt.due}`}</p>` : ''}
          ${offer ? `<p class="warning"><strong>${esc(offer.name)}</strong> has until day ${offer.due} to claim ${money(offer.reward)} for turning in the command ship.</p>
            <p class="subtext">Change the commander in Fleet or end the watch before the deadline. Trust, loyalty, greed and unpaid wages affect the decision.</p>` : ''}
          ${post?.watch ? '' : candidates.map(({ id: group, name, blocker }) => `<p><strong>${esc(name)}</strong>${blocker ? ` · ${esc(blocker)}` : ''}</p>
            <div class="controls">${action(id, group, 'measured', 'Demand 24% of freight fee', blocker)}
              ${action(id, group, 'heavy', 'Demand 38% · faster naval response', blocker)}</div>`).join('')}
          ${reports.length ? `<ul class="fleet-reports">${reports.map(({ day, text }) => `<li>Day ${day} · ${esc(text)}</li>`).join('')}</ul>` : ''}
        </article>`;
      }).join('') || '<p>Gather the pirate fleet at the origin of a regular freight lane to see the available watches.</p>'}
    </section>`;
  }

  firstContactPanel(s, region, atlas) {
    const { border, exchange } = s.getContactView();
    const relevant = (info) => atlas || region === info.region || region === regionOf(info.staging);
    const guarded = Boolean(s.guard());
    const action = (id, label, blocker = null) => `<button type="button" class="btn-secondary" data-action="first-contact" data-arg="${id}" ${guarded || blocker ? 'disabled' : ''}${blocker ? ` title="${esc(blocker)}"` : ''}>${esc(label)}</button>`;
    const report = (info) => `<article class="contact-dispatch">
      <h3>${esc(REGIONS[info.region].short)} · Unconfirmed report</h3>
      <p>Confirm this chart at ${esc(systemById[info.staging].name)}.</p>
      ${!s.ship.travelPlan && s.ship.location === info.staging ? action('listen', 'Contact the relay') : ''}
    </article>`;
    const borderReport = !relevant(BORDER) ? '' : !border ? report(BORDER) : `<article class="contact-dispatch" aria-label="Dry Beacon dispatch">
      <div class="panel-head"><h3>Dry Beacon</h3><span class="subtext">${esc(FACTIONS[s.factionOf(BORDER.outpost)].label)} control</span></div>
      ${border.status === 'open' ? `<p>The civilian berth needs ${BORDER.reliefUnits} units of medicine by day ${border.due}. Without the shipment, the Directorate can take the depot.</p>
        ${border.courierDue ? `<p>Longward relief tender due day ${border.courierDue}.</p>` : `<div class="controls">
          ${action('relief', `Deliver medicine · ${money(BORDER.reliefPay)}`, border.reliefBlocker)}
          ${action('courier', `Hire relief tender · ${money(BORDER.courierCost)}`, border.courierBlocker)}
        </div>${border.reliefBlocker ? `<p class="subtext">${esc(border.reliefBlocker)}</p>` : ''}
        ${border.courierBlocker ? `<p class="subtext">${esc(border.courierBlocker)}</p>` : ''}`}`
        : border.status === 'held' ? `<p>${border.deliveredBy === 'courier' ? 'Your Longward relief tender' : 'Your flagship'} delivered on day ${border.finished}. The civilian berth stayed open.</p>`
          : `<p>The Directorate captured the depot on day ${border.finished}. ${s.day < border.blockadeUntil ? `Inbound traffic stays closed through day ${border.blockadeUntil - 1}. Outbound flights can still leave for Longward.` : 'The Directorate lifted its inbound screening.'} Depot fuel costs more under occupation.</p>`}
      ${border.cleared ? `<p class="good">The picket withdrew on day ${border.cleared}. Interior lanes are open.</p>`
        : `<p class="subtext">The Orthean picket still controls passage to the inner stations. Confronting it from Dry Beacon starts a fight.</p>
          ${action('approach-picket', 'Confront the picket', border.challengeBlocker)}`}
    </article>`;
    const exchangeReport = !relevant(EXCHANGE) ? '' : !exchange ? report(EXCHANGE) : `<article class="contact-dispatch" aria-label="Mooring Nine tender">
      <div class="panel-head"><h3>Mooring Nine</h3><span class="subtext">${exchange.permit ? 'Inner-port permit held' : 'Neutral port'}</span></div>
      ${exchange.status === 'open' ? `<p>Deliver ${EXCHANGE.units} units of parts by day ${exchange.due}. The first carrier receives ${money(EXCHANGE.payout)} and an inner-port permit.</p>
        <div class="controls">${action('first-tender', 'Deliver first shipment', exchange.deliveryBlocker)}
          ${action('pass-tender', 'Pass to Meridian Haulage')}</div>
        ${exchange.deliveryBlocker ? `<p class="subtext">${esc(exchange.deliveryBlocker)}</p>` : ''}`
        : exchange.status === 'rival-en-route' ? `<p>${esc(EXCHANGE.rival)} took the tender. The parts are due at Mooring Nine on day ${exchange.rivalDue}.</p>`
          : `<p>${exchange.status === 'player' ? 'Your flagship' : esc(EXCHANGE.rival)} delivered ${EXCHANGE.units} units of parts on day ${exchange.delivered}.</p>`}
      ${exchange.status === 'rival' && !exchange.permit ? `<div class="controls">${action('permit', `Register inner-port permit · ${money(EXCHANGE.permitFee)}`, exchange.permitBlocker)}</div>
        ${exchange.permitBlocker ? `<p class="subtext">${esc(exchange.permitBlocker)}</p>` : ''}` : ''}
    </article>`;
    return borderReport || exchangeReport ? `<section class="contact-reports" aria-label="First contact reports">${borderReport}${exchangeReport}</section>` : '';
  }

  radioPatrolApproval(request, command, id, disabled) {
    if (!request) return '';
    const args = (choice) => [command, id, command === 'public-distress' ? choice : 'patrol-' + choice, request.id].join('|');
    return `<p><strong>${esc(request.name)}</strong> requests clearance to respond · ${request.days ? 'ETA day ' + request.eta : 'At rendezvous'}</p>
      ${request.reason || request.blocker ? `<p class="subtext">${esc(request.reason ?? '')} ${esc(request.blocker ?? '')}</p>` : ''}
      <div class="controls">
        <button class="btn-primary" data-action="fleet-command" data-arg="${esc(args('approve'))}" ${disabled || request.blocker ? 'disabled' : ''}>Approve patrol response</button>
        <button class="btn-ghost" data-action="fleet-command" data-arg="${esc(args('decline'))}" ${disabled || request.blocker ? 'disabled' : ''}>Decline response</button>
      </div>`;
  }

  directRadioOrders(call, disabled) {
    const { ships, flights } = call.radio;
    if (!ships.length) return '';
    return `<details class="radio-orders" ${ships.some(({ current }) => current) || flights.some(({ status }) => status === 'out') ? 'open' : ''}>
      <summary>Direct ship and flight orders · ${ships.filter(({ blocker }) => !blocker).length}/${ships.length} ships in contact</summary>
      <ul class="command-members">${ships.map((ship) => {
        const current = ship.orders.find(({ value }) => value === ship.current);
        return `<li><div><strong>${esc(ship.name)}</strong> · ${ship.hull}% hull
          <p class="subtext">${esc(ship.blocker ?? (ship.current ? 'Direct order acknowledged' : 'Fleet commander in control'))}</p></div>
          <label>Battle order for ${esc(ship.name)}<select data-action="radio-order" data-group="${esc(call.id)}" data-ship="${esc(ship.id)}" ${disabled || ship.blocker ? 'disabled' : ''}>
            <option value="" ${ship.current ? 'disabled' : 'selected'}>Choose direct order</option>
            ${ship.current && !current ? '<option value="" selected disabled>Current order unavailable</option>' : ''}
            ${ship.current ? '<option value="delegate">Return to commander</option>' : ''}
            ${ship.orders.map(({ value, label }) => `<option value="${esc(value)}" ${value === ship.current ? 'selected' : ''}>${esc(label)}</option>`).join('')}
          </select></label></li>`;
      }).join('')}</ul>
      ${flights.length ? `<h4>Carrier wing</h4><ul class="command-members">${flights.map((craft) => {
        const args = `radio-flight|${call.id}|${craft.hostId}|${craft.id}|`;
        return `<li><div><strong>${esc(craft.name)}</strong> · ${esc(craft.host)} · ${esc(craft.status)}
          ${craft.fuel != null ? `· ${craft.fuel} fuel` : ''}${craft.radio || (craft.status === 'ready' && craft.blocker) ? `<p class="subtext">${esc(craft.radio ?? craft.blocker)}</p>` : ''}</div>
          ${craft.status === 'ready' ? `<div class="controls">
          <button type="button" data-action="fleet-command" data-arg="${esc(args + 'screen')}" ${disabled || craft.radio || craft.blocker ? 'disabled' : ''}>Launch ${esc(craft.name)} to screen</button>
          ${craft.airframe === 'flint' ? `<button type="button" data-action="fleet-command" data-arg="${esc(args + 'intercept')}" ${disabled || craft.radio || craft.blocker ? 'disabled' : ''}>Launch ${esc(craft.name)} to intercept</button>` : ''}</div>`
            : craft.status === 'out' ? `<button type="button" data-action="fleet-command" data-arg="${esc(args + 'recall')}" ${disabled || craft.radio ? 'disabled' : ''}>Recall ${esc(craft.name)}</button>` : ''}</li>`;
      }).join('')}</ul>` : ''}
    </details>`;
  }

  publicDistressRadio(s, calls, disabled, showReports) {
    const active = calls.filter(({ outcome }) => !outcome);
    const reports = showReports ? calls.filter(({ outcome }) => outcome) : [];
    return active.map((call) => {
      const port = systemById[call.port];
      const help = call.assistance;
      const enRoute = help && !help.redirected && !help.arrived;
      return `<article class="remote-contact" aria-label="${esc(call.ship)} distress">
        <h3>${esc(call.ship)} <span class="chip chip--bad">${call.kind === 'raiders' ? 'Raider attack' : 'Drive failure'}</span></h3>
        <p>${esc(call.owner)} · Approaching <strong>${esc(port.short)}</strong>, ${esc(REGIONS[port.region].short)} · Respond by day ${call.deadline}</p>
        ${help ? `<p><strong>${esc(help.name)}</strong> · ${help.redirected ? 'Redirected' : help.arrived ? 'At rendezvous' : help.days === null
          ? esc(help.delay ?? 'Arrival pending') : 'ETA day ' + (s.day + help.days) + (s.day + help.days > call.deadline ? ' · After the rescue window' : '')}
          ${help.authorization === 'auto' ? ' · Captain answered under standing orders' : ' · Patrol response approved'}</p>` : ''}
        ${this.radioPatrolApproval(call.request, 'public-distress', call.id, disabled)}
        ${!call.request && !enRoute ? '<p class="subtext">Awaiting a local patrol.</p>' : ''}
        <div class="controls">${enRoute ? `<button class="btn-secondary" data-action="show-on-chart" data-arg="${esc(help.id)}" data-region="${esc(port.region)}">Track responder on chart</button>`
          : `<button class="btn-secondary" data-action="recovery-chart" data-arg="${esc(port.id)}">Show rendezvous on chart</button>`}</div>
      </article>`;
    }).join('') + (reports.length ? `<details><summary>Public rescue reports</summary><ul class="fleet-reports">${reports.map((call) => {
      const help = call.assistance;
      const outcome = call.outcome === 'rescued' ? 'Escorted to safety' : call.outcome === 'failed' ? 'Rescue attempt failed' : 'Rescue window closed';
      const arrival = help?.arrived ? ' · Arrived day ' + help.arrived + (help.arrived > call.deadline ? ' (too late)' : '')
        : help?.redirected ? ' · Redirected' : help ? ' · Still en route' : '';
      return `<li>Day ${call.closed} · <strong>${esc(call.ship)}</strong> · ${esc(call.owner)} · ${esc(systemById[call.port].short)} · ${outcome}
        ${help ? `<br><small class="subtext">${esc(help.name)} · ${help.authorization === 'auto' ? 'Standing orders' : 'Approved'}${arrival}</small>` : ''}
        ${help?.ships.filter(({ duty }) => duty).map(({ name, duty, specialist }) => `<br><small class="subtext">${esc(name)} · ${esc(RESCUE_DUTIES[duty].label)}${specialist ? ' · ' + esc(specialist) : ''}</small>`).join('') ?? ''}
        ${call.gain ? `<br><small class="subtext">+${call.gain.security} sector security · +${call.gain.standing} local standing${call.sponsorPaid ? ` · ${money(call.sponsorPaid)} from patrol sponsor` : ''}</small>` : ''}</li>`;
    }).join('')}</ul></details>` : '');
  }

  fleetCombatPanel(s, showPublicReports = false) {
    const contacts = s.getFleetCombatAlerts();
    const calls = s.getPublicDistressView();
    if (!contacts.length && !calls.some((call) => !call.outcome || showPublicReports)) return '';
    const disabled = Boolean(s.guard());
    return `<section class="panel remote-combat" aria-label="Fleet radio"><h2>Fleet radio</h2>${contacts.map((call) => {
      const port = systemById[call.port];
      const help = call.assistance;
      const dispatched = Boolean(help && !help.redirected);
      const eta = dispatched || call.days === null ? '' : call.days === 0 ? ' · Flagship at the rendezvous' : ' · Flagship ETA ' + call.days + (call.days === 1 ? ' day' : ' days');
      const response = dispatched ? '' : call.helped ? 'Flagship on station' : call.reply === 'respond' ? 'Relief route ordered' : call.reply === 'delegate' ? 'Captain acting under orders' : '';
      return `<article class="remote-contact" aria-label="${esc(call.name)} contact">
        <h3>${esc(call.name)} <span class="chip ${call.called ? 'chip--bad' : ''}">${call.called ? 'Combat distress' : 'Under fire'}</span></h3>
        <p>Approach to <strong>${esc(port.short)}</strong> · ${esc(BATTLE_POLICIES[call.policy].label)} · threat ${call.threat}</p>
        <p class="subtext">Round ${call.round} · contact can end before day ${call.deadline}${esc(eta)}${response ? ' · ' + esc(response) : ''}</p>
        ${help ? `<p><strong>${esc(help.name)}</strong> · ${help.redirected ? `Redirected on day ${help.redirected}` : help.arrived ? `Arrived on day ${help.arrived}${call.helped ? ' · Joined the fight' : ' · At the rendezvous'}` : help.days !== null ? `ETA day ${s.day + help.days} · ${help.days} ${help.days === 1 ? 'day' : 'days'}${s.day + help.days > call.deadline ? ' · After the combat window' : ''}` : `En route · ${esc(help.delay ?? 'Arrival pending')}`}</p>` : ''}
        ${help?.authorization ? `<p class="subtext">${help.authorization === 'auto' ? 'Captain answered under standing patrol orders.' : 'Patrol response approved.'}</p>` : ''}
        ${this.radioPatrolApproval(call.patrolRequest, 'combat-relief', call.id, disabled)}
        ${call.responders.length ? `<div class="dispatch-fields">
          <label>Relief responder<select aria-label="Relief responder for ${esc(call.name)}" ${disabled ? 'disabled' : ''}>
            ${call.responders.map((unit) => `<option value="${esc(unit.id)}">${esc(unit.name)} · ${unit.kind === 'fleet' ? 'Fleet' : 'Ship'} · ${unit.days ? 'ETA day ' + unit.eta + (unit.eta > call.deadline ? ' (after combat window)' : '') : 'At rendezvous'}</option>`).join('')}
          </select></label>
          <button class="btn-primary" data-action="combat-relief-dispatch" data-arg="${esc(call.id)}" ${disabled ? 'disabled' : ''}>Dispatch relief</button>
        </div>` : ''}
        <div class="controls">
          ${call.called && !call.helped && !dispatched ? `<button class="btn-primary" data-action="fleet-command" data-arg="combat-relief|${esc(call.id)}|respond" ${disabled || call.blocker || call.reply === 'respond' ? 'disabled' : ''}>${call.days === 0 ? 'Send the flagship in' : 'Plot relief course'}</button>
          <button class="btn-ghost" data-action="fleet-command" data-arg="combat-relief|${esc(call.id)}|delegate" ${disabled || call.reply === 'delegate' ? 'disabled' : ''}>Let captain handle it</button>` : ''}
          ${dispatched && !help.arrived ? `<button class="btn-secondary" data-action="show-on-chart" data-arg="${esc(help.id)}" data-region="${esc(port.region)}">Track responder on chart</button>` : ''}
          <button class="btn-secondary" data-action="show-on-chart" data-arg="${esc(call.id)}" data-region="${esc(port.region)}">Show fleet on chart</button>
        </div>
        ${call.called && call.blocker && !call.helped && !dispatched ? `<p class="subtext">${esc(call.blocker)}</p>` : ''}
        ${this.directRadioOrders(call, disabled)}
        ${call.log.length ? `<details><summary>Latest transmission</summary><ul>${call.log.map((line) => `<li>${esc(line)}</li>`).join('')}</ul></details>` : ''}
      </article>`;
    }).join('')}${this.publicDistressRadio(s, calls, disabled, showPublicReports)}</section>`;
  }

  fleetBattleReports(s, group) {
    if (!group.battleReports.length) return '';
    const outcome = { won: 'Repelled the attackers', surrendered: 'Forced a surrender', fled: 'Broke contact', beaten: 'Driven off', drawn: 'Contact broke off' };
    const reply = { arrived: 'Flagship arrived in time.', late: 'Relief did not arrive in time.', delegated: 'Captain acted under standing orders.', unanswered: 'Distress call went unanswered.', none: '' };
    const opened = new Set(Array.from(this.el('panel-fleet').querySelectorAll('details[data-report][open]'), (item) => item.dataset.report));
    return `<section class="fleet-battle-reports" aria-label="Battle reports"><h4>Battle reports</h4>${group.battleReports.map((report) => {
      const unit = report.assistance;
      const key = group.id + '|' + report.day + '|' + report.from + '|' + report.to;
      const live = unit && !unit.arrived && !unit.redirected ? unit.days !== null ? ` · Relief ETA day ${s.day + unit.days}` : ' · Relief delayed' : '';
      const relief = unit ? `${esc(unit.name)} · Estimated at dispatch for day ${unit.eta}. ${unit.arrived ? `Arrived day ${unit.arrived} · ${unit.arrived > report.day ? 'Too late to join' : unit.ships.length ? 'Joined in time' : 'Reached the rendezvous in time, without joining'}.` : unit.redirected ? `Redirected day ${unit.redirected}.` : 'Still en route when the fight ended.'}` : reply[report.reply];
      return `<details data-report="${esc(key)}" ${opened.has(key) ? 'open' : ''}>
      <summary>Day ${report.day} · ${esc(systemById[report.to].short)} · ${outcome[report.outcome]}${live}</summary>
      <p>${esc(report.commander)} · ${esc(BATTLE_POLICIES[report.policy].label)} · ${report.rounds} ${report.rounds === 1 ? 'round' : 'rounds'}. ${relief}
        ${unit?.authorization === 'auto' ? 'Captain answered under standing patrol orders.' : unit?.authorization === 'approval' ? 'Patrol response approved.' : ''}
        ${report.loss ? report.loss === 2 ? 'The convoy contract failed.' : 'The contract can no longer earn full pay.' : ''}</p>
      <ul>${[...report.damage, ...(unit?.ships ?? []).map(({ name, startHull, hull, damage }) => ({ name, hull, lost: Math.max(0, startHull - hull), damage }))].map((row) => `<li>${esc(row.name)} · ${row.hull}% hull${row.damage ? ` · took ${row.damage} damage to hull and systems` : row.lost ? ` · lost ${row.lost}` : ''}</li>`).join('')}</ul>
      ${report.log.length ? `<ul class="subtext">${report.log.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
    </details>`;
    }).join('')}</section>`;
  }

  fleetReliefPanel(s) {
    const calls = s.getFleetReliefView();
    if (!calls.length) return '';
    const disabled = s.isOver || s.hasBlockingEvent || s.pendingFleetCall || s.pendingCombat;
    return `<section class="panel fleet-relief" aria-label="Fleet distress calls"><h2>${icon('warning')} Fleet distress calls</h2>
      ${calls.map((call) => `<article class="command-fleet">
        <h3>${esc(call.ship)} · ${esc(systemById[call.port].short)}</h3>
        <p>${call.docked ? 'Stranded at an unserviced stop.' : 'Holding short of the port.'} Needs ${call.units} fuel by day ${call.due}. An overdue call triggers a more expensive emergency tender.</p>
        ${call.tenderDay ? `<p class="subtext">Tender booked for day ${call.tenderDay}.</p>` : `
          ${call.helper ? `<p class="subtext">${esc(call.helper)} is assigned to help.</p>` : ''}
          <div class="dispatch-fields">
            <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="relief-tender|${esc(call.id)}" ${disabled || !call.canBook ? 'disabled' : ''}>Book fuel tender · ${money(call.cost)}</button>
            ${call.flagshipCanHelp ? `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="relief-flagship|${esc(call.id)}" ${disabled ? 'disabled' : ''}>Send fuel from flagship</button>` : ''}
            ${call.candidates.length ? `<label>Send a ship to help <select data-action="relief-ship" data-ship="${esc(call.id)}" ${disabled ? 'disabled' : ''}>
              <option value="">Choose a ship</option>${call.candidates.map((candidate) => `<option value="${esc(candidate.id)}">${esc(candidate.name)} · ${esc(candidate.status)}</option>`).join('')}</select></label>` : ''}
          </div>
          <p class="subtext">If fuel arrives too late, the captain buys an emergency tender at a higher rate and the crew loses confidence.</p>`}
      </article>`).join('')}</section>`;
  }

  shipRecoveryPanel(s, showHistory = false) {
    const cases = s.getShipRecoveryView().filter((item) => showHistory || !item.outcome);
    if (!cases.length) return '';
    const blocked = s.isOver || s.hasBlockingEvent || s.pendingCombat || s.pendingFleetCall;
    return `<section class="panel fleet-recovery" aria-label="Ship recovery cases"><h2>${icon('route')} Ship recovery cases</h2>
      ${cases.map((item) => {
        const button = (action, label, disabled) => `<button type="button" class="btn-secondary" data-action="fleet-command"
          data-arg="ship-recovery|${esc(item.id)}|${action}" ${blocked || disabled ? 'disabled' : ''} ${disabled ? `title="${esc(disabled)}"` : ''}>${label}</button>`;
        return `<article class="command-fleet">
          <h3>${esc(item.name)} · ${esc(item.captain)}</h3>
          ${item.outcome ? `<p>${esc(item.receipt)}</p>` : `
            <p>${item.custody ? 'In faction custody at' : 'Last seen at'} <strong>${esc(systemById[item.clue].name)}</strong> on day ${item.clueDay}.
              ${item.custody ? 'Negotiate release before the auction after day' : 'The trail goes cold after day'} ${item.expires}.</p>
            <div class="controls">
              <button type="button" class="btn-secondary" data-action="recovery-chart" data-arg="${esc(item.clue)}">${item.custody ? 'Show custody port' : 'Show last sighting'}</button>
              ${item.filed || item.custody ? '' : button('file', 'File registry claim', item.actions.file)}
              ${item.custody ? '' : button('search', 'Ask dock agents', item.actions.search)}
              ${item.located && !item.custody ? button('seizure', `Request seizure · ${money(item.actions.seizurePrice)}`, item.actions.seizure) : ''}
              ${item.located ? button('settlement', `${item.custody ? 'Pay for release' : 'Negotiate return'} · ${money(item.actions.settlementPrice)}`, item.actions.settlement) : ''}
            </div>
            ${item.custody ? `<p class="subtext">${esc(item.actions.settlement ?? 'The hull will need a new crew after release.')}</p>`
              : item.filed ? '<p class="subtext">The registry relays new sightings as they come in.</p>' : `<p class="subtext">${esc(item.actions.file ?? 'A filed claim opens registry tracking and a lawful seizure.')}</p>`}
          `}
        </article>`;
      }).join('')}</section>`;
  }

  lenderPursuitPanel(s, showHistory = false) {
    const { sighting, hunt, offer, reports } = s.getRecoveryPursuit();
    if (!sighting && !hunt && (!showHistory || !reports.length)) return '';
    const portLink = (id) => `<button type="button" class="link-btn" data-action="recovery-chart" data-arg="${esc(id)}">${esc(systemById[id].short)}</button>`;
    const blocked = Boolean(s.guard());
    return `<section class="panel" aria-label="Lender pursuit">
      <div class="panel-head"><h2>Lender pursuit</h2>${hunt ? '<span class="tag tag--bad">Warrant active</span>' : ''}</div>
      ${sighting ? `<p>Last verified sighting · ${portLink(sighting.port)} · Day ${sighting.day} · ${esc(sighting.registry)}</p>` : ''}
      ${hunt ? `<p>${hunt.leg ? `Recovery cutter en route to ${portLink(hunt.leg.to)} · ETA day ${hunt.leg.eta}`
        : hunt.mobilizes ? `Recovery cutter mobilizing at ${portLink(hunt.port)} · Starts day ${hunt.mobilizes}`
          : `Recovery cutter reported at ${portLink(hunt.port)}`} · Warrant through day ${hunt.expires}</p>` : ''}
      ${offer ? `<p><strong>${offer.clamped ? 'The cutter blocked your berth.' : 'The cutter is challenging your departure.'}</strong>
        A stand-down pays down principal. To clear the bank’s default, reinstate the loan in Finances.</p>
        <div class="controls">
          <button type="button" class="btn-secondary" data-action="pursuit-action" data-arg="negotiate" ${blocked || s.company.cash < offer.payment ? 'disabled' : ''}>Negotiate stand-down · ${money(offer.payment)}</button>
          <button type="button" class="btn-secondary" data-action="pursuit-action" data-arg="evade" ${blocked || offer.clamped || s.getImpoundBlocker('flagship', s.ship) ? 'disabled' : ''}>Break contact · ${offer.chance}%</button>
        </div>` : ''}
      ${reports.length ? `<details${showHistory ? ' open' : ''}><summary>Cutter reports</summary>
        <ul class="fleet-reports">${reports.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  industryPanel(s, region = s.region) {
    const plants = s.getIndustryView(region);
    if (!plants.length) return '';
    const link = id => `<button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(id)}">${esc(systemById[id].short)}</button>`;
    const sum = key => plants.reduce((n, p) => n + p[key], 0);
    return `<details class="panel works">
      <summary>Regional industry · ${sum('stock')} kits in stock · ${sum('tickets')} service jobs open</summary>
      <p class="subtext">Two ore make one refined unit. A factory buys two units per kit. Each fitting returns up to ${money(plants[0].kitPrice)} to the factory. Unfilled jobs expire when the book changes on day ${plants[0].next}.</p>
      ${plants.map(p => `<section>
        <h4>${link(p.port)} → ${link(p.yard)} · ${esc(p.blocked)}</h4>
        <dl>
          <div><dt>Refinery</dt><dd>${p.feed}/${p.bin} ore</dd><dd>${money(p.cash)} in till</dd><dd>Smelts up to ${p.smelt} ore/day</dd></div>
          <div><dt>Factory</dt><dd>${p.pending} ${esc(p.product)} pending</dd><dd>${money(p.orders)} to buy inputs</dd></div>
          <div><dt>Shipyard</dt><dd>${p.stock}/${p.rackLimit} kits</dd><dd>${p.tickets} service jobs open</dd><dd>Up to ${p.capacity} kits/day</dd></div>
        </dl>
        ${p.bid ? `<p>${profileLink('company',p.bid.id,p.bid.name)} · +${money(p.bid.rate)}/ore on up to ${p.bid.units} units. Confirm on arrival.</p>` : ''}
        <p class="subtext">Ore supplied · Your claims ${p.received} · Contract jobs ${p.contractOre} · Local miners ${p.localOre}<br>
          Fitted · ${p.hull} on new hulls · ${p.service} for maintenance${p.lastSale ? ' · Last fitting day ' + p.lastSale : ''}</p>
      </section>`).join('')}
    </details>`;
  }

  mineQuotes(rows, current) {
    if (!rows.length) return '';
    return `<div class="mine-quotes">${rows.map(q=>`<details class="${q.port===current?'is-buyer':''}">
      <summary><strong>${esc(systemById[q.port].short)}</strong>${current===q.port?' · selected':''}
        <span class="${q.blocker || q.net<=0?'bad':'good'}">${q.blocker?'Blocked':signed(q.net)+' net'}</span>
        <small>${q.units} ore · ${q.days} days · ${signed(q.daily)}/day · ${q.raid}% peak raid risk</small></summary>
      ${q.blocker?`<p class="warning">${esc(q.blocker)}</p>`:''}
      <dl class="mine-estimate">
        ${[['Ore sales',q.gross],['Payroll',q.payroll],['Fuel',q.fuel],['Berths and tolls',q.fees],
          ['Supplies',q.supplies],...(q.mill?[['Claim mill',q.mill]]:[]),['Hired cover',q.cover],['Wear and damage',q.wear],['Scheduled service',q.service],['Cargo risk',q.loss]]
          .map(([label,value])=>`<div><dt>${label}</dt><dd>${money(value)}</dd></div>`).join('')}
      </dl>
      <small>Estimated sale day ${q.arrival} · credit cut ${q.cut}%. Sales include ${money(q.premium)} premium · ${q.ahead} ore inbound</small>
      <p>Following load · ${q.next ? esc(q.next.blocker ?? signed(q.next.net)+' net on '+q.next.units+' ore') : 'Claim exhausted'}</p>
    </details>`).join('')}</div>
    <small>Round trip including empty travel. The next quote assumes no restocking. Shared patrol bills are separate. Prices and actual losses can change.</small>`;
  }

  mineOrders(s,id,h,r,rows) {
    const e=s.getFleetShip(h.shipId);
    if (!e) return '';
    const disabled=s.guard()?'disabled':'';
    const options=(items,value)=>items.map(([key,label])=>`<option value="${esc(key)}" ${String(key)===String(value)?'selected':''}>${esc(label)}</option>`).join('');
    const select=(key,label,items)=>`<label>${label}<select data-action="mine-order" data-claim="${esc(id)}" data-field="${key}" ${disabled}>${options(items,r[key])}</select></label>`;
    return `<div class="mine-directive">
      ${r.waiting?`<p class="warning" role="status">${esc(r.waiting)} Payroll continues.</p>`:''}
      ${h.side?`<p>Working a local ${esc(e.ship.activeContract?.type??'')} contract. Rechecks the claim at the next berth.</p>`:''}
      ${this.mineQuotes(rows,h.destination)}
      <div class="mine-fields">
      ${select('policy','Mining orders',Object.entries(MINE_POLICIES))}
      ${r.policy==='fixed'?'':select('margin','Minimum expected net',MINE_MARGINS.map(n=>[n,n?money(n)+'/day':'Above break-even']))+
        select('exposure','Maximum raid chance per loaded leg',MINE_EXPOSURE.map(n=>[n,n===100?'No ceiling':n+'%']))}
      <label>Daily spending limit<select data-action="fleet-order" data-ship="${esc(e.id)}" data-field="spendLimit" ${disabled}>${options(captainSpendOptions(),e.orders.spendLimit??'')}</select></label>
      </div>
      <p class="subtext">${r.policy==='fixed'?'Run this route even at a loss. When the claim runs out the ship will hold on pay. Queue another claim or allow local work.':
        e.orders.authority==='approval'?'Approval required. Choose the buyer yourself or change captain authority in HQ.':
        r.policy==='review'?'Wait when the selected trip falls below limits. Pick a new buyer or loosen the limits.':
        r.policy==='switch'?'Use the best eligible regional buyer. Wait if none qualify.':
        'Try other buyers, then one legal local job at a time, even after depletion. Cargo and dedicated escorts stay on the mining order.'}</p>
      ${r.last?`<p>${esc(r.last)}</p>`:''}
      <small>Buyer changes ${r.switches} · Holds ${r.holds} · Other jobs ${r.jobs} · Voyage net ${signed(r.income-r.costs)} · Standby costs ${money(r.standby)}</small>
      ${r.standby && r.income-r.costs<r.standby?`<p class="warning">Other work is down ${money(r.standby+r.costs-r.income)} after standby. Check another claim or release this ship before more berth fees and wages come due.</p>`:''}
    </div>`;
  }

  mineDashboard(s,v) {
    const m=v.monthly;
    return `<section class="panel" id="hq-mines" tabindex="-1">
      <h3>30-day cash outlook</h3>
      <p><strong class="${m.cash<0?'bad':'good'}">${signed(m.cash)}</strong> after ${money(m.total)} of fixed bills if no new money comes in.${m.gap?' First shortfall on day '+m.gap+'.':''}</p>
      <p class="subtext">Payroll ${money(m.wages)} · berths ${money(m.dock)} · debt ${money(m.loan)} · sites ${money(m.sites)}. Excludes future jobs, fuel, repairs and purchases.</p>
      <details class="mine-card"><summary>How captain limits work</summary>
        <p>Choose a daily net target for ore and local contracts. The raid ceiling applies to loaded ore legs. Fleet risk and job preferences apply to other work. Payroll, berths and emergencies can still use reserved cash.</p>
        <p>Fixed buyer keeps the original orders. Other policies check the company reserve and minimum margin before starting new work. Captains who need approval hold for your decision instead of changing buyers or taking contracts.</p>
      </details>
      <label>Company operating reserve <select data-action="cash-reserve" ${s.guard()?'disabled':''}>
        ${CASH_RESERVE_DAYS.map(d=>`<option value="${d}" ${d===s.cashReserveDays?'selected':''}>${d?d+' days of fixed bills':'Off'}</option>`).join('')}</select></label>
      ${v.mines.length?'<h3>Mining orders</h3>':''}
      ${v.mines.map(({id,name,entry,orders,assignment,rows,operating,options})=>{
        const action=(kind,label,value='')=>`<button type="button" class="btn-secondary btn-small" data-action="mining" data-arg="${kind}|${id}|${value}" ${s.guard()||entry.ship.travelPlan||(kind==='release'&&!options.clear)?'disabled':''}>${esc(label)}</button>`;
        return `<article id="hq-mine-${id}" tabindex="-1" class="mine-card">
          <h4>${esc(entry.ship.name)} · ${esc(name)}</h4>
          <p>Captain ${esc(entry.ship.captain?.name??'unassigned')} · ${esc(COMMAND_AUTHORITY[entry.orders.authority].label)} · ${esc(systemById[assignment.destination].short)}
            · ${assignment.cargo} ore aboard ${entry.ship.travelPlan?'· ETA day '+(s.day+entry.ship.travelPlan.daysRemaining):''}</p>
          <p>Ship operating net · <strong class="${operating.net<0?'bad':'good'}">${signed(operating.net)}</strong> over ${operating.days} days</p>
          ${this.mineOrders(s,id,assignment,orders,rows)}
          ${careerCard(s,id,assignment,options,esc)}
          <div class="controls">
          ${rows.filter(q=>q.port!==assignment.destination).map(q=>action('buyer','Choose '+systemById[q.port].short,q.port)).join('')}
          ${assignment.cargo?action('return-load','Return ore to claim'):action('release','Release and hold')}
          </div>
        </article>`;
      }).join('')}
    </section>`;
  }

  miningPanel(s, region, market = false) {
    const fields = s.getMiningView(region).filter((field) => !market || field.hand);
    if (!fields.length) return '';
    const blocked = Boolean(s.guard());
    const port = (id) => `<button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(id)}">${esc(systemById[id].short)}</button>`;
    const line = (name, value) => `<div><dt>${name}</dt><dd>${money(value)}</dd></div>`;
    const patrol = market ? null : s.getMiningPatrol(region);
    const watchOrder = (action, label, id = '', issue = null) => `<button type="button" class="btn-secondary btn-small" data-action="fleet-command" data-arg="${esc(`mining-watch|${action}|${region}|${id}`)}" ${blocked || issue ? 'disabled' : ''}>${esc(label)}</button>`;
    const accounts = (claim) => `<dl class="mine-accounts">
      ${line('Sales', claim.manual.receipts + claim.fleet.receipts)}
      ${line('Survey and permit', claim.setup)}
      ${claim.converted?`<div><dt>Ore diverted to processing</dt><dd>${claim.converted} units</dd></div>`:''}
        ${claim.millFees?line('Contract mill',claim.millFees):''}
      ${line('Payroll', claim.manual.payroll + claim.fleet.payroll)}
      ${line('Fuel bought', claim.manual.fuel + claim.fleet.fuel)}
      ${line('Dock fees', claim.manual.dock + claim.fleet.dock)}
      ${line('Repairs', claim.manual.repair + claim.fleet.repair)}
      ${line('Cutting supplies', claim.manual.supplies + claim.fleet.supplies)}
      ${line('Hired escorts', claim.manual.escort + claim.fleet.escort)}
      ${line('Company escort', claim.companyEscort.costs)}
      ${line('Other running costs', claim.manual.other + claim.fleet.other)}
      ${claim.orders.jobs || claim.orders.standby ? line('Separate standby costs',claim.orders.standby)+line('Other job receipts',claim.orders.income)+line('Other voyage costs',claim.orders.costs)+`<div><dt>Other work after standby</dt><dd>${signed(claim.orders.income-claim.orders.costs-claim.orders.standby)}</dd></div>`:''}
      <div><dt>${claim.orders.jobs || claim.orders.standby ? 'Ore net before standby and patrol' : patrol?.costs ? 'Net before shared patrol' : 'Net after expenses'}</dt><dd>${signed(claim.manual.net + claim.fleet.net - claim.companyEscort.costs - claim.setup - claim.millFees)}</dd></div>
      ${claim.orders.jobs || claim.orders.standby ? `<div><dt>Combined net before shared patrol</dt><dd>${signed(claim.manual.net+claim.fleet.net-claim.companyEscort.costs-claim.setup-claim.millFees+claim.orders.income-claim.orders.costs-claim.orders.standby)}</dd></div>`:''}
    </dl>`;
    return `<section class="panel mining-panel" ${market ? '' : 'id="mining-chart"'} aria-label="${market ? 'Claim ore aboard' : 'Mining claims'}">
      <div class="panel-head"><h2>${market ? 'Claim ore aboard' : 'Mining claims'}</h2></div>
      ${market ? '' : '<p class="subtext">Survey and register the claim, then work it yourself or commission a captain. Your best fit geologist sets ore yield. Loaded crossings take an extra day.</p>'}
      ${market ? '' : this.industryPanel(s, region)}
      ${patrol ? `<details class="mine-card" ${patrol.active ? 'open' : ''}>
        <summary>Company mining patrol${patrol.active ? ' · ' + esc(patrol.name) : ''}</summary>
        <p class="subtext">Give an armed fleet a sector patrol order, then post it here to guard the lanes into its base. It can scramble once a day and stays on mining duty during general distress calls. An existing hired or dedicated escort keeps its assignment.</p>
        ${patrol.base ? `<p>${esc(patrol.status)} · ${port(patrol.base)} · ${patrol.covered}/${patrol.eligible} crossings covered · ${patrol.ships.length} ships served · ${patrol.repelled}/${patrol.raids} raids repelled</p>
          <dl class="mine-accounts">${line('Patrol payroll', patrol.accounts.payroll)}${line('Fuel bought', patrol.accounts.fuel)}${line('Dock fees', patrol.accounts.dock)}
            ${line('Repairs', patrol.accounts.repair)}${line('Other expenses', patrol.accounts.other)}${line('Total watch cost', patrol.costs)}${line('Hire quotes for covered crossings', patrol.quotes)}
            <div><dt>Savings against those quotes</dt><dd>${signed(patrol.difference)}</dd></div></dl>
          <p class="subtext">${esc(patrol.comparison)}. This account covers the sector watch, including standby. Hull purchases and ore lost stay outside the protection comparison.</p>
          ${patrol.groupId ? watchOrder('release', 'End mining watch') : ''}` : ''}
        ${patrol.candidates.length ? `<ul class="fleet-reports">${patrol.candidates.filter(({ id }) => !patrol.active || id !== patrol.groupId).map(({ id, name, base, blocker }) =>
          `<li>${esc(name)} · ${port(base)} ${watchOrder('assign', 'Protect mining with ' + name, id, blocker)} ${blocker ? esc(blocker) : ''}</li>`).join('')}</ul>`
          : '<p class="subtext">No sector patrol has a base here yet.</p>'}
      </details>` : ''}
      ${fields.map((claim) => {
        const { id, hand, assignment, buyerHere } = claim;
        const command = (action, label, disabled = false, value = '') =>
          `<button type="button" class="btn-secondary btn-small" data-action="mining" data-arg="${esc(action + '|' + id + '|' + value)}" ${blocked || disabled ? 'disabled' : ''}>${esc(label)}</button>`;
        return `<details class="mine-card" ${claim.permit || claim.atSite || hand ? 'open' : ''}>
          <summary>${esc(claim.name)} · ${claim.permit ? 'Company claim' : claim.scanReady ? 'Surveyed' : claim.scan ? 'Survey pending' : 'Unsurveyed'}</summary>
          ${claim.permit ? this.assetButton('Claim/' + id, 'Claim profile') : ''}
          <p class="subtext">Prospect berth ${port(claim.port)} · Default buyer ${port(claim.refinery)}</p>
          ${claim.scanReady ? `<p>Grade ${claim.grade} · ${claim.remaining} units uncut · ${claim.stock} stored at the claim · ${claim.sold} sold · ${claim.lost} lost</p>` : ''}
          ${claim.permit?`<p class="subtext">Follow-up cores ${claim.prospects}/4 · ${claim.extra} units discovered. At a quarter of the original reserve or less, a 10-day survey can add 50–90% of the original deposit. One in five comes up dry.</p>
            ${claim.drilling?'<p>Core results due day '+claim.drilling+'.</p>':claim.prospect?command('prospect','Drill next core · '+money(claim.prospect.fee),!!claim.prospect.blocker)+' '+esc(claim.prospect.blocker||''):''}`:''}
          ${!claim.scan ? command('survey', 'Survey deposit · 180 GT and 4 fuel', !claim.atSite)
            : !claim.scanReady ? `<p>Assay due day ${claim.scan}.</p>`
              : !claim.permit ? command('claim', 'Register claim · ' + money(claim.permitFee), !claim.atSite) : ''}
          ${claim.permit?millCard(s,millView(s,id),esc):''}
          ${claim.permit ? `<div class="mine-columns">
            <section><h3>Work it yourself</h3>
              ${hand?.ready ? `<p>Extraction shift ends day ${hand.ready}.</p>`
                : hand?.cargo ? `<p>${hand.cargo} units aboard your ship · ${hand.hired ? 'Escort requested' : 'No hired escort'}</p>` : ''}
              <div class="controls">
                ${hand?.ready ? command('stop', 'Cancel shift') : command('cut', 'Start extraction · ' + money(MINING_RULES.shiftCost),
                  !claim.atSite || Boolean(claim.rig || hand?.cargo || claim.hasOtherLoad) || claim.remaining === 0 || claim.stock >= MINING_RULES.yardLimit)}
                ${!hand?.ready && claim.atSite ? command('load', 'Load ore from depot', !claim.stock || !claim.capacity || claim.hasOtherLoad) : ''}
                ${hand?.cargo && claim.docked ? command('cover', hand.hired ? 'Sail without hired escort' : 'Book escorts on loaded passages') : ''}
                ${hand?.cargo && claim.atSite ? command('unload', 'Return ore to depot') : ''}
                ${buyerHere ? command('sell', buyerHere.units ? `Sell ${buyerHere.units} ore · ${money(buyerHere.total)}` : 'Refinery unable to buy today', !buyerHere.units) : ''}
              </div>
              ${claim.rig && claim.atSite && !hand?.ready ? `<p class="subtext">${esc(claim.rig)}</p>` : ''}
            </section>
            <section><h3>Assign a mining ship</h3>
              ${assignment ? `<p>${esc(assignment.ship)} · Captain ${esc(assignment.captain ?? 'unassigned')} · ${assignment.cargo} ore aboard</p>
                <p class="subtext">${assignment.eta ? `Arrival on day ${assignment.eta}` : assignment.ready ? `Cutting until day ${assignment.ready}` : 'Docked'}
                  · Buyer ${port(assignment.destination)}</p>
                ${this.mineOrders(s,id,assignment,claim.orders,claim.forecasts)}
                ${assignment.escort ? `<p><strong>Company escort · ${esc(assignment.escort.name)}</strong> · Captain ${esc(assignment.escort.captain ?? 'unassigned')}<br>
                  ${esc(assignment.escort.status)} · ${money(assignment.escort.wages)}/day payroll</p>
                  ${assignment.escort.blocker ? `<p class="subtext">${esc(assignment.escort.blocker)}</p>` : ''}` : ''}
                ${assignment.hiredQuote ? `<p class="subtext">Hired quote to ${port(assignment.hiredQuote.to)} · ${money(assignment.hiredQuote.fee)} for ${assignment.hiredQuote.days} days · ${assignment.hiredQuote.chance}% raid risk</p>` : ''}
                <div class="controls">${assignment.escort ? command('release-escort', 'Release company escort', Boolean(assignment.convoy))
                  : command('fleet-cover', assignment.hired ? 'Remove standing escort' : 'Hire escort on loaded crossings')}
                  ${assignment.cargo && !assignment.canRelease ? command('return-load', 'Return load to claim and hold', Boolean(assignment.eta)) : ''}
                  ${command('release', 'Release mining ship', !assignment.canRelease)}</div>
                  ${claim.outlets.filter((offer) => offer.port !== assignment.destination).map((offer) => command('buyer', `Use ${systemById[offer.port].short} as buyer`, Boolean(assignment.eta), offer.port)).join(' ')}
                  ${!assignment.escort && claim.escorts.length ? `<details><summary>Assign a company escort</summary>
                    <p class="subtext">Your escort joins both legs. The claim ledger includes standby wages, fuel, docking and repairs. Hire by the loaded passage to pay only when ore is moving.</p>
                    <ul class="fleet-reports">${claim.escorts.map((unit) => `<li>${esc(unit.name)}${unit.captain ? ' · Captain ' + esc(unit.captain) : ''} · ${money(unit.wages)}/day payroll
                      ${unit.blocker ? `<small> · ${esc(unit.blocker)}</small>` : command('assign-escort', 'Escort with ' + unit.name, Boolean(assignment.eta), unit.id)}</li>`).join('')}</ul></details>` : ''}`
                : claim.candidates.length ? `<ul class="fleet-reports">${claim.candidates.map((ship) => `<li>${esc(ship.name)}${ship.captain ? ' · Captain ' + esc(ship.captain) : ''}
                  ${ship.blocker ? `<small> · ${esc(ship.blocker)}</small>` : command('assign', 'Assign ' + ship.name, false, ship.id)+this.mineQuotes(ship.forecasts,claim.refinery)}</li>`).join('')}</ul>`
                  : '<p class="subtext">Bring a rigged second ship into the region and appoint a captain in Fleet.</p>'}
            </section>
          </div>
          <details><summary>Refinery orders and stock</summary><ul class="fleet-reports">
            ${claim.outlets.map((offer) => `<li>${port(offer.port)} · pays ${money(offer.price)}/unit · demand adjustment ${signed(offer.pressure)}${offer.shortage?' including +9 GT for idle racks':''}${offer.received>=360?' · competing ore every other week when orders need feed':''}${offer.cut?` · credit squeeze −${offer.cut}%`:""} · ${offer.room} units of bin space · ${money(offer.cash)} to buy
              ${offer.bid ? `<p>${profileLink('company', offer.bid.id, offer.bid.name)} offers +${money(offer.bid.rate)}/unit for up to ${offer.bid.units} ore while the bins are low. Requoted at delivery.</p>` : ''}
              <p class="subtext">${offer.feed}/${offer.capacity} ore in feed · ${offer.received} delivered · ${offer.output} ${esc(offer.product)} produced · ${money(offer.orders)} factory budget · ${esc(offer.line.blocked)}</p></li>`).join('')}
          </ul></details>
          <details open><summary>Mine accounts</summary>${accounts(claim)}
            ${claim.companyEscort.costs ? `<details><summary>Company escort costs · ${money(claim.companyEscort.costs)}</summary>
              <dl class="mine-accounts">${line('Escort payroll', claim.companyEscort.payroll)}${line('Escort fuel bought', claim.companyEscort.fuel)}
              ${line('Escort dock fees', claim.companyEscort.dock)}${line('Escort repairs', claim.companyEscort.repair)}${line('Other escort costs', claim.companyEscort.other)}</dl></details>` : ''}
            <p class="subtext">Manual net ${signed(claim.manual.net)} · fleet net ${signed(claim.fleet.net - claim.companyEscort.costs)} · survey and permit ${money(claim.setup)}. Fuel is booked when bought. Hull purchase, refits and company loan payments sit outside the operating ledger.</p>
          </details>
          ${claim.reports.length ? `<details><summary>Shift and delivery reports</summary><ul class="fleet-reports">${claim.reports.map((note) => `<li>${esc(note)}</li>`).join('')}</ul></details>` : ''}` : ''}
        </details>`;
      }).join('')}
    </section>`;
  }

  routeDesk(s, view) {
    const { active, lastTerm, trial } = view;
    const book = active ?? lastTerm;
    const ship = active && s.getFleetShip(active.entryId)?.ship;
    const accounts = book && this.serviceFinances(book, active ? 'Current term accounts' : 'Last term accounts');
    const request = s.getArclightTrialRequest();
    const skiff = s.getHangarView();
    const disabled = Boolean(s.guard());
    const captainOptions = s.getRouteSetup();
    const options = view.candidates.filter(({ blocker }) => !blocker);
    const charter = s.getFleetCommandView();
    const owned = s.fleet.length + 1;
    return `<section class="card route-desk" id="route-desk" tabindex="-1" aria-label="Arclight route desk">
      <h3>Arclight Supply Run</h3>
      <p class="subtext">New Canaan ↔ Arclight Yard · ${SERVICE_ROUTE.onTimeTarget} of ${SERVICE_ROUTE.sailings} on time earns renewal.</p>
      ${active ? `<p><strong>${esc(ship?.name)}</strong> · Captain ${esc(ship?.captain?.name ?? 'unassigned')}<br>
        ${active.onTime} on time · ${active.slot - (active.run ? 1 : 0)} of ${SERVICE_ROUTE.sailings} sailings settled
        ${view.nextDeparture ? ` · Next departure day ${view.nextDeparture}` : ''}</p>`
        : `<ul class="route-checks">
          <li>${s.reputation >= SERVICE_ROUTE.minimumReputation ? '✓' : '○'} Reputation ${s.reputation} / ${SERVICE_ROUTE.minimumReputation}</li>
          <li>${trial.qualified ? '✓' : '○'} Bulk freight: ${trial.full} / ${trial.required} on time · ${trial.percentage}% reliability / ${SERVICE_ROUTE.trialReliability}%</li>
          <li>${trial.packetQualified ? '✓' : '○'} Medical packets: ${trial.full} / ${SERVICE_ROUTE.packetTrials} on time · ${trial.percentage}% reliability / ${SERVICE_ROUTE.packetReliability}%</li>
          <li>${options.length ? '✓' : '○'} ${options.length ? `${options.length} ship${options.length === 1 ? '' : 's'} ready to offer` : 'A fit second ship and captain'}</li>
        </ul>
        ${view.blocker ? `<p class="subtext">${esc(view.blocker)}</p>` : ''}
        <div class="controls">
          ${!trial.qualified && request && !request.blocker ? `<button type="button" class="btn-secondary" data-action="arclight-trial" ${disabled ? 'disabled' : ''}>Request trial freight</button>` : ''}
          ${!trial.qualified && request?.posted.length ? '<button type="button" class="btn-secondary" data-action="goto-tab" data-arg="contracts">Review qualifying jobs</button>' : ''}
          ${!trial.qualified && !request ? '<button type="button" class="link-btn" data-action="plot-supply-port" data-arg="new-canaan">Plot toward New Canaan</button>' : ''}
          ${!view.candidates.length ? '<button type="button" class="btn-secondary" data-action="goto-tab" data-arg="shipyard">Shop for a second ship</button>' : ''}
          ${skiff?.state === 'berthed' ? `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="unberth-skiff" ${disabled || skiff.blocker ? 'disabled' : ''}>Unberth ${esc(skiff.name)}</button>` : ''}
        </div>
        ${!trial.qualified && request?.blocker && !request.posted.length ? `<p class="subtext">${esc(request.blocker)}</p>` : ''}
        ${captainOptions.map(({ id, ship: name, candidates }) => `<details class="service-candidate"><summary>Promote from your crew · ${esc(name)}</summary>
          <p class="subtext">Transfer at the same berth. There is no signing bonus for an internal appointment.</p>
          <div class="controls">${candidates.map((person) => `<button type="button" class="btn-secondary" data-action="route-captain" data-arg="${esc(id + '|' + person.name)}"
            ${disabled || person.blocker ? 'disabled' : ''}>${esc(person.name)} · CMD ${person.command}${person.partner ? ' · Partner' : ''}</button>`).join('')}</div>
          ${candidates[0]?.blocker ? `<p class="subtext">${esc(candidates[0].blocker)}</p>` : ''}
        </details>`).join('')}
        ${view.candidates.filter(({ blocker }) => blocker).map((entry) => `<p class="subtext">${esc(entry.ship)} · ${esc(entry.blocker)}</p>`).join('')}
        ${!view.blocker && options.map((entry) => `<details class="service-candidate" open><summary>${esc(entry.ship)} · Captain ${esc(entry.captain)}</summary>
          ${entry.terms.filter((term) => term.key === 'packet' || !term.blocker || term.key === 'discount').map((term) => `<div class="route-bid">
            <span><strong>${esc(term.label)}</strong> · ${money(term.rate)}/sailing · ${term.cargoUnits} hold<br>
              ${term.blocker ? esc(term.blocker) : `Your bid ${term.score} · Must beat ${term.target}`}<br>
              ${term.costs ? `Budget ${money(term.costs.regularCosts)} per sailing for current payroll, fuel and berths${term.costs.handsMissing ? ` · Add pay for ${term.costs.handsMissing} more` : ''}. Repairs and missed loads cost extra.` : ''}</span>
            ${term.blocker ? '' : `<button type="button" class="btn-secondary" data-action="service-bid" data-arg="${esc(entry.id + '|' + term.key)}" ${disabled ? 'disabled' : ''}>Bid · ${esc(term.label)}</button>`}
          </div>`).join('')}</details>`).join('') || ''}
        ${view.candidates.length && !options.length ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">Crew and ship orders</button>' : ''}`}
      ${!active && lastTerm?.ship ? `<p class="subtext">Last term ended day ${lastTerm.day} · ${esc(lastTerm.ship)}${lastTerm.captain ? ` · Captain ${esc(lastTerm.captain)}` : ''}.</p>` : ''}
      ${accounts || ''}
      ${this.serviceRenewalControls(view, disabled)}
      ${book && s.loan.balance > 0 ? `<p class="subtext">Company loan installment · ${money(s.loan.weeklyPayment)}/week.</p>` : ''}
      <button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">All route and fleet controls</button>
      <details class="route-growth"><summary>Grow the company · ${owned} of 10 active ships</summary>
        <p>Prove the first route before adding more payroll. Aim for 3–5 earning hulls, then 10. A charter allows five fleets with up to 12 command points each.</p>
        ${charter.chartered ? '<p class="subtext">Fleet charter registered. Group your ships in Fleet when their crews and margins are ready.</p>'
          : `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="charter" ${disabled || charter.charterBlocker ? 'disabled' : ''}>Register charter · ${money(TASK_FLEET_RULES.charterPrice)}</button>
            ${charter.charterBlocker ? `<p class="subtext">${esc(charter.charterBlocker)}</p>` : ''}`}
        <ul class="subtext route-checks"><li>Freight · Cinder ore haulage and recurring supply tenders. Allow for return legs, fuel and wages.</li>
          <li>Extraction · Mining at ore ports with a rig or mining drones. Prospecting pays for assays and occasional strikes.</li>
          <li>Survey · Work chart commissions and sweep lane sites for fixes that can open new crossings.</li>
          <li>Security · Escort a convoy, take a pirate warrant or put a fleet on paid patrol.</li></ul>
      </details>
    </section>`;
  }

  watchPanel(s) {
    const ship = s.ship;
    const p = s.outlawPost;
    const at = s.currentSystem;
    const job = ship.activeContract;
    const plan = ship.travelPlan;
    const desk = (id, name) => `<button class="watch-btn" data-action="watch-desk" data-arg="${id}">${name}</button>`;
    const adrift = Derelict.isAdrift(s);
    const call = adrift ? Derelict.recoveryForecast(s) : null;
    const lead = adrift ? `${money(call.parts)} parts · ${call.missing} crew short · ${call.days === null ? 'work stopped' : 'est. day ' + (s.day + call.days) + ' if supplied'}`
      : plan ? 'Check the passage report and advance time.' : `${s.activeCrew().length} fit · ${ship.optimalCrew} ideal · ${money(s.getMetrics().dailyBurn)}/day company costs`;
    const status = adrift ? 'Recover the derelict' : plan ? job?.type || 'Under way' : 'Choose your next run';
    return `<section class="watch">
      <div class="watch-hull">${bridgeShip(ship, at.id)}
      <strong>${esc(ship.name)}</strong> <span> / ${esc(at.short)}</span>
      ${this.assetButton('ship/flagship','Ship profile')}${badge(at.id)}
      ${canVisitDeck(s) ? '<button class="watch-btn" data-action="goto-tab" data-arg="deck">Walk the deck</button>' : ''}</div>
      <div class="watch-task"><small>BRIDGE &nbsp; / &nbsp; DAY ${s.day}</small><h2>${esc(status)}</h2>
        <div>${esc(lead)}</div>
        ${adrift ? '<button class="btn-primary" data-action="opening-derelict">Plan recovery</button>' : ''}
        <button class="watch-btn" data-action="goto-tab" data-arg="crew">Crew roster</button>
        <button class="watch-btn" data-action="atlas" data-arg="map|">Cluster atlas</button></div>
      <div class="watch-work"><small>WORK DESKS</small>
        <div>${desk('surveyor','Survey') + desk('salvager','Salvage') + desk('shadow','Underworld')}
        <button class="watch-btn" data-action="goto-tab" data-arg="freight">Freight</button></div>
        <button class="link-btn" data-action="watch-desk" data-arg="compare">Compare margins &amp; payroll ▸</button>
        ${p && !p.closed ? `<div class="${p.sweep ? 'bad' : ''}">${p.sweep ? 'Patrol sweep day ' + p.sweep : 'Outlaw post'} · ${esc(p.note)}</div>` : ''}</div></section>`;
  }

  outlawPanel(s) {
    const { p, cost, rent, choices, issue, group, running } = s.getOutlawPost();
    const command = (arg, label, blocked = false) => `<button class="chip-btn" data-action="outlaw-post" data-arg="${esc(arg)}" ${blocked || s.isOver ? 'disabled' : ''}>${esc(label)}</button>`;
    const active = p && !p.closed;
    return `<div class="night-desk"><h3>Outlaw post${p ? ' · ' + esc(systemById[p.base].short) : ''}</h3>
      <p>Run contraband yourself or build a post. Send two armed escorts or strike ships and a freighter with 70 free cargo space. In Fleet, set their duty to Pirate raid and give a captain command.</p>
      ${p ? `<p>${esc(p.note)}</p><p>${p.runs} raids · ${money(p.income)} receipts · ${money(p.spent + running)} charged including setup, rent and assigned fleet costs · <strong>${signed(p.income - p.spent - running)}</strong></p>` : ''}
      ${!active ? `<p>Six days to convert · ${money(rent)}/day after opening. A missed rent payment costs you the post.</p>
        ${command('build', 'Convert lockup · ' + money(cost), issue)} ${esc(issue || '')}` :
        `<p>Opens day ${p.opens} · ${money(rent)}/day · Fence ${money(p.balance)} · Exposure ${p.alarm}/4</p><p class="subtext">The fence pays less for raids as its cash runs low. Give it time to sell the haul.</p>
        ${p.sweep ? `<p class="bad">Patrol sweep on day ${p.sweep}. Reduce exposure below 4 before then or lose the post.</p>` : ''}
        <p>A post sells intact cargo for an extra 16,500 GT on a full success. Each raid adds 2–3 exposure. Suspend raids to lose one per day. Warrants remain. Under way orders continue.</p>
        ${group ? command('pause', 'Stand down · ' + group.name) : choices.map(c => `<div>${command(c.id, 'Raid and return · ' + c.name, c.issue)} ${esc(c.issue || '')}</div>`).join('')}
        <button class="chip-btn" data-action="goto-tab" data-arg="fleet">Manage fleets</button>
        <details><summary>Leave the post</summary>${command('close','Abandon without refund')}</details>`}
      </div>`;
  }

  compareWork(s, offers) {
    if (s.ship.travelPlan) return '';
    const filters={all:'All ready jobs',civilian:'Civilian only',...Object.fromEntries(Object.keys(CONTRACT_FAMILIES).map(f=>[f,f]))};
    const sorts={daily:'Net per day',home:'Cash after return',failed:'Cash if job fails'};
    const choose=(id,title,values,selected)=>'<label>'+title+' <select id="'+id+'" data-action="'+id+'">'+
      Object.entries(values).map(([id,name])=>'<option value="'+id+'" '+(selected===id?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
    const crew=s.activeCrew();
    const ready = offers.map(offer => {
      const lead=this.contractLeads.get(offer.id);
      const c=lead&&crew.some(person=>person.name===lead)?{...offer,jobLead:lead}:offer;
      const q = s.getContractQuote(c);
      const net = q.margin;
      const trip = q.blocker ? null : s.roundTripCash(c, q);
      return { c, q, net, cash: trip?.beforeSettlement, trip };
    }).filter(({q}) => !q.blocker);
    const rows=ready.filter(({c,q})=>{
      if(!this.workFilter||this.workFilter==='all')return true;
      const family=familyOf(c.type);
      if(this.workFilter==='civilian')return !q.illegal && !['Security','Shadow'].includes(family);
      return family===this.workFilter;
    });
    const score=x=>this.workSort==='home'?x.trip.expected:this.workSort==='failed'?x.trip.failed:x.net/x.q.days;
    rows.sort((a,b)=>(b.cash>=0)-(a.cash>=0)||score(b)-score(a));
    return `<details id="work-compare" class="compare-work" open><summary>Ready to fly · ${rows.length} of ${ready.length} jobs</summary>
      <div class="work-lens">${choose('work-filter','Work',filters,this.workFilter)}${choose('work-sort','Rank by',sorts,this.workSort)}</div>
      ${this.workFilter==='civilian'?'<small>Legal transport, exploration and extraction across all desks. Encounters can still be dangerous.</small>':''}
      ${rows.length?'':'<p>No matching job is ready. Check the full listings below for requirements.</p>'}
      <details><summary>How we calculate the return trip</summary><p>Jobs covering payroll come first. Net values all fuel burned outbound. Cash counts only new purchases, scheduled bills and clearing overdue wages. Cash after return assumes an immediate empty trip home, fuel top-up as needed and seven more days of bills. No other receipts, delays, extra stores or repairs.</p></details>
      ${rows.map(({ c, q, net, cash, trip },i) => `${i===3?'<details class="more-jobs"><summary>Compare '+(rows.length-3)+' more ready jobs</summary>':''}<button data-action="inspect-job" data-arg="${c.id}">
        <span>${esc(c.type)} · ${esc(systemById[c.destination].short)}<small>${c.commission?'Commission':'Public board'}${c.jobLead?' · '+esc(c.jobLead):''}</small><small>${q.days}d · ${q.chance}% · ${q.illegal ? 'Illegal' : 'Legal'}</small><small>Fuel ${q.fuel} out · ~${trip.fuel} back</small><small class="${trip.expected < 0 ? 'bad' : ''}">${money(trip.expected)} after return + week</small></span>
        <span class="${net < 0 ? 'bad' : ''}">${signed(net)} net<small>${money(Math.round(net/q.days))}/day</small><small class="${cash < 0 ? 'bad' : ''}">${money(cash)} before pay</small><small class="${trip.failed < 0 ? 'bad' : ''}">${money(trip.failed)} after return if failed</small></span></button>`).join('')}${rows.length>3?'</details>':''}</details>`;
  }

  // Deck navigation is transient. Keep charts, colony editors and pending
  // form values mounted while talking. Game actions still use commit().
  refreshRoom(){
    const prior=this.el('command-room'),s=this.renderedSession;
    if(!prior||!s||this.activeTab!=='bridge')return this.onAction('render');
    const focused=prior.contains(document.activeElement)?document.activeElement:null;
    const active=focused?.dataset?.action,arg=focused?.dataset?.arg;
    const previous=prior.querySelector('nav [aria-pressed="true"]')?.dataset.arg;
    const open=[...prior.querySelectorAll('details[open] > summary')].map(e=>e.textContent);
    clearInterval(this.roomTimer);
    prior.outerHTML=commandRoom(this,s,esc);
    mountCommand(this,s);
    const next=this.el('command-room');
    if(previous===this.watchRoom.room){
      for(const el of next.querySelectorAll('details>summary'))if(open.includes(el.textContent))el.parentElement.open=true;
    }
    if(focused){
      const replacement=active&&[...next.querySelectorAll('button')].find(b=>b.dataset.action===active&&b.dataset.arg===arg);
      const target=active==='room-approach'?next.querySelector('.room-voice [aria-pressed="true"]'):replacement;
      (target||next.querySelector('canvas')).focus({preventScroll:true});
    }
  }

  renderBridge(s, m) {
    const fold=(id,title,content)=>content.trim()?`<details class="room-fold" id="${id}" ${this.el('panel-bridge')?.querySelector?.('#'+id)?.open?'open':''}><summary>${title}</summary>${content}</details>`:'';
    this.chartSession = s;
    const { ship } = s;
    const docked = !ship.travelPlan;
    const here = s.currentSystem;
    // A gate stays selectable without a licence, so the travel panel can say why.
    const free = docked && !s.isOver && !s.hasBlockingEvent && !ship.activeContract && !s.taskFleetFor(FLAGSHIP)?.run;
    const selectedShip = s.getFleetShip(this.mapDispatch);
    const mapDispatch = (!s.taskFleetFor(this.mapDispatch) && selectedShip) || s.fleetCommand.groups.some(({ id }) => id === this.mapDispatch) ? this.mapDispatch : '';
    const viewedRegion = this.mapRegion ?? s.region;
    const stations = chartKnown(s, viewedRegion) ? systemsIn(viewedRegion) : [];
    const canTravelTo = mapDispatch ? [...new Set([...stations.map(({ id }) => id), ...mapGates(s, viewedRegion).map(({ to }) => to)])]
      : free ? [...new Set([...stations.map(({ id }) => id), ...here.connectedSystems.filter((id) => s.laneOpen(here.id, id) || (isGateLane(here.id, id) && gateOnChart(s, gateBetween(here.id, id))))])].filter((id) => id !== here.id) : [];
    if (this.mapSelection && !canTravelTo.includes(this.mapSelection)) this.mapSelection = null;
    const progress = ship.travelPlan ? (ship.travelPlan.totalDays - ship.travelPlan.daysRemaining + 0.5) / ship.travelPlan.totalDays : 0;
    const shipRegion = s.region;
    if (this.mapRegion === shipRegion) this.mapRegion = null;
    const viewRegion = this.mapRegion ?? shipRegion;
    const known = chartKnown(s, viewRegion);
    const demand = s.getDemandView();
    const localDemand = demand.filter((route) => this.mapOverview || regionOf(route.from) === viewRegion || regionOf(route.to) === viewRegion);
    const local = known ? systemsIn(viewRegion) : [];
    const outposts = s.outposts.projects;
    const outpostLabel = ({ colony, station, online }) => colony?.opened ? `Company colony · ${colony.population} residents`
      : station?.opened ? (online ? 'Company orbital station' : 'Company orbital station on standby')
      : online ? 'Company supply depot' : 'Company outpost site';
    const chartedRoute = routeLanes(s, mapDispatch ? null : this.mapSelection);
    const standing = selectedShip?.orders.dispatch ?? s.fleetCommand.groups.find(({ id }) => id === mapDispatch)?.order;
    const draft = this.itineraryDraft ?? [];
    const planned = draft.length ? draft : pendingStops(standing);
    const remotePort = this.mapSelection ?? standing?.port;
    const remotePlot = !mapDispatch ? null : planned.length ? s.previewFleetItinerary(mapDispatch, planned)
      : remotePort ? s.previewFleetDispatch(mapDispatch, remotePort) : null;
    const chain = !this.mapOverview && viewRegion === CINDER_CHAIN.region ? s.getSupplyChainView() : null;
    const ore = CINDER_CHAIN.legs.ore;
    const serviceLane = chain?.oreRoute.assigned ? [ore.from, ore.to].sort().join('|')
      : s.serviceBook.active ? [...SERVICE_ROUTE.ports].sort().join('|') : null;
    const chainLeg = chain?.current?.phase === 'processing' ? CINDER_CHAIN.legs.plates : chain?.current;
    const chainKey = chainLeg ? [chainLeg.from, chainLeg.to].sort().join('|') : null;
    const chainLane = chainKey === serviceLane ? null : chainKey;
    const chainCarrier = chain?.carrierProgress != null ? {
      ...chainLeg, name: CINDER_CHAIN.carrier, progress: chain.carrierProgress
    } : null;
    const recovery = [...s.getShipRecoveryView(), ...s.getCrewRescueChartMarks()]
      .filter((item) => !item.outcome && systemById[item.clue].region === viewRegion);
    const fleet = s.fleet.map((entry) => ({
      ship: entry.ship, assigned: s.serviceBook.active?.entryId === entry.id || s.supplyChain.oreRouteEntryId === entry.id || Boolean(s.getOutpostAssignment(entry.id)),
      duty: s.getOutpostAssignment(entry.id) ? (s.getOutpostAssignment(entry.id).duty === 'guard' ? 'station watch ship' : 'frontier supply ship') : null,
      group: s.taskFleetFor(entry.id)?.name, selected: mapDispatch === entry.id || s.taskFleetFor(entry.id)?.id === mapDispatch
    }));
    const lookup = this.chartLookup;
    if(!known||this.mapOverview||systemById[this.orbit]?.region!==viewRegion)this.orbit=null;
    const orbit=systemById[this.orbit];
    const focus=orbit??(chartable(s,this.mapSelection)?systemById[this.mapSelection]:local.find(p=>p.id===here.id)??local[0]);
    const map = orbit ? systemChart(s,orbit,this.orbitTab,esc,canVisitDeck(s),mapDispatch,mapWorld(s)) : this.mapOverview ? drawAtlas(s, chartedRoute) : !known ? '' : sectorMap({
      systems: local, systemById, ship, progress, canTravelTo, highlight: this.mapSelection, world: mapWorld(s), gates: mapGates(s, viewRegion),
      region: REGIONS[viewRegion], showOwners: isContactRegion(viewRegion), route: chartedRoute, fleetRoute: remotePlot?.legs, points: pointMarks(s),
      fleet, serviceLane, chainLane, traffic: [...contactTraffic(s), ...demandTraffic(s, localDemand), ...(chainCarrier ? [chainCarrier] : [])],
      destinationHint: lookup?.port, lookupLane: lookup?.other ? [lookup.port, lookup.other].sort().join('|') : null,
      pins: [...new Set([...s.navigationPins, ...Object.keys(outposts)])],
      tenderLanes: [
        ...localDemand.filter(({ tender }) => tender).map(({ from, to }) => [from, to].sort().join('|')),
        ...s.frontierFreight.active.flatMap(({ path, pickup, drop }) =>
          path.slice(pickup + 1, drop + 1).map((port, i) => [path[pickup + i], port].sort().join('|')))
      ], recovery, dispatch: Boolean(mapDispatch)
    });
    const regionTabs = `<div class="map-regions" role="group" aria-label="Map controls">
      <button type="button" class="map-region-btn ${this.mapOverview ? 'active' : ''}" data-action="map-view" data-arg="atlas" aria-pressed="${this.mapOverview}">Atlas</button>
      <button type="button" class="map-region-btn ${this.mapOverview||orbit ? '' : 'active'}" data-action="map-view" data-arg="sector" aria-pressed="${!this.mapOverview&&!orbit}" aria-label="Sector chart">Sector</button>
      <button type="button" class="map-region-btn ${orbit?'active':''}" data-action="map-inspect" data-arg="${focus?.id??''}" aria-pressed="${!!orbit}" ${focus?'':'disabled'}>System</button>
      <button type="button" class="map-region-btn" data-action="map-home">My ship</button>
      <button type="button" class="map-region-btn" data-action="map-find">Find</button>
      <button type="button" class="map-region-btn" data-action="map-route">Route</button>
      ${orbit?`<label class="map-picker"><span>Location</span><select data-action="map-inspect">${local.map(p=>'<option value="'+p.id+'" '+(p.id===orbit.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')}</select></label>`:`<label class="map-picker"><span>Region</span><select data-action="map-region" aria-label="Region">
        ${Object.values(REGIONS).filter((r) => !r.wild || chartKnown(s, r.id)).map((r) => `<option value="${r.id}" ${r.id === viewRegion ? 'selected' : ''}>${esc(r.name)}${r.id === shipRegion ? ' · your ship' : ''}</option>`).join('')}
      </select></label>`}
      <span class="chart-position">${esc(ship.name)} · ${esc(here.short)}${ship.travelPlan ? ' → ' + esc(systemById[ship.travelPlan.to].short) : ''}${mapDispatch ? ' · Fleet dispatch' : ''}</span>
    </div>`;

    let travelPanel = '';
    if (mapDispatch) {
      travelPanel = '';
    } else if (this.mapSelection && !here.connectedSystems.includes(this.mapSelection)) {
      travelPanel = coursePanel(s, this.mapSelection);
    } else if (this.mapSelection) {
      const to = systemById[this.mapSelection];
      const days = s.voyageDaysFor(to.id, s.laneDays(here, to));
      const fuel = s.getVoyageFuel(days);
      const gate = isGateLane(here.id, to.id);
      const toll = s.gateTollTo(to.id);
      const escort = s.getMiningEscortQuote(to.id, days);
      const stores = s.getProvisionQuote(to.id, days);
      const blocker = ship.activeContract ? 'On a contract.' : gateBlocker(s, here.id, to.id) ?? tollBlocker(s, here.id, to.id) ?? s.getLaunchBlocker(fuel, to.id, days);
      const wildGate = gateBetween(here.id, to.id)?.wild;
      const licenceBtn = gate && !wildGate && !s.hasGateLicence() ? `<button type="button" data-action="buy-licence" ${s.getLicenceBlocker() ? 'disabled' : ''}>Buy transit licence (${money(GATE_RULES.licencePrice)})</button>` : '';
      travelPanel = `<div class="map-travel">
        <div><strong>${esc(to.name)}</strong>${gate ? ` <span class="chip chip--gate">${wildGate ? 'Unmaintained jump' : 'Gate jump'} to ${esc(REGIONS[to.region].name)}</span>` : ''} <span class="subtext">security ${s.securityOf(to.id)} · ${to.wild ? outposts[to.id] ? outpostLabel(outposts[to.id]) : esc(operatorLabel(s,to.id)) : `fuel ${money(s.fuelPriceAt(to.id))} · dock ${money(s.getDockFee(to.id))}/day${to.yard ? ' · shipyard' : ''} · your standing ${Math.round(s.standingAt(to.id))}`}</span>
        ${conditionChips(s, to.id, here.id)}
        <p class="map-travel__desc">${esc(to.description)}</p>
        <p>${s.getMiningCargo() ? `Ore passage · ${s.getMiningCargo()} ore aboard` : 'Empty run'}: ${days} day${days===1?'':'s'} estimated · ${fuel} fuel · ${money(s.dailyWages * days)} in wages${toll ? ` · ${money(toll)} gate toll` : ''}.${s.getMiningCargo() ? ' Your buyer pays only for ore received.' : ' No pay.'}</p>
        ${this.voyageProvisionLine(s, stores)}
        ${escort ? `<p class="subtext">Hired ore escort · ${money(escort.fee)} for this passage · ${escort.chance}% raid risk. Choose cover on the mining claim.</p>` : ''}
        ${lanePreview(s, here.id, to.id)}</div>
        <div class="map-travel__btns"><button type="button" class="btn-primary" data-action="travel" data-arg="${to.id}" ${blocker ? 'disabled' : ''}>Fly to ${esc(to.short)}</button>
        ${licenceBtn}
        <button type="button" class="btn-ghost" data-action="map-clear">Cancel</button>${blocker ? `<p class="warning">${esc(blocker)}</p>` : ''}${licenceBtn && s.getLicenceBlocker() ? `<p class="subtext">${esc(s.getLicenceBlocker())}</p>` : ''}</div>
      </div>`;
    }

    let voyage;
    if (ship.travelPlan) {
      const plan = ship.travelPlan;
      const c = ship.activeContract;
      const chance = c ? s.getSuccessChance(c) : null;
      voyage = `<div class="card voyage">
        <div class="voyage-head">${icon('route')}<div><h3>${esc(m.headline)}</h3><p class="subtext">${esc(m.eta)} · burning ${m.dailyFuelBurn} fuel/day · ${esc(ship.operationMode)} mode</p></div></div>
        <div class="progress"><span style="width:${m.progressPercent.toFixed(0)}%"></span></div>
        <p class="voyage-days">Day ${plan.totalDays - plan.daysRemaining} of ${plan.totalDays}</p>
        ${plan.rationRate && ship.stores ? `<p class="subtext">${ship.stores.food} food and ${ship.stores.water} water aboard · ${plan.rationRate} of each used per day${ship.stores.returnTo ? ` · return reserve for ${esc(systemById[ship.stores.returnTo].short)}` : ''}</p>` : ''}
        ${c ? `<div class="voyage-contract">${typeBadge(c.type)} <span>${esc(c.description)}</span>
          <div class="kv"><span>On success</span><strong>${money(s.getContractSuccessPayout(c) - (c.advance ?? 0))}</strong></div>
          <div class="kv"><span>Current odds</span><strong class="${chanceClass(chance)}">${chance}%</strong></div></div>${this.contractExit(s)}` : '<p class="subtext">No contract: an empty run.</p>'}
        ${routeCard(s)}
      </div>`;
    } else {
      const jobs = s.contractBoard.contracts.length;
      voyage = `<div class="card voyage">
        <div class="voyage-head">${icon('ship')}<div><h3>${here.wild ? 'Holding at ' : 'Docked at '}${esc(here.name)}</h3><p class="subtext">${esc(REGIONS[here.region].name)} · Security ${s.securityOf(here.id)}${here.wild ? ' · ' + (outposts[here.id] ? outpostLabel(outposts[here.id]) : demand.some((r) => r.station?.opened && r.to === here.id) ? 'Research station · parts purchases only' : 'No port services') : ` · fuel ${money(s.fuelPriceAt(here.id))}/unit · dock fee ${money(s.getDockFee())}/day${here.yard ? ' · shipyard' : ''}`}</p></div></div>
        <p>${esc(here.description)}</p>
        ${conditionChips(s, here.id)}
        ${!here.wild && isGateStation(here.id) ? gateCard(s) : ''}
        ${lawCard(s)}
        ${Derelict.isAdrift(s) ? `<div class="derelict-mini"><strong>The derelict:</strong> ${s.derelictDaysLeft} days until her orbit decays. ${Derelict.requiredLeft(s).length ? `Still to repair: ${esc(Derelict.requiredLeft(s).map((k) => DERELICT_SYSTEMS[k].name.toLowerCase()).join(', '))}.` : 'Everything she needs works.'} <button type="button" class="link-btn" data-action="goto-tab" data-arg="derelict">Derelict ▸</button></div>` : ''}
        <p class="subtext">Your standing here: <strong>${esc(standingLabel(s.standingAt(here.id)))}</strong> (${Math.round(s.standingAt(here.id))})${s.rivalShareAt(here.id) > 0 ? ` · ${esc(RIVAL.name)} has about ${Math.round(s.rivalShareAt(here.id) * 100)}% of the work here` : ''}. <button type="button" class="link-btn" data-action="goto-tab" data-arg="reach">Regions ▸</button></p>
        ${here.wild ? '' : `<div class="quick">
          <button type="button" class="btn-primary" data-action="goto-tab" data-arg="contracts">${jobs} contract${jobs === 1 ? '' : 's'} posted ▸</button>
          ${s.dockedForWork() ? '<button type="button" data-action="recovery-office">Captain work &amp; launch budget</button>' : ''}
          <button type="button" data-action="refuel" ${ship.fuel >= m.fuelCapacity || s.isOver ? 'disabled' : ''}>${refuelLabel(s, m)}</button>
          <button type="button" data-action="repair" data-arg="HULL" ${m.repairQuotes.HULL.damage === 0 || s.isOver ? 'disabled' : ''}>Patch hull (${money(m.repairQuotes.HULL.fullCost)})</button>
          <button type="button" data-action="rest" ${s.isOver || s.lastRestDay === s.day ? 'disabled' : ''} title="${s.lastRestDay === s.day ? 'Already had shore leave today' : 'Once a day'}">Shore leave (${money(m.restCost)})</button>
        </div>`}
        ${canVisitDeck(s) ? `<button type="button" class="btn-secondary" data-action="goto-tab" data-arg="deck">Walk ${esc(here.id === 'arclight-yard' ? here.name : here.short)}</button>` : ''}
        <p class="subtext">Click a station on the map: a neighbour to fly there now, anywhere else to plot a course.</p>
      </div>`;
    }

    const routeProgress = s.getServiceView();
    const opening = Derelict.isAdrift(s) && !s.fleet.length;
    const details = (id, title, content) => {
      if (!opening) return content;
      const open = this.el('panel-bridge').querySelector?.('#' + id)?.open;
      return `<details class="chart-stations" id="${id}" ${open ? 'open' : ''}><summary>${title}</summary>${content}</details>`;
    };
    const goal = s.getCompanyGoal();
    const needsCash = goal && docked && !here.wild && !s.derelict.stableDay && s.company.cash < m.dailyBurn * 14;
    const extraFuel = needsCash ? Math.ceil(s.getVoyageFuel(8) - ship.fuel) : 0;
    const fuelPrice = needsCash ? s.fuelPriceAt(ship.location) : 0;
    const topUp = extraFuel > 0 && extraFuel + ship.fuel <= m.fuelCapacity && extraFuel * fuelPrice <= s.company.cash;
    const milestone = goal && !s.derelict.stableDay ? `<section class="card">
      <h3>Fund four weeks of operations</h3>
      <p>${goal.days}/28 days · ${signed(goal.net)} cash flow</p>
      <p class="subtext">Finish a rolling 28 days in surplus with cash in hand, wages and loan current, and a fit minimum crew.</p>
      ${needsCash ? `<p><strong>${Math.max(0, Math.floor(s.company.cash / m.dailyBurn))} days of fixed costs left.</strong> Look for a paid leg before flying empty. Compare cash before settlement with the expected net.</p>
      <p class="subtext">One departure and eight travel days use ${s.getVoyageFuel(8)} fuel at current settings. You have ${ship.fuel}. Budget separately for the return trip.</p>
      <button type="button" data-action="goto-tab" data-arg="contracts">Compare jobs</button>
      ${topUp ? `<button type="button" data-action="buy-fuel-units" data-arg="${extraFuel}">Buy ${extraFuel} fuel · ${money(extraFuel * fuelPrice)}</button>` : ''}` : ''}
      <button type="button" class="link-btn" data-action="goto-tab" data-arg="finances">Review cash flow ▸</button>
    </section>` : '';
    const recent = s.company.eventLog.slice(0, 8).map((line) => `<li>${esc(line)}</li>`).join('');
    this.el('panel-bridge').innerHTML = `
      ${commandRoom(this,s,esc)}
      ${rivalNotice(s,esc)}${boardNotice(s,esc)}${legacyNotice(s,esc)}${cargoNotice(s,esc)}${crateNotice(s,esc)}${streetNotice(s,esc)}${accordNotice(s,esc)}
      ${s.comms.enabled || s.fleet.length || s.outposts.project ? `<nav class="controls ops-links" aria-label="Bridge sections">
        ${mailShortcut(s,esc)}
        <button class="btn-secondary" data-action="hq-jump" data-arg="bridge-navigation">Region map ↓</button>
        ${s.outposts.project?.colony?.opened?'<button class="btn-secondary" data-action="hq-jump" data-arg="surface-shifts">Colony map and shifts ↓</button><button class="btn-secondary" data-action="hq-jump" data-arg="colony-reserves">Port authority ↓</button>':''}
        <button class="btn-secondary" data-action="goto-tab" data-arg="headquarters">HQ</button></nav>`:''}
      ${this.watchPanel(s)}
      ${recordPanel(s, true)}
      ${this.fleetCombatPanel(s)}
      ${this.fleetReliefPanel(s)}
      ${this.shipRecoveryPanel(s)}
      ${fold('bridge-estates','Territory, stations and colonies',this.territoryPanel(s)+this.frontierOutpostPanel(s))}
      ${viewRegion === 'cinder-belt' && (s.ship.location === 'cinder-anchorage' || s.development.filed) ? this.companyDevelopmentPanel(s) : ''}
      ${this.lenderPursuitPanel(s, Boolean(s.getRecoveryPursuit().reports.length && !s.getRecoveryPursuit().hunt))}
      ${details('company-shortcuts', 'Routes, freight and mining', `<div class="service-objective"><button type="button" class="link-btn" data-action="show-route-desk">Arclight route desk ▸</button>
        <button type="button" class="link-btn" data-action="freight-open-region" data-arg="${this.mapOverview ? '' : esc(viewRegion)}">Freight circuits ▸</button>
        ${!this.mapOverview && known && Object.values(ORE_FIELDS).some((field) => regionOf(field.port) === viewRegion) ? '<button type="button" class="link-btn" data-action="show-mining-claims">Mining claims ▸</button>' : ''}
        <span class="subtext">${routeProgress.active ? 'Regular route sailing' : routeProgress.trial.packetQualified ? 'Trial record qualified for service' : `${routeProgress.trial.full}/${routeProgress.trial.required} on-time trials`}</span></div>`)}
      <details id="bridge-charts" class="room-fold" ${this.el('panel-bridge')?.querySelector?.('#bridge-charts')?.open||this.mapSelection||this.mapDispatch||this.orbit||this.mapOverview?'open':''}><summary>Galaxy · travel, local operations and route orders</summary>
      <div class="bridge${this.mapOverview ? ' bridge--atlas' : ''}">
        <div class="bridge-map panel" id="bridge-navigation" tabindex="-1">
          ${regionTabs}
          <header class="chart-title"><h3>${this.mapOverview?'Star atlas':esc(orbit?.name??REGIONS[viewRegion].name)}</h3>
            <span>${this.mapOverview?'Select a region to open its sector':orbit?esc(REGIONS[viewRegion].name)+' · select a marker':known?(mapDispatch?'Choose a fleet destination':'Select a stop to preview travel'):'Unconfirmed region'}</span></header>
          ${map}
          ${teamLog(s,esc)}
          ${!this.mapOverview&&known&&!orbit?`<div class="map-key"><span class="key-home">Your ship</span><span class="key-plan">Route</span><span class="key-cargo">Freight</span><span class="key-gate">Jump gate</span></div>
            <div class="chart-focus"><div><strong>${esc(focus.name)}</strong>
            <small>${focus.id===here.id&&!ship.travelPlan?'You are here · ':''}${focus.wild?'Frontier site':(focus.yard?'Shipyard · ':'')+'Security '+s.securityOf(focus.id)+'/100 · Fuel '+money(s.fuelPriceAt(focus.id))}</small></div>
            <button data-action="map-inspect" data-arg="${focus.id}">View system ›</button></div>
            <details class="map-guide"><summary>Symbols, security and fuel prices</summary>
            <p>The ring around each stop shows security. Higher scores mean safer travel. Fuel is priced in Galactic Tallies per unit.</p>
            <div class="map-key"><span class="safe">Green 70–100</span><span class="fair">Yellow 45–69</span><span class="risky">Orange 30–44</span><span class="danger">Red 0–29</span></div>
            <p>Blue lines connect stops. Teal marks freight work, gold dots trace your course and a solid gold line marks regular service. Purple leads to a jump gate. A lock means access is blocked. A cross marks a closed lane.</p>
            ${chartIcons()}<p>A factory marks a shipyard. A diamond marks a pin or base. An exclamation mark flags local conditions.</p>
            <div class="compare-ports">${local.map(p=>`<button data-action="map-inspect" data-arg="${p.id}">${esc(p.short)}<small>Security ${s.securityOf(p.id)}${p.wild?'':' · Fuel '+money(s.fuelPriceAt(p.id))}</small></button>`).join('')}</div></details>`:''}
          ${!this.mapOverview && known && !orbit ? `<div class="chart-rates" role="group" aria-label="Security and fuel prices">${local.map(p => {
            const selectable = canTravelTo.includes(p.id);
            const tag = selectable ? 'button' : 'div';
            return `<${tag} ${selectable ? `type="button" data-travel="${p.id}" aria-pressed="${this.mapSelection === p.id}"` : ''}>
              <strong>${esc(p.short)}${p.id === here.id && !ship.travelPlan ? ' · Here' : ''}</strong>
              <span>Security ${s.securityOf(p.id)} · ${p.wild ? 'Wild' : 'Fuel ' + money(s.fuelPriceAt(p.id))}</span></${tag}>`;
          }).join('')}</div>` : ''}
          ${orbit&&this.mapSelection!==orbit.id?'':travelPanel}
          ${this.chartLookupPanel(s)}
          ${!this.mapOverview && known ? regionalBrief(s,local,esc) : ''}
          ${!this.mapOverview && known && s.fleet.length ? this.dispatchPanel(s, mapDispatch, this.mapSelection, remotePlot) : ''}
          ${crewEmergenciesPanel(s, 'bridge-crew-emergencies')}
          ${details('salvage-tools', 'Salvage and towing', `<a class="link-btn" href="#tug-operations">Tug dispatch ▸</a>
          <a class="link-btn" href="#salvage-company">Salvage company ▸</a>
          ${s.salvageRegistry.sites.some((site) => [site.from, site.to].some((port) => regionOf(port) === viewRegion)) || s.salvageRegistry.prize || s.salvageRegistry.custody.length
            ? '<a class="link-btn" href="#wreck-registry">Wrecks and prizes ▸</a>' : ''}
          ${salvageCompanyPanel(s, viewRegion, this.salvageSale)}
          ${tugPanel(s, this.mapOverview ? null : viewRegion, this.tugDraft)}
          ${this.wreckRegistryPanel(s, this.mapOverview ? null : viewRegion)}`)}
          ${this.raidWarrantsPanel(s, this.mapOverview ? null : viewRegion)}
          ${this.pirateProtectionPanel(s, this.mapOverview ? null : viewRegion)}
          ${this.firstContactPanel(s, viewRegion, this.mapOverview)}
          ${this.longRoadPanel(s, viewRegion, this.mapOverview)}
          ${this.mapOverview || !known ? '' : `<p class="subtext map-note">${stamp(viewRegion,'sector-crest')}${esc(REGIONS[viewRegion].blurb)}${viewRegion !== shipRegion ? ` Your ship is in ${esc(REGIONS[shipRegion].name)}.` : ''}</p>`}
          ${rescueNotice(s) && viewRegion === 'reach' ? `<article class="contact-dispatch"><h3>Distress relay on the Vesta lane</h3>
            <p class="subtext">A relief cutter is failing between New Canaan and Vesta Ring. Travel the lane through day ${RESCUE_RECRUIT.closes} to pick up the signal.</p>
            <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${ship.location === 'vesta-ring' ? 'new-canaan' : 'vesta-ring'}">Open the lane on the chart</button></article>` : ''}
          ${!this.mapOverview && known ? this.patrolSafetyNote(s, viewRegion) + this.patrolSponsorPanel(s.getPatrolSponsor(viewRegion)) + this.regionalOpportunities(s, viewRegion) + this.surveyOpportunities(s, viewRegion) + this.frontierDispatch(s, viewRegion) : ''}
          ${!this.mapOverview && known ? details('mine-tools', 'Mining operations', this.miningPanel(s, viewRegion)) : ''}
          ${chain ? this.supplyChainPanel(s, chain, canTravelTo) : ''}
          ${this.mapOverview ? this.atlasFreight(s, localDemand) : this.demandPanel(s, localDemand, { canTravelTo })}
          ${!this.mapOverview&&known?pilotNotes(s,viewRegion,esc,this.el('pilot-'+viewRegion)?.open):''}
          ${!this.mapOverview && localDemand.some(({ tender }) => tender) ? '<p class="subtext map-note">Turquoise dashes mark active supply tenders.</p>' : ''}
          ${this.mapOverview || !known ? '' : `<div class="map-legend"><span><i style="background:${securityColor(90)}"></i>safe</span><span><i style="background:${securityColor(50)}"></i>contested</span><span><i style="background:${securityColor(35)}"></i>risky</span><span><i style="background:${securityColor(10)}"></i>lawless</span><span><i class="legend-yard"></i>shipyard</span><span><i class="legend-lane legend-lane--closed"></i>lane closed</span><span><i class="legend-lane legend-lane--slow"></i>lane slow</span><span><i class="legend-gate"></i>jump gate</span>${isContactRegion(viewRegion) ? '<span><i class="legend-lane legend-lane--restricted"></i>restricted crossing</span>' : ''}</div>
          <details class="chart-stations"><summary>${REGIONS[viewRegion].wild ? 'Sites' : 'Stations'} in ${esc(REGIONS[viewRegion].name)}</summary><ul>
            ${local.map((port) => `<li><button type="button" class="link-btn" data-travel="${port.id}" ${canTravelTo.includes(port.id) ? '' : 'disabled'}>${esc(port.name)}</button><span class="subtext">Security ${s.securityOf(port.id)}${port.wild ? '' : ` · fuel ${money(s.fuelPriceAt(port.id))}`}${port.yard ? ' · shipyard' : ''}${outposts[port.id] ? ' · ' + outpostLabel(outposts[port.id]) : s.outposts.races[port.id]?.claimed ? ` · held by ${esc(s.outposts.races[port.id].rival)}` : ''}</span></li>`).join('')}
          </ul></details>${serviceLane && viewRegion === 'reach' ? '<p class="subtext map-note">The gold lane and ship mark your scheduled freight service.</p>' : ''}${chartLanes(s, viewRegion)}`}
        </div>
        <div class="bridge-side">
          ${voyage}
          ${milestone}
          ${investigationPanel(s)}
          ${details('route-tools', 'Arclight route desk', this.routeDesk(s, routeProgress))}
          ${s.debtRecovery.opened ? `<div class="card"><h3>Loan in default</h3>
            ${RECOVERY_PORTS[here.id] && docked ? '<p class="subtext">This port enforces recovery claims.</p>' : ''}
            ${SHADOW_PORTS[here.id] && docked ? `<p class="subtext">${esc(SHADOW_PORTS[here.id].broker)} posts shadow work here.</p><button type="button" data-action="goto-tab" data-arg="contracts">Open contract board</button>` : ''}
            <button type="button" class="btn-secondary" data-action="goto-tab" data-arg="finances">Open debt recovery</button></div>` : ''}
          <div class="card ship-mini">
            <div class="ship-mini__head"><strong>${esc(ship.name)}</strong><span class="subtext">${esc(ship.hullClass ?? '')}</span></div>
            ${shipSchematic(ship)}
            <button type="button" class="btn-ghost" data-action="goto-tab" data-arg="ship">Ship details ▸</button>
          </div>
          <div class="card recent"><h3>Recent log</h3><ul class="log-mini">${recent}</ul></div>
        </div>
      </div></details>`;
    mountCommand(this,s);
  }

  serviceRenewalControls(view, disabled) {
    const { active, renewal, renewalReport } = view;
    if (!active && !renewal && !renewalReport) return '';
    const action = (days, text) => `<button type="button" class="btn-secondary btn-small" data-action="service-renewal" data-arg="${days}" ${disabled ? 'disabled' : ''}>${text}</button>`;
    return `<div class="contact-dispatch">
      ${renewal ? `<p>Renewal authorized through ${careerDateLabel(renewal.until)} (day ${renewal.until}).</p>`
        : '<p class="subtext">Authorize the captain to rebid at the current terms. Unprofitable or lost terms stop automatic renewal.</p>'}
      ${renewalReport ? `<p class="subtext">Day ${renewalReport.day} · ${esc(renewalReport.text)}</p>` : ''}
      <div class="controls">${active ? action(90, 'Renew for 90 days') + action(DAYS_PER_YEAR, 'Renew for one year') : ''}
        ${renewal ? action(0, 'Stop renewing') : ''}</div></div>`;
  }

  chartLookupPanel(s) {
    const active = this.chartLookup;
    const caption = active?.other
      ? `${systemById[active.port].short} ↔ ${systemById[active.other].short}`
      : active ? systemById[active.port].name : '';
    return `<section class="chart-lookup" aria-label="Find on chart">
      ${this.chartCategory === 'port' ? `<p class="route-help">${this.mapDispatch ? 'Select a port to preview dispatch orders.' : s.ship.travelPlan || s.ship.activeContract || s.hasBlockingEvent || s.taskFleetFor(FLAGSHIP)?.run ? 'You can search now. Plot a new course when your ship is free and docked.' : 'Choose a destination to preview the trip. Departure needs a separate order.'}</p>` : ''}
      <div class="chart-lookup-controls">
        <label><span>${this.chartCategory === 'port' ? 'Route destination' : 'Find on chart'}</span><input id="chart-query" type="search" value="${esc(this.chartQuery)}" maxlength="96" autocomplete="off" placeholder="${this.chartCategory === 'port' ? 'Search charted ports…' : 'Port, parts, service, or job…'}"></label>
        <label><span>Category</span><select id="chart-category" data-action="chart-category">${Object.entries(MAP_LOOKUPS).map(([id, name]) => `<option value="${id}" ${id === this.chartCategory ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
        <label><span>Search region</span><select id="chart-scope" data-action="chart-scope"><option value="">All known regions</option>
          ${Object.values(REGIONS).filter(r=>chartKnown(s,r.id)).map(r=>`<option value="${r.id}" ${this.chartScope===r.id?'selected':''}>${esc(r.short)}${r.id===s.region?' · here':''}</option>`).join('')}</select></label>
        <button type="button" class="btn-ghost" data-action="chart-reset">Reset search</button>
      </div>
      <div id="chart-results">${this.chartLookupResults(s)}</div>
      ${active && !this.mapOverview ? `<div class="chart-location" id="chart-active-location" tabindex="-1">
        <p><strong>${esc(active.label)}</strong>${caption === active.label ? '' : ` <span class="subtext">${esc(caption)}</span>`}</p>
        ${active.other ? `<button type="button" class="btn-secondary" data-action="plot-supply-port" data-arg="${esc(active.port)}">Select ${esc(systemById[active.port].short)}</button>
          <button type="button" class="btn-secondary" data-action="plot-supply-port" data-arg="${esc(active.other)}">Select ${esc(systemById[active.other].short)}</button>` : ''}
        ${active.facility && active.port === s.ship.location && canVisitDeck(s) ? `<button type="button" class="btn-secondary" data-action="walk-facility" data-arg="${esc(active.facility)}">Walk to ${esc(active.label)}</button>` : ''}
        <button type="button" class="btn-ghost" data-action="chart-clear" aria-label="Clear marked location">Clear mark</button>
      </div>` : ''}
    </section>`;
  }

  chartLookupResults(s) {
    const { results,total,page,pages }=searchMap(s,this.chartQuery,this.chartCategory,{page:this.chartPage,region:this.chartScope});
    const browsing = this.chartScope||this.chartQuery?.trim() || (this.chartCategory ?? 'all') !== 'all';
    if (!results.length && !browsing) return '';
    const count = !browsing ? `${total} pinned ${total === 1 ? 'port' : 'ports'}`
      : !total ? 'No matches on confirmed charts.'
      : `${total} ${total === 1 ? 'match' : 'matches'}${total > results.length ? ` · page ${page+1} of ${pages}` : ''}`;
    return `<p class="subtext chart-result-count" role="status">${count}</p>${pages>1?`<div class="controls chart-pager">
      <button type="button" class="btn-secondary" data-action="chart-page" data-arg="${page-1}" ${page?'':'disabled'}>Previous</button>
      <button type="button" class="btn-secondary" data-action="chart-page" data-arg="${page+1}" ${page+1<pages?'':'disabled'}>Next</button></div>`:''}${results.length ? `<ul class="chart-results-list">
      ${results.map((entry) => `<li>
        <button type="button" class="chart-result-target" data-guide="${entry.kind==='guide'?'1':''}" data-action="chart-lookup" data-arg="${esc(entry.port)}" data-other="${esc(entry.other ?? '')}" data-label="${esc(entry.label)}" data-facility="${esc(entry.facility ?? '')}">
          <strong>${entry.good?stamp(entry.good):''}${esc(entry.label)}</strong><span class="subtext">${regionMark(REGIONS[entry.sector])}${esc(entry.sectorName)}${entry.note ? ` · ${esc(entry.note)}` : ''}</span></button>
        <button type="button" class="btn-ghost chart-pin" data-action="chart-pin" data-arg="${esc(entry.port)}"
          aria-pressed="${entry.pinned}" aria-label="Pin ${esc(systemById[entry.port].name)}">${entry.pinned ? '★' : '☆'}</button>
      </li>`).join('')}
    </ul>` : ''}`;
  }

  refreshChartResults() {
    const results = this.el('chart-results');
    if (results && this.chartSession) results.innerHTML = this.chartLookupResults(this.chartSession);
  }

  // ---------------------------------------------------------- the derelict

  renderDerelict(s) {
    const el = this.el('panel-derelict');
    if (!el) return;
    const d = s.derelict;
    if (!d) { el.innerHTML = ''; return; }
    const adrift = d.status === 'adrift';
    const L = DERELICT_LORE;
    const atSite = !s.ship.travelPlan && s.ship.location === DERELICT_RULES.station;
    const logs = Derelict.recoveredLogs(s);
    const logHtml = logs.length ? `<div class="panel"><h2>Recovered logs</h2><ul class="derelict-logs">${logs.map((f) => `<li><strong>${esc(f.title)}</strong><p>${esc(f.text)}</p></li>`).join('')}</ul>
      ${Derelict.availableFragments(s).length > logs.length ? '<p class="subtext">The computer is still piecing things together. More may turn up.</p>' : ''}${d.salvage.surveySuite === 'sold' ? '<p class="subtext">Some of the data was in the survey suite you sold.</p>' : ''}</div>` : '';
    const lore = `<details class="derelict-lore"><summary>${esc(L.shipClass)} · ${esc(L.war)}</summary><p>${esc(L.summary)}</p><p>${esc(L.classBlurb)}</p></details>`;

    if (!adrift) {
      const heading = { rescued: `The ${s.ship.templateId === 'petrel' ? esc(s.ship.name) : 'derelict'} is yours`, lost: `Lost to ${esc(L.gasGiant)}`, scrapped: 'Stripped for scrap' }[d.status];
      const text = {
        rescued: `You brought her out of orbit on day ${d.endedDay}.${s.getHangarView()?.state === 'berthed' ? ` The ${esc(d.skiffName)} is in her hangar.` : ''}`,
        lost: `Her orbit decayed on day ${d.endedDay}. The party got off with ${money(d.scrapValue ?? 0)} in scrap.`,
        scrapped: `You stripped her on day ${d.endedDay} and sold what was worth taking for ${money(d.scrapValue ?? 0)}.`
      }[d.status];
      const blocker = Derelict.computerBlocker(s);
      const core=Derelict.coreView(s);
      const research=core?`<details><summary>${core.level ? 'Whalom' : 'Unidentified'} systems · ${core.level} of 3 recovered</summary>
        <p>Only this hull can use the original governor. You can fly while the yard studies its records.</p>
        <p>${d.witnessDay!=null?esc(Derelict.account):'Drom Toruk at Bent Keel Yard in the Iron Choir remembers the withdrawal.'}
        ${!(d.core?.stage>=2)?' His testimony saves 12,000 GT on the drive tables.':''}</p>
        ${core.canListen?'<button type="button" data-action="hear-witness">Ask Drom what he saw</button>':''}
        <ol>${core.steps.map((step,i)=>`<li>${step.name} · ${i<core.level?'Online':d.core?.stage===i+1?'In progress':money(step.price)+' / '+step.days+' days'}<br>${step.effect}</li>`).join('')}</ol>
        ${core.blocker?`<p>${esc(core.blocker)}</p>`:`<button type="button" data-action="study-core" ${s.isOver?'disabled':''}>${core.step.name} · ${money(core.step.price)}</button>`}
        </details>`:'';
      const computer = d.status === 'rescued' && !Derelict.systemDone(s, 'computer')
        ? `<p>Her main computer is still down (slower, and −2% on every job). Any shipyard can restore it.</p><button type="button" data-action="derelict-computer" ${blocker || s.isOver ? 'disabled' : ''}>Restore the main computer (${money(DERELICT_SYSTEMS.computer.parts)} · ${DERELICT_RULES.computerDays} days)</button>${blocker ? ` <span class="subtext">${esc(blocker)}</span>` : ''}` : '';
      el.innerHTML = `<div class="panel"><div class="panel-head"><h2>${heading}</h2></div><p>${text}</p>${computer}${research}${lore}${manifestPanel(s)}</div>${logHtml}`;
      return;
    }

    const left = s.derelictDaysLeft;
    const total = Math.max(1, d.deorbitDay - 1);
    const { work: workLeft, rate: wf, days, cash, wages, missing } = Derelict.recoveryForecast(s);
    const evacuation = Derelict.evacuationPlan(s);
    const job = Derelict.currentJob(s);
    const systemsHtml = SYSTEM_ORDER.map((k) => {
      const sys = DERELICT_SYSTEMS[k];
      const st = d.systems[k];
      const done = Derelict.systemDone(s, k);
      const blocker = Derelict.partsBlocker(s, k);
      const price = Derelict.partsPrice(s, k);
      return `<div id="repair-${k}" tabindex="-1" class="derelict-sys ${done ? 'derelict-sys--done' : ''} ${job === k ? 'derelict-sys--active' : ''}">
        <div class="derelict-sys__head"><strong>${esc(sys.name)}</strong>${sys.required ? '<span class="tag">Needed to fly</span>' : '<span class="tag tag--world">Optional</span>'}${done ? '<span class="tag tag--good">Working</span>' : job === k ? '<span class="tag tag--gold">Being worked on</span>' : ''}</div>
        <p class="subtext">${esc(sys.blurb)}</p>
        <div class="derelict-sys__bar">${bar(st.work, { max: sys.work, color: done ? 'var(--good)' : '#38bdf8' })}<span>${Math.floor(st.work)}/${sys.work} work</span></div>
        ${st.parts ? (done ? '' : '<span class="subtext">Parts aboard.</span>') : `<button type="button" class="btn-small" data-action="derelict-parts" data-arg="${k}" ${blocker || s.isOver ? 'disabled' : ''}>Buy parts (${money(price)})</button>${blocker ? ` <span class="subtext">${esc(blocker)}</span>` : ''}`}
      </div>`;
    }).join('');

    const party = d.crew.map((c, i) => `<li><span>${esc(c.name)} <small class="subtext">ENG ${Math.round(c.effectiveSkill('engineering'))} · ${money(c.wage)}/day${c.shipWage ? ` · aboard ${money(c.shipWage)}/day` : ''}</small></span>
      <span>${this.crewRenameForm(s, c, 'derelict', i)}<button type="button" class="chip-btn" data-action="derelict-bring" data-arg="${i}" ${Derelict.bringBlocker(s, c) || s.isOver ? 'disabled' : ''}>Bring aboard</button>
      <button type="button" class="chip-btn" data-action="derelict-release" data-arg="${i}" ${c.isPartner ? 'hidden disabled' : !atSite || s.isOver ? 'disabled' : ''}>Let go (${money(c.wage * 2)})</button></span></li>`).join('');
    const skiffCrew = s.company.crew.map((c, i) => (c.isFounder || c === s.ship.captain ? '' : `<button type="button" class="chip-btn" data-action="derelict-send" data-arg="${i}" ${Derelict.sendBlocker(s, c) || s.isOver ? 'disabled' : ''}>Send ${esc(c.name.split(' ')[0])}</button>`)).join('');
    const estimates = s.company.availableCrew.map(c => atSite ? Derelict.partyEstimate(s, c) : null);
    const recruits = atSite ? s.company.availableCrew.map((c, i) => `<li><span>${esc(c.name)} <small class="subtext">ENG ${c.attributes.engineering} · ${money(Math.max(55, Math.round(c.wage * DERELICT_RULES.partyWageShare)))}/day · aboard ${money(c.wage)}/day</small>
      ${estimates[i] ? `<small class="subtext">Hire now · finish about day ${s.day + estimates[i].days} · ${money(estimates[i].cash)} after parts, signing and wages</small>` : ''}</span>
      <button type="button" class="chip-btn" data-action="derelict-hire" data-arg="${i}" ${Derelict.partyBlocker(s) || c.characterId || c.rescueMemory || s.isOver ? 'disabled' : ''} ${c.characterId ? 'title="Wants to fly with you, not sit on a wreck"' : ''}>Hire for the party</button></li>`).join('') : '';

    const salvage = Object.entries(DERELICT_SALVAGE).map(([k, item]) => {
      const blocker = Derelict.sellBlocker(s, k);
      return `<div class="derelict-salvage"><strong>${esc(item.name)}</strong> <span class="subtext">worth ${money(item.value)}</span>
        <p class="subtext">${esc(item.keep)}</p>
        ${cash !== null && !blocker ? `<p>Sell this alone · ${money(cash + item.value)} after required repairs, before new hires.</p>` : ''}
        ${d.salvage[k] === 'sold' ? '<span class="tag">Sold</span>' : `<button type="button" class="btn-small btn-secondary" data-action="derelict-sell" data-arg="${k}" ${blocker || s.isOver ? 'disabled' : ''}>Sell (${money(item.value)})</button>${blocker ? ` <span class="subtext">${esc(blocker)}</span>` : ''}`}</div>`;
    }).join('');

    const rescueBlocker = Derelict.rescueBlocker(s);
    const crewNow = Derelict.totalCrew(s);
    const checklist = [
      ...SYSTEM_ORDER.filter((k) => DERELICT_SYSTEMS[k].required).map((k) => [Derelict.systemDone(s, k), DERELICT_SYSTEMS[k].name]),
      [crewNow >= DERELICT_RULES.crewToFly, `${DERELICT_RULES.crewToFly} people to fly her (${crewNow} now)`],
      [atSite, `Docked at ${systemById[DERELICT_RULES.station].short}`]
    ].map(([ok, label]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(label)}</li>`).join('');

    el.innerHTML = `
      <div class="panel derelict-head">
        <div class="drift310" role="img" aria-label="Our skiff searches an unmarked cruiser above Tessel"></div>
        <div class="panel-head"><h2>The derelict</h2><span class="subtext">In orbit round ${esc(L.moon)}, a moon of ${esc(L.gasGiant)}, near ${esc(systemById[DERELICT_RULES.station].name)} · nameplate removed · registry erased</span></div>
        <div class="derelict-timer ${left <= 10 ? 'derelict-timer--bad' : left <= 20 ? 'derelict-timer--warn' : ''}"><strong>${left}</strong> day${left === 1 ? '' : 's'} until her orbit decays (day ${d.deorbitDay})${d.boosted ? ' · orbit raised once' : ''}
          ${bar(left, { max: total, color: left <= 10 ? 'var(--bad)' : left <= 20 ? 'var(--warn)' : 'var(--good)' })}</div>
        <p class="subtext">Work: ${wf} points a day${atSite ? ' (your crew is helping while you\'re docked here)' : ''}. ${workLeft ? `About ${workLeft} points of work left on what she needs${wf ? `: roughly ${days} days at this rate, once the parts are aboard` : ''}.` : 'Nothing left to repair that she needs.'}${!job && workLeft && d.crew.length ? ' <strong>Buy required parts to resume work.</strong>' : ''}</p>
        ${rescueBoard(s)}
        ${lore}
        ${manifestPanel(s)}
      </div>
      <div class="watch-plan">
        <div><small>PARTS STILL NEEDED</small><strong>${money(Derelict.recoveryForecast(s).parts)}</strong></div>
        <div><small>REPAIR TARGET</small><strong>${days === null ? 'Paused' : 'Day ' + (s.day + days)}</strong></div>
        <div><small>AFTER REPAIRS</small><strong>${cash === null ? 'Away' : money(cash)}</strong></div>
        <div><small>LAUNCH CREW</small><strong>${missing ? missing + ' short' : 'Ready'}</strong></div>
      </div>
      <p class="subtext">${atSite ? 'Your two founders can work without hires. Hiring sooner speeds repairs but adds daily wages. ' : ''}Launch requires a full minimum crew. The derelict has its own ${DERELICT_RULES.recoveryFuel} fuel. Skiff fuel stays with the skiff.</p>
          <div class="panel"><h2>Equipment aboard</h2><p class="subtext">Sell it to pay for parts, or keep it for when she flies. Buyers come out from ${esc(systemById[DERELICT_RULES.station].short)}.</p>${salvage}</div>
      <div class="derelict-grid">
        <div class="panel"><h2>Systems</h2><p class="subtext">Parts sell at ${esc(systemById[DERELICT_RULES.station].short)} and, ${Math.round((1 - DERELICT_RULES.yardPartsDiscount) * 100)}% cheaper, at any shipyard. The party works the systems in this order.</p>${systemsHtml}</div>
        <div>
          <div class="panel"><h2>Fly her home</h2>
            ${cash === null ? '' : `<p>Estimated cash after repairs <strong class="${cash < 0 ? 'bad' : 'good'}">${money(cash)}</strong></p>
            <p class="subtext">Assumes required parts bought here and ${days} days at current docked costs. Additional hires cost extra.</p>`}
            <p>Shipboard pay · ${money(wages)}/day ${missing ? `before ${missing} more hire${missing === 1 ? '' : 's'}` : ''}</p>
            <ul class="derelict-check">${checklist}</ul>
            ${rescueBlocker?'':'<label>First registration <input id="first-registry" type="text" maxlength="24" placeholder="Name your ship or leave blank"></label>'}
            <button type="button" class="btn-primary" data-action="derelict-rescue" ${rescueBlocker || s.isOver ? 'disabled' : ''}>Take her out of orbit</button>${rescueBlocker ? `<p class="subtext">${esc(rescueBlocker)}</p>` : ''}
            <p class="subtext">Or give up on her: strip what's worth taking and sell it now for ${money(Derelict.scrapValue(s, 'strip'))}. If her orbit decays first, the party gets off with ${money(Derelict.scrapValue(s, 'deorbit'))} in scrap.</p>
            <p>Cash after scrapping now <strong>${money(s.company.cash + Derelict.scrapValue(s) - evacuation.severance)}</strong>. You keep the skiff and give up the Petrel.${evacuation.returning.length ? ' Returning aboard · ' + esc(evacuation.returning.map((c) => c.name).join(', ')) + '.' : ''}${evacuation.released.length ? ' Staying at the Drift · ' + esc(evacuation.released.map((c) => c.name).join(', ')) + ' (' + money(evacuation.severance) + ' severance).' : ''}</p>
            <button type="button" class="btn-ghost btn-ghost--danger btn-small" data-action="derelict-strip" ${Derelict.stripBlocker(s) || s.isOver ? 'disabled' : ''}>Strip her for scrap</button></div>
          <div class="panel"><h2>Work party <span class="tag">${d.crew.length}/${DERELICT_RULES.partyMax}</span></h2>
            <p class="subtext">They live aboard her and work every day, whether you're here or not. Drift labourers sign on for about ${Math.round(DERELICT_RULES.partyWageShare * 100)}% of ship's pay. Full pay starts when they come aboard.</p>
            ${party ? `<ul class="derelict-list">${party}</ul>` : '<p class="subtext">Nobody aboard her yet.</p>'}
            ${atSite ? `${skiffCrew ? `<p class="subtext">Send one of your own crew across:</p><div class="chips">${skiffCrew}</div>` : ''}
              <h3>Hire at ${esc(systemById[DERELICT_RULES.station].short)}</h3>${recruits ? `<ul class="derelict-list">${recruits}</ul>` : '<p class="subtext">No one looking for work today.</p>'}` : `<p class="subtext">Dock at ${esc(systemById[DERELICT_RULES.station].short)} to hire hands, send crew across or bring them back.</p>`}
          </div>

        </div>
      </div>
      ${logHtml}`;
  }

  // ---------------------------------------------------------- contracts

  territoryPanel(s) {
    const { active: view, candidates } = s.getTerritoryView();
    const needs = (site) => site.needs.map((good) => GOODS[good].short.toLowerCase()).join(', ');
    const reports = candidates.length ? `<details class="chart-stations"><summary>Future base shortlist</summary><ul class="fleet-reports">${candidates.map((site) => `<li>
      <button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(site.id)}">${esc(site.name)}</button> · ${esc(site.region)}
      <p class="subtext">${esc(site.water)} · ${esc(site.material)} · ${esc(site.approach)}</p>
      <p>Likely imports · ${esc(needs(site))}</p>
      <p class="subtext">Surveyed day ${site.survey.day}${site.survey.observer ? ' by ' + esc(site.survey.observer) : ''}</p></li>`).join('')}</ul></details>` : '';
    if (!view) return reports ? `<section class="panel" aria-label="Uncharted expeditions">${reports}</section>` : '';
    const blocked = Boolean(s.guard());
    const order = (id, text, issue = false) => `<button type="button" class="btn-secondary" data-action="territory-expedition" data-arg="${id}" ${blocked || issue || view.tow ? 'disabled' : ''}>${esc(text)}</button>`;
    const staging = systemById[view.staging].short;
    const fuelMargin = view.home ? s.ship.fuel + view.reserve - view.home.fuel : null;
    const returnTight = view.away && fuelMargin !== null && fuelMargin < s.getDailyFuelBurn() * 2;
    const wreckPort = systemById[view.wreckPort].short;
    const wreck = view.wreck === 'rival' ? `${view.rival ?? 'A recovery crew'} stripped ${wreckPort}.`
      : view.wreck === 'raiders' ? `Raiders stripped ${wreckPort}.`
      : view.wreck === 'player' ? `Your crew recovered the cargo from ${wreckPort}.`
      : view.rivalDue ? `${view.rival} is expected at ${wreckPort} on day ${view.rivalDue}.` : '';
    return `<section class="panel contact-dispatch" aria-label="${esc(view.name)} expedition">
      <h2>${esc(view.name)} expedition</h2>
      <p>${view.stores.food} food · ${view.stores.water} water · ${view.stores.parts} parts · ${view.stores.medicine} medicine · ${view.reserve} sealed fuel</p>
      <p class="subtext">Stores cover ${view.daysOfStores} days at this crew size.${view.home ? ` Return to ${esc(staging)} takes about ${view.home.days} days and ${view.home.fuel} fuel${view.atHome ? ' from the entry beacon' : ''}.` : ''} Bring return fuel and field repair supplies.</p>
      ${returnTight ? `<p class="warning">${fuelMargin < 0 ? `Estimated fuel shortfall for the return · ${-fuelMargin} units.` : `Fuel margin for the return · ${fuelMargin} units before delays.`}</p>` : ''}
      ${wreck ? `<p>${esc(wreck)}</p>` : ''}${reports}
      ${view.atHome ? `<div class="controls">${order('pack', 'Pack expedition stores · ' + money(view.pack.fee), view.pack.blocker)}
        ${order('reserve', 'Seal auxiliary fuel · ' + money(view.fuelOrder.fee), view.fuelOrder.blocker)}
        ${view.chart ? `<button type="button" class="btn-primary" data-action="travel" data-arg="${esc(view.entry)}" ${blocked || view.jumpBlocker ? 'disabled' : ''}>Jump to ${esc(view.name)} · ${view.days} days</button>` : ''}</div>
        ${view.pack.blocker ? `<p class="subtext">${esc(view.pack.blocker)}</p>` : ''}
        ${view.fuelOrder.blocker ? `<p class="subtext">${esc(view.fuelOrder.blocker)}</p>` : ''}
        ${!view.chart ? `<p>File ${esc(view.bearing.name)} under Survey leads to get a jump vector.</p>` : view.jumpBlocker ? `<p class="warning">${esc(view.jumpBlocker)}</p>` : ''}` : ''}
      ${view.orbit ? `<div class="controls">
        ${view.reserve > 0 ? order('transfer', 'Transfer auxiliary fuel', s.ship.fuel >= s.getFuelCapacity()) : ''}
        ${view.cache ? order('cache', 'Drain the fuel cache') : ''}
        ${order('patch', 'Patch hull with two parts', !view.patch)}
        ${view.treat ? order('treat', 'Treat injured crew') : ''}
        ${view.salvage ? order('salvage', `Recover ${wreckPort} cargo · ${view.salvageUnits} spaces`) : ''}
      </div>
      ${view.study ? `<p><strong>${esc(view.study.name)}</strong></p>
        ${view.surveyed[view.port] ? `<p>${esc(view.study.report)}</p><p class="subtext">${esc(view.study.water)} · ${esc(view.study.material)} · ${esc(view.study.approach)}. Likely imports include ${esc(needs(view.study))}.</p>${order('mark', view.base === view.port ? 'Marked for a future base' : 'Mark as a future base site', view.base === view.port)}`
          : `${order('survey', 'Survey site · 2 fuel and 1 part', view.study.blocker)}
            ${view.study.blocker ? `<p class="subtext">${esc(view.study.blocker)}</p>` : ''}`}` : ''}
      ${view.tow ? `<p>Recovery tender due day ${view.tow}.</p>`
        : `<details><summary>Emergency recovery</summary><p>Return to ${esc(staging)} in three days. The tender can make the hull safe for the tow.</p>${order('tow', 'Call recovery tender · ' + money(view.towFee), view.towBlocker)}</details>`}` : ''}
    </section>`;
  }

  frontierOutpostPanel(s) {
    const { sites, active, owned, filing } = s.getOutpostView();
    if (!sites.length) return '';
    const guard = Boolean(s.guard());
    const control = (action, label, reason = null) => `<button type="button" class="btn-secondary btn-small" data-action="frontier-outpost"
      data-arg="${esc(action)}" ${guard || reason ? 'disabled' : ''} ${reason ? `title="${esc(reason)}"` : ''}>${esc(label)}</button>`;
    const goodName = (good) => good === 'fuel' ? 'Fuel drums' : GOODS[good].short;
    const claimRows = sites.map((site) => {
      const race = site.race;
      const held = owned.some(({ port }) => port === site.port);
      const sponsor = territoryAt(s, site.port);
      const town = sponsor?.c;
      const owner = held ? 'Your company holds this site.' : race?.claimed ? `${race.rival} registered the claim.${town?' '+(sponsor.player?'Your HQ':FACTIONS[sponsor.id].label)+' · '+(town.people?town.people+' settlers · '+town.staff+' workers · health '+town.health+'%':'building settlement'):' No active settlement.'}`
        : race ? `${race.rival} can file on day ${race.due}.` : 'No rival filing reported.';
      return `<li><button type="button" class="link-btn" data-action="plot-supply-port" data-arg="${esc(site.port)}">${esc(site.name)}</button> · ${esc(site.region)}
        <p>${esc(owner)} ${site.survey ? `Surveyed day ${site.survey.day}.` : 'Survey from orbit to assess the site.'}</p>
        ${town?.missing?.length ? `<p class="bad">Last shortage · ${esc(town.missing.join(', '))}. Check Factions for local orders.</p>` : ''}
        ${site.survey ? `<p class="subtext">${site.build.metals} metals for construction · ${site.waterPerDay ? `${site.waterPerDay} water produced per working day` : 'water imported'} · ${site.drinking} water used per day</p>
          ${!held && !race?.claimed ? control('file|' + site.port, `File claim at ${site.name} · ${money(filing)}`, site.blocker) : ''}
          ${!held && !race?.claimed && site.blocker ? `<p class="subtext">${esc(site.blocker)}</p>` : ''}` : ''}</li>`;
    }).join('');
    const project = active ? `<h3>${esc(active.name)} · ${active.opened ? active.online ? 'Operating' : 'On standby' : active.started ? `Assembly through day ${active.started + active.buildDays}` : 'Materials needed'}</h3>
      <p>Staging at ${esc(systemById[active.path[0]].short)} · ${active.deliveries} deliveries · ${money(active.spending)} spent${active.opened ? ` · ${active.workDays} operating days` : ''}</p>
      ${active.opened ? `<p class="subtext">Maintenance ${money(active.upkeep)} every ${active.cycle} days${active.arrears ? ' · ' + money(active.arrears) + ' overdue' : ''}. The crew uses ${active.station?.opened ? 2 : 1} food and ${active.model.drinking + (active.station?.opened ? 1 : 0)} water daily plus parts and medicine every ${active.cycle} working days.${active.model.waterPerDay ? ` The site processes ${active.model.waterPerDay} water daily while running.` : ''}</p>` : ''}
      <div class="contract-reqs" aria-label="Outpost inventory">${Object.entries(active.target).filter(([, target]) => target).map(([good, target]) =>
        `<span class="tag">${esc(goodName(good))} ${active.stores[good]}/${target}${active.inbound[good] ? ` · ${active.inbound[good]} inbound` : ''}</span>`).join('')}</div>
      ${active.started ? '' : `<div class="controls">${control('start', `Authorize assembly · ${money(active.assembly)} · ${active.buildDays} days`, active.buildBlocker)}</div>
        <p class="subtext">${esc(active.buildBlocker ?? 'The construction manifest is ready.')}</p>`}
      ${!active.transferBlocker ? `<div class="controls">${active.canDeliver.map((good) => control('deliver|' + good, 'Unload ' + (good === 'fuel' ? 'sealed fuel as drums' : goodName(good).toLowerCase()))).join('')}
        ${active.online ? ['food', 'water', 'fuel'].map((good) => control('draw|' + good, good === 'fuel' ? 'Draw one fuel drum' : 'Draw ' + good)).join('') : ''}</div>` : ''}
      ${this.blockadePanel(active, control)}
      ${this.frontierStationPanel(active, control, s)}
      ${this.frontierColonyPanel(active, control, s)}
      ${this.frontierReliefPanel(active, control)}
      ${this.frontierCommercePanel(active, control)}
      ${this.frontierTenderPanel(active, control)}
      <details class="chart-stations" ${active.supplierCount ? 'open' : ''}><summary>Fleet suppliers · ${active.supplierCount}</summary>
        <p class="subtext">Ships buy approved cargo at the staging port and carry provisions and return fuel. Captain spending limits and the company reserve apply.</p>
        ${active.ships.length ? `<ul class="fleet-reports">${active.ships.filter(({ order }) => order?.duty !== 'guard').map(({ name, id, order, status, blocker, booked }) => `<li><strong>${esc(name)}</strong>
          ${order ? `<p>${esc(status)}</p>${booked ? `<p class="subtext">${order.phase === 'return' ? 'Aboard' : 'Reserved for pickup'} · ${esc(booked.cargo)} · ${money(booked.value)} on delivery</p>` : ''}
            ${order.sale ? `<p class="subtext">Booked delivery · ${order.sale.units} ${esc(order.sale.good ?? 'parts')} · ${money(order.sale.value)} on arrival</p>` : ''}${control('recall|' + id, order.stop ? 'Returning before release' : 'Recall supplier', order.stop)}`
            : `<p class="subtext">${esc(blocker ?? 'Available for fleet supply.')}</p>${control('assign|' + id, 'Assign ' + name, blocker)}`}</li>`).join('')}</ul>` : '<p>Acquire and staff an auxiliary ship to automate deliveries.</p>'}</details>
      ${s.comms.enabled&&(s.ship.travelPlan||s.ship.location!==active.port)?`<button type="button" data-action="room-switch" data-arg="quarters">Received station reports ↗</button>`:active.receipts.length ? `<details class="chart-stations"><summary>Outpost log</summary><ul class="fleet-reports">${active.receipts.map((line) => `<li>${esc(line)}</li>`).join('')}</ul></details>` : ''}
      <details class="chart-stations"><summary>Relinquish claim</summary><p>Release all assigned ships first. The company gives up the site${active.colony ? ', the surface colony,' : ''} and anything left there.</p>
        ${control('relinquish', `Confirm relinquishing ${active.name}`, Object.keys(active.orders).length || active.tenders?.active.length || s.hasFrontierFreight(active.port) ? 'Release ships and close active freight orders first.' : null)}</details>` : '';
    const roster = owned.length > 1 ? `<ul class="fleet-reports" aria-label="Company frontier sites">${owned.map((site) =>
      `<li><strong>${esc(site.name)}</strong> · ${site.colony ? `Colony · ${site.population} residents · ${site.health}% health` : site.station ? 'Orbital station' : site.opened ? 'Depot' : 'Claim'}
        ${site.opened && !site.online ? '<span class="warning"> · Depot on standby</span>' : ''}
        ${site.port === active.port ? '<span class="subtext"> · Managing</span>' : control('select|' + site.port, 'Manage ' + site.name)}</li>`).join('')}</ul>` : '';
    return `<section class="panel contact-dispatch" aria-label="Frontier outposts"><h2>Frontier outposts</h2>
      ${owned.map(({port,name}) => {
        const p = s.outposts.projects[port];
        return this.assetButton((p.station ? 'Station/' : 'Outpost/') + port, name + ' profile') +
          (p.colony ? this.assetButton('Colony/' + port, name + ' colony') : '');
      }).join(' ')}${roster}${project}
      ${owned.length ? this.frontierFreightPanel(s, guard) : ''}
      <details class="chart-stations" ${!active && sites.some((site) => site.survey) ? 'open' : ''}><summary>Surveyed sites and rival claims</summary>
        <ul class="fleet-reports">${claimRows}</ul></details></section>`;
  }

  freightCashSummary(report) {
    if (!report) return '';
    const gap = report.unclassifiedFree || report.unclassifiedHeld;
    return `<details><summary>Freight cash reconciliation · days ${report.from}–${report.through}</summary>
      <p>Opening ${money(report.openingFree)} available · ${money(report.openingHeld)} held</p>
      <p>Company transfers in ${money(report.funded)} · withdrawals ${money(report.withdrawn)}</p>
      <p>Escrow reserved ${money(report.reserved)} · released ${money(report.released)}</p>
      <p>Cargo paid ${money(report.cargo)} · carrier freight paid ${money(report.carrier)} · lease ${money(report.lease)}</p>
      <p>Closing ${money(report.closingFree)} available · ${money(report.closingHeld)} held</p>
      ${gap ? `<p class="warning">Unclassified movement · ${signed(report.unclassifiedFree)} available · ${signed(report.unclassifiedHeld)} held</p>` : ''}
      <p class="subtext">Return sales, return commissions, and company ship costs settle directly in company cash. This account tracks the restricted freight funds.</p></details>`;
  }

  freightArrival(row) {
    if (row.blocker || !row.etaDay) return '';
    return `<p class="subtext">Estimated landing · day ${row.etaDay}${row.foodDays == null ? '' :
      ' · orbital food covers '+row.foodDays+' days at full operation.'}
      ${row.foodGap ? '<strong class="warning"> Risk of '+row.foodGap+' days without food before landing. Check other arrivals and local production.</strong>' : ''}</p>`;
  }

  freightQuote(quote, booked = false, actual = null) {
    if (!quote) return '';
    const empty = quote.delivery - quote.cost;
    const estimate = empty + quote.sale - quote.commission;
    return `<p class="subtext">${booked ? 'At booking' : 'At today’s prices'} · ${money(quote.cost)} trip cost · ${signed(empty)} with no return sale
      ${quote.sale ? ` · up to ${money(quote.sale)} for ${esc(quote.cargo)} · ${money(quote.commission)} commission · ${signed(estimate)} with sale` : ''}
      ${quote.blocker ? ` · ${esc(quote.blocker)}` : ''}${quote.returnDays ? ` · ${quote.returnDays} days on return leg` : ''}
      ${quote.returnDue ? ` · estimated buyer deadline day ${quote.returnDue}` : ''}
      ${actual !== null ? ` · ${signed(actual - estimate)} actual vs estimate` : ''}</p>`;
  }

  freightBuyer(buyer) {
    if (!buyer?.opened) return '';
    return `<details><summary>${esc(buyer.buyer)} · ${money(buyer.availableCash)} free${buyer.enabled ? '' : ' · bookings paused'}</summary>
      <p>${money(buyer.cash)} remaining buyer cash · ${money(buyer.locked)} committed to booked cargo</p>
      <p class="subtext">Estimates use current stock and demand. The buyer reserves cash when the return cargo loads. A missed deadline releases its booking.</p>
      <ul>${buyer.lines.map((line) => `<li>${esc(GOODS[line.good].short)} · ${line.available} units of unbooked demand at ${money(line.price)}
        · ${line.booked} already booked · ${line.packed} available to export · ${line.protected} held for the colony</li>`).join('')}</ul></details>`;
  }

  frontierFreightPanel(s, guard) {
    const book = s.getFrontierFreightView();
    const origin = book.owned.find(({ id }) => id === s.outposts.selected)?.id ?? book.owned[0].id;
    const destination = [...book.owned, ...book.stations].find(({ id }) => id !== origin)?.id;
    const options = (selected) => [
      ['Your frontier sites', book.owned], ['Other charted stations', book.stations]
    ].map(([group, list]) => `<optgroup label="${esc(group)}">${list.map(({ id, name }) =>
      `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(name)}</option>`).join('')}</optgroup>`).join('');
    const control = (arg, label, blocker = null) => `<button type="button" class="btn-secondary btn-small" data-action="frontier-freight"
      data-arg="${esc(arg)}" ${guard || blocker ? 'disabled' : ''} ${blocker ? `title="${esc(blocker)}"` : ''}>${esc(label)}</button>`;
    const goodsLabel = (good) => good === 'fuel' ? 'Fuel drums' : GOODS[good].short;
    const line = (t) => `<strong>${esc(t.fromName)} → ${esc(t.toName)}</strong> · ${t.units} ${esc(goodsLabel(t.good).toLowerCase())}`;
    const canCancel = (t) => {
      const carrier = s.getFleetShip(t.ship);
      return t.phase === 'open' || t.phase === 'pickup' && (!t.ship ||
        (carrier && !carrier.ship.travelPlan && !systemById[carrier.ship.location].wild));
    };
    return `<details class="chart-stations" ${book.active.length || book.history.length ? 'open' : ''}><summary>Freight network</summary>
      <section class="contact-dispatch" aria-label="Frontier freight network">
        <p class="subtext">Ship surplus between your sites, buy from a public station, or sell to a station with funded demand. At least one end of the route must be yours.</p>
        <p>${money(book.cash)} available · ${money(book.held)} in escrow</p>
        ${this.freightCashSummary(book.cashReport)}
        ${charterPanel(s,book,esc)}
        <div class="controls">${book.funds.map((cash) => control('fund|' + cash, 'Transfer ' + money(cash))).join('')}
          ${control('withdraw', 'Withdraw uncommitted freight funds', book.cash ? null : 'No available funds.')}</div>
        <form data-frontier-freight class="controls" aria-label="Post a network freight contract">
          <label>Pickup <select name="from" required>${options(origin)}</select></label>
          <label>Delivery <select name="to" required>${options(destination)}</select></label>
          <label>Cargo <select name="good" required>${book.goods.map((id) => `<option value="${esc(id)}">${esc(goodsLabel(id))}</option>`).join('')}</select></label>
          <label>Units <input type="number" name="units" value="6" min="1" max="${book.limit}" required></label>
          <label><span><input type="checkbox" name="returnEnabled"> Sell available surplus on the return leg</span></label>
          <button class="btn-secondary btn-small" type="submit" ${guard ? 'disabled' : ''}>Post freight contract</button>
        </form>
        ${book.active.length ? `<ul class="fleet-reports">${book.active.map((t) => `<li>
          <p>${line(t)}${t.mill?' · company metals from '+esc(ORE_FIELDS[t.mill].name):''} · order ${t.id} · due day ${t.due}</p>
          ${t.phase === 'open' ? `<p class="subtext">${esc(t.blocker ?? (t.sale ? 'Current buyer estimate ' + money(t.sale) : 'Waiting for award. Companies can bid the day after posting.'))}</p>
            ${this.freightBuyer(t.buyer)}
            ${t.bids.length ? `<ul>${t.bids.map((bid) => `<li>${esc(bid.carrier)}${bid.leased?` · charter saves ${money(bid.saving)}`:""} · ${bid.days} flight days · about ${money(bid.quote)}
              ${control('award|' + t.id + '|' + bid.id, 'Award to ' + bid.carrier + ' · ' + money(bid.escrow) + ' escrow',
                t.standing ? 'The logistics desk awards standing routes.' : bid.escrow > book.cash ? 'Fund the freight account.' : null)}
              ${this.freightArrival(bid)}${this.freightQuote(bid.trip)}</li>`).join('')}</ul>` : ''}
            ${t.own.length ? `<details><summary>Company ships</summary><ul>${t.own.map((ship) =>
              `<li>${esc(ship.name)} · ${esc(ship.blocker ?? (ship.days + ' days including repositioning and safe harbor · about ' + money(ship.estimate)))}
                ${control('own|' + t.id + '|' + ship.id, 'Send ' + ship.name, ship.blocker ?? (t.standing ? 'The logistics desk awards standing routes.' : null))}
                ${this.freightArrival(ship)}
                ${ship.blocker ? '' : '<p class="subtext">Payroll '+money(ship.payroll)+' · fuel '+money(ship.fuel)+' · tolls '+money(ship.tolls)+' · cargo '+money(ship.material)+' · provisions '+money(ship.rations)+'. Cost excluding existing payroll '+money(ship.estimate-ship.payroll)+'.</p>'}
                ${this.freightQuote(ship.trip)}</li>`).join('')}</ul></details>` : ''}`
            : `<p>${esc(t.carrier)} · ${t.phase === 'return' ? `${t.delivered} delivered, carrier returning to harbor` :
              t.phase === 'pickup' ? (t.staged ? `${t.staged} set aside at pickup` : 'Preparing pickup') : `${t.cargo} aboard`}
              ${t.location ? ' · ' + esc(t.location) : ''}${t.eta > s.day && t.firm ? ' · next leg day ' + t.eta : ''}</p>
              <p class="subtext">${money(t.spent)} spent${t.escrow ? ' · ' + money(t.escrow) + ' held' : ''}${t.note ? ' · ' + esc(t.note) : ''}</p>
              ${this.freightQuote(t.quote, true)}
              ${t.returnLoad ? `<p>Return cargo ${esc(t.returnText)} · due day ${t.returnLoad.due} · ${esc(t.returnLoad.result)}</p>` : ''}`}
          ${canCancel(t) ? control('cancel|' + t.id, 'Cancel before pickup') : ''}</li>`).join('')}</ul>` : ''}
        ${book.history.length ? `<details open><summary>Network freight receipts</summary><ul class="fleet-reports">${book.history.map((t) => `<li>
          <p>${line(t)} · ${esc(t.carrier ?? 'Unassigned')} · ${esc(t.result)}</p>
          <p>${t.delivered}/${t.units} delivered${t.landed ? ' day ' + t.landed : ''}${t.refused ? ' · ' + t.refused + ' refused by the destination' : ''}
            · ${money(t.spent)} spent · ${money(t.earned)} sales · ${money(t.earned - t.spent)} net</p>
          ${t.spentAtLanding !== null ? `<p class="subtext">${money(t.spentAtLanding)} through delivery · ${money(t.spent - t.spentAtLanding)} on return</p>` : ''}
          ${this.freightQuote(t.quote, true, t.earned - t.spent)}
          ${t.returnLoad ? `<p>Return · ${esc(t.returnLoad.result)} · ${esc(t.returnText)} loaded · ${money(t.returnLoad.sale)} paid${t.returnLoad.fee ? ' · ' + money(t.returnLoad.fee) + ' commission' : ''}</p>`
            : t.returnEnabled && t.delivered ? `<p>No return cargo loaded. ${esc(t.returnNote ?? '')}</p>` : ''}</li>`).join('')}</ul></details>` : ''}
      </section></details>`;
  }

  frontierReliefPanel(active, control) {
    const board = active.incidents;
    if (!board) return '';
    const list = (items) => Object.entries(items).map(([good, qty]) => `${qty} ${GOODS[good].short.toLowerCase()}`).join(', ');
    const rations = Math.max(1, active.colony.daily);
    return `<section class="contact-dispatch" aria-label="Colony operations">
      <h3>Colony operations</h3>
      <p class="subtext">Surface runway before new production or imports · food ${Math.floor(active.colony.stock.food / rations)} days · water ${Math.floor(active.colony.stock.water / rations)} days.</p>
      ${board.active.map((request) => `<div class="card"><strong>${esc(request.label)}</strong>
        <p class="${request.overdue ? 'warning' : 'subtext'}">${request.overdue ? 'Overdue' : 'Response due day ' + request.due}
          · Surface supplies · ${esc(list(request.supplies))}</p>
        ${request.reason ? `<p class="subtext">${esc(request.reason)}${request.resumeImports ? ' Surface imports are paused.' : ''}</p>` : ''}
        <div class="controls">
          ${control('resolve-incident|' + request.slot, request.slot === 'aid' ? 'Release relief supplies' : 'Authorize repairs', request.reason)}
          ${control('tender-post|' + request.tender + ':6', 'Post emergency freight',
            active.tenders?.active.some(({ good }) => good === request.tender) ? 'A matching tender is active.' :
              active.tenders?.posting.find(({ good }) => good === request.tender)?.lots.includes(6) ? null : 'The orbital warehouse is full for this good.')}
        </div></div>`).join('')}
      ${board.history.length ? `<details class="chart-stations"><summary>Relief and maintenance log · ${board.supported} calls answered · ${board.missed} missed</summary>
        <ul class="fleet-reports">${board.history.map((line) => `<li>${esc(line)}</li>`).join('')}</ul></details>` : ''}
      <details class="chart-stations"><summary>Orbital industries</summary>
        <ul class="fleet-reports">${active.industry.filter(item => item.id !== 'fuelPlant').map((item) => `<li><strong>${esc(item.label)}</strong>
          <p class="subtext">Uses ${esc(list(item.inputs))} to make ${item.units} ${esc(GOODS[item.good].short.toLowerCase())} every ${item.cycle} days.</p>
          ${item.machine ? `<p>${item.machine.made} made${item.blocker ? ' · Ready day ' + item.ready : ''}
            ${item.production ? ' · ' + esc(item.production) : ''}</p>` : `<p>${esc(list(item.build))} · ${money(item.cost)} · ${item.days} days</p>`}
          ${this.industryRequest(item,active,control)}
          ${control('industry|' + item.id, item.machine ? item.machine.running ? 'Pause ' + item.label : 'Resume ' + item.label : 'Build ' + item.label, item.blocker)}
          ${item.blocker && !item.machine ? `<p class="subtext">${esc(item.blocker)}</p>` : ''}</li>`).join('')}</ul></details>
    </section>`;
  }

  industryRequest(item,active,control) {
    if(item.machine)return '';
    const missing=item.remaining.metals+item.remaining.parts;
    if(!missing&&!item.requested)return '';
    return `<p class="subtext">${missing?'Still needed above reserves · '+item.remaining.metals+' metals and '+item.remaining.parts+' parts':'Materials ready. Authorize construction separately.'}</p>
      ${control('industry-request|'+(item.requested?'cancel':item.id),item.requested?'Cancel materials request':active.industryRequest?'Replace orbital request':'Request orbital materials')}`;
  }

  colonyCosts({trend,commerce,blockade,accounts,station,colony},control){
    if(!trend?.current)return '';
    const {current:a,previous,change}=trend;
    const entries=[['Station',a.station],['Colony',a.colony],['Repairs',a.repairs],['Stores',a.supplies],['Freight',a.freight],['Guard',a.watch]];
    const bar=entries.map(([,amount],i)=>'<i class="cost-'+i+'" style="flex:'+amount+'"></i>').join('');
    const options=breakEven(a,commerce);
    const year=accounts?.annual, cans=station?.canning, pumps=station?.machining;
    const dry=colony?.profile?.melt===0;
    return `<section class="cost-window">
      ${year?`<b>${year.days===365?'Rolling year':year.days+' days recorded'} · ${signed(year.net)}</b>
        <small>${money(year.sales)} sales · ${money(year.freight)} freight · ${money(year.watch)} guard. ${year.net<0?money(-year.net)+' company subsidy needed.':'Operating costs covered.'} Excludes construction.</small>`:''}
      ${station?.opened&&colony?.opened?`<details><summary>Workshop · ${industrialLines[station.product]?.name??(dry?'Pumps':'Farm exports')}${station.pauseMachining?' · paused':''}</summary>
        <p>Each weekly order uses 1 finished factory part, 540 GT in wages and the listed orbital input per unit. Maximum 5 units. Buyers must have cash and a working fleet. Keep 24 staff, carrier services, factory, workshop and supply agreement active. Blockades and shortages stop orders.</p>
        ${Object.entries(industrialLines).map(([key,line])=>`<div><strong>${line.name}</strong> · 1 ${line.input} · ${line.base} GT base plus demand
          <small>Markets · ${line.buyers.map(id=>REGIONS[COMPANY_BY_ID[id].regions[0]].name).join(' · ')}</small>
          <div class="controls">${station.product===key?'Selected':control('station-product-'+key,'Make '+line.name.toLowerCase())}</div></div>`).join('')}
        <div class="controls">${station.product?control('station-product-default',dry?'Restore pumps':'Stop finishing'):''}
        ${dry||station.product?control('station-machining',station.pauseMachining?'Resume orders':'Pause orders'):''}</div>
        ${dry?'<small>Pumps use no additional orbital input.</small>':''}
        ${pumps?`<p>Day ${pumps.day} · ${pumps.last} sold ${esc(pumps.customer)}</p>
        <small>All lines · ${pumps.lots} sold · ${money(pumps.gross)} sales · ${money(pumps.wages)} wages · ${signed(pumps.gross-pumps.wages)} before production and freight.</small>`:''}
        <p>Set up regular HQ routes between colonies. Wet worlds set aside boxed food and water. Dry worlds set aside factory parts. Each shipment still needs a ship or an outside bid. Your own sites share stock and pay freight.</p>
      </details>`:''}
      ${station?.opened?`<details><summary>Flight ration workshop · ${station.pauseCanning?'paused':(cans?.lots??0)+' lots packed'}</summary>
        <p>Every 7 days, visiting firms bid for sealed rations. ${colony?.profile?.melt===0?'Dry packs use 3 surplus food and earn 77% of the wet price. Buyers supply water.':'Each lot uses 2 surplus food and 2 surplus water.'} Each costs 240 GT in local wages before tax. Up to 10 lots per week.</p>
        ${colony?.profile?.melt===0?'<small>Protect stores and prioritize local supply to hold five days of water for homes during nonessential shifts. Two staffed recyclers recover 90% of household use. Failed pumps stop recovery.</small>':''}
        <p>Guard repair workshop ${station.workshop?'on':'off'} · carrier services ${station.visitors?'open':'closed'} · supply agreement ${commerce?.enabled?'open':'closed'}. All three must be active. Keep 24 orbital staff, healthy residents and a clear approach.</p>
        <div class="controls">${control('station-rations',station.pauseCanning?'Resume weekly packing':'Pause weekly packing')}</div>
        ${cans?`<p>Last market day ${cans.day} · ${cans.last} sold${cans.customer?' · last buyer '+esc(cans.customer):''}</p>
          <small>Lifetime sales ${money(cans.gross)} · wages ${money(cans.wages)} · tax withheld ${money(cans.tax)} · ${signed(cans.gross-cans.wages+cans.tax)} before growing and transport costs.</small>`:''}
      </details>`:''}
      <b>Site operations · <span class="window-days">days ${a.day}–${a.end}</span></b>
      <strong class="${a.net<0?'urgent':''}">${a.net<0?'Loss':'Surplus'} · ${money(Math.abs(a.net))}</strong>
      <span>${money(a.sales)} sales · ${money(a.costs)} costs</span>
      ${a.costs?'<div class="cost-bar" aria-hidden="true">'+bar+'</div>':''}
      <div class="cost-list">${entries.map(([name,amount],i)=>'<div><i class="cost-'+i+'"></i>'+name+' <b>'+money(amount)+'</b></div>').join('')}</div>
      ${change!=null?'<small>'+money(Math.abs(change))+(change<0?' worse':change>0?' better':' change')+' than days '+previous.day+'–'+previous.end+'. Excludes construction.</small>':'<small>Excludes construction. Compare two full periods after 56 days.</small>'}
      ${commerce&&!commerce.enabled?`<small>${esc(commerce.buyer)} can buy surplus on return flights. Check the gap before assigning ships.</small>
        <div class="controls">${control('trade-agreement',commerce.opened?'Resume sales':'Open supply agreement',
          null)}</div>`:''}
      ${options.length?`<details><summary>What could close the gap?</summary>
        <p>${esc(commerce.buyer)} · ${money(commerce.availableCash)} uncommitted</p>
        ${blockade.closed?'<p class="urgent">Blockade in force. Check passage before exporting.</p>':''}
        ${options.map(o=>'<p><b>'+esc(GOODS[o.good].short)+'</b> · '+o.needed+' needed · buyer can take '+o.funded+' · '+o.ready+' ready to sell<br>'+ (o.short?money(o.short)+' still short':'Enough stock and demand')+'</p>').join('')}
        <small>Each row is a separate way to cover this loss at current prices, before the next trip’s costs. Protected and booked cargo are excluded.</small></details>`:''}
    </section>`;
  }

  colonyWatch(active,control) {
    const {accounts:a,station,colony:c,tenders,blockade,incidents}=active;
    if(!active.supplyWatch?.length)return '';
    const local=incidents?.active.find(item=>item.slot==='local');
    const rows=active.supplyWatch;
    const gap=rows.find(x=>x.units && !tenders.active.some(t=>t.good===x.good));
    const lots=gap && tenders.posting.find(t=>t.good===gap.good)?.lots;
    const qty=lots?.slice().sort((a,b)=>a-b).find(n=>n>=gap.units)??(lots?.length?Math.max(...lots):0);
    const top=rows.find(x=>x.shortage)??rows[0];
    const dock=station.integrity<55?'Dock unsafe':active.arrears?'Unpaid watch':!active.online?'Depot idle':
      active.stores.fuel<=3?'Shuttle grounded':top.shortage?'Shortage':top.rank===1?'Low stores':'Supply watch';
    const days=n=>n==null?'—':n+' d';
    const spend=a.freight+a.watch;
    const fuel=active.stores.fuel, reserve=landingRules.shuttle.fuelReserve;
    const danger=top.shortage||!active.online||active.arrears||station.integrity<55||fuel<=reserve;
    return `<details id="supply-watch" class="supply-watch" ${danger?'open':''}><summary>${dock} · ${c.population} residents · ${c.health}% health</summary>
      <p>${esc(c.transfers)} ${c.isolation?'Surface imports paused.':''}</p>
      ${active.supplyDays>6?`<p>Governor targets ${active.supplyDays} days of cover for the crossing and handling. Inbound cargo counts toward the target. Bids still need funding.</p>`:''}
      <div class="watch-grid"><b>Stores</b><b>Orbit</b><b>Land</b><b>On way</b>
      ${rows.map(r=>`<span class="${r.shortage?'urgent':''}">${lockerIcon(r.good)}${esc(GOODS[r.good].short)}</span>
        <span>${r.stock}<small>${days(r.dock)}${r.boxed?' · +'+r.boxed+' boxed':''}</small></span>
        <span>${r.local}<small>${days(r.home)}</small></span>
        <span>${r.incoming}${r.shortage?'<small class="urgent">Low</small>':''}</span>`).join('')}
      <span class="${fuel<=reserve?'urgent':''}">${lockerIcon('fuel')}Fuel</span>
      <span>${fuel}<small>drums</small></span><span>—</span>
      <span>${active.inbound.fuel}</span></div>
      <small>${Math.max(0,fuel-reserve)} shuttle flights above the ${reserve}-drum minimum before guard use. ${active.shuttleFloor?'Guards must leave '+active.shuttleFloor+' drums.':'Guards have first call.'}</small>
      <small>Days at current ration and routine service rates, including booked settlers. Production, industry and construction can change this. Cargo on the way is counted separately.</small>
      <div class="controls">
      ${station.integrity<=76?control('station-repair','Restore station · 900 GT',station.repairBlocker):''}
      ${local?control('resolve-incident|local','Fix local breakdown',local.reason):''}
      ${gap&&qty&&!blockade.closed?control('tender-post|'+gap.good+':'+qty,'Invite bids · '+qty+' '+GOODS[gap.good].short,tenders.active.length>=3?'All tender slots in use':null):''}
      </div>
      ${gap&&qty&&!blockade.closed?'<small>Inviting bids is free. Choose the carrier and pay from the freight account.</small>':''}
      ${this.colonyCosts(active,control)}
      <p>Full report · days ${a.day}–${a.today} · ${money(spend)} freight and watch · ${a.costs?Math.round(spend*100/a.costs):0}% of operating costs. ${a.net<0?'Operating loss':'Operating surplus'} ${money(Math.abs(a.net))}.</p>
      ${a.net<0&&active.supplierCount>1?'<small>Compare outside bids before sending three crews. Keep fuel deliveries covered when recalling a supplier.</small>':''}
    </details>`;
  }

  blockadePanel(active, control) {
    const b = active.blockade;
    if (!b) return '';
    const plant = active.industry.find(x => x.id === 'fuelPlant');
    const label = b.patrol ? 'Naval blockade' : b.drill ? 'Blockade exercise' : 'Approaches open';
    const terms = b.offers.map(firm => `<article>
      <strong>${esc(firm.name)}</strong>
      ${firm.reply ? '<p>' + (firm.reply.accepted ? firm.discount + '% off' : 'Walked away') + ' through day ' + firm.reply.until + '</p>' : ''}
      <div class="controls">${firm.canAsk ? control('passage-counter|' + firm.id,'Ask for ' + firm.discount + '% off · ' + firm.chance + '% chance') : ''}
      ${firm.terms.map(t => control('safe-passage|' + firm.id + ':' + t.term,
        t.label + ' · ' + money(t.price), t.blocker)).join('')}</div>
      ${firm.reply && !firm.reply.accepted ? '' : firm.terms.filter(t => t.blocker).map(t => `<small>${t.label} · ${esc(t.blocker)}</small>`).join(' ')}
    </article>`).join('');
    return `<section id="colony-reserves" class="passage-board" aria-label="Colony reserves">
      <h3>Port authority · ${esc(active.name)}</h3>
      <p><strong>${label}</strong>${b.patrol ? ' · Warrant on ' + esc(b.patrol.name) + ' through day ' + b.patrol.until : ''}
        ${b.drill ? ' · Exercise ends after day ' + b.drill : ''}</p>
      ${this.colonyWatch(active,control)}
      <p class="subtext">Orbit · on hand / ${active.protectStores ? 'protected' : 'proposed reserve'}</p>
      <div class="reserve-levels">${Object.entries(b.floors).map(([good,min]) => {
        const stock = active.stores[good];
        return `<div class="${stock < min ? 'short' : ''}">${lockerIcon(good)}${good === 'fuel' ? 'Fuel drums' : esc(GOODS[good].short)}
          <b>${stock} / ${min}${stock < min ? ' ↓' : ''}</b><meter min="0" max="${min}" value="${Math.min(stock,min)}"></meter></div>`;
      }).join('')}</div>
      <p class="subtext">Shuttle fuel · up to ${Math.max(0,active.stores.fuel-3)} flights before resupply, excluding guard launches.</p>
      <div class="controls">${[0,5,9,15].map(n=>control('shuttle-floor|'+n,n?'Keep '+n+' drums':'Guards first',(active.shuttleFloor??0)===n?'Current policy':null)).join('')}</div>
      <small>${active.shuttleFloor?'Guards must leave '+active.shuttleFloor+' drums. That can cost you a defence.':'Guards may use the entire depot. The shuttle cannot fly on three drums or fewer.'} This order only limits guard launches.</small>
      <p>${active.protectStores ? 'Shuttles lift surplus for orbit. Even an idle depot can take relief if it has fuel, paid staff and a safe dock.' :
        'Protect supplies from exports, visiting ships and industrial use. This also sets surface imports to local production first.'}</p>
      <div class="controls">${control('protect-stores', active.protectStores ? 'Release reserves' : 'Protect reserves')}
        ${control('blockade-drill', b.drill ? 'End exercise' : 'Start 365-day blockade exercise')}</div>
      <p class="subtext">Exercises use real stores and cash. New freight stops. Awarded voyages and local shuttles continue.</p>
      <article><strong>Electrolysis · 2 water → 2 fuel drums every 3 days</strong>
        <p>${plant.machine ? plant.machine.made + ' drums made · ' + (plant.blocker ? 'Ready day ' + plant.ready : esc(plant.production ?? 'Running')) :
          money(plant.cost) + ' · ' + plant.build.metals + ' metals · ' + plant.build.parts + ' parts · ' + plant.days + ' days'}</p>
        ${this.industryRequest(plant,active,control)}
        ${control('industry|fuelPlant', plant.machine ? plant.machine.running ? 'Pause plant' : 'Resume plant' : 'Build electrolysis plant', plant.blocker)}
        ${plant.blocker && !plant.machine ? '<p>' + esc(plant.blocker) + '</p>' : ''}</article>
      ${b.deal ? `<p><strong>${esc(b.deal.name)}</strong> · ${b.deal.label} through day ${b.deal.until}. Post and fund local tenders on the freight board below. Blockade surcharge +${b.deal.premium}%. A reported local raid voids this agreement.</p>` : ''}
      ${b.closed && !b.deal ? `<h4>Negotiate safe passage</h4>
        <p>Choose one trader. The nonrefundable permit allows new local bids. Freight and goods cost extra. Cargo can still be lost.</p>
        <p class="subtext">Short · 14 days, +45% freight. Escorted · 60 days, +15% freight, stronger cover. Reputation lowers the fee. Counter once a week. Refusal costs a week with that trader.</p>
        ${terms || '<p>No local traders available today.</p>'}` : ''}
    </section>`;
  }

  frontierTenderPanel(active, control) {
    const book = active.tenders;
    if (!book) return '';
    const label = (good) => GOODS[good].short.toLowerCase();
    const progress = (t) => {
      if (t.phase === 'pickup') return 'Waiting for pickup at ' + book.origin;
      if (t.phase === 'transit') return `${t.cargo} aboard · last stop ${t.location} · next leg scheduled day ${t.eta}`;
      if (t.landed) return `${t.delivered} landed on day ${t.landed} · return costs still accruing`;
      return t.cargo ? `${t.cargo} aboard the company freighter` : 'Company freighter preparing pickup';
    };
    const title = active.colony?.opened ? 'Colony freight tenders' : 'Frontier freight tenders';
    return `<section class="contact-dispatch" aria-label="${title}">
      <h3>${title}</h3>
      <p>Pickup at ${esc(book.origin)} · ${money(book.cash)} available · ${money(book.held)} in escrow</p>
      <div class="controls">${book.funds.map((cash) => control('tender-fund|' + cash, 'Transfer ' + money(cash))).join('')}
        ${control('tender-withdraw', 'Withdraw uncommitted funds', book.cash ? null : 'No available funds.')}</div>
      <details class="chart-stations"><summary>Post a freight tender</summary>
        <p class="subtext">${active.started ? 'Order supplies for the orbital warehouse.' : 'Order materials for the construction manifest. Carry fuel drums yourself or send a fleet supplier.'} Companies bid from the next day. Pay them from the freight account or send a company ship on its usual operating budget.</p>
        ${book.posting.map(({ good, lots }) => `<div class="controls">${lots.map((units) => control('tender-post|' + good + ':' + units, `Post ${units} ${label(good)}`)).join('')}</div>`).join('')}
      </details>
      <ul class="fleet-reports">${book.active.map((t) => `<li><strong>${t.governor?'Governor · ':''}Tender ${t.id} · ${t.units} ${esc(label(t.good))}</strong> · due day ${t.due}
        ${t.phase === 'open' ? `<p>${t.bids.length ? 'Company bids' : 'Open for company bids'}</p>
          <ul>${t.bids.map((b) => `<li>${esc(b.firm)} · about ${money(b.quote)} · ${b.days} flight days · ${b.protected >= 0.75 ? 'escorted' : b.protected >= 0.5 ? 'convoy flight' : 'light cover'}
            ${control('tender-award|' + t.id + ':' + b.id, `Award to ${b.firm} · ${money(b.escrow)} escrow`, b.blocker)}</li>`).join('')}</ul>
          ${t.ownQuotes.length ? `<p class="subtext">Company estimates cover the staging round trip including cargo, crew, rations, fuel and tolls.</p>
            <ul>${t.ownQuotes.map(({ id, name, units, days, cost }) => `<li>${esc(name)} · ${units} units · about ${money(cost)} · ${days} round-trip days
              ${control('tender-own|' + t.id + ':' + id, 'Send ' + name)}</li>`).join('')}</ul>`
            : '<p class="subtext">No company freighter is available for this tender.</p>'}
          ${control('tender-cancel|' + t.id, 'Cancel tender')}`
          : `<p>${esc(t.carrier)} · ${esc(progress(t))}</p><p class="subtext">${money(t.spent)} spent${t.escrow ? ' · ' + money(t.escrow) + ' still held' : ''}</p>
            ${t.phase === 'pickup' ? control('tender-cancel|' + t.id, 'Cancel before pickup') : ''}`}</li>`).join('')}</ul>
      ${book.history.length ? `<details class="chart-stations" open><summary>Delivery receipts</summary><ul class="fleet-reports">${book.history.map((t) =>
        `<li>Day ${t.closed} · Tender ${t.id}${t.carrier ? ' · ' + esc(t.carrier) : ''} · ${esc(t.result)} · ${t.delivered}/${t.units} ${esc(label(t.good))}${t.landed ? ' landed day ' + t.landed : ''} · ${money(t.spent)} spent</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  frontierCommercePanel(active, control) {
    if (!active.opened) return '';
    const { accounts, commerce } = active;
    const signed = (value) => value < 0 ? '−' + money(-value) : money(value);
    const costs = [
      ['Orbital upkeep', accounts.station], ['Surface upkeep', accounts.colony], ['Station repairs', accounts.repairs],
      ['Purchased supplies', accounts.supplies], ['Freighter crew, travel and fees', accounts.freight],
      ['Watch crew, travel and fees', accounts.watch]
    ];
    return `<section class="contact-dispatch" aria-label="Frontier trade and finances">
      <h3>Frontier trade and finances</h3>
      ${commerce ? `<h4>${esc(commerce.buyer)}</h4>
        <p>${commerce.enabled ? 'Bookings open' : commerce.opened ? 'Bookings paused' : 'Agreement available'}${commerce.opened ? ` · ${money(commerce.availableCash)} free buyer cash · ${money(commerce.locked)} booked · ${money(commerce.paid)} paid · ${commerce.fitted} parts fitted at regional docks, reopening those orders` : ''}</p>
        <p class="subtext">Suppliers reserve mixed return loads from a finite purchase order. Surface food and water are packed once resident stores are full, and shuttles replenish orbital reserves before stocking sales. The factory keeps parts for repairs.</p>
        <ul class="fleet-reports">${commerce.lines.map(({ good, price, packed, sold, booked, available }) =>
          `<li><strong>${esc(good === 'parts' ? 'Factory parts' : GOODS[good].short)}</strong> · ${money(price)} per unit
            <span class="subtext"> · ${packed} ready in orbit · ${booked} booked · ${sold} delivered · ${available} still wanted</span></li>`).join('')}</ul>
        ${control('trade-agreement', commerce.enabled ? 'Pause agreement bookings' : commerce.opened ? 'Resume agreement bookings' : 'Open supply agreement',
          commerce.opened && !commerce.availableCash && !commerce.enabled ? 'The cooperative has no uncommitted cash.' : null)}` : ''}
      <h4>Operating statement · Days ${accounts.day}–${accounts.today}</h4>
      <div class="kv"><span>Delivered fleet sales</span><strong>${money(accounts.sales)}</strong></div>
      ${costs.map(([label, amount]) => `<div class="kv"><span>${label}</span><strong>${money(amount)}</strong></div>`).join('')}
      <div class="kv kv--total"><span>Operating result after ${money(accounts.costs)} in costs</span><strong class="${accounts.net < 0 ? 'bad' : 'good'}">${signed(accounts.net)}</strong></div>
      <p class="subtext">Construction and expansion · ${money(accounts.capital)} this period. Result after this period’s build costs ${signed(accounts.cashAfterCapital)}.</p>
      <p>Since day ${accounts.started} · ${signed(accounts.lifetimeNet)} operating result · ${money(accounts.recordedBuild)} invested in the site · ${signed(accounts.lifetimeAfterCapital)} after site investment.</p>
      <p class="subtext">The statement accrues upkeep and crew wages when due. Ship purchases, company financing, unassigned ships and flagship operations sit outside this account.</p>
    </section>`;
  }

  frontierStationPanel(active, control, s) {
    const station = active.station;
    if (!station) return '';
    if (station.canPlan) return `<div class="controls">${control('station-plan', 'Plan orbital station and machine shop')}</div>`;
    const watch = `<details class="chart-stations" ${station.threat || station.watch.length ? 'open' : ''}>
      <summary>Station watch · ${station.watch.length} assigned${station.threat ? ' · rival approaching' : ''}</summary>
      ${station.threat ? `<p class="warning">${esc(station.threat.rival)} · ETA day ${station.threat.due} · threat ${station.threat.strength} · ready watch ${station.strength}</p>` : ''}
      ${station.threat?.power ? `<button class="btn-secondary" data-action="power-order" data-arg="truce|${station.threat.power}|${active.port}">Buy ${POWER_POLICY.armistice}-day ceasefire · ${money(POWER_POLICY.truce)}</button>` : ''}
      <div class="station-defence">
        <dl class="ap-facts">
          <div><dt>Ready strength</dt><dd>${station.strength}</dd></div>
          <div><dt>Raids deterred</dt><dd>${station.deterred}</dd></div>
          <div><dt>Attacks repelled</dt><dd>${station.repelled}</dd></div>
          <div><dt>Breaches</dt><dd>${station.breaches}</dd></div>
        </dl>
        ${station.threat ? '' : `<p>Next scouting window from day ${station.nextWarning}. A strong watch can turn back raiders before combat. Hostile neighbours can still attack.</p>`}
        <p class="subtext">Guards bring return fuel, draw station rations and burn fuel to intercept. ${station.passed} scouting parties passed over damaged or low-stock facilities.</p>
        ${stationCoverage(active)}
        <h4>Guard repairs · ${station.workshop ? 'Authorized' : 'Off'}</h4>
        <p>Spent ${money(station.guardExpense)} and ${station.guardParts} parts on guard ships.</p>
        <p class="subtext">Use the captain’s repair threshold and spending limit. Each job takes a day, up to ${money(station.workshopLimits.cap)} and ${station.workshopLimits.batch/station.workshopLimits.pointsPerPart} spare parts. Guards in the shop cannot fight.</p>
        ${control('station-workshop',station.workshop?'Stop new guard repairs':'Authorize guard repairs')}
      </div>
      <ul class="fleet-reports">${active.ships.filter(({ order }) => !order || order.duty === 'guard').map(({ id, name, status, order, guardBlocker }) => {
        const guard = station.watch.find((unit) => unit.id === id);
        return `<li><strong>${esc(name)}</strong>
          ${order ? `<p>${esc(status)}${guard ? ` · rating ${guard.rating} · ${guard.drums} depot drums${guard.blocker ? ' · ' + esc(guard.blocker) : ' · ready'}` : ''}</p>
            ${guard?.repair ? `<p class="subtext">${guard.repair.blocker ? esc(guard.repair.blocker) : 'Estimated repair · '+guard.repair.points+' points · '+money(guard.repair.cost)+' · '+guard.repair.parts+' parts'}</p>` : ''}
            ${control('recall|' + id, order.stop ? 'Recall ordered' : 'Recall guard', order.stop)}`
            : `<p class="subtext">${esc(guardBlocker ?? 'Available for station watch.')}</p>${control('guard|' + id, 'Post ' + name + ' to station watch', guardBlocker)}`}</li>`;
      }).join('')}</ul>
      ${(!s?.comms.enabled||!s.ship.travelPlan&&s.ship.location===active.port)&&station.reports.length ? `<ul class="fleet-reports" aria-label="Station defense reports">${station.reports.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}</details>`;
    return `<section class="contact-dispatch" aria-label="Station and machine shop">
      <h3>${station.opened ? 'Tier 7 orbital station and machine shop' : station.started ? `Station assembly through day ${station.started + station.days}` : 'Tier 7 orbital station construction'}</h3>
      ${!station.started ? `<p>Reserved for the build · ${Object.entries(station.manifest).map(([good, qty]) => `${station.materials[good]}/${qty} ${good === 'fuel' ? 'fuel drums' : GOODS[good].short.toLowerCase()}`).join(' · ')}</p>
        <div class="controls">${control('station-build', `Authorize station assembly · ${money(station.assembly)} · ${station.days} days`, station.buildBlocker)}</div>
        ${station.buildBlocker ? `<p class="subtext">${esc(station.buildBlocker)}</p>` : ''}` : ''}
      ${station.opened ? `<button type="button" class="link-btn" data-action="goto-tab" data-arg="shipyard">Open company design office</button>
        <h3>Orbital crew · ${station.staff}/48 · ${station.morale}% morale</h3>
        <p>Weekly payroll ${money(station.payroll.gross)} · local tax ${money(station.payroll.withheld)} · total station upkeep ${money(station.payroll.weekly)}</p>
        <p class="subtext">48 workers sign on at opening. The shop needs 36 on duty. Outages and unpopular laws drive resignations.</p>
        ${active.colony?.programme ? control('station-relief',station.reliefWatch ? 'End paid relief' : 'Fund relief shifts · +7 GT per worker/week') : ''}
        ${station.payroll.vacancies ? control('station-staff', 'Hire ' + station.payroll.vacancies + ' volunteers · ' + money(station.payroll.signing), station.morale <= 30 ? 'Restore morale above 30%' : null) : ''}
        <p>Visiting carriers · ${station.visits??0} services · ${money(station.visitIncome??0)} earned</p>
        <p class="subtext">Each visit uses two finished parts. Keep the workshop online with 36 staff and 55% integrity. Powers with standing 45 or higher can pay for service when they win work.</p>
        ${active.colony?.opened?`<p>Cargo handling · ${station.handled??0} jobs · ${money(station.handlingIncome??0)} earned</p>
        <p>Visitor provisions · ${station.provisionLots??0} food and water pairs · ${money(station.provisionIncome??0)} earned</p>
        <p>Dockside spares · ${station.dockSales??0} sold to cargo customers</p>
        <small>Open carrier services and the regional supply agreement to sell up to six surplus pairs per paid call. A cargo customer can also buy two spare parts above reserves. Only packed exports above protected stores can be sold.</small>
        <small>Carriers with 35+ standing can spend 32% of a winning order here. Open docking needs 24 staff, 55% integrity, 60% health, 65% habitat, 50% approval and no shortages or blockade. Up to one load per two residents and four staff, ten per 28 days.</small>`:''}
        ${control('station-visitors',station.visitors?'Close carrier services':'Open carrier services')}
        <p>Station integrity ${station.integrity}% · ${station.parts}/${station.factory.output} finished parts · ${station.made} made · ${station.sold} sold by fleet for ${money(station.income)}</p>
        <p class="subtext">Each batch uses ${station.factory.metals} metals and ${station.factory.water} water to make ${station.factory.parts} parts. ${station.factoryBlocker ? esc(station.factoryBlocker) : `Next batch on day ${station.nextBatch}.`}</p>
        <p class="subtext">Staging buyer has ${money(station.buyer)} left. Suppliers can carry booked surplus on their return. Load surplus into the flagship to sell at other ports.</p>
        <div class="controls">
          ${control('station-factory', station.running ? 'Pause factory' : 'Resume factory')}
          ${control('station-export', station.exportEnabled ? 'Pause new fleet sales' : 'Sell surplus on return legs')}
          ${control('station-collect', 'Load surplus onto flagship', station.canCollect ? null : 'Hold alongside with cargo space and finished parts available.')}
          ${control('station-repair', `Repair station · ${station.repair.parts} parts and ${money(station.repair.cash)}`, station.repairBlocker)}
        </div>` : ''}
      ${watch}
    </section>`;
  }

  settlementContract(colony, control) {
    const w = colony.programme;
    const q = w.quote;
    const paid = q ? q.paid : w.paid;
    const manifest = w.load && Object.entries(w.load).map(([id,need]) => {
      const count = colony.materials[id] ?? colony.stock[id];
      return `<span class="tag ${count < need ? 'warning' : ''}">${esc(GOODS[id].short)} ${count}/${need}</span>`;
    }).join('');
    return `<div class="watch-bids settlement-contract" aria-label="Settlement contract">
      <strong>${esc(w.phase)}</strong>
      <div>${w.days} / ${w.duration} working days</div>
      <progress max="${w.duration}" value="${w.days}" aria-label="Habitat construction"></progress>
      <small>${w.suppliers} supply ship${w.suppliers===1?'':'s'} · ${w.guards} guard${w.guards===1?'':'s'} · ${w.sections} sections of ${w.interval} days each</small>
      <small>Site operating net over ${w.coverage.days} days, before construction · ${money(w.coverage.site)}<br>
        Last 28 days for ${w.coverage.count} ships currently off site · ${money(w.coverage.net)} excluding the flagship</small>
      ${w.coverage.net + Math.min(0,w.coverage.site) < w.fee && paid < w.sections ? '<small class="warning">Recent earnings may fall short of site costs and a section payment. Check your cash reserve.</small>' : ''}
      ${q ? `<p>Plan for ten ships. Keep your flagship free, put three ships on supply and one on watch, and keep five earning away from the site.</p>
        <strong>${q.earners.length} qualifying earners · ${money(q.deposit)} due now</strong>
        <small>${q.earners.length ? esc(q.earners.join(', ')) + '. ' : ''}Each of the first five ships averaging at least ${money(250)} net per day over 56–90 days defers seven payments. Keep ${money(q.runway)} for 28 days of operating bills.</small>`
        : `<strong>${paid} of ${w.sections} sections paid · ${money((w.sections-paid)*w.fee)} left</strong>
          ${w.hold ? `<p class="warning">${esc(w.hold)}</p>` : `<small>At least ${w.duration-w.days} working days left.</small>`}`}
      <small>${money(w.sections*w.fee)} total construction fee, plus freight and running costs. ${paid<w.sections ? `Unpaid sections automatically cost ${money(w.fee)} each when work starts on them.` : 'Fully prepaid at signing.'}</small>
      ${manifest ? `<strong>${q?'First':'Next'} delivery and landing reserve</strong><div class="contract-reqs">${manifest}</div>` : ''}
      <small>The grow room saves one food per station day using one extra water and a weekly part when stocks allow. Keep 24 orbital workers on duty and guards ready during raid warnings.</small>
      ${!q ? control('colony-construction|'+(w.paused?'resume':'pause'), w.paused?'Resume construction':'Pause work and payments') : ''}
    </div>`;
  }

  frontierColonyPanel(active, control, s) {
    const colony = active.colony;
    if (!colony) return '';
    if (colony.canPlan) return `${colony.long ? '<p>Surface settlement is a long-term project for roughly ten ships. Plan supply runs, station defence and separate earning crews. Filing starts deliveries but commits no building fees.</p>' : ''}<div class="controls">${control('colony-plan', 'Plan surface colony')}</div>`;
    const { bills, profile, stock } = colony;
    const migration=populationReview(s.day,colony,active.online);
    const goods = (values) => Object.entries(values).map(([good, quantity]) => `${quantity} ${GOODS[good].short.toLowerCase()}`).join(', ');
    const shortage = colony.shortages.length ? `<p class="warning">Short on ${esc(colony.shortages.map((good) => GOODS[good].short.toLowerCase()).join(', '))}. Shortages strain resident health or the habitat.</p>` : '';
    return `<section class="contact-dispatch" aria-label="Surface colony">
      <h3>${esc(active.name)} surface colony</h3>
      ${colonyHorizon(active.name, colony)}
      ${colony.growRoom ? `<p class="subtext">Station draw · ${colony.orbitalUse.food} food and ${colony.orbitalUse.water} water per day · ${colony.orbitalUse.weeklyParts} parts per week. ${profile.melt ? 'Spare water and parts feed the grow room.' : 'Dry-site filtration '+(colony.orbitalUse.recycle?'active':'offline')+' · save two water a day for one weekly part. Protect stores, keep 24 workers, healthy pumps, working docks and six spare parts.'}</p>` : ''}
      ${colony.permit ? `<p class="subtext">Orbital demonstration ${colony.permit.operatingDays}/${colony.permit.target} operating days. ${colony.permit.blocker ? esc(colony.permit.blocker) : 'Settlement clearance is available.'}</p>` : ''}
      ${colony.opened ? `<p>${colony.population}/${colony.capacity} residents · Health ${colony.health}% · Habitat ${colony.habitat}%</p>
        <div id="resident-review" tabindex="-1" class="watch-bids"><strong class="${migration.atRisk?'bad':''}">${stamp('crew')}Resident review · day ${migration.next}</strong>
          <small>${colony.approval}% approval · ${colony.departed} left · ${colony.immigrants} independent arrivals · ${colony.shortageDays} shortage days</small>
          ${(colony.reviews??[]).map(r=>`<small>${esc(weeklyReview(r))}</small>`).join('')}
          ${migration.warnings.map(message=>'<small>'+esc(message)+'</small>').join('')}
        </div>
        <p class="subtext">Residents use ${colony.daily} food and ${colony.daily} water daily and ${Math.ceil(colony.population / 18)} medicine every three days. Habitat crews use one part and one metal per week. Company upkeep is ${money(bills.upkeep)} per week.</p>${shortage}`
        : colony.programme ? this.settlementContract(colony,control)
        : !colony.started ? `<p>Reserved for the habitat · ${Object.entries(bills.build).map(([good, count]) => `${colony.materials[good]}/${count} ${GOODS[good].short.toLowerCase()}`).join(' · ')}</p>`
          : `<p>${colony.built ? 'Habitat ready for the founding party.' : `Habitat assembly through day ${colony.started + bills.buildDays}.`}</p>`}
      <p class="subtext">${profile.melt ? `Surface ice can supply ${profile.melt} water per day.` : 'The survey found no workable ice. All water comes from orbit.'} Shuttles move up to ${bills.shuttle.cargo} supply units per trip. ${esc(colony.transfers)}</p>
      <div class="contract-reqs" aria-label="Surface inventory">${Object.entries(stock).map(([good, count]) =>
        `<span class="tag">${esc(GOODS[good].short)} ${count} surface · ${active.stores[good]} orbit${active.inbound[good] ? ` · ${active.inbound[good]} inbound` : ''}</span>`).join('')}</div>
      ${!colony.started ? `<div class="controls">${colony.programme ? control('colony-build|'+colony.programme.quote.deposit, 'Sign and pay '+money(colony.programme.quote.deposit), colony.readyToBuild) : control('colony-build', `Authorize habitat assembly · ${money(bills.assembly)} · ${bills.buildDays} days`, colony.readyToBuild)}</div>
        ${colony.readyToBuild ? `<p class="subtext">${esc(colony.readyToBuild)}</p>` : ''}` : ''}
      ${colony.landing ? `<p>${colony.landing.people} settlers booked · scheduled day ${colony.landing.eta}${colony.landingWaiting ? ' · waiting for clearance or stores' : ''}.</p>`
        : colony.built && colony.population < colony.capacity ? `<div class="controls">${control('colony-land', `${colony.opened ? 'Invite another landing party' : 'Book the founding party'} · ${money(bills.landing.cost)} · ${bills.landing.days} days`, colony.landingBlocker)}</div>
          ${colony.landingBlocker ? `<p class="subtext">${esc(colony.landingBlocker)}</p><p class="subtext">Set aside ${goods({ food: bills.landing.food, water: bills.landing.water, medicine: bills.landing.medicine })} on the surface for landing.</p>` : ''}` : ''}
      ${colony.opened ? `${this.civicPanel(colony, control)}${this.colonyDistrictPanel(colony, control, goods, active, s)}
        <p>Ore · ${colony.surfaceOre} on the surface${colony.oreHeld ? ` (${colony.oreHeld} held for processors)` : ''} · ${colony.ore} in orbit · ${colony.sold} sold by fleet for ${money(colony.income)}</p>
        <p class="subtext">The greenhouse grows food when water allows. Ore extraction uses water and maintenance parts. The staging buyer has ${money(colony.buyer)} left.</p>
        <div class="controls">
          ${control('colony-quarry', colony.quarry ? 'Pause ore extraction' : 'Resume ore extraction')}
          ${control('colony-export', colony.exportEnabled ? 'Pause new colony sales' : 'Sell colony ore on return legs')}
          ${control('colony-collect', 'Load orbital ore onto flagship', colony.canCollect ? null : 'Hold at the station with ore and hold space available.')}
        </div>` : ''}
    </section>`;
  }

  colonyDistrictPanel(colony, control, goods, active, s) {
    const { zoning } = colony;
    const terrain = { ice: colony.profile.melt ? 'Ice seam' : 'Dry flats', sun: 'Sunward', rock: 'Rock bench' };
    const plot = zoning.plots.find(({ id }) => id === this.colonyPlot) ?? zoning.plots[0];
    const status = (site) => {
      if (!site.eta) return 'Open ground';
      if (!site.active) return 'Ready day ' + site.eta;
      if (site.link.stop) return site.link.stop;
      if (site.waiting) return site.waiting;
      if (site.fault) return 'Circulation fault';
      if (site.type==='solar') return 'Online';
      if (site.type === 'housing') return 'Ready';
      if (!zoning.working) return 'Habitat repairs needed';
      return site.staffed ? 'Staffed' : 'Needs workers';
    };
    const service = (model) => {
      if (model.type==='scrubber') return 'Cleans 8 pollution here and next door for 1 spare water per active day · 1 worker';
      if (model.generation) return '+' + model.generation + ' MW · road and cable';
      if (model.beds) return model.beds + ' resident places · grows to 20';
      if (model.reclaim) return 'Recovers up to ' + model.reclaim + ' water per day from used rations · ' + model.workers + ' workers';
      const inputs = { ...(model.water ? { water: model.water } : {}), ...(model.partsUsed ? { parts: model.partsUsed } : {}),
        ...(model.ore ? { ore: model.ore } : {}), ...(model.metalInput ? {metals:model.metalInput} : {}) };
      const interval = model.cycle === 1 ? ' per day' : ' every ' + model.cycle + ' days';
      return goods(model.yield) + interval + (Object.keys(inputs).length ? ' from ' + goods(inputs).replace(/\b1 parts\b/g,'1 part') : '') + ' · ' + model.workers + ' workers';
    };
    const blocker = plot.options.find((model) => model.blocker && (model.type === 'housing' || model.type === 'farm'))?.blocker;
    const shift = plot.canPrioritize && shiftPreview(s.outposts.project.colony,s.day,plot.id,zoning.pumpDown);
    return `<section class="colony-districts" aria-label="Colony districts">
      ${colony.kitModel?`<article class="panel"><h4>Material request · ${esc(colony.kitModel.label)}</h4>
        <p>${colony.stock.metals} of ${colony.kitModel.metals} metals · ${colony.stock.parts} of ${colony.kitModel.parts} parts · ${money(colony.kitModel.cost)} to build</p>
        <p class="subtext">${colony.isolation?'Imports paused. Resume to receive supplies.':'Suppliers and shuttles use the new targets. No money is set aside. Other orders may still use these stores.'}</p>
        ${control('colony-kit|cancel','Clear request')}</article>`:''}
      ${planetaryOffice(active,control,esc)}
      ${landPanel(colony,active,control,esc)}
      <div id="surface-shifts" tabindex="-1">${districtMap(colony,plot,this.townLayer,status,terrain)}${floraPanel(colony,plot,this.townLayer,control)}</div>
      ${shift?`<div class="shift-preview"><strong>${plot.priority?'Restore standard shifts':'Give '+esc(plot.id)+' first shift'}</strong>
        <p>Homes and water keep priority. Current allocation would use ${shift.used}/${zoning.available} staff and ${shift.watts}/${zoning.power.available} MW.</p>
        <p>${shift.gain.length?'Gains staff · '+shift.gain.join(', ')+' · ':''}
        ${shift.lose.length?'<b class="warning">Loses staff · '+shift.lose.join(', ')+'</b>':''}
        ${shift.gain.length+shift.lose.length?'':'No change in staffing today.'} Inputs and storage still matter.</p>
        ${control('colony-priority|'+plot.id,plot.priority?'Restore normal shifts':'Prioritize this workplace')}</div>`:''}
      <div class="colony-plot-detail">
        <h4>${esc(plot.id)} · ${esc(plot.label ?? 'Open plot')} · ${esc(terrain[plot.terrain])}</h4>
        ${plot.home && plot.active ? `<p>${['Housing','Neighbourhood','Town centre'][plot.home.rank]} · ${plot.home.beds} beds · ${plot.home.days}/21 growth days</p>
          <progress max="21" value="${plot.home.days}" aria-label="Neighbourhood growth"></progress>
          <p>${esc(plot.home.reason || (plot.home.rank===2?'Fully grown':'Next expansion at '+(plot.home.days<7?7:21)+' days.'))}</p>` : ''}
        ${plot.industry ? `<div class="mill-tally"><b>Production log · ${plot.industry.runs} ${plot.industry.runs===1?'cycle':'cycles'}</b>
          <span>${plot.industry.consumed ? plot.industry.consumed+(plot.model.metalInput?' metals used · ':' ore used · ') : ''}${esc(goods(plot.industry.made))} stored</span>
          <small>${colony.surfaceOre} ore on surface · ${colony.oreHeld} held for processing · ${colony.ore} in orbit</small></div>` : ''}
        ${services(colony,plot,this.townLayer,control)}
        ${plot.label ? `<p>${esc(status(plot))} · ${plot.home ? plot.home.beds+' beds' : esc(service(plot.model))}${plot.link.draw?' · '+plot.link.draw+' MW':''}</p>
          ${plot.active && plot.paused!==undefined ? control('colony-pause|'+plot.id,plot.paused?'Resume work':'Pause work') : ''}
          <details><summary>Clear this plot</summary>
          <p class="subtext">${esc(plot.removeBlocker ?? 'Recover half the metals and parts, up to available surface storage.')}</p>
          ${control('colony-clear|' + plot.id, 'Clear ' + plot.id, plot.removeBlocker)}</details>`
          : `${blocker ? `<p class="subtext">${esc(blocker)}</p>` : ''}
          ${plot.link.missing.includes('road') ? '' : `<ul class="colony-build-options">${plot.options.map((model) =>
            `<li><strong>${esc(model.label)}${model.watts?' · '+model.watts+' MW':''}</strong><p>${esc(service(model))}${exhaust(model.type)}</p>
              <p class="subtext">${goods({ metals: model.metals, parts: model.parts })} · ${money(model.cost)} · ${model.days} days</p>
              ${control('colony-district|' + plot.id + ':' + model.type, 'Build ' + model.label, model.blocker)}
              ${colony.localFirst && model.type!==colony.kit && (model.type!=='water'||colony.profile.melt) &&
                (colony.stock.parts<model.parts || colony.stock.metals<model.metals) ?
                control('colony-kit|'+model.type,colony.kit?'Replace request':'Request materials'):''}
              ${model.blocker && model.blocker !== blocker ? `<p class="subtext">${esc(model.blocker)}</p>` : ''}</li>`
          ).join('')}</ul>`}`}
      </div>
      <p class="subtext">Local production recorded · ${esc(goods(colony.localYield))}</p>
      <p>${colony.isolation ? `Imports paused for ${colony.isolationDays} days · ${colony.isolationShortages} days with shortages.`
        : colony.localFirst ? 'Import shuttles replenish low reserves.' : 'Import shuttles refill surface stores as supplies arrive.'}</p>
      <div class="controls">
        ${control('colony-imports', colony.isolation ? 'Resume surface imports' : 'Pause surface imports')}
        ${colony.isolation ? '' : control('colony-local-first', colony.localFirst ? 'Stockpile imports' : 'Use local production first')}
      </div>
      <p class="subtext">Orbital staff, fleet supplies and ore pickups still use the station and its budget.</p>
    </section>`;
  }

  surveyOpportunities(s, region) {
    const work = s.getSurveyRegionView(region);
    const scans = s.getSurveyOptions();
    if (!work.length && !scans.length) return '';
    const disabled = Boolean(s.guard());
    return `${scans.length ? `<section class="contact-dispatch" aria-label="Survey sweep"><h3>Survey sweep</h3>
      <div class="controls">${scans.map((site) => `<button type="button" class="btn-secondary" data-action="survey-sweep" data-arg="${esc(site.id)}"
        ${disabled || site.blocker ? 'disabled' : ''} ${site.blocker ? 'title="' + esc(site.blocker) + '"' : ''}>Sweep ${esc(site.name)} · ${site.fuel} fuel</button>${site.probe ? ` <button type="button" class="btn-secondary" data-action="survey-probe" data-arg="${esc(site.id)}"
        ${disabled || site.probe.blocker ? 'disabled' : ''} ${site.probe.blocker ? 'title="' + esc(site.probe.blocker) + '"' : ''}>Send probe to ${esc(site.name)} · ${site.probe.units} aboard</button>` : ''}`).join('')}</div>
      ${scans[0].blocker ? `<p class="subtext">${esc(scans[0].blocker)}</p>` : ''}</section>` : ''}
      ${work.length ? `<details class="chart-stations" ${work.some(({ expedition }) => expedition.record && !expedition.record.outcome) ? 'open' : ''}><summary>Survey leads and filed crossings</summary>
      <ul class="fleet-reports">${work.map((corridor) => {
        const known = corridor.filed;
        const { record, locations, candidates } = corridor.expedition;
        const active = record && !record.outcome;
        const expeditionOrder = (action, label, ship = '', issue = '') => `<button type="button" class="btn-secondary btn-small" data-action="fleet-command"
          data-arg="${esc(['survey-expedition', action, corridor.id, region, ship].join('|'))}" ${disabled || issue ? 'disabled' : ''}>${esc(label)}</button>`;
        const goal = known ? systemById[corridor.to === corridor.local ? corridor.from : corridor.to].short : null;
        const localSchool = Object.keys(TRAINING_PORTS).find((port) => regionOf(port) === region);
        const offices = [corridor.local, localSchool].filter((port, index, all) => port && all.indexOf(port) === index);
        return `<li><strong>${known ? esc(corridor.name) : 'Unverified lead near ' + esc(systemById[corridor.local].short)}</strong>
          ${corridor.wild ? surveyDispatch(s,corridor.id) : ''}
          <p class="subtext">${known ? 'Crossing to ' + esc(goal) + ' · filed day ' + corridor.filed : esc(corridor.lead) + ' · ' + corridor.fixes.length + ' fixes recorded'}</p>
          ${!known && corridor.fixes.length < corridor.needed ? `<p class="subtext">${esc(s.surveyPreparation(corridor))}</p>` : ''}
          ${corridor.fixes.length ? `<ul>${corridor.fixes.map((fix) => `<li class="subtext">${esc(Course.placeName(fix.site))} · ${esc(fix.observer)} · day ${fix.day}</li>`).join('')}</ul>` : ''}
          ${record ? `<p><strong>${esc(record.ship)}</strong> · ${active ? esc(record.note) : esc({ filed: 'Chart filed', recalled: 'Recalled', lost: 'Ship left the roster' }[record.outcome])}
            ${record.eta ? ' · ETA day ' + record.eta : ''} · ${money(record.cost)} spent</p>${active ? expeditionOrder('recall', 'Recall survey ship') : ''}` : ''}
          ${!known && locations.length ? `<p class="subtext">Unmeasured here · ${locations.map(esc).join(', ')}</p>` : ''}
          ${!known && !active && candidates.length ? `<p class="subtext">Dispatch a scout to take the readings and pay the ${money(corridor.fee)} filing fee at the local terminal.</p>
            <ul class="fleet-reports">${candidates.map(({ id, name, blocker }) => `<li>${expeditionOrder('start', 'Survey with ' + name, id, blocker)} ${blocker ? esc(blocker) : ''}</li>`).join('')}</ul>`
            : !known && !active ? '<p class="subtext">Bring a crewed scout into this sector to delegate the lead.</p>' : ''}
          ${!known ? `<p class="subtext">Collect ${corridor.needed} distinct fixes by sweeping nearby lanes or completing survey work. File at ${offices.map((port) => esc(systemById[port].short)).join(' or ')}.</p>
            ${corridor.fixes.length >= corridor.needed ? `<button type="button" class="btn-secondary" data-action="survey-file" data-arg="${esc(corridor.id)}" ${disabled || corridor.blocker ? 'disabled' : ''}>File crossing chart · ${money(corridor.fee)}</button>
              ${corridor.blocker ? `<p class="subtext">${esc(corridor.blocker)}</p>` : ''}` : ''}` : ''}
        </li>`;
      }).join('')}</ul></details>` : ''}`;
  }

  frontierDispatch(s, region) {
    const reports = s.getFrontierWorkReports(region);
    if (!reports.length) return '';
    const text = { delivered: 'Delivered', partial: 'Partly completed', failed: 'Failed', unclaimed: 'No carrier took it', abandoned: 'Abandoned' };
    return `<details class="chart-stations"><summary>Local commission reports</summary><ul class="fleet-reports">${reports.map((work) =>
      `<li>${esc(systemById[work.port].short)} → ${esc(systemById[work.to].short)} · ${esc(work.cargo)}
      <br><span class="subtext">${work.carrier ? esc(work.carrier) + ' · ' : ''}${work.result ? text[work.result] + ' on day ' + work.day : 'In transit · ETA day ' + work.due}</span></li>`).join('')}</ul></details>`;
  }

  contractExit(s) {
    const exit = s.getContractExit();
    if (!exit || s.isOver) return '';
    return `<details class="contract-exit"><summary>Abandon contract</summary>
      <p class="subtext">Return the ${money(exit.refund)} deposit, lose up to ${exit.reputation} reputation, and lose standing with the brokers at both ports. Your ship continues to ${esc(systemById[exit.destination].short)}.</p>
      <button type="button" class="btn-ghost btn-ghost--danger" data-action="abandon-contract">Confirm abandonment</button>
    </details>`;
  }

  consolidatedTerms(s){
    if(!s.setupChoices?.tiered||s.derelict?.status!=='rescued')return '';
    const standing=s.standingAt(s.ship.location);
    const needs=[s.day<=365?'reach year two':null,!s.fleet.length?'operate a second ship':null,
      s.reputation<35?'reach 35 reputation':null,standing<40?'earn 40 local standing':null].filter(Boolean);
    return `<details><summary>Consolidated freight · ${needs.length?'qualifying':'eligible'}</summary>
      <p>Reputation ${Math.floor(s.reputation)} · local standing ${Math.floor(standing)}. ${needs.length?'To qualify, '+needs.join(', ')+'.':'Watch for consolidated rates on new postings.'}</p>
      <small>Eligible freight quotes include 18% for consolidation, up to 12 more points for reputation and up to 18 for scarce goods. Buyers can run out of funds. Check expenses before accepting.</small></details>`;
  }

  renderContracts(s, suggestedId, directWork = []) {
    const mailFor=mailMatch(s);
    const { ship } = s;
    if (ship.travelPlan) {
      this.el('panel-contracts').innerHTML = `${s.outlawPost && !s.outlawPost.closed ? this.outlawPanel(s) : ''}<div class="panel"><h2>Contract Board</h2><p class="subtext">You're in transit. The board for ${esc(systemById[ship.travelPlan.to].name)} opens when you dock.</p>${this.contractExit(s)}</div>`;
      return;
    }
    const tenders = this.demandPanel(s, s.getDemandView().filter((route) => route.from === ship.location && route.tender?.phase === 'open'));
    const trial = s.getArclightTrialRequest();
    const trialControl = trial ? `<div class="controls"><button type="button" class="btn-secondary" data-action="arclight-trial"
      ${trial.blocker || s.guard() ? 'disabled' : ''}>Request Arclight trial freight</button>
      <span class="subtext">${esc(trial.blocker ?? 'Reassign one listing to freight that counts toward a regular Arclight bid.')}</span></div>` : '';
    const companyCalls = directWork.filter(({ onSite, callDay, quote }) => onSite || callDay || quote).map((work) => companyOffer(s, work)).join('');
    const crew = s.activeCrew();
    const offices = { ...Object.fromEntries(Object.entries(SPECIALIST_CAREERS).map(([key, item]) => [key, item.office])),
      regional: 'Regional broker', shadow: 'Off-book contacts' };
    const selectedOffice = this.commissionFilter ?? s.setupChoices?.specialty ?? 'surveyor';
    const commissions = s.getCommissionOffers(this.fullOnly === true);
    const localWork = commissions.filter((offer) => offer.commission.kind === selectedOffice);
    const panel = this.el('panel-contracts');
    const deskOpen = panel.querySelector?.('#commission-desk')?.open ?? Boolean(s.setupChoices?.specialty);
    const posted = new Set([...s.contractBoard.contracts, ...commissions].map(({ id }) => id));
    for (const id of this.contractLeads.keys()) if (!posted.has(id)) this.contractLeads.delete(id);
    const quotes = [...localWork, ...s.contractBoard.contracts].map((c) => {
      const name = this.contractLeads.get(c.id);
      const lead = crew.find((person) => person.name === name);
      return { c, q: s.getContractQuote(lead ? { ...c, jobLead: lead.name } : c), lead };
    });
    const card = ({ c, q, lead }) => {
      const readiness = assignmentCrew(s, lead ? { ...c, jobLead: lead.name } : c);
      const better = !q.blocker && s.recommendLead(lead ? { ...c, jobLead: lead.name } : c);
      const sponsor = Object.hasOwn(COMPANY_BY_ID, c.companyId) ? COMPANY_BY_ID[c.companyId] : null;
      const rules = CONTRACT_TYPES[c.type];
      const costs = q.directCost;
      const trip = q.blocker ? null : s.roundTripCash(c, q);
      const beforeSettlement = trip?.beforeSettlement ?? null;
      const net = q.expected - costs - q.outcomes.expectedFines;
      const extras = [q.toll ? 'toll' : '', q.robotCost ? 'robot supplies' : '', q.provisionCost ? 'provisions' : ''].filter(Boolean);
      const reqs = Object.entries(c.requires ?? {}).map(([k, v]) => {
        const ok = (ship.compartments[k] ?? 100) >= v;
        return `<span class="tag ${ok ? '' : 'tag--bad'}">${esc(COMPARTMENT_LABELS[k] ?? k)} ${v}+ (${ship.compartments[k]})</span>`;
      }).join('');
      const suggested = c.id === suggestedId;
      const expanded=this.el('offer-'+c.id)?.open===true;
      return `<li><details id="offer-${esc(c.id)}" tabindex="-1" ${expanded?'open':''} class="offer-file contract${q.blocker ? ' contract--blocked' : ''}${suggested ? ' contract--suggested' : ''}"${suggested ? ' data-opening-contract aria-label="Suggested first contract"' : ''}>
        <summary>${esc(c.type)} · ${esc(systemById[c.destination].short)}
          <small>${q.blocker?'Blocked · '+esc(q.blocker):q.chance+'% · '+signed(net)+' est. net · '+q.days+'d'}${q.illegal?' · Illegal':''}${suggested?' · Suggested':''}</small></summary>
        <div class="contract-head">${typeBadge(c.type)}<span class="tag tag--family">${esc(familyOf(c.type))}</span>${q.illegal ? '<span class="tag tag--illegal" title="Against the law: no reputation, and the Patrol notices">Illegal</span>' : ''}${c.premium ? '<span class="tag tag--gold">Premium</span>' : ''}${riskTag(c.risk)}<span class="contract-dest">${icon('route')} ${esc(systemById[c.destination].short)}</span></div>
        <p class="contract-desc">${suggested ? '<strong>Suggested first job. </strong>' : ''}${esc(c.description)} <span class="subtext">${esc(rules.blurb)}</span></p>
        ${s.boardFunding(c) ? `<span class="subtext">Sponsor funds · ${money(s.boardFunding(c).cash)}</span>` : ''}
        ${extraFreight(s,c,q,esc)}
        ${c.briefId ? '<p class="subtext">Local commission</p>' : ''}
        ${c.commission ? `<p class="subtext"><strong>${esc(c.commissionTitle)}</strong> · ${esc(c.office)} · ${money(c.commission.reserved)} reserved on acceptance</p>` : ''}
        ${c.shadowBroker ? `<p><strong>Shadow tender · ${esc(c.shadowBroker)}</strong></p>` : ''}
        ${sponsor ? `<p class="subtext">${esc(sponsor.name)} · ${esc(sponsor.industry)}</p>` : ''}
        ${isCorridorTrial(c) ? '<p class="subtext">An on-time delivery counts toward an Arclight Supply Run bid.</p>' : ''}
        ${(c.notes ?? []).length || q.toll ? `<div class="contract-reqs">${q.toll ? `<span class="tag tag--gate">Through the gate to ${esc(REGIONS[regionOf(c.destination)].short)} · toll ${money(q.toll)}</span>` : ''}${(c.notes ?? []).map((n) => `<span class="tag tag--world">${esc(n)}</span>`).join('')}</div>` : ''}
        <div class="contract-stats">
          <div><span>Pay</span><strong>${money(q.payout)}</strong><small>${money(q.advance)} up front</small></div>
          <div><span>Voyage</span><strong>${q.days} day${q.days === 1 ? '' : 's'}</strong><small>${q.fuel} fuel</small></div>
          <div><span>Odds</span><strong class="${chanceClass(q.chance)}">${q.chance}%</strong><small>${esc(SKILL_SHORT[q.skill] ?? q.skill)}: ${esc(q.actor.split(' ')[0])}</small></div>
          <div><span>Exp. net</span><strong class="${net >= 0 ? 'good' : 'bad'}">${signed(net)}</strong><small>costs ${money(costs)}${extras.length ? ` incl. ${extras.join(' and ')}` : ''}</small></div>
        </div>
        ${q.support ? '<p class="warning">Includes '+money(q.support)+' skiff support for '+q.days+' days.</p>' : ''}
        ${q.outcomes.patrolFine ? '<p class="warning">Patrol at destination · '+money(q.outcomes.patrolFine)+' estimated on arrival, even on success. Included in net at current security and normal heat decay.</p>' : ''}
        ${q.outcomes.caughtFine ? '<p class="subtext">Caught smuggling · '+money(q.outcomes.caughtFine)+' fine on failure. The estimate includes its probability.</p>' : ''}
        ${q.outcomes.relief!==undefined?`<p class="subtext">Relief · ${q.outcomes.relief?esc(q.outcomes.relief):'Uncovered'} · ${q.outcomes.failureChance}% total failure. A second hand with 65 ${esc(q.skill)} and fatigue below 70 can salvage a partial result.</p>`:''}
        ${this.outcomePanel(q, costs)}
        ${reqs ? `<div class="contract-reqs">${reqs}</div>` : ''}
        ${beforeSettlement === null ? '' : `<p class="${beforeSettlement < 0 ? 'bad' : 'subtext'}">Est. cash before settlement · ${money(beforeSettlement)} after advance, scheduled bills and overdue wages. Fuel purchase at departure · ${trip.departure.units} units for ${money(trip.departure.cost)}.</p>
          <p class="subtext">Empty return · ${trip.back} days · buy ${trip.buy} fuel on arrival. After a week at home, expect ${money(trip.expected)} in cash, or ${money(trip.failed)} if the job fails. Assumes current prices, no other earnings or surprises.</p>`}
        ${this.voyageProvisionLine(s, q.provisions)}
        ${q.preparation?`<p class="subtext"><strong>${esc(q.preparation.label)}</strong> · ${esc(q.preparation.captain)} · ${esc(SUBJECTS[q.preparation.key])} ${q.preparation.rating}/100 · ${q.preparation.points>0?'+':''}${q.preparation.points} ${Math.abs(q.preparation.points)===1?'point':'points'} before rounding and the 12–95% limits. Included in odds.</p>`:''}
        ${workNotes(s, c, q)}
        ${better?.name ? `<p class="good">With ${esc(better.name)} leading · ${better.chance}% odds (+${better.chance - q.chance} points)</p>` : ''}
        ${this.assignmentCrewLine(readiness)}
        ${q.blocker?'':mailFor(c)+riskNote(s,c,esc)}
        ${crew.length > 1 && !q.blocker ? `<label class="post-pick">Job lead <select data-action="contract-lead" data-contract="${esc(c.id)}" aria-label="Job lead to ${esc(systemById[c.destination].short)} for ${esc(c.cargo ?? c.type)}" ${s.guard() ? 'disabled' : ''}>
          <option value="">Usual assignment</option>
          ${crew.map((person) => `<option value="${esc(encodeURIComponent(person.name))}" ${person === lead ? 'selected' : ''}>${esc(person.name)} · ${person.effectiveSkill(q.skill)} skill · ${s.getSuccessChance({...c,jobLead:person.name})}%${s.campaignPace==='long' && dutyGoal(person)?.work===c.type && dutyGoal(person).next===dutyGoal(person).done+1?' · personal goal +45 XP':''}</option>`).join('')}
        </select></label>` : ''}
        <div class="contract-foot"><span class="subtext">Expires day ${c.expiryDay} · ${ship.optimalCrew} ideal watch</span>
          <button type="button" class="btn-primary" data-action="accept" data-arg="${esc(c.id)}${lead ? '|' + esc(encodeURIComponent(lead.name)) : ''}" ${q.blocker || s.isOver ? 'disabled' : ''}>Accept &amp; launch</button></div>
        ${q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : ''}
      </details></li>`;
    };
    const cards = quotes.filter(({ c }) => !c.commission).map(card).join('');
    const careerCards = quotes.filter(({ c }) => c.commission).map(card).join('');
    const directory = regionalJobDirectory(s.region);
    const office = localWork[0];
    panel.innerHTML = `<div class="panel">
      <div class="panel-head"><h2>Public Contract Centre · ${esc(s.currentSystem.name)}</h2><span class="subtext">Mode: ${esc(ship.operationMode)} · reputation ${s.reputation} (${esc(s.getMetrics().reputationTier)})</span></div>
      ${creditNotice(s)}
      ${this.compareWork(s, [...s.contractBoard.contracts, ...commissions])}
      ${manifestPanel(s)}
      ${dockTender(s,esc)}
      ${trialControl}
      ${this.consolidatedTerms(s)}
      ${investigationPanel(s)}
      ${directory.length ? `<details class="commission-desk" id="commission-desk" ${deskOpen ? 'open' : ''}>
        <summary>Specialist and regional commissions</summary>
        <div class="dispatch-fields"><label>Work desk <select id="commission-filter" data-action="commission-filter">
          ${Object.entries(offices).map(([id, label]) => `<option value="${id}" ${id === selectedOffice ? 'selected' : ''}>${esc(label)}</option>`).join('')}
        </select></label></div>
        ${specialistMarket(s,selectedOffice,esc)}
        ${s.setupChoices?.tiered && ship.templateId !== 'skiff' && ['regional','shadow'].includes(selectedOffice) ? `
          <label>Mining and piracy terms <select id="commission-terms" data-action="commission-terms">
            <option value="standard" ${this.fullOnly ? '' : 'selected'}>Standard · advance and partial pay</option>
            <option value="full" ${this.fullOnly ? 'selected' : ''}>Success only · fixed fee</option>
          </select></label>
          <p class="subtext">Switch terms to compare the same job. Success only pays zero on a partial result or failure. You cover all trip expenses.</p>` : ''}
        ${selectedOffice === 'shadow' ? this.outlawPanel(s) : ''}
        ${selectedOffice === 'surveyor' && ship.compartments.sensors < 60 ? `<p>Sensor condition ${ship.compartments.sensors}%. Scouting needs 50, survey 55 and prospecting 60. <button class="chip-btn" data-action="goto-tab" data-arg="ship">Ship repairs</button></p>` : ''}
        ${office ? `<p class="subtext">${money(office.fund)} available in the sector fund. Postings rotate every four days.</p>` : ''}
        ${careerCards ? `<ul class="contracts">${careerCards}</ul>` : '<p class="subtext">No open posting at this desk. Check the regional directory or the next rotation.</p>'}
        <details><summary>Regional job directory</summary><ul class="fleet-reports">${directory.map((row) => `<li><strong>${esc(row.type)}</strong> · ${esc(row.office)}
          ${row.port ? `· ${esc(systemById[row.port].short)} <button class="link-btn" type="button" data-action="company-port" data-arg="${esc(row.port)}">Show on chart</button>` : '· local desks throughout the sector'}</li>`).join('')}</ul></details>
      </details>` : ''}
      <p class="subtext">Jobs posted at this station. New ones appear every few days; higher reputation brings more and better-paid work. <em>Expected net</em> weighs the odds against wages and fuel for the trip.</p>
      <p class="subtext">Standing here: <strong>${esc(standingLabel(s.standingAt(s.ship.location)))}</strong> (${Math.round(s.standingAt(s.ship.location))}), pay ${signedPct((s.standingAt(s.ship.location) - 50) * REACH_RULES.payPerPoint)}.${s.rivalShareAt(s.ship.location) > 0 ? ` ${esc(RIVAL.name)} works these brokers too (about ${Math.round(s.rivalShareAt(s.ship.location) * 100)}% of the work) and may take the best job if you wait${s.standingAt(s.ship.location) >= REACH_RULES.preferredAt ? ', but as a preferred carrier the best one is held for you' : ''}.` : ''}</p>
      ${tenders}
      ${this.frontierDispatch(s, s.region)}
      <details class="desk-fold" id="public-listings" ${this.el('public-listings')?.open??(!quotes.some(x=>!x.q.blocker))?'open':''}><summary>All public postings · ${s.contractBoard.contracts.length}</summary>
      ${cards ? `<ul class="contracts">${cards}</ul>` : '<p>No regular jobs posted right now.</p>'}
      </details>
      </div>${companyCalls ? `<section class="panel"><h2>Company dispatch</h2>${companyCalls}</section>` : ''}`;
  }

  // ---------------------------------------------------------------- ship

  wingOrders(item, capital, carrier, action, args, blocked) {
    const mission = capital?.craft[item.id];
    if (!mission) return '';
    if (mission.phase) {
      const port = systemById[mission.to].short;
      const risky=mission.extension<mission.reserve;
      const extend = mission.extension < 0 ? 'Risk loss · hold one day' : risky ? 'Use reserve · hold one day' : 'Extend screen one day';
      const extra = `<button type="button" class="btn-secondary" data-action="${action}" data-arg="${args}wing-control|${esc(item.id)}|extend" ${blocked || mission.remaining >= 6 ? 'disabled' : ''}>${extend}</button>`;
      return `<div class="flight-orders">
        <p><strong>${esc(capital.launchLabels[mission.mission])} · ${esc(port)}</strong></p>
        <p class="subtext">Recovery day ${mission.until} · ${mission.surplus < 0 ? `Short ${-mission.surplus} return fuel`
          : `${mission.surplus} fuel projected at landing`}${mission.picked ? ` · ${mission.picked} survivors aboard` : ''}</p>
        <div class="sortie-fuel">
          <span>Burn <b>${mission.burn}/day</b></span>
          <span>Reserve <b>${mission.reserve}</b></span>
          ${mission.canRecall?`<span>Recall now <b>Day ${mission.recallDay} · ${mission.recallFuel} fuel left</b></span>`:''}
        </div>
        <div class="controls">
          ${mission.canRecall ? `<button type="button" class="btn-secondary" data-action="${action}" data-arg="${args}wing-control|${esc(item.id)}|recall" ${blocked ? 'disabled' : ''}>Recall to carrier</button>` : ''}
          ${mission.phase === 'on station' ? !risky ? extra :
            `<details class="sortie-risk"><summary>Risk another day</summary>
            <p>${mission.extension<0?'The craft will run out of fuel unless recalled early. The crew could be lost.':'Recovery will use the reserve.'} Projected landing fuel ${mission.extension}.</p>${extra}</details>` : ''}
        </div>
      </div>`;
    }
    if (!mission.options.length) return '<p class="subtext">No local targets within recovery range.</p>';
    const key = 'wing-target-' + carrier + '-' + item.id;
    const value = (option) => option.mission + '|' + option.id;
    const selected = mission.options.find((option) => value(option) === this.wingTargets.get(key))
      ?? mission.options.find((option) => !option.blocker) ?? mission.options[0];
    return `<div class="flight-orders">
      <label for="${esc(key)}">Flight order</label>
      <select id="${esc(key)}" data-action="wing-target" ${blocked ? 'disabled' : ''}>
        ${mission.options.map((option) => `<option value="${esc(value(option))}" ${option === selected ? 'selected' : ''}>${esc(capital.launchLabels[option.mission])} · ${esc(option.target)}</option>`).join('')}
      </select>
      <p class="subtext">On scene day ${selected.arrival} · Recovery day ${selected.recovery} · ${selected.fuel} fuel + ${selected.reserve} reserve${selected.deadline ? ` · Pod air through day ${selected.deadline}` : ''}</p>
      ${selected.blocker ? `<p class="subtext">${esc(selected.blocker)}</p>` : ''}
      <button type="button" class="btn-primary" data-action="${action}" data-arg="${args}wing-launch|${esc(item.id)}|${esc(value(selected))}" ${blocked || selected.blocker ? 'disabled' : ''}>Launch ${esc(capital.launchLabels[selected.mission])}</button>
    </div>`;
  }

  shipCompanyPanel(s, id = FLAGSHIP) {
    const v = s.watchView(id);
    if (!v) return '';
    const { h, cap, person, order, rate } = v;
    const button = (key, label, disabled = false) => `<button type="button" data-action="ship-watch" data-arg="${esc(id)}|${key}" class="btn-secondary btn-small" ${s.isOver || disabled ? 'disabled' : ''}>${esc(label)}</button>`;
    const labels = { service: 'Maintenance and mess', deck: 'Deck technicians' };
    return `<section class="contact-dispatch" aria-label="Ship’s company">
      <div class="panel-head"><h2>Ship’s company · ${v.total} aboard</h2><strong>${money(v.dayPay)}/day support pay</strong></div>
      <p>${v.named} named crew · ${h.service}/${cap.service} maintenance and mess · ${h.deck}/${cap.deck} flight deck · ${h.morale}% morale · ${h.quit} resigned</p>
      ${v.short ? `<p class="warning">Short watch · −${Math.round(v.short * .18)} points on contract odds · ${(1 + v.short * .02).toFixed(1)}× wear risk</p>` : ''}
      <p class="subtext">Full support pay ${money(v.full)}/day. Signing costs two days’ pay. ${v.docked ? 'Recruit volunteers in groups.' : 'Dock at a staffed port to sign or resupply.'}</p>
      <div class="controls">${v.jobs.filter(j => j.number).map(j => button(j.job, labels[j.job] + ' +' + j.number + ' · ' + money(j.cost), !v.docked || j.cost > s.company.cash)).join('')}</div>
      <h3>Mess and repair stores${rate ? ' · ' + Math.floor(Math.min(h.food, h.water) / rate) + ' days left' : ''}</h3>
      <p class="${rate && Math.min(h.food, h.water) < 3 * rate ? 'warning' : 'subtext'}">${h.food} food · ${h.water} water · ${rate} each per day · ${h.parts} spare parts. Separate from named crew voyage stores.</p>
      <p class="subtext">Supplied deck hands repair one damaged craft per day for one part, up to factory condition. Fleet carriers also need a fit technician posted. Automatic orders aim for seven days when below three. Limit ${money(MESS.autoLimit)} per day in port.</p>
      <div class="controls">${button('load', order?.total ? 'Load ' + order.lines.map(l => l.units + ' ' + l.good).join(', ') + ' · ' + money(order.total) : 'Load up to 14 days', !order?.total || order.total > s.company.cash)}
      ${button('auto', h.auto ? 'Stop automatic orders' : 'Enable automatic orders')}</div>
      <h3>Watch terms · ${WATCHES[h.policy].label}</h3>
      <p class="subtext">Long rotations cut payroll but depress morale. At 25% or below, people quit in port.</p>
      <div class="controls">${Object.entries(WATCHES).map(([key, w]) => button(key, w.label + ' · ' + money(w.pay) + '/hand + 3 on deck', h.policy === key)).join('')}</div>
      ${person ? `<h3>Captain’s recommendation</h3><p>${esc(person.name)} · ${esc(person.archetype)} · ${money(v.nomineePay)}/day · engineering ${person.attributes.engineering} · navigation ${person.attributes.navigation}</p>
      <p class="subtext">Moves one maintenance hand into a named berth. ${v.canPromote ? '' : 'Dock and free a berth. Duplicate names must be passed over.'}</p>
      <div class="controls">${button('promote', 'Promote to roster', !v.canPromote)}${button('pass', 'Pass this review')}</div>` : `<p class="subtext">Captain’s review · ${h.watches}/${MESS.review} paid, supplied days with maintenance hands and morale of at least 60%.</p>`}
    </section>`;
  }

  watchEstimate(design) {
    const cap = COMPLEMENTS[design?.frame];
    if (!cap) return '';
    return `<p class="subtext">Beyond named berths · ${cap.service} maintenance and mess + ${cap.deck} deck hands. Regular watch ${money(cap.service * 9 + cap.deck * 12)}/day plus ${Math.ceil((cap.service + cap.deck) / MESS.perLot)} food and water each. Hire separately after delivery.</p>`;
  }

  civicPanel(colony, control) {
    return `<section aria-label="Colony charter"><h3>Colony charter · ${colony.approval}% approval</h3>
      <p>${colony.immigrants} independent arrivals · ${colony.departed} departures</p>
      <p class="subtext">Every seven days up to three settlers can arrive with open borders, spare housing, medicine, three days of food and water, healthy services and 65% approval. Below 31%, residents leave. Paced arrivals admit one per week after a clear week, 75% approval and seven days of food and water plus three clinic visits in reserve. Confirmed landings stand.</p>
      <p class="subtext">Tax comes from resident workers’ orbital pay and reduces the weekly station bill. Extended shifts save money. High taxes and long hours erode support.</p>
      ${Object.entries(policies).map(([field, choices]) => `<div class="controls">${Object.entries(choices).map(([key,label]) => control('colony-' + field + '|' + key, (colony[field] === key ? '✓ ' : '') + label, colony[field] === key ? 'In force' : null)).join('')}</div>`).join('')}
    </section>`;
  }

  assetButton(key, title = 'View profile') {
    return `<button type="button" class="link-btn" data-action="asset-profile" data-arg="${esc(key)}">${esc(title)}</button>`;
  }

  flightDeckPanel(s, carrier = FLAGSHIP) {
    const view = s.getFlightDeckView(carrier);
    if (!view) return '';
    const remote = carrier !== FLAGSHIP;
    const host = remote ? s.getFleetShip(carrier).ship : s.ship;
    const action = remote ? 'fleet-deck' : 'fleet-command';
    const args = remote ? carrier + '|' : '';
    const shop = Array.from(this.el(remote ? 'panel-fleet' : 'panel-ship').querySelectorAll('.flight-shop')).find((item) => item.dataset.carrier === carrier);
    const blocked = s.isOver || s.hasBlockingEvent || s.pendingCombat || s.pendingFleetCall || (remote && (host.travelPlan || s.taskFleetFor(carrier)?.run));
    const roster=remote?s.getFleetShip(carrier).crew:s.company.crew;
    const portraits=(item)=>{
      const members=item.fleetId?s.getFleetShip(item.fleetId)?.crew??[]:roster;
      return item.manifest.map(({role,name})=>{
        const m=members.find(person=>person.name===name);
        if(!m)return '';
        return `<div class="wing-crew">${avatar(m,44,s.getCrewAge(m).age)}
          <div><b>${esc(name)}</b><small>${role==='pilot'?'Pilot':'Systems'} · ${Math.round(m.fatigue??0)}% fatigue</small></div></div>`;
      }).join('');
    };
    const purchase = view.offers.map((item) => `<article class="flight-craft">
      ${smallCraftProfile(item, item.name)}
      <h3>${esc(item.name)}</h3><p>${esc(item.description)}</p>
      <p class="subtext">${item.seats} ${item.seats === 1 ? 'seat' : 'seats'} · ${esc(item.role)}</p>
      <button type="button" class="btn-secondary" data-action="${action}" data-arg="${args}buy-craft|${item.id}"
        ${blocked || item.blocker ? 'disabled' : ''}>Order · ${item.buildDays} days · ${money(item.price)}</button>
      ${item.blocker ? `<p class="subtext">${esc(item.blocker)}</p>` : ''}
    </article>`).join('');
    const rack = view.craft.map((item) => {
      const berth = item.state === 'berthed';
      const mission = view.capital?.craft[item.id];
      const spec = smallCraftOf(item);
      const ready = !item.blocker && !blocked;
      return `<article class="flight-craft" aria-label="${esc(item.name)}">
        ${smallCraftProfile(spec, item.name, item.hull)}
        <h3>${esc(item.name)}</h3>
        ${berth ? this.assetButton('bay/' + carrier + '/' + item.id) : item.port ? this.assetButton('ship/' + host.hangar.craft.find(c => c.id === item.id).fleetId) : ''}
        <p class="subtext">${esc(item.type)} · ${esc(item.registry)} · ${mission?.phase ? esc(mission.phase) : berth ? 'In its rack' : item.port
          ? `${item.underway ? 'Flying to' : 'Docked at'} ${esc(systemById[item.port].name)}` : 'Away from the company'}</p>
        ${item.hull !== null ? `<div class="wing-bars"><label>Hull ${item.hull}%<meter min="0" max="100" low="45" high="75" optimum="100" value="${item.hull}"></meter></label>
         <label>Fuel ${item.fuel}/${item.fuelCapacity}<meter min="0" max="${item.fuelCapacity}" low="6" high="15" optimum="${item.fuelCapacity}" value="${item.fuel}"></meter></label></div>` : ''}
        ${portraits(item)}
        ${berth && !mission?.phase ? `<div class="dispatch-fields">
          ${item.assignments.map(({ role, name, candidates }) => `<label>${role === 'pilot' ? 'Pilot' : 'Systems seat'}
            <select data-action="flight-seat" data-carrier="${esc(carrier)}" data-craft="${esc(item.id)}" data-role="${role}" ${blocked ? 'disabled' : ''}>
              <option value="">Unassigned</option>${candidates.map((crew) => `<option value="${esc(crew.name)}"
                ${crew.blocker && crew.name !== name ? 'disabled' : ''} ${crew.name === name ? 'selected' : ''}>${esc(crew.name)}${crew.blocker ? ` · ${esc(crew.blocker)}` : ''}</option>`).join('')}
            </select></label>`).join('')}
        </div>` : ''}
        ${this.wingOrders(item, view.capital, carrier, action, args, blocked)}
        <div class="controls">
          ${remote || (berth && view.capital) ? '' : `<button type="button" class="btn-primary" data-action="fleet-command" data-arg="${berth ? 'launch-craft' : 'recover-craft'}|${esc(item.id)}" ${ready ? '' : 'disabled'}>${berth ? 'Unberth with crew' : 'Recover into rack'}</button>`}
          ${berth && !mission?.phase ? `<button type="button" class="btn-secondary" data-action="${action}" data-arg="${args}fuel-craft|${esc(item.id)}" ${blocked || !item.transfer ? 'disabled' : ''}>Transfer fuel${item.transfer ? ` · +${item.transfer}` : ''}</button>` : ''}
          ${item.rendezvous?.blocker ? `<span class="subtext">Tier 1 · Bring the carrier to ${esc(systemById[item.port].name)} for pickup.</span>` : ''}
          ${item.rendezvous && !item.rendezvous.blocker ? item.rendezvous.ordered
            ? `<span class="subtext">Rendezvous ordered at ${esc(systemById[item.rendezvous.port].short)}</span>`
            : `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="rendezvous-craft|${esc(item.id)}" ${blocked ? 'disabled' : ''}>Rendezvous at ${esc(systemById[item.rendezvous.port].short)}</button>` : ''}
          ${item.fleetId ? `<button type="button" class="btn-ghost" data-action="show-on-chart" data-arg="${esc(item.groupId ?? item.fleetId)}" data-region="${esc(systemById[item.port].region)}">Show on chart</button>` : ''}
          ${item.service?.cost ? `<button type="button" class="btn-secondary" data-action="${action}" data-arg="${args}service-craft|${esc(item.id)}" ${blocked || item.service.cost > s.company.cash ? 'disabled' : ''}>Service · ${money(item.service.cost)}</button>` : ''}
          ${item.sale !== null ? `<button type="button" class="btn-ghost" data-action="sell-deck-craft" data-arg="${esc(item.id)}|${esc(carrier)}" ${blocked ? 'disabled' : ''}>Sell · ${money(item.sale)}</button>` : ''}
        </div>
        ${item.blocker && !mission ? `<p class="subtext">${esc(item.blocker)}${berth && /crew|Pilot|Systems seat/.test(item.blocker)
          ? ' <button type="button" class="link-btn" data-action="goto-tab" data-arg="crew">View crew</button>' : ''}</p>` : ''}
      </article>`;
    }).join('');
    return `<section class="panel flight-deck" aria-label="${esc(host.name)} flight deck">
      <div class="panel-head"><h2>Flight deck</h2>${view.refit ? `<span class="subtext">${view.craft.length + view.orders.length}/${view.limit} racks reserved</span>` : ''}</div>
      ${view.refit ? `<p class="subtext">${view.capital ? 'The carrier holds position during local flights. Recover the wing before moving or crossing a gate.' : remote ? 'Assign pilots from this carrier’s crew. Launch its craft when it joins your flagship in combat.' : 'Flints and Gulls stay in their home system. Recover them before any intersystem trip or keep them in the rack for combat sorties.'}</p>
        ${view.capital ? `<div class="dispatch-fields">
          ${view.capital.staff.map((post) => `<label>${esc(post.name)}
            <select data-action="flight-post" data-carrier="${esc(carrier)}" data-role="${esc(post.id)}" ${blocked ? 'disabled' : ''}>
              <option value="" ${view.capital.airborne ? 'disabled' : ''}>Unassigned</option>${post.candidates.map((crew) => `<option value="${esc(crew.name)}" ${crew.name === post.assigned ? 'selected' : crew.blocker ? 'disabled' : ''}>${esc(crew.name)}${crew.blocker ? ` · ${esc(crew.blocker)}` : ''}</option>`).join('')}
            </select></label>`).join('')}
          </div>
          ${view.capital.blocker ? `<p class="subtext">${esc(view.capital.blocker)}</p>` : ''}
          ${view.capital.reports.length ? `<details class="flight-log" open><summary>Recent flight reports</summary><ul>${view.capital.reports.map((row) =>
            `<li><strong>Day ${row.day} · ${esc(row.name)}</strong> · ${esc(row.text)}</li>`).join('')}</ul></details>` : ''}` : ''}
        ${rack ? `<div class="flight-grid">${rack}</div>` : ''}
        ${view.orders.map(o => `<p><strong>${esc(o.name)}</strong> · Paid · ${esc(o.port)} · ${o.due > s.day ? 'Ready day ' + o.due : 'Return here to collect'}</p>`).join('')}
        ${view.craft.length + view.orders.length < view.limit ? `<details class="flight-shop" data-carrier="${esc(carrier)}" ${(shop?.open ?? !view.craft.length) ? 'open' : ''}><summary>Available compact craft</summary><div class="flight-grid">${purchase}</div></details>` : ''}`
        : `<p>Add ${view.limit} compact craft rack${view.limit === 1 ? '' : 's'} alongside the skiff berth at a shipyard.</p>
          <button type="button" class="btn-primary" data-action="fleet-command" data-arg="refit-deck" ${blocked || view.refitBlocker ? 'disabled' : ''}>Fit flight deck · ${money(view.refitCost)}${view.refitDays ? ` · ${view.refitDays}d` : ''}</button>
          ${view.refitBlocker ? `<p class="subtext">${esc(view.refitBlocker)}</p>` : ''}`}
    </section>`;
  }

  fittingCards(s, entry = null) {
    const ship = entry?.ship ?? s.ship;
    const nearby = entry ? s.canMeetFleetShip(entry) : !ship.travelPlan;
    const catalog = Object.entries(MODULES).map(([id, mod]) => ({ id, mod, quote: s.getModuleOffer(id, entry) }));
    return catalog.filter(({ quote }) => quote.installed || (nearby && quote.local)).map(({ id, mod, quote }) => {
      const action = quote.installed ? 'sell' : 'install';
      const arg = entry ? action + '|' + entry.id + '|' + id : id;
      const button = entry ? 'fleet-module' : quote.installed ? 'sell-module' : 'buy-module';
      const blocked = s.guard() || (quote.installed ? (!nearby || !systemById[ship.location].yard) : quote.blocker);
      return `<div class="module ${quote.installed ? 'module--owned' : ''}">
        <div class="module-head">${utilityIcon(id)}<strong>${esc(mod.name)}</strong>${quote.installed ? '<span class="tag tag--good">Installed</span>' : `<span class="module-price">${money(quote.price)}</span>`}</div>
        <p class="subtext">Tier ${quote.tier} · ${esc(quote.family ?? 'Utility')}${quote.black && !quote.installed ? ` · Shadow stock · Patrol heat +${quote.heat}` : mod.seller ? ` · ${esc(mod.seller)}` : ''}</p>
        <p>${esc(mod.blurb)}</p>
        <button type="button" class="btn-secondary btn-small" data-action="${button}" data-arg="${esc(arg)}" ${blocked ? 'disabled' : ''}>
          ${quote.installed ? `Remove and sell · ${money(quote.resale)}` : `Install ${esc(mod.name)}`}</button>
        ${!quote.installed && quote.blocker ? `<p class="subtext">${esc(quote.blocker)}</p>` : ''}
      </div>`;
    }).join('');
  }

  shipRecord(s, ship, id) {
    const age = Math.floor(shipAge(ship, s.day));
    return `<details class="ship-record">
      <summary>${shipBadge(ship)} Ship record · ${ship.jumps ?? 0} jumps · ${ship.totalMissionsCompleted ?? 0} completed jobs</summary>
      <p class="subtext">${age ? `${age} years in service · ` : ''}${ship.repairsPerformed ?? 0} recorded repairs${ship.ownerNote ? ` · ${esc(ship.ownerNote)}` : ''}</p>
      <form data-ship-record>
        <input type="hidden" name="id" value="${esc(id)}">
        <label>Ship name <input name="name" required maxlength="40" value="${esc(ship.name)}"></label>
        ${coloursForm(ship)}
        <label>Captain’s note <input name="note" maxlength="160" value="${esc(ship.ownerNote ?? '')}" placeholder="A detail you want to remember"></label>
        <button type="submit" class="btn-secondary" ${s.isOver ? 'disabled' : ''}>Save ship record</button>
      </form>
      ${ship.historyLog?.length ? `<ul class="log-mini">${ship.historyLog.slice(0, 6).map((event) => `<li>${esc(event)}</li>`).join('')}</ul>` : ''}
    </details>`;
  }

  renderShip(s, m) {
    const { ship } = s;
    const docked = !ship.travelPlan;
    const here = s.currentSystem;
    const bay = s.getHangarView();
    const skiffEntry=bay?.state==='deployed'?s.getFleetShip(s.ship.hangar.fleetId):null;
    const skiffBook=skiffEntry?.totals??s.ship.hangar?.accounts?.totals;
    const skiffRecent=skiffEntry&&historyView(skiffEntry.ship,s.day);
    const compartments = Object.entries(ship.compartments).sort(([a], [b]) => (a === 'hull' ? -1 : b === 'hull' ? 1 : 0)).map(([k, v]) => `
      <div class="comp-row"><span>${esc(COMPARTMENT_LABELS[k] ?? k)}${['hull', 'engines', 'lifeSupport', 'reactor'].includes(k) ? ' <b title="Critical system">★</b>' : ''}</span>${bar(v, { color: conditionColor(v) })}<span class="comp-val">${v}%</span></div>`).join('');

    const repairBtns = ['HULL', 'CRITICAL', 'SENSORS', 'INDUSTRIAL', 'WEAPONS', 'SUPPORT', 'ALL'].map((scope) => {
      const q = m.repairQuotes[scope];
      const affordable = Math.min(q.fullCost, q.points * q.costPerPoint);
      const disabled = !docked || q.damage === 0 || q.points === 0 || s.isOver;
      return `<button type="button" data-action="repair" data-arg="${scope}" ${disabled ? 'disabled' : ''} class="${scope === 'ALL' ? 'btn-secondary' : ''}">${REPAIR_LABELS[scope]}<small>${q.damage === 0 ? 'nothing to fix' : `${money(affordable)} · ${q.days}d${affordable < q.fullCost ? ' · partial repair' : ''}`}</small></button>`;
    }).join('');

    const slotsUsed = (ship.modules ?? []).length;
    const fittings = Object.entries(MODULES);
    const modules = this.fittingCards(s);

    const distantFittings = fittings.filter(([id, mod]) => !s.hasModule(id) && mod.yard && !s.getModuleOffer(id).local);
    const fieldFit = fittings.some(([, mod]) => (mod.yard === here.id && mod.fieldInstall) || mod.black?.port === here.id);
    const sources = describeModifierSources(s).map((row) => `<li><strong>${esc(row.source)}</strong>: ${Object.entries(row.effects).map(([k, v]) => esc(formatEffect(k, v))).join(', ')}</li>`).join('');
    const modeInfo = { LOW: 'Slower, uses 30% less fuel, crew tire less, fewer incidents, 5% less pay.', NORMAL: 'Standard speed, fuel and risk.', HIGH: '20% faster, 10% more pay, but 50% more fuel, 60% more fatigue and more incidents.' };

    this.el('panel-ship').innerHTML = `
      ${manifestPanel(s)}
      ${bay ? `<section class="panel hangar-controls" aria-label="Derelict hangar">
        <div class="panel-head"><h2>Hangar</h2>${bay.state === 'berthed' ? this.assetButton('bay/flagship/skiff', 'Skiff profile') : ''}<span class="subtext">${bay.state === 'berthed' ? '1/1 berth occupied' : 'Berth open'}</span></div>
        <p>${bay.state === 'empty' ? 'The skiff was sold.' : `<strong>${esc(bay.name)}</strong> · ${bay.state === 'berthed' ? 'aboard '+esc(s.ship.name) : bay.port
          ? `${bay.underway ? 'en route to' : 'docked at'} ${esc(systemById[bay.port].name)}` : 'away from the company'}`}</p>
        ${bay.state!=='empty'?`<p class="subtext">${SKIFF.minCrew} crew minimum · ${SKIFF.cargoCapacity} base hold · ${Math.round(SKIFF.contractScale*100)}% base contract rate. Check actual job pay before assigning a regular watch.</p>
        ${skiffBook?`<p>Skiff receipts ${money(skiffBook.income)} · costs ${money(skiffBook.costs)} · <strong class="${skiffBook.income<skiffBook.costs?'warning':'good'}">${signed(skiffBook.income-skiffBook.costs)} lifetime operating net</strong></p>`:''}
        ${skiffRecent?`<p>Last ${skiffRecent.days} days · ${signed(skiffRecent.net)}. ${skiffRecent.net<0?'Review assignments or bring her alongside. Berthing returns her crew to flagship payroll.':''} Formation payments are separate.</p>`:''}`:''}
        ${bay.state === 'empty' ? '' : `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="${bay.state === 'berthed' ? 'unberth-skiff' : 'berth-skiff'}"
          ${bay.blocker || s.isOver ? 'disabled' : ''}>${bay.state === 'berthed' ? 'Unberth skiff' : 'Recover skiff into hangar'}</button>
          ${bay.blocker ? `<p class="subtext">${esc(bay.blocker)}</p>` : bay.state === 'berthed'
            ? '<p class="subtext">The skiff can take independent or fleet orders once you appoint a crew.</p>' : '<p class="subtext">The skiff’s crew comes aboard when you berth it.</p>'}`}
      </section>` : ''}
      ${this.shipCompanyPanel(s)}
      ${this.flightDeckPanel(s)}
      <div class="ship-grid">
        <div class="panel">
          <div class="panel-head"><h2>${esc(ship.name)}</h2>${this.assetButton('ship/flagship')}<span class="subtext">${esc(ship.registry ?? '')} · ${esc(ship.hullClass ?? '')}</span></div>
          ${shipProfile(shipLook(ship), { condition: ship.integrity, label: `${ship.name} side view`, seed: ship.registry ?? ship.name })}
          ${installedView(ship)}
          ${shipSchematic(ship)}
          <div class="ship-facts">
            <div><span>Fuel</span><strong>${ship.fuel}/${m.fuelCapacity}</strong></div>
            <div><span>Burn</span><strong>${m.jumpFuelCost} launch + ${m.dailyFuelBurn}/day</strong></div>
            <div><span>Speed</span><strong>×${s.getSpeed().toFixed(2)}</strong></div>
            ${s.getShipPower() ? `<div><span>Live reactor · demand / output</span><strong>${s.getShipPower().demand}/${s.getShipPower().output}</strong></div>` : ''}
            <div><span>Cargo</span><strong>${s.getCargoCapacity()}</strong></div>
            <div><span>Named crew</span><strong>${s.company.crew.length} (min ${ship.minCrew}, max ${ship.maxCrew})</strong></div>
            <div><span>Upgrades</span><strong>${slotsUsed}/${ship.utilitySlots} slots</strong></div>
            <div title="${esc(combatTitle(s))}"><span>Combat rating</span><strong>${s.getCombatRating()}</strong></div>
          </div>
          <label class="mode-select">Operation mode
            <select data-action="set-mode" ${ship.travelPlan ? 'disabled title="Locked in until you dock"' : ''}>${['LOW', 'NORMAL', 'HIGH'].map((mode) => `<option value="${mode}" ${ship.operationMode === mode ? 'selected' : ''}>${mode}</option>`).join('')}</select>
          </label>
          <p class="subtext">${esc(modeInfo[ship.operationMode])}</p>
          <h3>Quirks</h3>
          <div class="tags">${(ship.quirks ?? []).map((q) => `<span class="tag">${esc(q)}</span>`).join('') || '<span class="subtext">None.</span>'}</div>
          ${ship.design ? `<h3>Design</h3>${ship.design.pattern ? '<p>Company drawings · '+Object.values(ship.design.pattern).map(p=>esc(p.name)).join(' · ')+'</p>' : ''}<div class="tags">${designOptions(ship.design).map((o) => `<span class="tag tag--trait" title="${esc(o.blurb)}">${esc(o.name)}</span>`).join('')}</div>` : ''}
          ${this.flightStores(s, ship, FLAGSHIP)}
          ${this.shipRecord(s, ship, FLAGSHIP)}
          <p class="subtext">Want a different ship? See the <button type="button" class="link-btn" data-action="goto-tab" data-arg="shipyard">Shipyard</button>.</p>
        </div>
        <div class="panel">
          <h2>Systems</h2>
          <div class="comp-list">${compartments}</div>
          <h3>Dockyard ${docked ? `at ${esc(here.short)}` : '<span class="subtext">(dock to use)</span>'}</h3>
          <p class="subtext">Repair rate here: ${money(m.repairQuotes.HULL.costPerPoint)} per point${m.repairQuotes.HULL.engineer ? `, with ${esc(m.repairQuotes.HULL.engineer.name)} supervising` : ''}.</p>
          <div class="controls">
            <button type="button" data-action="refuel" ${!docked || ship.fuel >= m.fuelCapacity || s.isOver ? 'disabled' : ''}>Refuel<small>${refuelLabel(s, m, true)} at ${money(s.fuelPriceAt(here.id))}/unit</small></button>
            ${repairBtns}
          </div>
          ${docked && ship.fuel < m.fuelCapacity ? `<div class="controls">
            <label>Fuel units <input id="refuel-units" type="number" min="1" step="1" max="${Math.floor(m.fuelCapacity - ship.fuel)}" ${s.isOver ? 'disabled' : ''}></label>
            <button type="button" class="btn-secondary" data-action="refuel-custom" ${s.isOver ? 'disabled' : ''}>Buy fuel</button>
          </div>` : ''}
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Ship fittings</h2><span class="subtext">${docked && here.yard ? `${esc(here.short)} shipyard.` : docked && fieldFit ? `Field fittings at ${esc(here.short)}.` : 'Dock at a seller for installation.'} ${slotsUsed}/${ship.utilitySlots} slots used.</span></div>
        <div class="modules">${modules}</div>
        ${distantFittings.length ? `<details class="chart-stations"><summary>Fittings at other ports</summary><ul>${distantFittings.map(([id, mod]) =>
          `<li><span>${esc(mod.name)} · Tier ${mod.tier ?? 1} · ${money(mod.price)}${s.getModuleOffer(id).access ? `<br><small>${esc(s.getModuleOffer(id).access)}</small>` : ''}</span>
            <button type="button" class="link-btn" data-action="company-port" data-arg="${esc(mod.yard)}">${esc(systemById[mod.yard].short)}</button></li>`).join('')}</ul></details>` : ''}
      </div>
      <div class="panel">
        <h2>Where your bonuses come from</h2>
        <ul class="sources">${sources || '<li class="subtext">No modifiers yet.</li>'}</ul>
      </div>`;
  }

  // ------------------------------------------------------------ shipyard

  // The money side of a ship deal, with Finance / Pay cash buttons.
  dealHtml(q, { action, arg, cashLabel = 'Pay cash' }) {
    const rows = [
      ['Price', money(q.price)],
      ...(q.paid ? [['Deposit already paid', `−${money(q.paid)}`]] : []),
      ['Trade-in of your ship', `−${money(q.tradeIn)}`],
      ...(q.owed ? [['Still owed on your ship', `+${money(q.owed)}`]] : [])
    ];
    const financeNote = q.principal > 0
      ? `${money(q.downPayment)} down, then a ${money(q.principal)} loan at ${money(q.weeklyPayment)}/week`
      : q.cashBack > 0 ? `The trade-in covers it: you get ${money(q.cashBack)} back` : `${money(q.downPayment)} down, nothing borrowed`;
    return `<div class="deal">
      ${rows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><strong>${v}</strong></div>`).join('')}
      <div class="kv kv--total"><span>Cash to own it outright</span><strong>${money(q.cashOutright)}</strong></div>
      <p class="subtext">${esc(financeNote)}.</p>
      <div class="controls">
        <button type="button" class="btn-primary" data-action="${action}" data-arg="${esc(arg)}|finance" ${q.financeBlocker ? 'disabled' : ''}>Finance</button>
        <button type="button" data-action="${action}" data-arg="${esc(arg)}|cash" ${q.outrightBlocker ? 'disabled' : ''}>${esc(cashLabel)}</button>
      </div>
      ${q.financeBlocker && q.outrightBlocker ? `<p class="subtext warn-text">${esc(q.financeBlocker === q.outrightBlocker ? q.financeBlocker : `${q.financeBlocker} ${q.outrightBlocker}`)}</p>` : q.financeBlocker ? `<p class="subtext">Finance: ${esc(q.financeBlocker)}</p>` : ''}
    </div>`;
  }

  fleetDealHtml(q, { action, arg }) {
    const loanNote = q.principal > 0
      ? `${money(q.downPayment)} down; ${money(q.principal)} goes on your loan, which becomes ${money(q.newBalance)} at ${money(q.weeklyPayment)}/week${q.currentWeekly ? ` (now ${money(q.currentWeekly)})` : ''}`
      : 'Nothing to borrow';
    const blocked = q.financeBlocker && q.outrightBlocker;
    return `<details class="fleet-deal">
      <summary>Or keep your ship and add this one to your fleet</summary>
      <div class="kv"><span>Cash to own it outright</span><strong>${money(q.due)}</strong></div>
      <p class="subtext">${esc(loanNote)}. Appoint a captain from your crew or hire one at the port.</p>
      <div class="controls">
        <button type="button" class="btn-secondary" data-action="${action}" data-arg="${esc(arg)}|finance" ${q.financeBlocker ? 'disabled' : ''}>Add to fleet: finance</button>
        <button type="button" class="btn-secondary" data-action="${action}" data-arg="${esc(arg)}|cash" ${q.outrightBlocker ? 'disabled' : ''}>Add to fleet: pay cash</button>
      </div>
      ${blocked ? `<p class="subtext warn-text">${esc(q.financeBlocker === q.outrightBlocker ? q.financeBlocker : `${q.financeBlocker} ${q.outrightBlocker}`)}</p>` : q.financeBlocker ? `<p class="subtext">Finance: ${esc(q.financeBlocker)}</p>` : ''}
    </details>`;
  }

  statLine(stats, design) {
    const pctDelta = (v, invert = false) => { const p = Math.round((v - 1) * 100); if (!p) return 'standard'; const good = invert ? p < 0 : p > 0; return `<span class="${good ? 'good' : 'bad'}">${p > 0 ? '+' : ''}${p}%</span>`; };
    return `<div class="ship-facts ship-facts--compact">
      <div><span>Named crew</span><strong>${stats.minCrew}–${stats.maxCrew}</strong></div>
      <div><span>Cargo</span><strong>${stats.cargoTotal}</strong></div>
      <div><span>Fuel</span><strong>${stats.fuelCapacity} (${stats.dailyFuel}/day)</strong></div>
      <div><span>Base job rate</span><strong>×${stats.contractScale.toFixed(2)}</strong></div>
      <div><span>Speed</span><strong>${pctDelta(stats.speed)}</strong></div>
      <div><span>Fuel use</span><strong>${pctDelta(stats.fuelUse, true)}</strong></div>
      <div><span>Hull damage</span><strong>${pctDelta(stats.damage, true)}</strong></div>
      <div><span>Upgrade slots</span><strong>${stats.utilitySlots}</strong></div>
      <div><span>Weapons</span><strong>${stats.hasWeapons ? 'Yes' : '<span class="bad">None</span>'}</strong></div>
      ${towCapacity(design) ? `<div><span>Tow rating</span><strong>${towCapacity(design)}</strong></div>` : ''}
    </div>`;
  }

  outcomePanel(q, costs) {
    const { partial, partialChance, failureChance, upside, strikeChance, patrolFine, caughtFine } = q.outcomes;
    costs += patrolFine;
    const item = (prob, label, payout) => prob ? `<li><span>${prob}% · ${label}</span><b class="${payout >= costs ? 'good' : 'bad'}">${signed(payout - costs)}</b></li>` : '';
    return `<details class="outcome-ledger"><summary>Possible outcomes · ${failureChance}% failure</summary>
      <ul>${item(q.chance,'Full success',q.payout)}${item(partialChance,'Partial',partial)}${item(failureChance,'Failure',q.advance-caughtFine)}</ul>
      ${upside ? `<p class="good">${strikeChance ? 'On success, a '+Math.round(100*strikeChance)+'% chance of a strike worth an extra ' : 'On success, the grade can add up to '}${money(upside)}. Excluded from the estimate.</p>` : ''}
      ${q.outcomes.scale ? '<p>Specialist rate ×' + q.outcomes.scale.toFixed(2) + ' on posted pay. Hunts and escorts reward batteries and combat support. Riskier escorts pay for endurance. Exploration rewards sensors and probes, with labs for surveys and prospecting or comfort berths for scouting.</p>' : ''}
      <small>After listed expenses and quoted fines, before other incidents or repairs. Odds can change en route.</small></details>`;
  }

  yardComparisonPanel(s, design) {
    const view = yardComparison(s, { design, alternate: this.yardPinned, selection: this.yardCompareTo, contractId: this.yardContract });
    if (!view) return '';
    const { offer, offers, compareTo, presets, market, quotes, wage } = view;
    const option = (id, selected, label) => `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(label)}</option>`;
    const moneyRow = (label, value) => `<div class="kv"><span>${label}</span><strong>${money(value)}</strong></div>`;
    const netRow = (label, value) => `<div class="kv"><span>${label}</span><strong class="${value < 0 ? 'bad' : 'good'}">${signed(value)}</strong></div>`;
    const [first, second] = quotes;
    let summary = '';
    if (second && !first.blocker && !second.blocker) {
      const [high, low] = first.dailyNet >= second.dailyNet ? [first,second] : [second,first];
      const gain = high.dailyNet - low.dailyNet;
      const premium = high.price - low.price;
      const reason = high.dailyNet <= 0 ? 'Neither build covers this run on average.'
        : gain === 0 ? 'Both builds earn the same daily margin to the nearest GT.'
        : esc(high.name) + ' earns ' + money(gain) + ' more per day on this job. '
          + (premium > 0 ? 'The higher price takes about ' + Math.ceil(premium/gain) + ' days of similar work to recover.'
            : premium < 0 ? 'It also costs ' + money(-premium) + ' less.' : 'Both cost the same.');
      summary = '<p class="yard-verdict">' + reason + '</p>';
    }
    const report = quotes.map((q) => `<article class="yard-compare__quote">
      <h3>${esc(q.name)}</h3>
      ${shipProfile(q.design, {label:q.name, seed:q.name})}
      <p class="subtext">${money(q.price)} purchase · ${q.crew} projected crew at ${money(q.dailyPay)}/day</p>
      ${q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : `
        <p class="subtext">Outbound ${q.out.days}d · return ${q.back.days}d · turnaround 1d · ${q.out.chance}% full success</p>
        ${moneyRow('Full payout', q.out.payout)}
        ${moneyRow('Expected payout', q.out.expected)}
        ${moneyRow('Round-trip expenses', q.expenses)}
        ${netRow('Expected operating profit', q.operatingNet)}
        ${netRow('Profit on full success', q.successNet)}
        ${netRow('Expected per day', q.dailyNet)}
        ${this.outcomePanel(q.out, q.expenses)}
        <details class="yard-stress"><summary>Could this ship pay for itself?</summary>
          <p>${q.paybackTrips ? q.paybackTrips + ' equivalent trips to recover the cash price, assuming the same rate, no repairs and no financing.' : 'At this margin, repeating the work will never recover the purchase price.'}</p>
          ${netRow('Two days late · fuel +25%', q.delayedNet)}
          <small>Two extra days of payroll and docking at the destination. No late penalty included.</small>
        </details>
        <details>
          <summary>Route and expenses</summary>
          <p class="subtext">Return ${[q.back.legs[0].from, ...q.back.stops].map((port) => esc(systemById[port].short)).join(' → ')}.</p>
          ${netRow('Expected profit before return', q.operatingNet + q.returnExpenses)}
          ${moneyRow('Turnaround and return cost', q.returnExpenses)}
          ${moneyRow('Fuel outbound', q.costs.outboundFuel)}
          ${moneyRow('Fuel returning empty', q.costs.returnFuel)}
          ${moneyRow('Payroll', q.costs.payroll)}
          ${moneyRow('Tolls', q.costs.tolls)}
          ${moneyRow('Docking', q.costs.berths)}
          ${q.costs.escort ? moneyRow('Market escort hire', q.costs.escort) : ''}
          ${q.costs.supplies ? moneyRow('Provisions and consumables', q.costs.supplies) : ''}
        </details>`}
      <details>
        <summary>Financing as an additional ship</summary>
        ${moneyRow('Down payment', q.finance.down)}
        ${moneyRow('New company payment per week', q.finance.weekly)}
        ${moneyRow('Added payment per week', q.finance.addedWeekly)}
        ${q.blocker ? '' : netRow('Expected profit after added payment', q.financedNet)}
        ${q.finance.blocker ? `<p class="subtext">${esc(q.finance.blocker)}</p>` : ''}
      </details>
    </article>`).join('');
    return `<section class="panel" aria-labelledby="yard-compare-title">
      <h2 id="yard-compare-title">Compare builds on live contracts</h2>
      ${!offer ? '<p>There are no posted contracts at this yard today.</p>' : `
        <div class="yard-compare__grid designer__form">
          <label>Posted contract<select id="yard-compare-contract" data-action="yard-compare-contract">${offers.map(({ contract }) =>
            option(contract.id, offer.contract.id, contract.type + ' · ' + contract.description)).join('')}</select></label>
          <label>Compare with<select id="yard-compare-build" data-action="yard-compare-build">
            ${this.yardPinned ? option('pinned', compareTo, this.yardPinned.name) : ''}
            <optgroup label="Custom presets">${presets.map(([id, spec]) => option(id, compareTo, spec.name)).join('')}</optgroup>
            ${market.length ? `<optgroup label="Used ships at this yard">${market.map((ship) => option(ship.id, compareTo, ship.name + ' · ' + SHIP_CLASSES[ship.classId].name)).join('')}</optgroup>` : ''}
          </select></label>
        </div>
        <p class="subtext">${esc(offer.source)} · Posted through day ${offer.contract.expiryDay}. This is a quote for today’s work. The offer can expire before delivery.</p>
        ${offer.hire ? `<p class="subtext">This quote includes hired cover at ${money(offer.hire)}.</p>` : ''}
        ${offer.contract.cargoUnits ? '<p class="subtext">A fleet ship needs the standing route to run tenders.</p>' : ''}
        ${summary}<div class="yard-compare__grid">${report}</div>
        <p class="subtext">Forecast assumes a fresh crew at ${money(wage)}/day per hand before company pay scales, an empty hold and no return cargo. Repairs, incidents and time between jobs can change what you keep.</p>`}
    </section>`;
  }

  fleetAcquisitionPanel(s, scope) {
    const forecast=fleetAcquisition(s,{design:this.design,selection:this.acquisitionHull});
    const review=scope==='hq'||s.fleet.length?capitalPanel(s,forecast,esc):'';
    return review+expansionPanel(s,scope,this.marketSelection,esc)+this.purchaseForecast(s,scope,forecast);
  }

  purchaseForecast(s,scope,forecast) {
    const heading = `<h2 id="${scope}-acquisition-title">Can we field the next ship?</h2>`;
    if (!forecast) return `<section class="panel" id="${scope}-acquisition" aria-labelledby="${scope}-acquisition-title" tabindex="-1">
      ${heading}<p>Dock at a shipyard to compare current hulls, local jobs and available crew.</p></section>`;
    const { candidates, selection, staff, fit, berth, budget, berthDays, reviewDays, readyDay, wait, deposit, comparison } = forecast;
    const optionId = scope + '-acquisition-hull';
    const mode = (title, offer, idle) => `<article class="yard-compare__quote">
      <h3>${title}</h3>
      <p>${money(offer.upfront)} purchase cash · ${money(offer.standby)} added company costs per idle week</p>
      <p class="${offer.closing < 0 ? 'warning' : 'subtext'}">${signed(offer.onDelivery)} after taking delivery and signing crew ·
        ${signed(offer.closing)} after ${berthDays} idle days${offer.firstGap ? ' · cash short on day ' + offer.firstGap : ''}</p>
      ${offer.blocker ? `<p class="warning">${esc(offer.blocker)}</p>` : ''}
      <p class="subtext">${idle === null ? 'No break-even idle allowance at today’s best job rate.' : `${idle} idle days out of ${reviewDays} before the operating margin goes negative at today’s best job rate.`}</p>
    </article>`;
    return `<section class="panel" id="${scope}-acquisition" aria-labelledby="${scope}-acquisition-title" tabindex="-1">
      ${heading}
      <div class="yard-compare__quote"><h3>Keep the current fleet</h3>
        <p>${signed(comparison.keep)} cash after ${wait + berthDays} days if you keep the ships you have and receive no new payments.</p>
        <p class="subtext">Recent hull accounts · ${signed(comparison.recent)} over up to 28 days · ${comparison.losing} losing money. Formation receipts are separate.</p>
        ${comparison.charter ? `<p class="warning">Adding a ship requires a ${money(comparison.charter)} charter and reputation ${comparison.reputation}. The balances below include registration. Fleet crew may request raises after registration.</p>` : ''}
      </div>
      <label>Hull to assess <select id="${optionId}" data-action="acquisition-hull">${candidates.map(({ id, name, value }) =>
        `<option value="${esc(id)}" ${id === selection ? 'selected' : ''}>${esc(name)} · ${money(value)}</option>`).join('')}</select></label>
      <p>${wait ? `Yard delivery estimated on day ${readyDay}` : 'Hull available today'}${deposit ? ' · ' + money(deposit) + ' deposit today' : ''} · ${staff.crew - staff.missing}/${staff.crew} fit crew identified ·
        ${money(staff.signing)} signing bonuses · ${money(staff.pay + berth)}/day in identified wages and berth fees</p>
      ${staff.missing ? `<p class="warning">${staff.missing} more fit ${staff.missing === 1 ? 'hand needed' : 'hands needed'}. Allow another ${money(staff.unfilledPay)} per day plus one day’s signing pay in these projections. Staffing date unknown.</p>` : ''}
      ${staff.workers.length ? `<details><summary>Where the crew would come from</summary><ul>${staff.workers.map(({ name, source, captain, ready }) =>
        `<li>${esc(name)} · ${esc(source)}${captain ? ready ? ' · qualified for command' : ' · captain on trial' : ''}</li>`).join('')}</ul>
        <p class="subtext">Transfers leave the donor ship with its minimum fit crew and its captain. Recruit availability may change before delivery.</p></details>` : ''}
      ${comparison.support ? `<p class="warning">Requires ${comparison.support} service and deck hands for the quoted performance. Their ${money(comparison.supportPay)}/day payroll is included. Hire them separately and stock food and water.</p>` : ''}
      <p>${fit.eligible} of ${fit.posted} eligible local public jobs fit this hull and crew · ${fit.profitable} show a positive round trip
        ${fit.otherTenders ? ` · ${fit.otherTenders} separate broker tenders require their own terms` : ''}</p>
      ${fit.best ? `<p class="subtext">Best today · ${esc(fit.best.type)} to ${esc(systemById[fit.best.to].short)} · ${signed(fit.best.margin)} over ${fit.best.days} days, including return · expires day ${fit.best.expires}</p>` : ''}
      ${comparison.trip === null ? '<p class="warning">No profitable round trip verified here. Secure work or plan a support role before buying.</p>' :
        `<p class="${comparison.trip<0?'warning':'subtext'}">If delayed two days and fuel costs rise 25%, the best trip leaves ${signed(comparison.trip)} before financing.</p>`}
      <div class="yard-compare__grid">${mode('Pay cash', budget.cash, forecast.idleCash)}${mode('Finance', budget.financed, forecast.idleFinanced)}</div>
      <p class="subtext">Cash projection uses fixed bills and no new receipts. Break-even assumes you can keep booking work at the best rate shown.</p>
      ${scope === 'hq' ? '<button type="button" class="btn-secondary" data-action="goto-tab" data-arg="shipyard">Open shipyard</button>' : ''}
    </section>`;
  }

  voyageProvisionLine(s, stores) {
    if (!stores) return '';
    const fuel = Math.max(0, stores.fuel - s.ship.fuel) * s.fuelPriceAt(stores.from);
    const reserve = stores.returnFuel ? ` · ${stores.returnFuel} fuel carried for return and reserve` : '';
    return `<p class="subtext">Voyage stores · ${stores.target} food and ${stores.target} water${reserve} · ${money(stores.cost + fuel)} to load today</p>`;
  }

  hullServiceControls(s, id) {
    const q = s.getHullService(id);
    if (!q) return '';
    if (q.work) return `<p class="subtext">${q.work.kind === 'overhaul' ? 'Overhaul' : 'Reactivation'} completes on day ${q.work.readyDay}.</p>`;
    const blocked = Boolean(s.guard() || q.blocker);
    const button = (action, label, disabled = false) => `<button type="button" class="btn-secondary btn-small" data-action="hull-service" data-arg="${esc(id)}|${action}" ${blocked || disabled ? 'disabled' : ''}>${esc(label)}</button>`;
    return `${q.blocker ? `<p class="subtext">${esc(q.blocker)}</p>` : ''}
      ${q.laidUp ? `<p class="subtext">In storage since day ${q.laidUp.since} · ${money(q.storage)}/day for the berth. Crew on board still draw pay.</p>
        ${button('reactivate', `Return to service · ${money(q.activation)} · 1 day`, q.activation > s.company.cash)}`
      : `<p class="subtext">Overhaul restores fitted systems to at least ${q.condition}% and reduces wear for a year. The ship stays in the yard during the work.</p>
        <div class="controls">${button('overhaul', `Overhaul · ${money(q.overhaul)} · ${q.days} days`, q.overhaul > s.company.cash)}</div>
        ${id === FLAGSHIP ? '' : `<p class="subtext">Lay-up reduces the berth from ${money(q.berth)} to ${money(q.storage)}/day and stops operating wear. Assigned crew stay on payroll.</p>
        ${button('lay-up', 'Lay up at this yard')}`}`}`;
  }

  renderShipyard(s) {
    const { ship } = s;
    const yardBlocker = s.getYardBlocker();
    const atYard = !ship.travelPlan && s.hasShipyard();
    const tradeIn = tradeInValue(ship, s.day);
    const owed = Math.max(0, Math.ceil(s.loan.balance));
    const intro = `<div class="panel">
      <div class="panel-head"><h2>${icon('yard')} Shipyard ${atYard ? `at ${esc(s.currentSystem.short)}` : ''}</h2><span class="subtext">Buy a used hull or design your own. Trade in your ship, or keep it and add the new one to your fleet.</span></div>
      <nav class="controls dry-links" aria-label="Shipyard sections">
        <button type="button" class="btn-secondary" data-action="hq-jump" data-arg="dry-dock">Design a ship</button>
        ${ship.design && atYard?'<button type="button" class="btn-secondary" data-action="hq-jump" data-arg="refit-bench">Refit flagship</button>':''}
        <button type="button" class="btn-secondary" data-action="hq-jump" data-arg="used-hulls">Used ships</button>
      </nav>
      <div class="yard-current">
        ${shipProfile(shipLook(ship), { condition: ship.integrity, label: ship.name, seed: ship.registry ?? ship.name })}
        <div>
          <h3>${esc(ship.name)} <span class="subtext">${esc(ship.hullClass ?? '')}</span></h3>
          <div class="kv"><span>Hull age</span><strong>${ship.ageYears == null && shipAge(ship, s.day) < 1 ? 'Unrecorded' : Math.floor(shipAge(ship, s.day)) + ' years'}</strong></div>
          <div class="kv"><span>Trade-in value today</span><strong>${money(tradeIn)}</strong></div>
          <div class="kv"><span>Still owed</span><strong>${money(owed)}</strong></div>
          <div class="kv kv--total"><span>Equity</span><strong class="${tradeIn - owed >= 0 ? 'good' : 'bad'}">${signed(tradeIn - owed)}</strong></div>
          <p class="subtext">Ships lose about 4% of their value a year, plus wear and condition. The bank wants 10% of a new price down (cash or equity) and won't lend with more than ${SHIPYARD_RULES.maxStrikesToFinance} missed payment on record.</p>
          ${this.shipRecord(s, ship, FLAGSHIP)}
        </div>
      </div>
      ${this.hullServiceControls(s, FLAGSHIP)}
      ${yardBlocker ? `<p class="warning">${esc(yardBlocker)}</p>` : ''}
    </div>`;

    // A build in progress.
    let orderHtml = '';
    const dq = s.getDeliveryQuote();
    if (dq) {
      const o = dq.order;
      const progress = Math.min(100, ((s.day - o.orderedDay) / Math.max(1, o.readyDay - o.orderedDay)) * 100);
      orderHtml = `<div class="panel yard-order">
        <div class="panel-head"><h2>On order: ${esc(o.name)}</h2><span class="subtext">${esc(FRAMES[o.design.frame].name)} · building at ${esc(systemById[o.yard].short)} · ${s.day >= o.readyDay ? '<strong class="good">ready</strong>' : `ready day ${o.readyDay}`}</span></div>
        <div class="yard-current">
          <div>${shipProfile(o.design, { label: o.name, seed: o.name })}${bar(progress, { cls: 'bar--progress' })}</div>
          <div>
            ${this.dealHtml(dq, { action: 'take-delivery', arg: 'order', cashLabel: 'Take delivery, pay cash' })}
            ${this.fleetDealHtml(s.getFleetDeliveryQuote(), { action: 'fleet-delivery', arg: 'order' })}
            <div class="controls"><button type="button" class="btn-ghost btn-ghost--danger" data-action="cancel-order">Cancel order (refund ${money(o.deposit * SHIPYARD_RULES.cancelRefund)})</button></div>
          </div>
        </div>
      </div>`;
    }

    // Used market.
    const specialists = atYard ? s.specialistPlans() : [];
    const listings = s.getShipMarket().map((l) => {
      const cls = SHIP_CLASSES[l.classId];
      const stats = designStats(cls.design);
      const q = s.quoteShip({ price: l.price, maxCrew: stats.maxCrew });
      const watch = usedWatch(s,l);
      const clearance = hullClearance(s, cls.design);
      return `<li class="yard-card">
        ${shipProfile(cls.design, { condition: l.condition, label: l.name, seed: l.name })}
        <div class="yard-card__head"><strong>${esc(l.name)}</strong><span class="module-price">${money(l.price)}</span></div>
        <p class="subtext">Tier ${stats.fit.tier} · ${esc(cls.name)} · ${esc(cls.maker)} · ${l.ageYears} years old · condition ~${l.condition}%</p>${this.watchEstimate(cls.design)}
        <p>${esc(cls.blurb)}</p>
        ${l.quirks.length ? `<div class="tags">${l.quirks.map((qk) => `<span class="tag">${esc(qk)}</span>`).join('')}</div>` : ''}
        ${this.statLine(stats, cls.design)}
        <p class="${watch.cashLeft<0 || watch.missing ? 'warning' : 'subtext'}">Manual crew plan · ${money(watch.pay)}/day estimated payroll · ${watch.missing ? watch.missing+' named berths still vacant' : 'local roster available'}<br>
        ${money(watch.cashLeft)} left after cash purchase, known bills, signing and ${watch.days} days at berth. Vacancies use estimated pay. Excludes charter, repairs and voyages.</p>
        <details><summary>8 weeks without work · ${watch.stress.warning??(watch.stress.cash<0?'Cash shortfall':'Cash purchase covered')}</summary>
        <p>After reserves · cash purchase <b>${money(watch.stress.cash)}</b> · financed <b>${money(watch.stress.financed)}</b> if approved.</p>
        <p>Existing bills ${money(watch.stress.existing)} including current loan payments. Financing replaces those payments. Allow ${money(watch.stress.signing)} for signing, ${money(watch.stress.charter)} for the charter and ${money(watch.stress.claims)} back pay.</p>
        <p>Set aside ${money(watch.stress.contingency)} for wear and ${money(watch.stress.service)} for first service after two years. Aim for ${money(watch.stress.daily)}/day to cover this ship’s payroll, berth and service before fuel, repairs and debt.</p>
        <small>${watch.stress.short} ships short of crew · ${watch.stress.losing} lost money in both 30-day periods.</small></details>
        ${clearance ? '' : specialistPanel(specialists.filter(p=>p.listing===l.id),esc)}
        ${clearance ? `<p class="warning">${esc(clearance)}</p>` : this.dealHtml(q, { action: 'buy-ship', arg: l.id }) +
          this.fleetDealHtml(s.quoteFleetShip({ price: l.price }), { action: 'fleet-buy', arg: l.id })}
      </li>`;
    }).join('');
    const market = `<div class="panel" id="used-hulls" tabindex="-1">
      <div class="panel-head"><h2>Used ships</h2><span class="subtext">${atYard ? 'New stock every 30 days. Arclight rotates capital listings. One slot always offers a small trader.' : 'Dock at a shipyard to see what\'s for sale.'}</span></div>
      ${listings ? `<ul class="yard-list">${listings}</ul>` : `<p class="subtext">${atYard ? 'Nothing for sale right now.' : 'Each yard keeps its own listings.'}</p>`}
    </div>`;

    // Designer.
    const d = normalizeDesign(this.design);
    const stats = designStats(d);
    const presets = Object.entries(SHIP_CLASSES).filter(([, c]) => !c.yard || c.yard === s.ship.location).map(([id, c]) => `<button type="button" class="chip" data-action="design-preset" data-arg="${id}">${esc(c.name.replace(/-class| survey ship| liner| armed freighter| bulk carrier/g, ''))}</button>`).join('');
    const frameSelect = `<label>Frame<select data-action="design-part" data-slot="frame">${Object.values(FRAMES).filter((f) => !f.salvageOnly).map((f) =>
      `<option value="${f.id}" ${d.frame === f.id ? 'selected' : ''}>T${HULL_LAYOUTS[f.id].tier} · ${esc(f.name)} (${money(f.price)})${f.yard ? ` · ${esc(systemById[f.yard].short)}` : ''}</option>`).join('')}</select></label>`;
    const partSelects = COMPONENT_SLOTS.map((slot) => `<label>${esc(COMPONENTS[slot].label)}<select data-action="design-part" data-slot="${slot}">${Object.entries(COMPONENTS[slot].options).map(([id, o]) => {
      const { tier, points } = componentFit(slot, id);
      return `<option value="${id}" ${d[slot] === id ? 'selected' : ''}>${esc(o.name)} · T${tier}, ${points} pt${o.price ? ` (+${money(o.price)})` : ''}${o.yard ? ` · ${esc(systemById[o.yard].short)}` : ''}</option>`;
    }).join('')}</select></label>`).join('');
    const notes = designOptions(d).map((o) => `<li><strong>${esc(o.name)}</strong>: ${esc(o.blurb)}</li>`).join('');
    const supply = s.yardSupply(stats);
    const deposit = Math.round(stats.price * SHIPYARD_RULES.orderDeposit);
    const orderBlocker = s.getYardBlocker(true) ?? designYardBlocker(d, s.ship.location, s) ?? (s.shipOrder ? 'You already have a ship on order.' : s.company.cash < deposit ? `Needs a ${money(deposit)} deposit.` : null);
    const designer = `<div class="panel">
      <div class="panel-head"><h2>Design a ship</h2><span class="subtext">Select a mount or its name to try a different system. Only ordering spends money.</span></div>
      <div class="chips">${presets}</div>
      ${workshop(this,s,d)}
      <div class="designer" id="dock-order" tabindex="-1">
        <div class="designer__view">
          ${shipProfile(d, { label: 'Your design', seed: this.designName || 'design' })}
          <p class="subtext">${esc(FRAMES[d.frame].blurb)}</p>${this.watchEstimate(d)}
          ${this.statLine(stats, d)}
          <p class="subtext">Tier ${stats.fit.tier} · ${esc(HULL_TIERS[stats.fit.tier].label)} · ${stats.fit.used}/${stats.fit.capacity} fitting points${stats.fit.racks ? ` · ${stats.fit.racks} craft racks` : ''}</p>
          <p class="subtext">Reactor demand ${stats.power.demand}/${stats.power.capacity} · ${stats.power.margin >= 0 ? stats.power.margin + ' reserve' : 'over budget by ' + -stats.power.margin}</p>
          ${stats.probeCapacity ? `<p class="subtext">${stats.probeCapacity} survey probes</p>` : ''}
          ${stats.missileCapacity || stats.droneCapacity ? `<p class="subtext">${[stats.missileCapacity ? stats.missileCapacity + ' missile volleys' : '', stats.droneCapacity ? stats.droneCapacity + ' drone sorties' : ''].filter(Boolean).join(' · ')}</p>` : ''}
          <details><summary>All component specifications</summary><ul class="design-notes">${notes}</ul></details>
        </div>
        <div class="designer__form">
          <details class="dock-classic"><summary>Quick selectors</summary>${frameSelect}${partSelects}</details>
          <label>Name<input id="design-name" type="text" maxlength="28" placeholder="Name your ship" value="${esc(this.designName)}"/></label>
          <div class="kv kv--total"><span>Price</span><strong>${money(stats.price)}</strong></div>
          <div class="kv"><span>Build time</span><strong>${supply.days} days</strong></div>
          ${supply.ports.length ? `<p class="subtext">${supply.available} local kits available. ${supply.saved ? `Fitting ${supply.kits} at order saves ${supply.saved}d. Cancelling spends those kits.` : 'Standard delivery. Three local kits can save one day on eligible builds.'}</p>` : ''}
          <div class="kv"><span>Deposit now</span><strong>${money(deposit)}</strong></div>
          <button type="button" class="btn-primary" data-action="order-ship" ${orderBlocker ? 'disabled' : ''}>Order this ship</button>
          ${atYard ? '<button type="button" class="btn-secondary" data-action="yard-pin-build">Pin this build for comparison</button>' : ''}
          ${orderBlocker ? `<p class="subtext">${esc(orderBlocker)}</p>` : '<p class="subtext">You keep flying your current ship while it\'s built. When it\'s ready, dock here to trade in and take delivery.</p>'}
        </div>
      </div>
    </div>`;

    const refitParts = ship.design ? COMPONENT_SLOTS.flatMap((slot) => Object.entries(COMPONENTS[slot].options)
      .filter(([id]) => ship.design.pattern?.[slot] || id !== normalizeDesign(ship.design)[slot])
      .map(([id, option]) => ({ key: slot + '|' + id, label: COMPONENTS[slot].label + ' · ' + option.name }))) : [];
    const refitSelection = refitParts.find(({ key }) => key === this.refitSelection)?.key;
    const refit = refitSelection && s.quoteYardRefit(...refitSelection.split('|'));
    const refitHtml = refitParts.length && atYard ? `<div class="panel">
      <div class="panel-head"><h2>Refit ${esc(ship.name)}</h2><span>Keep your hull and replace one component.</span></div>
      ${workshop(this,s,normalizeDesign(ship.design),true)}
      <div class="controls"><label>Component<select data-action="refit-part"><option value="">Choose a component</option>
        ${refitParts.map(({ key, label }) => `<option value="${key}" ${key === refitSelection ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
        ${refit ? `<button type="button" class="btn-secondary" data-action="yard-refit" data-arg="${refitSelection}" ${refit.blocker ? 'disabled' : ''}>Book refit · ${money(refit.price)}</button>` : ''}</div>
      ${refit?.stats ? `<p class="subtext">${refit.days} days in dock · ${refit.cargo} cargo · ${refit.stats.maxCrew} bunks · ${refit.stats.power.demand}/${refit.stats.power.capacity} power${refit.blocker ? ' · ' + esc(refit.blocker) : ''}</p>` : ''}
    </div>` : '';

    this.el('panel-shipyard').innerHTML = intro + orderHtml + designOfficePanel(this,s,esc) + designer + this.yardComparisonPanel(s, d) + this.fleetAcquisitionPanel(s, 'yard') + market + refitHtml;
  }

  // ---------------------------------------------------------------- crew

  replyAdvice(s, entry, expires, person, job) {
    if(!s.comms.enabled||!entry)return '';
    const pending=s.comms.packets.find(p=>!p.cancelled&&p.target===entry.id&&
      (person?p.action==='debrief'&&p.args[1]===person&&p.args[2]===job:p.action==='ship-job'));
    if(pending){
      const channel=pending.mode==='radio'?'Radio · '+mailStamp(pending.due):pending.via;
      return `<p class="warning">Order #${pending.id} sent · ${esc(channel)}. Another answer replaces it.
        <button type="button" data-action="dispatch-open">Dispatch office ↗</button></p>`;
    }
    const line=replyForecast(s,entry.ship,expires);
    return line?`<p class="subtext">${esc(line)}</p>`:'';
  }

  crewSafetyPanel(s, person, entry = null, showDelivery=true) {
    const view = safetyView(s, person, entry);
    if (!view) return '';
    const blocked = Boolean(s.guard());
    const shipId = entry?.id ?? 'flagship';
    const action = (job, response, label, disabled = false) => `
      <button type="button" class="${response === 'dismissed' ? 'btn-ghost' : 'btn-secondary'}" data-action="crew-review" data-arg="${response}"
        data-ship="${esc(shipId)}" data-crew="${esc(person.name)}" data-job="${esc(job.id)}" ${blocked || disabled ? 'disabled' : ''}>${label}</button>`;
    const reason = view.reason ? ` The last rough job was ${esc(view.reason.type.toLowerCase())} to ${esc(systemById[view.reason.to]?.short)}.` : '';
    const contact = showDelivery&&entry&&!liveReport(s,entry.ship)?'<p class="warning">Reply travels by dispatch. The deadline applies on arrival. Relief is charged only if approved then.</p>':'';
    const notice = view.notice ? `<p class="warning">Plans to leave at a port on or after day ${view.notice}.${reason}</p>`
      : view.refusing ? `<p class="warning">Refuses risky jobs for now.${reason}</p>` : '';
    const prompts = view.jobs.map((job) => `<div class="crew-debrief-job">
      <p><strong>After-action debrief</strong> · ${esc(describeCrewJob(job))}</p>
      ${entry?this.replyAdvice(s,entry,job.day+REVIEW_DAYS,person.name,job.id):''}
      <p class="subtext">${job.moments.length ? `${esc(job.moments.at(-1).text)} ` : ''}Wants a reply by day ${job.day + REVIEW_DAYS}. ${person.loyalty >= 95 ? 'Cover still relieves strain. Debriefs raise loyalty only to 95.' : ''}</p>
      <div class="controls">
        ${action(job, 'backed', `Back them and pay for relief · ${money(view.cost)}`, s.company.cash < view.cost)}
        ${action(job, 'heard', 'Hear them out')}
        ${action(job, 'dismissed', 'Dismiss their concern')}
      </div>
    </div>`).join('');
    return `<section class="crew-debrief" tabindex="-1" data-safety-panel>${contact}${notice}${prompts}</section>`;
  }

  crewJobs(person) {
    if (!person.crewJobs?.length) return '';
    const s=this.renderedSession,entry=s?.fleet?.find(e=>e.crew.includes(person));
    return `<details class="crew-record"><summary>Jobs served</summary><ol class="crew-job-record">${person.crewJobs.filter(job=>jobKnown(s,job,entry)).map((job) =>
      `<li><strong>${esc(describeCrewJob(job))}</strong>${jobResponsibility(job) ? `<p>${esc(jobResponsibility(job))}</p>` : ''}${reviewStatement(job) ? `<p>${esc(reviewStatement(job))}</p>` : ''}
        ${job.moments.length ? `<ul>${job.moments.map(({ day, text }) => `<li>Day ${day} · ${esc(text)}</li>`).join('')}</ul>` : ''}
      </li>`).join('')}</ol></details>`;
  }

  crewRenameForm(s, person, roster, index) {
    if (crewNameLocked(person)) return '';
    return `<details class="crew-rename">
      <summary aria-label="Rename ${esc(person.name)}">Rename</summary>
      <form data-crew-rename data-roster="${esc(roster)}" data-index="${index}">
        <input type="text" name="crewName" value="${esc(person.name)}" aria-label="New name for ${esc(person.name)}" required maxlength="48">
        <button type="submit" class="btn-secondary btn-small" ${s.guard() ? 'disabled' : ''}>Save name</button>
      </form></details>`;
  }

  crewCard(s, c, index, present=null) {
    const sp = specialistOf(c)?.identity ?? species[c.species]?.name ?? 'Human';
    const traitTags = c.traits.map((t) => {
      const fx = TRAIT_EFFECTS[t];
      const desc = fx ? Object.entries({ ...fx.ship, ...fx.captain, ...fx.self }).map(([k, v]) => formatEffect(k, v)).join(', ') + (fx.captain ? ' (as captain)' : '') : 'Flavor only';
      return `<span class="tag ${fx ? 'tag--trait' : ''}" title="${esc(desc)}">${esc(t)}</span>`;
    }).join('');
    const status = c.injuredDays > 0 ? (c.offDutyReason ? `<span class="tag tag--warn">Off duty: ${esc(c.offDutyReason)} ${c.injuredDays}d</span>` : `<span class="tag tag--bad">${icon('injury')} Injured ${c.injuredDays}d</span>`) : c.fatigue >= 80 ? '<span class="tag tag--warn">Exhausted</span>' : c.morale <= 20 && !c.isFounder ? '<span class="tag tag--bad">Might quit</span>' : '';
    const docked = !s.ship.travelPlan;
    const story = c.characterId ? s.characters?.[c.characterId] : null;
    const memories = story?.story ?? (c.rescueMemory ? [...survivorBondNotes(c), rescueMemoryLine(c)]
      : c.prizeMemory ? [`Day ${c.prizeMemory.day}: ${c.personalHistory} Chose to sign on after reaching port.`] : []);
    return `<li class="crew-card ${c.isCaptain ? 'crew-card--captain' : ''} ${c.characterId ? 'crew-card--notable' : ''}">
      <div class="crew-portrait">${avatar(c, 72, s.getCrewAge(c).age)}</div>
      <div class="crew-body">
        <div class="crew-name"><strong>${esc(c.name)}</strong>${c.characterId ? '<span class="tag tag--star" title="Someone worth knowing: they have a story">&#9733;</span>' : ''}${c.isFounder ? '<span class="tag tag--gold">Founder</span>' : ''}${c.isPartner ? `<span class="tag tag--gold" title="Founding partner">Co-founder · ${esc(pronounsOf(c).label)}</span>` : ''}${c.isCaptain ? '<span class="tag tag--captain">Captain</span>' : ''}${status}</div>
        <p class="subtext">${esc(sp)}${specialistOf(c) || c.pronouns ? ` · ${esc(pronounsOf(c).label)}` : ''} · ${esc(c.archetype)} · ${esc(c.rolePreference)} · ${c.wage ? `${money(s.crewDailyPay(c))}/day` : c.isPartner ? 'no wage (co-owner)' : 'no wage (owner)'}</p>
        ${crewFileLink(c,esc)}
        ${present?`<button type="button" data-action="room-find" data-arg="${esc(present.key)}">Meet in person ↗</button>`:''}
        ${this.crewExperience(c)}
        ${personalEquipment(s,c,index,null,esc)}
        ${this.careerProgress(s, c, s.ship, 'flagship', index)}
        ${this.growthBlock(s, c, index)}
        ${this.officerRow(s, c, index)}
        <div class="crew-bars">
          <label>Morale ${c.morale}</label>${bar(c.morale, { color: conditionColor(c.morale) })}
          <label>Fatigue ${c.fatigue}</label>${bar(c.fatigue, { color: c.fatigue >= 70 ? 'var(--bad)' : c.fatigue >= 45 ? 'var(--warn)' : 'var(--good)' })}
          <label>Loyalty ${c.loyalty}</label>${bar(c.loyalty, { color: '#60a5fa' })}
        </div>
        <div class="tags">${traitTags}</div>
        ${c.personalHistory ? `<p class="crew-history">${esc(c.personalHistory)}</p>` : ''}
        ${jobBoundary(c) ? `<p class="subtext">${esc(jobBoundary(c))}</p>` : ''}
        ${memories.length ? `<details class="crew-record"><summary>Their story so far</summary><ul>${memories.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
        ${this.crewSafetyPanel(s, c)}
        ${this.crewJobs(c)}
        ${c.milestones?.length ? `<details class="crew-record"><summary>Service record</summary><ul>${c.milestones.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}
        <div class="crew-actions">
          ${this.crewRenameForm(s, c, 'flagship', index)}
          ${c.isCaptain ? '' : `<button type="button" data-action="captain" data-arg="${index}" ${s.isOver || !c.isFit ? 'disabled' : ''}>Make captain</button>`}
          ${c.isFounder || c.isPartner ? '' : `<button type="button" class="btn-ghost btn-ghost--danger" data-action="dismiss" data-arg="${index}" ${s.isOver || !docked ? 'disabled' : ''} title="${docked ? `Severance: ${money(s.crewDailyPay(c) * 3)}` : 'Dock first'}">Let go</button>`}
        </div>
      </div>
    </li>`;
  }

  // Skills with practice towards the next point, role ratings, value,
  // specialties and any raise request.
  growthBlock(s, c, index) {
    const known = potentialKnown(s, c);
    const cap = skillCeiling(c);
    const skills = SKILLS.map((k) => {
      const v = c.attributes[k] ?? 0;
      const atCap = known && v >= cap;
      return `<div class="skill-line" title="${esc(SKILL_LABELS[k])}: ${v}${known ? ` · can reach about ${Math.max(cap, v)}` : ''}${atCap ? ' (at their peak)' : ` · ${Math.round(practiceProgress(c, k) * 100)}% to the next point`}">
        <span class="skill-name">${SKILL_ABBR[k]}</span><b>${c.effectiveSkill(k)}</b>${bar(atCap ? 100 : practiceProgress(c, k) * 100, { cls: atCap ? 'bar--peak' : 'bar--practice' })}</div>`;
    }).join('');
    const best = bestRole(c);
    const ratings = roleRatings(c).map((r) => `<span class="role-rating ${r.id === best.id ? 'role-rating--best' : ''}" title="${esc(r.name)} rating: ${esc(SKILL_LABELS[r.skill].toLowerCase())} plus 2% for each level of experience">${esc(r.name)} <b>${r.rating}</b></span>`).join('');
    const specs = specialtyNames(c).map((x) => `<span class="tag tag--spec" title="${x.tier === 2 ? '+6' : '+3'}% success on ${esc(x.type)} jobs">${esc(x.name)}</span>`).join('');
    const worth = c.isFounder || c.isPartner ? '' : `<span class="subtext">Worth about ${money(marketWage(c))}/day · ${esc(valueLabel(c, s.crewDailyPay(c)))}</span>`;
    return `<small class="subtext">On duty · bars show practice toward the next base point</small><div class="skill-grid">${skills}</div>
      <div class="role-ratings">${ratings}</div>
      ${specs || worth ? `<div class="officer-row">${specs}${worth}</div>` : ''}
      ${crewPayRequest(s, c, index)}`;
  }

  crewExperience(person) {
    const ended = person.level >= MAX_LEVEL;
    const needed = ended ? 100 : xpToNextLevel(person.level);
    const progress = ended ? 'Maximum level' : `${person.experience}/${needed} XP to level ${person.level + 1}`;
    return `<div class="xp" title="${progress}"><span>Lv ${person.level} · ${progress}</span>${bar(ended ? 100 : person.experience, { max: needed, cls: 'bar--xp' })}</div>`;
  }

  careerProgress(s, person, ship, roster, index) {
    const command = commandReadiness(person);
    const { required, met } = command;
    const training = trainingView(s, ship, person);
    const credentials = credentialView(person);
    const disabled = Boolean(s.guard());
    const control = training?.course
      ? `<p><strong>${esc(training.name)}</strong> · ${training.course.attended}/${training.days} attendance days</p>
        <button type="button" class="btn-secondary" data-action="crew-training" data-arg="${roster}|${index}|leave" ${disabled ? 'disabled' : ''}>Leave course</button>`
      : training ? `<p><strong>${esc(training.name)}</strong> · ${esc(SKILL_LABELS[training.skill])} · ${training.days} days docked · ${money(training.fee)}</p>
        ${training.credential && !credentials.some(({ school }) => school === training.port) ? `<p class="subtext">Field endorsement in ${esc(training.credential.title)} after training and qualifying work.</p>` : ''}
        <button type="button" class="btn-secondary" data-action="crew-training" data-arg="${roster}|${index}|enroll" ${disabled || training.blocker ? 'disabled' : ''}>Enroll ${esc(person.name)}</button>
        ${training.blocker ? `<p class="subtext">${esc(training.blocker)}</p>` : ''}` : '';
    const care = roster === 'office' ? null : careQuote(s, ship, person);
    return `${person.leavingAtPort ? '<p class="warning">Plans to leave at the next port.</p>' : ''}
      ${person.civilDutiesThrough >= s.day ? `<p class="subtext">Civilian duties agreed through day ${person.civilDutiesThrough}.</p>` : ''}
      ${care ? `<div class="crew-training"><button type="button" class="btn-secondary" data-action="crew-care" data-arg="${roster}|${index}" ${disabled || care.blocker ? 'disabled' : ''}>Treat ${esc(person.name)} · ${money(care.fee)}</button>
      <span class="subtext"> ${care.blocker ? esc(care.blocker) : 'Shorten recovery by ' + care.days + ' day(s).'}</span></div>` : ''}
      ${control ? `<div class="crew-training">${control}</div>` : ''}
      <details class="crew-record"><summary>${command.ready ? 'Qualified for ship command' : ship.captain === person ? 'Captain on trial · Service record' : 'Command readiness and experience'}</summary>
        <ul class="career-checklist">
          <li>${met.skill ? '✓ ' : ''}Base leadership ${person.attributes.command}/${required.skill}</li>
          <li>${met.watches ? '✓ ' : ''}Command watches ${command.watches}/${required.watches}</li>
          <li>${met.jobs ? '✓ ' : ''}Jobs in command ${command.commandJobs}/${required.jobs}</li>
          <li>${met.reliability ? '✓ ' : ''}Reliability ${command.reliability}/${required.reliability}</li>
        </ul>
        <p class="subtext">${command.ready ? 'Qualified captains add +2% to their ship’s job odds.' : 'Train in leadership, serve as First Officer or take command to build the record.'}</p>
        ${Object.keys(command.duties ?? {}).length ? `<p><b>Watch record</b> · complete / partial / failed</p>
          <ul class="crew-job-record">${Object.entries(command.duties).map(([key, row]) =>
            `<li>${esc(SERVICE_DUTIES[key]?.[1] ?? ({ rescue:'Rescue', support:'Rescue support', fix:'Survey fix' })[key] ?? key)} · ${row.completed} / ${row.partial} / ${row.failed}</li>`).join('')}</ul>
          <p class="subtext">Under command of ${command.captains.map(r => esc(r.name) + ' (' + r.jobs + ')').join(' · ') || 'unassigned'}</p>` : ''}
        ${person.fatigue > 70 && person.isFit ? `<p class="warning">Fatigue · effectiveness reduced by ${Math.round(40 * (person.fatigue - 70) / 30)}%. Rest restores it.</p>` : ''}
        ${command.xp.length ? `<ul class="crew-job-record">${command.xp.map(({ day, amount, source }) => `<li>Day ${day} · +${amount} XP · ${esc(source)}</li>`).join('')}</ul>` : ''}
      </details>
      ${credentials.length ? `<details class="crew-record"><summary>Field endorsements</summary><ul class="crew-job-record">
        ${credentials.map((card) => `<li><strong>${esc(card.title)}</strong> · ${card.awarded
          ? `Awarded day ${card.awarded} · +${FIELD_ASSESSMENT.odds} percentage points when responsible for ${esc(card.jobs.join(' or '))}`
          : `${card.fieldwork.length}/${FIELD_ASSESSMENT.required} successful duties · lead or work the officer post for ${esc(card.jobs.join(' or '))}${card.sweep ? ', or record a survey fix' : ''}${card.rescue ? ', or handle a matching public rescue' : ''}`}</li>`).join('')}
      </ul></details>` : ''}
      ${command.service?.length ? `<details class="crew-record"><summary>Postings and promotions</summary><ul class="crew-job-record">
        ${command.service.map(({ day, ship: name, detail }) => `<li>Day ${day} · ${esc(name)} · ${esc(detail)}</li>`).join('')}</ul></details>` : ''}`;
  }

  // Post, rank, mentoring and potential for one crew member.
  officerRow(s, c, index, entry = null) {
    const post = postOf(c);
    const crew = entry?.crew ?? s.company.crew;
    const ship = entry?.ship ?? s.ship;
    const roster = entry?.id ?? 'flagship';
    const disabled = Boolean(s.guard());
    const pick = c.isCaptain
      ? '<span class="subtext">The captain holds no other post.</span>'
      : `<label class="post-pick">Post <select data-action="${entry ? 'fleet-post' : 'set-post'}" data-ship="${esc(roster)}" data-index="${index}" aria-label="Post for ${esc(c.name)}" ${disabled ? 'disabled' : ''}>
          <option value="">None</option>
          ${POST_IDS.map((id) => { const h = crew.find((x) => x.post === id && x !== c); return `<option value="${id}" ${c.post === id ? 'selected' : ''}>${esc(POSTS[id].name)} · ${suitability(c,id)}${h ? ` (replaces ${esc(h.name.split(' ')[0])})` : ''}</option>`; }).join('')}
        </select></label>`;
    let rank = '';
    if (post) {
      const { rank: r, next, days, duty, daysNeeded, dutyNeeded } = officerProgress(c);
      const fx = officerEffects(c);
      const fxText = Object.entries(fx).map(([k, v]) => formatEffect(k, v)).join(', ');
      const nextRank = next ? ` · ${next.name} needs ${daysNeeded} more days and ${dutyNeeded} more duty credits` : '';
      const green = !fxText && c.isFit ? ` · needs post rating ${OFFICER_RULES.skillFloor + 1}+ to help` : '';
      rank = `<span class="tag tag--rank" title="${esc(fxText || 'No effect yet')}">${esc(r.name)} ${esc(post.name)} · ${days}d</span><span class="subtext">${esc(fxText || 'no effect yet')}${green} · ${duty} duty credits${esc(nextRank)}</span>`;
    }
    const teacher = officersOf(crew).find((o) => o.apprentice === c.name);
    const learning = teacher ? `<span class="subtext">Learning ${esc(postOf(teacher).skill)} from ${esc(teacher.name)}</span>` : '';
    const teaching = c.apprentice ? `<span class="subtext">Teaching ${esc(c.apprentice)}</span>` : '';
    const choices = mentorshipOptions(crew, c, ship);
    const mentor = choices.length || c.mentorStudent ? `<label class="post-pick">Trainee <select data-action="crew-mentor" data-roster="${esc(roster)}" data-index="${index}" aria-label="Trainee for ${esc(c.name)}" ${disabled ? 'disabled' : ''}>
      <option value="">Choose automatically</option>
      ${choices.map((person) => `<option value="${crew.indexOf(person)}" ${person.name === c.mentorStudent ? 'selected' : ''}>${esc(person.name)}</option>`).join('')}
      ${c.mentorStudent && !choices.some(({ name }) => name === c.mentorStudent) ? `<option selected disabled>${esc(c.mentorStudent)} (unavailable)</option>` : ''}
    </select></label>` : '';
    const potential = c.isFounder ? '' : potentialKnown(s, c)
      ? `<span class="tag tag--potential" title="How far they could grow">Potential: ${esc(potentialLabel(c.hiddenPotential ?? 50))}</span>`
      : `<span class="subtext" title="You'll know after a month aboard">Potential: not known yet</span>`;
    return `<div class="officer-row">${pick}${potential}${rank}${mentor}${teaching}${learning}</div>`;
  }

  roboticsPanels(s, view) {
    const disabled = Boolean(s.guard());
    const shopOpen = this.el('panel-crew').querySelector('.robot-shop')?.open;
    const robots = view.units.map((unit) => `<li class="robot-card">
      <div><strong>${esc(unit.name)}</strong> ${this.assetButton('Robot/' + unit.id)} <span class="subtext">${esc(unit.id)} · ${esc(unit.tier)} · ${unit.online ? 'On duty' : 'Standby'}</span>
        <p class="subtext">${esc(unit.duty)} · ${unit.condition}% condition · up to +${unit.assist} skill</p></div>
      <div class="controls">
        <button type="button" class="btn-secondary" data-action="robotics" data-arg="toggle|${esc(unit.id)}" ${disabled || !unit.canToggle ? 'disabled' : ''}>${unit.on ? 'Stand down' : 'Assign to duty'}</button>
        ${unit.saving>0?`<small>${esc(unit.builder)} can fabricate parts and save ${money(unit.saving)} on service.</small>`:''}
        ${unit.service > 0 ? `<button type="button" class="btn-secondary" data-action="robotics" data-arg="service|${esc(unit.id)}" ${disabled || s.company.cash < unit.service ? 'disabled' : ''}>Service · ${money(unit.service)}</button>` : ''}
        ${unit.sale !== null ? `<button type="button" class="btn-ghost" data-action="robotics-sell" data-arg="${esc(unit.id)}" ${disabled ? 'disabled' : ''}>Sell · ${money(unit.sale)}</button>` : ''}
      </div></li>`).join('');
    const offers = view.offers.map((item) => `<article class="robot-card">
      <div><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p><p class="subtext">${esc(item.tier)} · +${item.assist} ${esc(item.duty)} skill · ${money(item.daily)}/day underway</p></div>
      <div><button type="button" class="btn-secondary" data-action="robotics" data-arg="buy|${item.id}" ${disabled || item.blocker ? 'disabled' : ''}>Buy · ${money(item.cost)}</button>
      ${item.blocker ? `<p class="subtext">${esc(item.blocker)}</p>` : ''}</div>
    </article>`).join('');
    const people = view.specialists.map((person) => `<article class="robot-card">
      <div><h3>${esc(person.name)}</h3><p class="subtext">${esc(person.identity)} · ${esc(person.role)} · ${esc(pronounsOf(person).label)}</p><p>“${esc(person.pitch)}”</p></div>
      <button type="button" class="btn-secondary" data-action="robotics" data-arg="hire|${person.id}" ${disabled || person.blocker ? 'disabled' : ''}>Sign contract · ${money(person.wage)}/day</button>
      ${person.blocker ? `<p class="subtext">${esc(person.blocker)}</p>` : ''}
    </article>`).join('');
    const petition = view.petition ? `<article class="robot-card">
      <div><h3>Nacre Sen’s service lien</h3><p>The yard workers are raising the release fee by day ${view.petition.due}. You can cover it now. Nacre will consider her own work offers once the lien is discharged.</p></div>
      <button type="button" class="btn-secondary" data-action="robotics" data-arg="back-petition" ${disabled || !view.petition.affordable ? 'disabled' : ''}>Pay release fee · ${money(view.petition.cost)}</button>
    </article>` : '';
    return `${robots || offers ? `<section class="panel" id="crew-robots" tabindex="-1" aria-label="Task robots">
      <div class="panel-head"><h2>Task robots</h2><span class="subtext">${view.installed}/${view.racks} duty slots · ${money(view.daily)}/day</span></div>
      <p class="subtext">A powered unit helps with its specialty. The strongest active unit in each specialty provides the bonus. Units wear down in flight and can be serviced at a yard.</p>
      ${robots ? `<ul class="robot-list">${robots}</ul>` : ''}
      ${offers ? `<details class="robot-shop" ${shopOpen ? 'open' : ''}><summary>Available models</summary><div class="flight-grid">${offers}</div></details>` : ''}
    </section>` : ''}
    ${people || petition ? `<section class="panel" id="crew-specialists" tabindex="-1" aria-label="Specialist contracts">
      <h2>Specialist contracts</h2><div class="flight-grid">${people}${petition}</div>
    </section>` : ''}`;
  }

  personnelPanel(s) {
    this.personnelSession = s;
    const state = this.personnel;
    let data = personnelIndex(s, state);
    if (state.posting !== 'all' && !data.postings.some(({ id }) => id === state.posting)) {
      state.posting = 'all';
      data = personnelIndex(s, state);
    }
    const open = this.el('personnel-panel')?.open ?? false;
    return `<details class="panel personnel-panel" id="personnel-panel" ${open ? 'open' : ''}>
      <summary>Company personnel <span class="subtext">· ${data.totals.all} people · ${data.postings.length} ${data.postings.length===1?"posting":"postings"}</span></summary>
      <div class="chart-lookup-controls">
        <label><span>Find crew</span><input id="personnel-query" type="search" value="${esc(state.query)}" placeholder="Name, ship, port, or specialty" maxlength="80"></label>
        <label><span>Posting</span><select data-action="personnel-posting">
          <option value="all">All postings</option>${data.postings.map(({ id, name }) => `<option value="${esc(id)}" ${state.posting === id ? 'selected' : ''}>${esc(name)}</option>`).join('')}
        </select></label>
        <label><span>Strongest department</span><select data-action="personnel-department">
          <option value="all">All departments</option>
          ${Object.keys(DEPARTMENTS).map(name=>`<option ${name===state.department?'selected':''}>${name}</option>`).join('')}
        </select></label>
        <label><span>Duty status</span><select data-action="personnel-filter">
          ${Object.entries(PERSONNEL_FILTERS).map(([id, label]) => `<option value="${id}" ${state.filter === id ? 'selected' : ''}>${esc(label)} (${data.totals[id]})</option>`).join('')}
        </select></label>
      </div>
      <div class="chart-lookup-controls">${rankingControl(state.sort)}</div>
      <div id="personnel-results">${this.personnelResults(s, data)}</div>
    </details>`;
  }

  refreshPersonnel(focus = null) {
    const results = this.el('personnel-results');
    if (!results || !this.personnelSession) return;
    results.innerHTML = this.personnelResults(this.personnelSession, personnelIndex(this.personnelSession, this.personnel));
    if (focus) {
      const control = this.el(focus);
      if (control && !control.disabled) control.focus();
      else results.querySelector('[data-action="personnel-inspect"]')?.focus();
    }
  }

  personnelResults(s, { rows, postings }) {
    const state = this.personnel;
    const size = 10;
    const offset = Math.min(state.offset, Math.max(0, Math.floor((rows.length - 1) / size) * size));
    state.offset = offset;
    const selected = rows.find(({ person }) => person.name === state.selected);
    const pinned=state.compare??[];
    const everyone=pinned.length?personnelIndex(s).rows:[];
    const compare=pinned.map(name=>everyone.find(r=>r.person.name===name)).filter(Boolean);
    return `${compareWatches(s,compare,esc)}<div class="personnel-grid">
      <div>
        <p class="subtext" role="status">${rows.length ? `Showing ${offset + 1}–${Math.min(offset + size, rows.length)} of ${rows.length}` : 'No crew match.'}</p>
        <ul class="personnel-list">${rows.slice(offset, offset + size).map((row) => `<li>
          <button type="button" class="link-btn" data-action="personnel-inspect" data-arg="${esc(row.person.name)}"
            aria-pressed="${state.selected === row.person.name}">${personnelLabel(s,row,state.sort,esc)}</button>
          <button type="button" class="btn-ghost compare-crew" data-action="watch-compare" data-arg="${esc(row.person.name)}"
            aria-pressed="${pinned.includes(row.person.name)}">${pinned.includes(row.person.name)?'Remove from comparison':pinned.length===2?'Replace first comparison':'Compare'}</button>
          </li>`).join('')}</ul>
        ${rows.length > size ? `<div class="controls">
          <button id="personnel-previous" type="button" class="btn-ghost" data-action="personnel-page" data-arg="-10" ${offset === 0 ? 'disabled' : ''}>Previous crew</button>
          <button id="personnel-next" type="button" class="btn-ghost" data-action="personnel-page" data-arg="10" ${offset + size >= rows.length ? 'disabled' : ''}>Next crew</button>
        </div>` : ''}
      </div>
      ${selected ? this.personnelDetail(s, selected, postings) : ''}
    </div>`;
  }

  personnelDetail(s, row, postings) {
    const { id, index, person, entry, ship, port, role, command, captain, group, leadsFleet, boundary, wage, eta } = row;
    const ordinary = id !== 'derelict';
    const disabled = s.guard() ? 'disabled' : '';
    const berths = ordinary && !person.isFounder && !eta ? postings.filter((posting) => posting.id !== id
      && posting.id !== 'derelict' && (!person.isPartner || posting.id !== 'office') && !posting.underway
      && posting.port === ship.location && posting.berths > posting.crew) : [];
    const commands = id === 'flagship' && !person.isFounder ? s.fleet.filter((posting) => !posting.ship.captain)
      .map((posting) => ({ id: posting.id, name: posting.ship.name, blocker: internalCaptainBlocker(s, posting, person) })) : [];
    const commandShip = group?.commander === FLAGSHIP ? s.ship : s.getFleetShip(group?.commander)?.ship;
    const superior = person.isFounder ? null : ((!captain ? ship.captain?.name : !leadsFleet ? commandShip?.captain?.name : null) ?? s.founder?.name);
    const age = s.getCrewAge(person);
    const flagshipDeputy = id === 'flagship' && s.flagshipDeputy && s.flagshipDeputy === person.personnelId;
    return dossier(s,row,this.personnel.tab,esc,{
      overview:`${this.crewExperience(person)}
        ${boundary?`<p class="warning">${esc(boundary)}</p>`:''}
        ${entry || id==='flagship'?this.officerRow(s,person,index,entry):''}
        ${entry || id==='flagship'?crewPayRequest(s,person,index,entry):''}
        ${this.crewRelationships(s,person)}`,
      service:`<h4>Chain of command</h4>
      <p>${superior?'Reports to '+esc(superior):'Company command'}${flagshipDeputy?' · Flagship deputy':''}
        ${port?' · '+esc(port.short)+(eta?' · ETA day '+eta:''):''}</p>
      ${age.notice?`<p>Retirement notice for day ${age.retirement}</p>`:''}
      ${entry || id==='flagship'?personalEquipment(s,person,index,entry,esc):''}
      ${this.crewJobs(person)}
      ${(person.milestones??[]).slice(-4).map(x=>`<p>${esc(x)}</p>`).join('')}
      ${ordinary ? this.careerProgress(s, person, ship, id, index) : ''}
      ${this.crewRenameForm(s, person, id, index)}
      ${entry && !captain ? `<div class="controls">
        <button type="button" class="btn-secondary" data-action="fleet-captain" data-arg="${esc(id)}|${index}"
          ${disabled || !person.isFit ? 'disabled' : ''}>${command.ready ? 'Appoint captain' : 'Appoint trial captain'}</button>
        <button type="button" class="btn-ghost" data-action="fleet-command" data-arg="successor|${esc(id)}|${index}" ${disabled}>Name as deputy</button>
      </div>` : ''}
      ${id === 'flagship' && !captain ? `<div class="controls">
        <button type="button" class="btn-secondary" data-action="captain" data-arg="${index}" ${disabled || !person.isFit ? 'disabled' : ''}>Hand over flagship command</button>
        ${flagshipDeputy ? '' : `<button type="button" class="btn-ghost" data-action="flagship-deputy" data-arg="${index}" ${disabled || !person.isFit ? 'disabled' : ''}>Name flagship deputy</button>`}
      </div>` : ''}
      ${commands.map(({ id: target, name, blocker }) => `<div class="controls">
        <button type="button" class="btn-secondary" data-action="route-captain" data-arg="${esc(target + '|' + person.name)}"
          ${disabled || blocker ? 'disabled' : ''}>${command.ready ? 'Promote to captain' : 'Appoint trial captain'} · ${esc(name)}</button>
        ${blocker ? `<span class="subtext">${esc(blocker)}</span>` : ''}</div>`).join('')}
      ${captain && group && !leadsFleet ? `<div class="controls">
        <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="order|${esc(group.id)}|commander|${esc(id)}"
          ${disabled || group.run || !person.isFit ? 'disabled' : ''}>Appoint fleet commander · ${esc(group.name)}</button>
        ${group.run ? '<span class="subtext">The fleet must finish its current voyage.</span>' : ''}</div>` : ''}
      ${berths.length ? `<div class="crew-transfer"><label><span>Transfer to a co-docked posting</span>
        <select aria-label="Transfer destination for ${esc(person.name)}">${berths.map((posting) => `<option value="${esc(posting.id)}">${esc(posting.name)} · ${posting.berths - posting.crew} free</option>`).join('')}</select></label>
        <button type="button" class="btn-secondary" data-action="fleet-transfer-between" data-ship="${esc(id)}" data-index="${index}" ${disabled}>Transfer ${esc(person.name)}</button>
      </div>` : ''}
      ${port ? `<button type="button" class="link-btn" data-action="company-port" data-arg="${esc(port.id)}">Show ${esc(port.short)} on chart</button>` : ''}
    `});
  }

  crewRelationships(s, person) {
    const ties = s.getCrewRelationships(person);
    const goal=s.campaignPace==='long' && dutyGoal(person);
    const note=goal?`<p class="subtext"><strong>Personal goal · ${esc(goal.work)}</strong> · ${goal.done}${goal.next?' / '+goal.next+' successes. Next milestone earns 15 XP and 1 loyalty, or 45 XP and 4 loyalty as lead.':' successes · mastered'}</p>`:'';
    if (!ties.length) return note;
    return note+`<details><summary>Working relationships · ${ties.length}</summary><ul class="fleet-reports">${ties.map(({ name, label, day, moment }) =>
      `<li><strong>${esc(label)} · ${esc(name)}</strong><br><span class="subtext">Day ${day} · ${esc(moment)}</span></li>`).join('')}</ul></details>`;
  }

  recruitForecast(s, person, entry = null, terms = {}) {
    const q = hireImpact(s, person, entry, terms);
    const name = esc((entry?.ship ?? s.ship).name);
    if (q.free < 0) return `<p class="subtext">${name} · No spare bunk</p>`;
    const skills = q.skills.map(({skill, gain}) => ({navigation:'NAV', engineering:'ENG', command:'CMD', tactical:'TAC'})[skill] + ' +' + gain);
    if (q.staffing) skills.push('Staffing +' + q.staffing + ' pts');
    const change = skills.join(' · ') || 'Backup crew · no increase to top skills';
    return `<details class="crew-forecast">
      <summary>${name}${q.captain ? ' · Takes command' : ''}<span>${change}</span></summary>
      <p><b>${money(q.month)}</b> for 30 days at this rate<br>${money(q.signing)} signing + ${money(q.pay)}/day</p>
      <p>${q.free} ${q.free === 1 ? 'bunk' : 'bunks'} left · ${q.needed ? q.needed + ' more fit crew needed' : 'Minimum crew met'}<br>Dock fee unchanged at ${money(q.dock)}/day.</p>
      ${q.jobs.length ? `<ul>${q.jobs.map(j=>`<li><span>${esc(j.type)} → ${esc(systemById[j.destination]?.short ?? j.destination)}</span><strong class="${j.end === null || j.end < j.start ? 'bad' : 'good'}">${j.start === null ? 'New fit' : j.start+'%'} → ${j.end === null ? esc(j.reason) : j.end+'%'}</strong></li>`).join('')}</ul>
      <small>Success odds with the usual lead. Check launch limits in Contracts.</small>` : '<small>No local offer shows a change in fit or odds.</small>'}
    </details>`;
  }

  renderCrew(s, m) {
    const { company, ship } = s;
    const robotics = s.getRoboticsView();
    const hiring = s.getHiringBoard();
    const former = s.getCrewDepartures();
    const docked = !ship.travelPlan;
    const posts = POST_IDS.map((id) => { const h = company.crew.find((c) => c.post === id); return `<span class="post-sum ${h ? '' : 'post-sum--open'}">${esc(POSTS[id].name)}: ${h ? `${esc(h.name)} <small>${esc(rankOf(h).name)}</small>` : 'open'}</span>`; }).join('');
    const opened = new Set(Array.from(this.el('panel-crew').querySelectorAll?.('details[data-person][open]') ?? [], item => item.dataset.person));
    const onDuty=companyRooms(s).roster;
    const crew = company.crew.map((c, i) => {
      if (company.crew.length === 1) return this.crewCard(s, c, i,onDuty.find(m=>m.person===c));
      const key = String(c.personnelId ?? c.name);
      const role = c.isCaptain ? 'Captain' : POSTS[c.post]?.name ?? c.archetype ?? 'Crew';
      return `<li><details class="watch-row" data-person="${esc(key)}" ${opened.has(key) ? 'open' : ''}>
        <summary>${avatar(c,36)} <strong>${esc(c.name)}</strong> · ${esc(role)} · Lv ${c.level}
        <span class="${!c.isFit || c.morale<40 ? 'bad' : 'subtext'}">${!c.isFit?'Off duty': 'Morale '+c.morale} · ${money(s.crewDailyPay(c))}/day</span></summary>
        <ul class="watch-person">${this.crewCard(s,c,i,onDuty.find(m=>m.person===c))}</ul></details></li>`;
    }).join('');
    const full = company.crew.length >= ship.maxCrew;
    const survivorDeadlines = new Map(s.waypointSurvivors.filter(({ landed }) => landed !== null)
      .map(({ seed, landed }) => [seed, landed + SURVIVOR_BERTH_DAYS]));
    const recruits = company.availableCrew.map((c, i) => `<li class="recruit ${c.characterId ? 'recruit--notable' : ''}">
      ${avatar(c, 56)}
      <div class="crew-body">
        <div class="crew-name"><strong>${esc(c.name)}</strong>${c.characterId ? '<span class="tag tag--star">&#9733; Worth knowing</span>' : ''}</div>
        ${c.pitch || c.rescueMemory || c.recruitmentPort ? `<p class="recruit-pitch">${esc(c.pitch ?? c.personalHistory)}</p>` : ''}
        ${survivorDeadlines.has(c.rescueSeed) ? `<p class="subtext">Available through day ${survivorDeadlines.get(c.rescueSeed)}.</p>` : ''}
        ${jobBoundary(c) ? `<p class="subtext">${esc(jobBoundary(c))}</p>` : ''}
        <p class="subtext">${esc(species[c.species]?.name ?? 'Human')} · ${esc(c.archetype)} · ${esc(c.rolePreference)}</p>
        <div class="skills"><span>CMD <b>${c.attributes.command}</b></span><span>NAV <b>${c.attributes.navigation}</b></span><span>ENG <b>${c.attributes.engineering}</b></span><span>TAC <b>${c.attributes.tactical ?? '–'}</b></span></div>
        <p>${crewSpecialty(c)}</p>
        ${this.recruitForecast(s, c)}
        <p class="subtext">Market estimate ${money(marketWage(c))}/day · <span class="${marketWage(c) >= c.wage * 1.2 ? 'good' : ''}">${esc(valueLabel(c))}</span></p>
        <div class="tags">${c.traits.map((t) => `<span class="tag ${TRAIT_EFFECTS[t] ? 'tag--trait' : ''}">${esc(t)}</span>`).join('')}</div>
      </div>
      <button type="button" data-action="hire" data-arg="${i}" ${full || !docked || s.isOver || company.cash < s.crewDailyPay(c) ? 'disabled' : ''}>Hire<small>${money(s.crewDailyPay(c))}/day</small></button>
    </li>`).join('');
    this.el('panel-crew').innerHTML = `
      <nav class="room-options crew-links" aria-label="Crew desks">
        <button type="button" data-action="crew-section" data-arg="crew-watch">My watch · ${company.crew.length}</button>
        <button type="button" data-action="crew-section" data-arg="personnel-panel">Find staff</button>
        <button type="button" data-action="crew-section" data-arg="crew-jobs">Hire · ${company.availableCrew.length}</button>
        <button type="button" data-action="crew-section" data-arg="crew-family">Family &amp; partners</button>
      </nav>
      ${requestDesk(s,esc)}
      ${payDesk(s,esc)}
      ${this.personnelPanel(s)}
      <div class="panel">
        <div class="panel-head" id="crew-watch" tabindex="-1"><h2>Crew</h2>
          <div class="controls"><span class="subtext">Payroll ${money(s.dailyWages)}/day · avg fatigue ${Math.round(s.averageFatigue())}</span>
          <button type="button" data-action="rest" ${!docked || s.isOver || s.lastRestDay === s.day ? 'disabled' : ''}>Shore leave<small>${money(m.restCost)}</small></button></div></div>
        ${former.length || hiring.applicants.length || robotics.units.length || robotics.offers.length || robotics.specialists.length || robotics.petition ? `<div class="controls">
          ${former.length ? '<button type="button" class="btn-ghost" data-action="crew-section" data-arg="crew-departures">Former crew</button>' : ''}
          ${hiring.applicants.length ? '<button type="button" class="btn-ghost" data-action="crew-section" data-arg="crew-hiring-exchange">Hiring exchange</button>' : ''}
          ${robotics.units.length || robotics.offers.length ? '<button type="button" class="btn-ghost" data-action="crew-section" data-arg="crew-robots">Task robots</button>' : ''}
          ${robotics.specialists.length || robotics.petition ? '<button type="button" class="btn-ghost" data-action="crew-section" data-arg="crew-specialists">Specialist contracts</button>' : ''}
        </div>` : ''}
        <details class="desk-fold" id="crew-posts" ${this.el('crew-posts')?.open??(false)?'open':''}><summary>Assign posts and mentors</summary>
      <p class="subtext posts-help">Officers help the whole ship. Time in post and relevant duties earn rank. An experienced officer can mentor another crew member in their specialty.</p>
        ${captainPlan(s,company.crew,ship,'flagship',esc)}
        <div class="post-summary">${posts}</div>
      </details>
      <label class="roster-tools">Find crew <input type="search" data-roster="crew" placeholder="Name, role or assignment"><span aria-live="polite"></span></label>
        <ul class="crew-list">${crew}</ul>
      </div>
      <details class="desk-fold" id="crew-hire" ${this.el('crew-hire')?.open??(false)?'open':''}><summary>Local applicants · ${company.availableCrew.length}</summary>
      <div class="panel">
        <div class="panel-head" id="crew-jobs" tabindex="-1"><h2>Recruits at ${esc(systemById[s.recruitSystem ?? ship.location]?.short ?? s.currentSystem.short)}</h2><span class="subtext">${docked ? `Bunks ${company.crew.length}/${ship.maxCrew} · signing bonus is one day's wage · new faces every 5 days` : 'In transit: dock to hire. The next station has its own recruits.'}</span></div>
        ${docked && PORT_RECRUITMENT[ship.location] ? `<p class="subtext">Often recruiting here · ${esc(PORT_RECRUITMENT[ship.location].join(' or '))}</p>` : ''}
        <ul class="recruits">${recruits || '<li class="subtext">Nobody looking for work right now.</li>'}</ul>
      </div>
      </details>
      <details class="desk-fold" id="crew-equipment" ${this.el('crew-equipment')?.open??(false)?'open':''}><summary>Boarding equipment</summary>
      ${this.boardingArmory(s)}
      </details>
      <details class="desk-fold" id="crew-training" ${this.el('crew-training')?.open??(false)?'open':''}><summary>Recruitment and training</summary>
      ${this.hiringExchange(s, hiring)}
      </details>
      <div id="crew-family" tabindex="-1">
      ${legacyDesk(s,esc,this.el('family-register')?.open)}
      ${boardDesk(s,esc,this.el('board-room')?.open)}
      ${forgeDesk(s,esc,this.el('forge-desk')?.open)}
      </div>
      ${fieldPanel(s,esc)}
      ${former.length?`<details class="desk-fold" id="crew-alumni" ${this.el('crew-alumni')?.open?'open':''}><summary>Former crew · ${former.length} contacts</summary>
      ${this.formerCrewPanel(s, former)}</details>`:''}
      <details class="desk-fold" id="crew-robotics" ${this.el('crew-robotics')?.open??(!!robotics.petition)?'open':''}><summary>Robots and specialists</summary>
      ${this.roboticsPanels(s, robotics)}
      </details>
      `;
  }

  boardingArmory(s) {
    const kit = s.getBoardingKit();
    const dockedAtArmory = !s.ship.travelPlan && (s.hasShipyard() || s.ship.location === 'hollow-drift');
    return `<section class="panel"><h2>Boarding armory</h2>
      <p>${esc(BOARDING_ARMOUR[kit.armour].label)} · ${kit.cells}/${SURGE_CELL.capacity} surge cartridges</p>
      <p class="subtext">Stun cartridges and close-quarters weapons are standard equipment. Insulated suits protect against shock. Powered armour handles breaches but is vulnerable to surge.</p>
      ${dockedAtArmory ? `<div class="controls">${Object.entries(BOARDING_ARMOUR).filter(([id]) => id !== 'standard').map(([id, item]) =>
        `<button type="button" data-action="boarding-gear" data-arg="${id}" ${kit.armour === id || s.guard() ? 'disabled' : ''}>${esc(item.label)} · ${money(item.price)}</button>`).join('')}
        <button type="button" data-action="boarding-gear" data-arg="cell" ${kit.cells >= SURGE_CELL.capacity || s.guard() ? 'disabled' : ''}>Stock a surge cartridge · ${money(SURGE_CELL.price)}</button></div>`
        : '<p class="subtext">Stock the armory at a shipyard or Hollow Drift.</p>'}
    </section>`;
  }


  formerCrewPanel(s, records) {
    if (!records.length) return '';
    const opened=new Set(Array.from(this.el('crew-departures')?.querySelectorAll?.('.former-file[open]')??[],node=>node.dataset.record));
    const active = records.filter(({ person }) => person);
    const history = records.filter(({ person }) => !person).slice(0, 10);
    const disabled = Boolean(s.guard());
    return `<section class="panel" id="crew-departures" tabindex="-1">
      <div class="panel-head"><h2>Former crew</h2>${active.length ? `<span class="subtext" role="status" id="former-crew-results">${active.length} contact${active.length === 1 ? '' : 's'}</span>` : ''}</div>
      ${active.length ? '<label><span>Find former crew</span> <input id="former-crew-query" type="search" placeholder="Name, role, employer or port" maxlength="80"></label>' : ''}
      ${active.length ? `<ul class="recruits">${active.map((record) => {
        const station = systemById[record.contact];
        const employer = COMPANY_BY_ID[record.employer];
        const options = record.targets.filter(({ free }) => free > 0);
        const division=s.forge.firms.find(f=>!f.closed&&f.spin?.workers.includes(record.id));
        const status = division?'On the breakaway payroll.':record.outcome==='owner'?'Commands an independent ship. See The Forge.':record.outcome === 'retired' ? 'Retired from active service. Service record and contacts retained.'
          : !record.willing ? 'Declined another berth with your company.'
          : record.ready ? (employer ? 'Willing to discuss a transfer at their crew office.'
            : record.outcome === 'moved' ? 'Looking for a berth.' : `Taking local offers through day ${record.closes}.`)
            : `${employer ? 'Committed to their current posting' : 'On shore leave'} through day ${record.availableFrom - 1}.`;
        const posting=division?division.name:record.outcome==='owner'?'Owner-operator':record.outcome==='retired'?'Retired':employer?.name??'Between berths';
        const port=station?.short??'Uncharted';
        const availability=record.targets.length?'At this port':record.ready&&record.willing&&!['retired','owner'].includes(record.outcome)?'Open to offers':'';
        return `<li class="former-contact" data-former-crew="${esc([record.name,station?.name,posting,port,availability,record.person.archetype].filter(Boolean).join(' '))}">
          <details class="former-file" data-record="${esc(record.id)}" ${opened.has(String(record.id))?'open':''}>
          <summary><span>${avatar(record.person,44)}<span><strong>${esc(record.name)}</strong>
            <small>${esc(posting)} · ${esc(port)}</small>
            ${availability?'<small class="good">'+availability+'</small>':''}</span></span></summary>
          <div class="recruit">
          <div class="crew-body">
            <strong>${esc(record.name)}</strong>
            <p class="subtext">Day ${record.day} · ${esc(record.label)} · ${esc(systemById[record.port].short)}</p>
            <p><strong>${esc(division?division.name:record.outcome==='owner'?'Owner-operator':record.outcome === 'retired' ? 'Retired' : employer ? employer.name : 'Between berths')}</strong> · ${esc(station?.name ?? 'Outside your current charts')}<br>
              <span class="subtext">${record.sighting ? 'Last posting confirmed day ' + record.sighting.day : 'Departure port'}</span></p>
            <p>${esc(status)}</p>
            ${record.terms ? `<p class="subtext">${money(record.terms.wage)}/day base pay · ${money(record.terms.signing)} signing payment
              ${record.terms.safeDays ? ` · ${record.terms.safeDays} days of civilian duties` : ''}</p>` : ''}
            ${record.terms ? options.map(({ id }) => this.recruitForecast(s, record.person, id === 'flagship' ? null : s.getFleetShip(id), record.terms)).join('') : ''}
            ${record.followed?'<p>Followed '+esc(s.crewDepartures.cases.find(r=>r.id===record.followed)?.name??'a former colleague')+' to this employer.</p>':''}
            ${this.crewRelationships(s, record.person)}
            ${record.person.career?.service?.length ? `<details><summary>Service record</summary><ul class="fleet-reports">${record.person.career.service.map(({ day, ship, detail }) =>
              `<li>Day ${day} · ${esc(ship)} · ${esc(detail)}</li>`).join('')}</ul></details>` : ''}
          </div>
          ${record.targets.length ? `<div class="crew-transfer"><label><span>Ship berth</span><select aria-label="Ship for ${esc(record.name)}">${options.map(({ id, name }) =>
              `<option value="${esc(id)}">${esc(name)}</option>`).join('') || '<option value="">All docked ships are full</option>'}</select></label>
            <button type="button" class="btn-secondary" data-action="rehire-crew" data-arg="${esc(record.id)}"
              ${disabled || !options.length || s.company.cash < record.terms.signing ? 'disabled' : ''}>Rehire ${esc(record.name)}</button></div>`
            : station ? `<button type="button" class="btn-secondary" data-action="company-port" data-arg="${esc(station.id)}">Find ${esc(station.short)}</button>` : ''}
          </div></details>
        </li>`;
      }).join('')}</ul>` : ''}
      ${history.length ? `<details ${active.length ? '' : 'open'}><summary>Where people went</summary><ul class="fleet-reports">${history.map((entry) =>
        `<li>Day ${entry.settled} · ${esc(entry.name)} ${entry.outcome === 'returned' ? 'returned to your company'
          : entry.employer ? 'signed with ' + esc(COMPANY_BY_ID[entry.employer]?.name ?? 'another carrier') : 'left to look for work elsewhere'}.</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  hiringExchange(s, { applicants, placements }) {
    if (!applicants.length && !placements.length) return '';
    const disabled = Boolean(s.guard());
    const groups = new Map();
    for (const entry of applicants) {
      const region = regionOf(entry.port);
      if (!groups.has(region)) groups.set(region, []);
      groups.get(region).push(entry);
    }
    return `<section class="panel" id="crew-hiring-exchange" tabindex="-1">
      <div class="panel-head"><h2>Hiring exchange</h2><span class="subtext">${applicants.length} current ${applicants.length === 1 ? 'application' : 'applications'}</span></div>
      ${[...groups].map(([region, local]) => `<details class="hiring-region" ${groups.size === 1 || local.some(({ targets }) => targets.length) ? 'open' : ''}>
        <summary>${esc(REGIONS[region].name)} · ${local.length} ${local.length === 1 ? 'applicant' : 'applicants'}</summary>
        <ul class="recruits">${local.map((entry) => {
        const { id, person, port, closes, signing, targets } = entry;
        return `<li class="recruit">${avatar(person, 52)}
          <div class="crew-body">
            <div class="crew-name"><strong>${esc(person.name)}</strong><span class="chip">Lv ${person.level}</span></div>
            <p class="recruit-pitch">${esc(person.personalHistory)}</p>
            <p>${crewSpecialty(person)}</p>
            <div class="skills"><span>CMD <b>${person.attributes.command}</b></span><span>NAV <b>${person.attributes.navigation}</b></span><span>ENG <b>${person.attributes.engineering}</b></span><span>TAC <b>${person.attributes.tactical}</b></span></div>
            <p class="subtext">${esc(systemById[port].name)} · through day ${closes} · ${money(signing)} signing bonus · standing ${entry.standing>0?'+':''}${entry.standing}%${entry.unrest?' · low morale +10%':''}</p>
            ${targets.filter(t => t.free).map(({id}) => this.recruitForecast(s, person, id === 'flagship' ? null : s.getFleetShip(id), { signing })).join('')}
          </div>
          ${targets.length ? `<div class="crew-transfer"><label><span>Ship berth</span><select aria-label="Ship for ${esc(person.name)}">${targets.filter(({ free }) => free).map(({ id, name, wages }) =>
            `<option value="${esc(id)}">${esc(name)} · ${money(wages)}/day</option>`).join('') || '<option value="">All docked ships are full</option>'}</select></label>
            <button type="button" class="btn-secondary" data-action="crew-hiring-board" data-arg="${esc(id)}"
              ${disabled || !targets.some(({ free }) => free) || s.company.cash < signing ? 'disabled' : ''}>Hire ${esc(person.name)}</button></div>`
            : `<button type="button" class="btn-secondary" data-action="company-port" data-arg="${esc(port)}">Find ${esc(systemById[port].short)}</button>`}
        </li>`;
      }).join('')}</ul></details>`).join('')}
      ${placements.length ? `<details ${!applicants.length ? 'open' : ''}><summary>Recent placements</summary><ul class="fleet-reports">${placements.slice(0, 8).map((entry) =>
        `<li>Day ${entry.day} · ${esc(entry.name)} ${entry.outcome === 'hired' ? 'joined your company' : entry.employer
          ? 'signed with ' + esc(COMPANY_BY_ID[entry.employer].name) + ' for ' + money(entry.paid) : 'left the port for work elsewhere'}.</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  // --------------------------------------------------------------- fleet

  serviceFinances(term, heading) {
    const accounts = serviceAccounts(term);
    if (!accounts) return `<p class="subtext">This term recorded ${money(term.gross)} in freight and ${money(term.credits)} in service fees. Full operating costs and margin are unavailable for this term.</p>`;
    const costs = [
      ['Payroll', accounts.payroll], ['Fuel purchased', accounts.fuel], ['Dock fees', accounts.dockFees],
      ['Repairs', accounts.repairs], ['Other running costs', accounts.upkeep], ['Service fees and standby', accounts.serviceFees]
    ];
    const fact = (label, value) => `<div class="kv"><span>${label}</span><strong>${money(value)}</strong></div>`;
    return `<section class="service-candidate" aria-label="${heading}">
      <h3>${heading}</h3>
      ${accounts.complete ? '' : `<p class="subtext">Partial record · tracking began on day ${accounts.fromDay}.</p>`}
      <div class="kv-grid">
        <div class="kv"><span>Operating margin</span><strong class="${accounts.margin < 0 ? 'bad' : 'good'}">${signed(accounts.margin)}</strong></div>
        ${fact('Scheduled freight', accounts.freight)}
        ${fact('Freight on the way', accounts.positioningIncome)}
        ${fact('Operating costs', accounts.costs)}
      </div>
      <details><summary>Cost breakdown</summary><div class="kv-grid">${costs.map(([label, amount]) => fact(label, amount)).join('')}</div>
        <p class="subtext">${money(accounts.repositioning)} of these costs were incurred getting the ship to a route port.</p>
      </details>
      <p class="subtext">Cash received less cash spent. Ship purchase, financing and the establishment bonus are outside this margin.${accounts.bonus ? ` Establishment bonus received: ${money(accounts.bonus)}.` : ''}</p>
    </section>`;
  }

  servicePanel(s) {
    const route = SERVICE_ROUTE;
    const view = s.getServiceView();
    const { active, lastBid, lastTerm } = view;
    const ports = route.ports.map((id) => systemById[id].short).join(' ↔ ');
    let body;
    if (active) {
      const assigned = s.getFleetShip(active.entryId);
      const terms = BID_TERMS[active.terms];
      const available = view.replacements;
      body = `
        <p><strong>${esc(assigned?.ship.name)}</strong> · ${esc(terms.label)} · ${money(terms.rate)} per completed sailing</p>
        <div class="kv-grid">
          <div class="kv"><span>On time</span><strong>${active.onTime} of ${route.onTimeTarget} needed</strong></div>
          <div class="kv"><span>Sailings accounted for</span><strong>${active.slot - (active.run ? 1 : 0)} of ${route.sailings}</strong></div>
          <div class="kv"><span>Next departure</span><strong>${active.withdrawAfterRun ? 'Withdrawal queued' : view.nextDeparture ? `Day ${view.nextDeparture}` : 'Final sailing dispatched'}</strong></div>
          <div class="kv"><span>Current load</span><strong>${active.run ? `Due day ${active.run.dueDay}` : 'No load aboard'}</strong></div>
          <div class="kv"><span>Late / partial / missed</span><strong>${active.late} / ${active.partial} / ${active.missed}</strong></div>
          <div class="kv"><span>Covered by Marrow</span><strong>${active.covered}</strong></div>
        </div>
        ${this.serviceFinances(active, 'Current term accounts')}
        <p class="subtext">A departure can slip one day. A late or partial delivery costs ${money(route.lateCredit)}. A failed or missed sailing costs ${money(route.missedCredit)}. An uncovered departure also costs standing at both ports.</p>
        <div class="controls">
          ${available.map((entry) => `<button type="button" class="btn-secondary" data-action="service-reassign" data-arg="${esc(entry.id)}" ${active.run || s.isOver ? 'disabled' : ''}>Reassign to ${esc(entry.ship)}</button>`).join('')}
        </div>
        ${s.isOver ? '' : active.withdrawAfterRun ? '<button type="button" class="btn-secondary" data-action="service-withdraw">Cancel queued withdrawal</button>' :
          `<details><summary>Withdraw${active.run ? ' after this sailing' : ' from the supply run'}</summary>
          <p class="subtext">Pay ${money(route.withdrawalFee)} and end the term${active.run ? ' once the current sailing is settled' : ' now'}.</p>
          <button type="button" class="btn-ghost btn-ghost--danger" data-action="service-withdraw">Confirm route withdrawal</button></details>`}
        ${view.nextDeparture && !active.withdrawAfterRun && s.reach.rival.status !== 'gone' ? `<div class="service-candidate">
          <h3>Standby cover</h3>
          <p class="subtext">Marrow Line can take a missed departure if the lane stays open. Reserve for ${money(route.standbyBooking)} and pay ${money(route.standbySailing)} if they sail. Covered loads do not count toward your on-time target.</p>
          ${view.standbyBlocker ? `<p class="subtext">${esc(view.standbyBlocker)}</p>` : `<button type="button" class="btn-secondary" data-action="service-cover" ${s.isOver ? 'disabled' : ''}>Reserve Marrow standby</button>`}
        </div>` : ''}`;
    } else if (view.blocker) {
      body = `<p class="subtext">${esc(view.blocker)}</p>`;
    } else if (!view.candidates.length) {
      body = `<p>Add a used ship to the fleet at a yard, then hire or transfer a captain. A captain on minimum staffing will hire enough hands for the run.</p>
        <button type="button" class="btn-primary" data-action="goto-tab" data-arg="shipyard">Open Shipyard</button>`;
    } else {
      body = `<p class="subtext">Your score must exceed Marrow Line's offer or the Cooperative's minimum. Reputation, standing at both ports, captain, hull condition, and past service all count.</p>
        ${view.candidates.map((entry) => `<section class="service-candidate"><h3>${esc(entry.ship)}</h3>
          ${entry.blocker ? `<p class="subtext">${esc(entry.blocker)}</p>` : `<div class="service-terms">
            ${entry.terms.map((term) => `<div class="service-term">
              <strong>${esc(term.label)}</strong>
              <span>${money(term.rate)} per sailing · ${term.cargoUnits} hold</span>
              ${term.costs ? `<span class="subtext">Budget ${money(term.costs.regularCosts)} for current payroll, fuel and berths${term.costs.handsMissing ? `, plus pay for ${term.costs.handsMissing} more` : ''}.</span>` : ''}
              <span class="subtext">Due ${term.transit} ${term.transit === 1 ? 'day' : 'days'} after scheduled departure · typical transit ${term.estimatedTransit}d</span>
              <span class="${!term.blocker && term.score > term.target ? 'good' : 'subtext'}">${term.score} vs ${term.target} (${esc(term.competing ? RIVAL.name : 'client minimum')})</span>
              ${term.blocker ? `<span class="subtext">${esc(term.blocker)}</span>` : ''}
              <button type="button" class="btn-secondary" data-action="service-bid" data-arg="${esc(entry.id)}|${esc(term.key)}" ${term.blocker ? 'disabled' : ''}>Bid · ${esc(term.label)}</button>
            </div>`).join('')}
          </div>`}</section>`).join('')}`;
    }
    const rivalHistory = lastBid ? `<p class="subtext">Day ${lastBid.day} bid: ${lastBid.won ? 'won' : 'declined'} at ${lastBid.score} vs ${lastBid.target}${lastBid.rival ? ` against ${esc(RIVAL.name)}` : ''}.</p>` : '';
    const result = lastTerm ? `<p class="subtext">Last term ended on day ${lastTerm.day}. ${lastTerm.outcome === 'renewable' ? 'Qualified for renewal.' : lastTerm.outcome === 'withdrawn' ? 'Withdrew.' : 'Missed the service target.'}
      ${lastTerm.onTime} on time, ${lastTerm.late} late, ${lastTerm.partial} partial, ${lastTerm.missed} missed, ${lastTerm.covered} covered.</p>
      ${this.serviceFinances(lastTerm, 'Last term accounts')}` : '';
    return `<section class="panel service-panel">
      <div class="panel-head"><h2>${icon('route')} ${esc(route.name)}</h2><span class="subtext">${esc(ports)}</span></div>
      <p>${esc(route.client)} needs a ship for ${route.sailings} sailings, one every ${route.interval} days. ${route.onTimeTarget} on-time deliveries qualify for renewal. ${view.firstProvenDay ? `First term proven on day ${view.firstProvenDay}.` : `First proven term earns ${money(route.firstTermBonus)}.`}</p>
      ${view.firstProvenDay ? '' : `<p class="subtext">Trial deliveries on this lane ${view.trial.full}/${view.trial.total} on time. The broker uses your last ${route.trialWindow} attempts.</p>`}
      ${body}${rivalHistory}${result}
    </section>`;
  }

  flightStores(s, ship, id) {
    const gear = s.getFlightEquipment(ship);
    if (!gear) return '';
    const stores = [gear.max.missiles ? 'Missile volleys ' + gear.missiles + '/' + gear.max.missiles : '',
      gear.max.drones ? 'Drone sorties ' + gear.drones + '/' + gear.max.drones : '',
      gear.max.probes ? 'Survey probes ' + gear.probes + '/' + gear.max.probes : '',
      'Decoys ' + gear.decoys + '/' + gear.max.decoys].filter(Boolean).join(' · ');
    return `<p class="subtext">${esc(stores)}</p>${gear.cost ? `<button type="button" class="btn-secondary" data-action="flight-restock" data-arg="${esc(id)}" ${gear.blocker || s.guard() ? 'disabled' : ''}>Replenish stores · ${money(gear.cost)}</button>${gear.blocker ? `<p class="subtext">${esc(gear.blocker)}</p>` : ''}` : ''}`;
  }

  patrolSponsorPanel(sponsor, group = null, disabled = false) {
    if (!sponsor) return '';
    const { active, recent } = sponsor;
    return `<div class="contact-dispatch">
      <h4>Patrol sponsor · ${esc(sponsor.broker)}</h4>
      ${active ? `<p class="subtext">${esc(active.fleet)} · through day ${active.ends} · ${active.visits.length}/${sponsor.stops} paid check-ins ·
        ${money(active.paid)} paid · ${money(active.remaining)} reserved · ${money(active.runningCost)} spent by the fleet${active.rescue ? ` · rescued ${esc(active.rescue.ship)}` : ''}</p>`
      : `<p class="subtext">${sponsor.blocker ? esc(sponsor.blocker) : `${money(sponsor.stopFee)} at each of the first ${sponsor.stops} different ports ·
        ${money(sponsor.rescueFee)} for the first public rescue · ${sponsor.days} days`}</p>`}
      ${group && sponsor.forGroup ? `<button type="button" class="btn-ghost" data-action="fleet-command"
        data-arg="patrol-contract|${esc(group.id)}|release" ${disabled ? 'disabled' : ''}>Release paid term</button>`
      : group && !active ? `<button type="button" class="btn-secondary" data-action="fleet-command"
        data-arg="patrol-contract|${esc(group.id)}|sign" ${disabled || sponsor.blocker ? 'disabled' : ''}>Sign paid patrol</button>`
      : !group ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">Open Fleet command</button>' : ''}
      ${recent ? `<p class="subtext">Last term closed day ${recent.closed} · ${esc(recent.reason)} · ${money(recent.paid)} paid · ${money(recent.runningCost)} fleet costs</p>` : ''}
    </div>`;
  }

  fleetCommandPanel(s) {
    const view = s.getFleetCommandView();
    const disabled = s.isOver || s.hasBlockingEvent || s.pendingCombat || s.pendingFleetCall;
    const hullById = new Map(view.hulls.map((hull) => [hull.id, hull]));
    const setting = (group, field, choices, current, member = '') => `<select data-action="fleet-group-setting" data-group="${esc(group.id)}" data-field="${field}" data-ship="${esc(member)}" ${disabled || (group.run && !['battle-policy', 'retreat-hull', 'ship-combat', 'patrol-response', 'loss-policy'].includes(field)) ? 'disabled' : ''}>
      ${choices.map(([value, label]) => `<option value="${esc(value)}" ${current === value ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
    const groups = view.groups.map((group) => {
      const toggle = view.groups.length > 1 ? `<button class="ops-row" data-action="inspect-group" data-arg="${esc(group.id)}" aria-expanded="${this.groupPanel===group.id}">
        <strong>${esc(group.name)} · ${group.members.length} ships</strong><span>${esc(group.capacityBlocker || group.status)}</span><b>${this.groupPanel===group.id?'Close':'Orders ›'}</b></button>` : '';
      if (toggle && this.groupPanel !== group.id) return `<section class="command-fleet" id="command-panel-${esc(group.id)}">${toggle}</section>`;
      const members = group.members.map(({ id, role, battleOrder }) => {
        const hull = hullById.get(id);
        return `<li><span><strong>${esc(hull.name)}</strong> · ${hull.underway ? 'En route to ' : ''}${esc(hull.port)}</span>
          <label>Role for ${esc(hull.name)} ${setting(group, 'role', Object.entries(FLEET_ROLES), role, id)}</label>
          ${id === FLAGSHIP ? '' : `<label>Combat order for ${esc(hull.name)} ${setting(group, 'ship-combat', Object.entries(REMOTE_SHIP_ORDERS), battleOrder ?? 'doctrine', id)}</label>`}</li>`;
      }).join('');
      const leaders = [['', 'Choose a commander'], ...group.members.filter(({ id }) => hullById.get(id).captain).map(({ id }) => [id, `${hullById.get(id).captain} · ${hullById.get(id).name}`])];
      const lead = s.getFleetShip(group.commander);
      const offers = group.offers.map((offer) => `<li><span><strong>${esc(systemById[offer.to].short)}</strong> · ${money(offer.payout)} · ${offer.chance}% odds · ${offer.days} day(s)</span>
        ${offer.blocker ? '' : `<span class="subtext">Quoted fuel, tolls and wages ${money(offer.estimatedCosts)} · expected cash margin ${signed(offer.net)}</span>`}
        ${offer.waitingForReserve ? '<span class="subtext">Waiting for cash above the reserve before an autonomous launch.</span>' : ''}
        ${offer.leads.filter(({ supervisor }) => supervisor).map(({ lead, supervisor, type }) => `<span class="subtext">${esc(lead)} leads ${esc(type.toLowerCase())} under ${esc(supervisor)}.</span>`).join('')}
        ${offer.blocker ? `<span class="subtext">${esc(offer.blocker)}</span>` : `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="group-job|${esc(group.id)}|${esc(offer.to)}" ${disabled ? 'disabled' : ''}>Take fleet contract</button>`}</li>`).join('');
      const history = group.receipts.map((item) => `<li>Day ${item.day} · ${esc(FLEET_JOBS[item.kind].name)} to ${esc(systemById[item.to].short)} · ${item.result === 'SUCCESS' ? 'Completed' : item.result === 'PARTIAL' ? 'Partial delivery' : 'Failed'} · ${money(item.paid)}
        ${item.runningCost == null ? '' : `<br><small class="subtext">Recorded voyage costs ${money(item.runningCost)} · cash margin ${signed(item.paid - item.runningCost)}${item.runningCost !== item.estimatedCosts ? ` · quoted costs ${money(item.estimatedCosts)}` : ''}</small>`}
        ${item.training?.map(({ ship, lead, supervisor, type }) => `<br><small class="subtext">${esc(ship)} · ${esc(lead)} led ${esc(type.toLowerCase())} under ${esc(supervisor)}.</small>`).join('') ?? ''}</li>`).join('');
      const activeLeads = group.run?.job?.witnesses?.filter(({ lead, type }) => lead && type) ?? [];
      return `<section class="command-fleet" id="command-panel-${esc(group.id)}" aria-label="${esc(group.name)}">${toggle}
        <div class="panel-head"><h3>${esc(group.name)}</h3><span class="subtext">${group.members.length} ships · ${group.points}/${group.pointLimit} command points</span></div>
        ${group.capacityBlocker ? `<p class="warning">${esc(group.capacityBlocker)}</p>` : ''}
        <p><strong>${esc(group.status)}</strong>${group.order ? ` · ${esc(FLEET_DISPATCH_MODES[group.order.mode])}` : ''}</p>
        ${activeLeads.length ? `<ul class="fleet-reports" aria-label="Duty leads on this contract">${activeLeads.map(({ id, type, lead, supervisor }) =>
          `<li>${esc(hullById.get(id).name)} · ${esc(type)} · ${esc(lead)}${supervisor ? ` under ${esc(supervisor)}` : ''}</li>`).join('')}</ul>` : ''}
        ${group.patrol ? `<p class="subtext">${group.order?.mode === 'hold' ? 'Patrol temporarily diverted' : 'Patrol base'} · ${esc(systemById[group.patrol.base].short)} · ${group.patrol.stops} completed patrol passages</p>` : ''}
        ${this.patrolSponsorPanel(group.sponsor, group, disabled)}
        ${!group.order && group.lastLossReview ? `<p class="subtext">Held at ${esc(systemById[group.lastLossReview.port].short)} on day ${group.lastLossReview.day} after two jobs lost money. Send the fleet from the chart when you’re ready.</p>` : ''}
        <div class="dispatch-fields">
          <label>Commander ${setting(group, 'commander', leaders, group.commander ?? '')}</label>
          <label>Contract type ${setting(group, 'duty', Object.entries(FLEET_JOBS).map(([key, job]) => [key, job.name]), group.duty)}</label>
          ${!group.hasFlagship ? `<label>Autonomous losses ${setting(group, 'loss-policy', Object.entries(FLEET_LOSS_POLICIES), group.lossPolicy)}</label>` : ''}
          <label>Standing combat order ${setting(group, 'battle-policy', Object.entries(BATTLE_POLICIES).map(([key, policy]) => [key, policy.label]), group.battlePolicy)}</label>
          <label>Break off at lead hull ${setting(group, 'retreat-hull', [30,35,45,60,75].map(n => [String(n), n+'%']), String(group.retreatHull))}</label>
          ${!group.hasFlagship && group.mandate.legacy ? `<label>Patrol distress response ${setting(group, 'patrol-response', Object.entries(PATROL_RESPONSE), group.patrolResponse)}</label>` : ''}
          ${lead ? `<label>Commander’s authority <select data-action="fleet-order" data-ship="${esc(lead.id)}" data-field="authority" ${disabled ? 'disabled' : ''}>
            ${Object.entries(COMMAND_AUTHORITY).map(([key, item]) => `<option value="${key}" ${lead.orders.authority === key ? 'selected' : ''}>${esc(item.label)}</option>`).join('')}</select></label>` : ''}
        </div>
        <ul class="command-members">${members || '<li class="subtext">Assign ships using Fleet assignments.</li>'}</ul>
        ${group.members.length ? `<p class="subtext">Formation · ${group.capabilities.cargo} free cargo · ${group.capabilities.escorts} armed escorts · ${group.capabilities.sensorShips} scanners · ${group.capabilities.labs} field labs · ${group.capabilities.support} support</p>` : ''}
        <div class="controls">
          <button type="button" class="btn-secondary" data-action="show-on-chart" data-arg="${esc(group.id)}" data-region="${esc(systemById[group.from ?? group.run?.from ?? group.order?.port]?.region ?? '')}">Send from chart</button>
          ${group.maySail ? `<button type="button" class="btn-primary" data-action="fleet-command" data-arg="group-sail|${esc(group.id)}" ${disabled ? 'disabled' : ''}>Sail next leg with flagship</button>` : ''}
          ${group.order ? `<button type="button" class="btn-secondary" data-action="fleet-command" data-arg="order|${esc(group.id)}|hold" ${disabled ? 'disabled' : ''}>Stand down</button>` : ''}
          ${group.canDisband ? `<button type="button" class="btn-ghost" data-action="fleet-command" data-arg="disband|${esc(group.id)}" ${disabled ? 'disabled' : ''}>Disband fleet</button>` : ''}
        </div>
        ${group.hasFlagship && group.target ? '<p class="subtext">If the ships are spread out, fly the flagship to the rendezvous. When docked together, you choose when the fleet sails.</p>' : ''}
        ${group.from && group.members.length && !group.patrol ? `<details class="command-jobs"><summary>Contracts at ${esc(systemById[group.from].short)}</summary>
          ${offers ? `<ul>${offers}</ul>` : `<p class="subtext">${esc(group.blocked ?? 'The fleet is already committed.')}</p>`}</details>` : ''}
        <p class="subtext">Receipts ${money(group.income)} · recorded running costs ${money(group.costs)} · balance ${signed(group.income - group.costs)}</p>
        ${this.fleetBattleReports(s, group)}
        ${history ? `<details><summary>Recent fleet receipts</summary><ul class="fleet-reports">${history}</ul></details>` : ''}
      </section>`;
    }).join('');
    const roster = view.hulls.map((hull) => `<li><span><strong>${esc(hull.name)}</strong>${hull.id === FLAGSHIP ? ' · Flagship' : ''}<br><small class="subtext">${esc(hull.recommended)} fit · ${esc(hull.plating)} · ${hull.commandPoints} command ${hull.commandPoints === 1 ? 'point' : 'points'}</small></span>
      <label>Fleet for ${esc(hull.name)} <select data-action="fleet-assign" data-ship="${esc(hull.id)}" ${disabled || hull.blocker ? 'disabled' : ''}>
        <option value="">Independent</option>
        ${view.groups.map((group) => {
          const full = group.points + hull.commandPoints > group.pointLimit && hull.groupId !== group.id;
          return `<option value="${esc(group.id)}" ${hull.groupId === group.id ? 'selected' : ''} ${group.id !== hull.groupId && (group.run || full) ? 'disabled' : ''}>${esc(group.name)}${full ? ' · over command limit' : ''}</option>`;
        }).join('')}
      </select></label>
      ${hull.blocker ? `<span class="subtext">${esc(hull.blocker)}</span>` : ''}</li>`).join('');
    return `<section class="panel fleet-command">
      <div class="panel-head"><h2>${icon('route')} Fleet command</h2><span class="subtext">${view.groups.length}/${view.groupLimit} fleets</span></div>
      ${view.chartered ? '' : `<p>Register a company fleet charter at a shipyard to command up to five fleets and 25 ships.</p>
        <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="charter" ${disabled || view.charterBlocker ? 'disabled' : ''}>Register fleet charter · ${money(TASK_FLEET_RULES.charterPrice)}</button>
        ${view.charterBlocker ? `<p class="subtext">${esc(view.charterBlocker)}</p>` : ''}`}
      ${view.groups.length < view.groupLimit ? `<div class="dispatch-fields"><label>Fleet name <input id="fleet-group-name" type="text" maxlength="24"></label>
        <button type="button" class="btn-primary" data-action="fleet-create" ${disabled ? 'disabled' : ''}>Create fleet</button></div>` : ''}
      <div class="command-grid">${groups}</div>
      ${view.groups.length ? `<details class="command-roster" ${(this.el('panel-fleet').querySelector?.('.command-roster')?.open ?? view.groups.length < 2) ? 'open' : ''}><summary>Fleet assignments</summary><ul class="command-members">${roster}</ul></details>` : ''}
    </section>`;
  }

  captainRequestsPanel(s) {
    const requests = s.getCaptainRequests();
    const recent = s.fleet.map(({ authorityReview }) => authorityReview).filter((review) => review?.closed && s.day - review.closed <= 7)
      .sort((a, b) => b.closed - a.closed).slice(0, 5);
    if (!requests.length && !recent.length) return '';
    const outcomes = { approved: 'Authority changed', declined: 'Orders kept', expired: 'Reply window closed', superseded: 'Orders set separately' };
    const disabled = s.guard() ? 'disabled' : '';
    return `<section class="panel" aria-label="Captain requests">
      <div class="panel-head"><h2>Captain requests</h2><span class="subtext">${requests.length} awaiting reply</span></div>
      ${requests.map((request) => `<article class="contact-dispatch">
        <h3>${esc(request.captain)} · ${esc(request.ship)}</h3>
        <p class="subtext">Day ${request.sourceDay} · ${esc(request.work)} · ${request.widened ? 'completed' : 'failed'}.
          ${request.widened ? 'Requesting wider work authority.' : 'Requesting a smaller operating area or more oversight.'}</p>
        <p>${esc(COMMAND_AUTHORITY[request.prior].label)} → <strong>${esc(COMMAND_AUTHORITY[request.target].label)}</strong></p>
        <div class="controls">
          <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="captain-authority|${esc(request.id)}|approve" ${disabled}>Approve authority request</button>
          <button type="button" class="btn-ghost" data-action="fleet-command" data-arg="captain-authority|${esc(request.id)}|decline" ${disabled}>Keep current authority</button>
        </div>
        <p class="subtext">Reply through day ${request.expires}.</p>
      </article>`).join('')}
      ${recent.length ? `<details ${requests.length ? '' : 'open'}><summary>Recent replies and missed requests</summary><ul class="fleet-reports">${recent.map((request) =>
        `<li>Day ${request.closed} · ${esc(request.captain)} · ${esc(outcomes[request.result])} · ${esc(COMMAND_AUTHORITY[request.target].label)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  headquartersSale(s, row, disabled) {
    const { id, ship, entry } = row;
    if (!entry) return '';
    const reviewing = this.hqSaleReview?.id === id;
    const retain = reviewing ? this.hqSaleReview.retain : null;
    const dismantling = reviewing && this.hqSaleReview.dismantle;
    const sale = dismantling || retain !== null ? s.getFleetSaleQuote(entry, { retain, dismantle: dismantling }) : row.sale;
    const salvage = reviewing ? null : s.getFleetSaleQuote(entry, { dismantle: true });
    const choose = (person, index) => {
      const checked = sale.retained.includes(person.name);
      return `<label><input type="checkbox" id="hq-retain-${esc(id)}-${index}" data-hq-retain value="${esc(person.name)}"
        ${checked ? 'checked' : ''} ${disabled || (!checked && sale.keep >= sale.berths) ? 'disabled' : ''}>
        <span>${esc(person.name)} · ${money(s.crewDailyPay(person, entry))}/day aboard now</span></label>`;
    };
    return `<details class="hq-ship__details hq-sale" ${reviewing ? 'open' : ''}><summary>Sale and dismantling</summary>
      ${reviewing && row.crew.length ? `<fieldset>
        <legend>Transfer crew to the flagship · ${sale.keep}/${sale.berths} available berths</legend>
        ${sale.berths ? `<div class="hq-sale__crew">${row.crew.map(choose).join('')}</div>
          <div class="controls">
            <button type="button" class="link-btn" id="hq-keep-fit-${esc(id)}" data-action="hq-retain-default" ${disabled ? 'disabled' : ''}>Keep all who fit</button>
            <button type="button" class="link-btn" id="hq-keep-none-${esc(id)}" data-action="hq-retain-none" ${disabled ? 'disabled' : ''}>Release all</button>
          </div>` : '<p>Dock alongside with free flagship berths to transfer crew here. Use Ship orders to arrange other transfers before selling.</p>'}
      </fieldset>` : ''}
      <p>${dismantling ? `Dismantling costs ${money(sale.fee)}. Recover ${sale.materials.metals} metals and ${sale.materials.parts} parts for the flagship.` : `Yard value ${money(sale.value)}.`} Change in company cash ${signed(sale.cash)}. ${sale.toLender ? money(sale.toLender) + ' goes to the lender. ' : ''}${sale.forWages ? money(sale.forWages) + ' goes to back wages. ' : ''}
        ${sale.keep ? sale.keep + (sale.keep === 1 ? ' crew member transfers to the flagship and stays on payroll. ' : ' crew members transfer to the flagship and stay on payroll. ') : ''}
        ${sale.laidOff ? sale.laidOff + ' sign off. Severance ' + money(sale.severance) + '.' : ''}
        ${sale.unpaidSeverance ? money(sale.unpaidSeverance) + ' remains owed.' : ''}</p>
      <p class="subtext">Daily payroll reduction ${money(sale.payrollSaving)}.${sale.supportReleased ? ' Support contracts ending: ' + sale.supportReleased + '.' : ''}${sale.toLender && sale.toLender < s.loan.balance ? ` Weekly payment stays at ${money(s.loan.weeklyPayment)}.` : ''}</p>
      ${sale.audit? `<p class="warning">Counterfeit title · valid through day ${sale.audit.expires}. Confirming triggers a registry check. ${sale.audit.chance}% risk of rejection, a ${money(sale.audit.fine)} fine and 28 heat. If caught, ship and crew stay with you. A sale adds 12 heat.</p>`:''}
      ${sale.blocker ? `<p class="warning">${esc(sale.blocker)}</p>` : ''}
      ${reviewing ? `<div class="controls">
          <button type="button" class="btn-secondary" data-action="hq-cancel-sale" data-arg="${esc(id)}">Keep ship</button>
          <button type="button" class="btn-ghost btn-ghost--danger" data-action="hq-confirm-sale" data-arg="${esc(id)}" ${disabled || sale.blocker ? 'disabled' : ''}>${dismantling ? 'Confirm dismantling of' : 'Confirm sale of'} ${esc(ship.name)}</button>
        </div>` : `<div class="controls">
          <button type="button" class="btn-ghost btn-ghost--danger" data-action="hq-review-sale" data-arg="${esc(id)}" ${disabled || sale.blocker ? 'disabled' : ''}>Review sale of ${esc(ship.name)}</button>
          <button type="button" class="btn-ghost btn-ghost--danger" data-action="hq-review-dismantle" data-arg="${esc(id)}" ${disabled || salvage.blocker ? 'disabled' : ''}>Review dismantling of ${esc(ship.name)}</button>
        </div>${salvage.blocker && salvage.blocker !== sale.blocker ? `<p class="subtext">Dismantling · ${esc(salvage.blocker)}</p>` : ''}`}
    </details>`;
  }

  headquartersShip(s, row, disabled) {
    const { id, ship, entry, group, assignment, status, operating, hold, issues, offers, crewIssues, payroll, berth, eta, at } = row;
    const flag = id === FLAGSHIP;
    const holding = entry?.orders.hold || entry?.orders.dispatch?.mode === 'hold';
    const history=historyView(ship,s.day);
    const costs=history?expenseView(ship,s.day,history.days):[];
    const repeated=history?.periods.slice(0,2).filter(p=>p.days===30&&p.net<0).length===2;
    const focusIssue = entry ? focusBlocker(s, entry) ?? row.radio : null;
    const offerButton = ({ contract, chance, net, payout }) => `<li><span>${esc(contract.type)} to ${esc(systemById[contract.destination].short)} · ${chance}% odds · ${money(payout)} gross on success · ${signed(net)} expected outbound · through day ${contract.expiryDay}</span>
      ${this.replyAdvice(s,entry,contract.expiryDay)}
      ${this.assignmentCrewLine(shipJobCrew(s, entry, contract))}
      <button type="button" class="btn-secondary btn-small" data-action="fleet-command" data-arg="ship-job|${esc(id)}|${esc(contract.id)}" ${disabled ? 'disabled' : ''}>Approve job</button></li>`;
    return `<article class="hq-ship" id="hq-ship-${esc(id)}" aria-label="${esc(ship.name)} operations" tabindex="-1">
      <div class="hq-ship__identity">
        ${this.assetButton('ship/' + id)}
        <h3>${esc(ship.name)} ${flag ? '<span class="chip">Flagship</span>' : ''}</h3>
        <p class="subtext">${ship.design?.pattern ? esc(ship.hullClass)+' · ' : ''}${esc(ship.captain?.name ?? 'No captain')} · Tier ${hullTier(ship)} · ${row.fit} fit / ${ship.optimalCrew ?? row.minCrew} full watch · ${pct(ship.integrity)} hull</p>
        <p class="fleet-status fleet-status--${status.code}"><strong>${esc(row.activity)}</strong> · ${esc(status.text)}${eta ? ` · ETA day ${eta}` : ''}</p>
        ${pantryLine(ship,s.day)}
        ${ship.stores ? `<p class="subtext">Aboard · ${ship.stores.food} food · ${ship.stores.water} water · ${ship.fuel} fuel${ship.stores.returnTo ? ` · reserve for ${esc(systemById[ship.stores.returnTo].short)}` : ''}</p>` : ''}
        ${assignment ? `<p class="subtext">${esc(assignment)}</p>` : ''}
      </div>
      <dl class="hq-ship__accounts">
        <div><dt>Received</dt><dd>${operating.days ? money(operating.income) : '—'}</dd></div>
        <div><dt>Costs booked</dt><dd>${operating.days ? money(operating.costs) : '—'}</dd></div>
        <div><dt>Operating net</dt><dd class="${operating.net < 0 ? 'bad' : 'good'}">${operating.days ? signed(operating.net) : '—'}</dd></div>
        <div><dt>Pay and berth per day</dt><dd>${money(payroll + berth)}</dd></div>
        ${operating.days ? `<div class="hq-account-period"><dt>Period starts</dt><dd>Day ${operating.from}</dd></div>` : '<div class="hq-account-period"><dt>No operating entries yet</dt><dd></dd></div>'}
      </dl>
      ${history?`<details class="hq-trend"><summary>${history.days} days · ${signed(history.net)} operating</summary>
        <p class="subtext">Up to 90 days recorded. Excludes financing, hull purchase and separate formation receipts.</p>
        ${repeated?`<p class="warning">Two consecutive loss periods. ${assignment||group?'Check the cost of replacing this service before you withdraw the ship.':'Compare other postings with the cost of keeping this ship in port.'}</p>`:''}
        ${costs.length?`<p>Expenses over ${history.days} days</p>${costs.map(item=>`<div><span>${item.label}</span><strong>${money(item.value)}</strong></div>`).join('')}`:''}
        ${history.periods.map(period=>`<div><span>Day ${period.start}–${period.end}${period.days<30?' · partial':''}</span><strong class="${period.net<0?'bad':'good'}">${signed(period.net)}</strong>
        <small>${money(period.income)} in · ${money(period.costs)} spent</small></div>`).join('')}
      </details>`:''}
      ${row.utilization.days ? `<p class="subtext hq-ship__details">${row.utilization.days} days logged ·
        ${Object.entries(watches).map(([key, label]) => `${row.utilization.totals[key]} ${label.toLowerCase()}`).join(' · ')}
        ${row.utilization.waiting ? `<br>Longest wait · ${esc(row.utilization.waiting.reason)} · ${row.utilization.waiting.days}d` : ''}
        ${row.utilization.offer ? `<br>Last suitable offer · ${esc(row.utilization.offer.type)} to ${esc(systemById[row.utilization.offer.to].short)} on day ${row.utilization.offer.day} (expires day ${row.utilization.offer.expires})` : ''}
      </p>` : ''}
      <div class="hq-ship__actions">
        ${issues.length ? `<ul class="hq-ship__attention">${issues.map(({ level, text }) => `<li class="${level === 'urgent' ? 'bad' : ''}">${esc(text)}</li>`).join('')}</ul>` : ''}
        <div class="controls">
          ${flag ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="ship">Flagship details</button>' :
            `<button type="button" class="link-btn" data-action="hq-ship-orders" data-arg="${esc(id)}">Ship orders</button>
            <button type="button" class="link-btn" data-action="show-on-chart" data-arg="${esc(group?.id ?? id)}" data-region="${esc(systemById[at].region)}">Show on chart</button>`}
          ${hold ? `<button type="button" class="btn-secondary btn-small" data-action="fleet-command" data-arg="radio-hold|${esc(id)}|${holding ? 'false' : 'true'}" ${disabled || row.radio ? 'disabled' : ''}>${holding ? 'Back to work' : ship.travelPlan ? 'Hold after arrival' : 'Hold position'}</button>` : ''}
        </div>
        ${entry && !group ? `<label>Independent captain’s work authority <select data-action="fleet-order" data-ship="${esc(id)}" data-field="authority" ${disabled || row.radio ? 'disabled' : ''}>
          ${Object.entries(COMMAND_AUTHORITY).map(([key, { label }]) => `<option value="${key}" ${entry.orders.authority === key ? 'selected' : ''}>${esc(label)}</option>`).join('')}
        </select></label>
        ${onWayControl(entry, disabled || row.radio)}
        <label>Job search <select data-action="fleet-order" data-ship="${esc(id)}" data-field="search" ${disabled || row.radio ? 'disabled' : ''}>
          <option value="local" ${entry.orders.search==='local'?'selected':''}>Free listings</option>
          <option value="civilian" ${entry.orders.search==='civilian'?'selected':''}>Civilian fallback</option>
          <option value="broker" ${entry.orders.search==='broker'?'selected':''}>Broker · ${money(FLEET_RULES.brokerFee)} per search</option>
        </select></label>
        <small>Civilian fallback checks regional depots and other local jobs after an empty board. The broker charges for ${FLEET_RULES.extraOffers} extra leads even without a booking. Approval orders use free listings. Search fees to date · ${money(entry.totals.brokerFees ?? 0)}.</small>
        <label>Work focus <select data-action="fleet-order" data-ship="${esc(id)}" data-field="focus" ${disabled || focusIssue ? 'disabled' : ''}>
          ${focusOptionsFor(ship).map((focus) => `<option value="${esc(focus)}" ${entry.orders.focus === focus ? 'selected' : ''}>${esc(focusLabel(focus))}</option>`).join('')}
        </select></label>
        ${focusIssue ? `<p class="subtext">${esc(focusIssue)}</p>` : ''}` : ''}
      </div>
      ${offers.length ? `<div class="captain-offers hq-ship__details" id="hq-jobs-${esc(id)}" tabindex="-1"><h4>Jobs for approval</h4><ul>${offers.map(offerButton).join('')}</ul></div>` : ''}
      ${crewIssues.length ? `<details class="hq-ship__details" id="hq-crew-${esc(id)}" tabindex="-1"><summary>Crew decisions · ${crewIssues.length}</summary>
        ${entry&&!liveReport(s,ship)&&crewIssues.some(x=>x.review)?'<p class="warning">Debrief replies must arrive on time. Relief is charged on approval at the ship.</p>':''}
        <ul class="fleet-reports">${crewIssues.map(({ person, index, review }) =>
        `<li><div class="room-bio">${avatar(person,42)}<div><strong>${esc(person.name)}</strong><small>${esc(person.post||person.rolePreference||'Crew')} · ${person.morale}% morale</small></div></div>${person.retirementDay ? `<p class="subtext">Retires at a staffed port from ${careerDateLabel(person.retirementDay)}.</p>` : ''}
          ${review ? this.crewSafetyPanel(s, person, entry,false) : ''}${crewPayRequest(s, person, index, entry)}</li>`).join('')}</ul></details>` : ''}
      ${row.restrictions.length ? `<details class="hq-ship__details"><summary>Crew work limits</summary><ul>${row.restrictions.map((line) => `<li>${esc(line)}</li>`).join('')}</ul></details>` : ''}
      <details class="hq-ship__details"><summary>Yard service</summary>${this.hullServiceControls(s, id)}</details>
      ${this.headquartersSale(s, row, disabled)}
    </article>`;
  }

  headquartersCommand(view, disabled) {
    if (!view.groups.length) return '';
    return `<section class="panel" id="hq-command" tabindex="-1" aria-labelledby="hq-command-title">
      <div class="panel-head"><h2 id="hq-command-title">Fleet commanders</h2><span class="subtext">${view.groups.length}/${view.groupLimit} fleets</span></div>
      <div class="hq-roster">${view.groups.map((group) => {
        const mandate = group.mandate;
        const set = (field, current, choices, placeholder = '') => `<select data-action="fleet-group-setting" data-group="${esc(group.id)}" data-field="${field}" ${disabled || mandate.blocker ? 'disabled' : ''}>
          ${placeholder ? `<option value="" selected disabled>${esc(placeholder)}</option>` : ''}
          ${choices.map(([value, label]) => `<option value="${value}" ${value === current && !placeholder ? 'selected' : ''}>${esc(label)}</option>`).join('')}
        </select>`;
        const offers = group.requestedOffers;
        return `<article class="command-fleet" id="hq-command-${esc(group.id)}" tabindex="-1" aria-label="${esc(group.name)} command">
          <div class="panel-head"><h3>${esc(group.name)}</h3><span class="subtext">${group.points}/${group.pointLimit} command points</span></div>
          <p><strong>${esc(mandate.captain ?? 'Command vacant')}</strong>${mandate.ship ? ` · ${esc(mandate.ship)}` : ''} · ${esc(group.status)}</p>
          <p class="subtext">${esc(mandate.connection ?? mandate.blocker ?? 'In live contact')}${mandate.changedCommand ? ' · New commander needs a mandate' : ''}</p>
          ${group.capacityBlocker ? `<p class="warning">${esc(group.capacityBlocker)}</p>` : ''}
          <div class="dispatch-fields">
            <label>Commander freedom ${set('authority', mandate.mode, Object.entries(COMMAND_MANDATES).map(([id, item]) => [id, item.label]),
              mandate.legacy ? 'Use existing standing orders' : '')}</label>
            <label>Departure spending cap ${set('departure-cap', mandate.departureCap, CAPTAIN_SPENDING_LIMITS.map((value) => [value, money(value)]))}</label>
            <label>Threat ceiling ${set('risk-ceiling', mandate.risk, COMMAND_RISK_LIMITS.map((value) => [value, value + ' / 100']))}</label>
          </div>
          <p class="subtext">${mandate.legacy ? 'Set a mandate to apply these spending and threat limits to delegated work and distress calls.' : esc(COMMAND_MANDATES[mandate.mode].detail)}</p>
          ${offers.length ? `<ul class="fleet-reports">${offers.map((offer) => `<li>${esc(FLEET_JOBS[group.duty].name)} to ${esc(systemById[offer.to].short)} · ${offer.days} days · ${offer.chance}% odds · ${signed(offer.net)} expected net
            <p class="subtext">${esc(offer.reason)}</p>
            <button type="button" class="btn-secondary btn-small" data-action="fleet-command" data-arg="group-job|${esc(group.id)}|${esc(offer.to)}" ${disabled || mandate.blocker ? 'disabled' : ''}>Authorize voyage</button></li>`).join('')}</ul>` : ''}
          <div class="controls">
            <button type="button" class="link-btn" data-action="show-on-chart" data-arg="${esc(group.id)}" data-region="${esc(systemById[group.from ?? group.run?.to ?? group.order?.port]?.region ?? '')}">Show on chart</button>
          </div>
        </article>`;
      }).join('')}</div>
    </section>`;
  }

  renderHeadquarters(s) {
    const v = headquartersView(s);
    const disabled = Boolean(s.guard());
    const lease = officeView(s).active;
    const radio = this.fleetCombatPanel(s);
    const relief = this.fleetReliefPanel(s);
    const recovery = this.shipRecoveryPanel(s);
    const wages = s.getWageArrears().total;
    const requests = v.requests.length ? this.captainRequestsPanel(s) : '';
    const radioOpen = this.el('hq-radio')?.open;
    const netClass = v.cash.closingCash < 0 ? 'bad' : 'good';
    const jump = (anchor, label) => `<button type="button" class="link-btn" data-action="hq-jump" data-arg="${esc(anchor)}">${esc(label)}</button>`;
    const watch = s.cashWatch();
    const statements = s.getSiteStatements();
    const hqPanel=this.el('panel-headquarters');
    const expanded=new Set(Array.from(hqPanel.querySelectorAll?.('.material-card[id][open]')??[],card=>card.id));
    hqPanel.innerHTML = `
      <section class="panel" aria-labelledby="hq-attention">
        <h2 id="hq-attention">Decision queue</h2>
        ${v.decisions.length ? `<ol class="hq-queue">${v.decisions.map(({ level, title, deadline, consequence, label, tab, anchor }) =>
          `<li><strong class="${level === 'urgent' ? 'bad' : ''}">${esc(title)}</strong> · <span class="subtext">${deadline === null ? 'Open' : deadline <= s.day ? 'Due now' : 'Day ' + deadline}</span>
          <p class="subtext">${esc(consequence)} ${anchor ? jump(anchor, label) :
            `<button class="link-btn" type="button" data-action="goto-tab" data-arg="${esc(tab)}">${esc(label)}</button>`}</p></li>`).join('')}</ol>` : '<p>No open decisions or warnings.</p>'}
        ${wages && s.company.cash > 0 ? `<div class="controls"><button type="button" class="btn-secondary btn-small" data-action="debt-action" data-arg="wages" ${disabled ? 'disabled' : ''}>Pay ${money(Math.min(wages, s.company.cash))} in back wages</button></div>` : ''}
      </section>
      <section class="panel" aria-labelledby="hq-title">
        <div class="panel-head"><h2 id="hq-title">Headquarters</h2><span class="subtext">${lease ? esc(lease.name) : 'No shore office leased'} · ${v.ships.length} / ${operatorHullLimit(s.fleetCommand.chartered)} ships</span></div>
        <div class="kv-grid">
          <div class="kv"><span>Company cash</span><strong>${money(s.company.cash)}</strong></div>
          <div class="kv"><span>Cash change · last ${watch.days} days</span><strong class="${watch.net < 0 ? 'bad' : 'good'}">${signed(watch.net)}</strong></div>
          <div class="kv"><span>Wages still owed</span><strong class="${watch.owing ? 'bad' : ''}">${money(watch.owing)}</strong></div>
          <div class="kv"><span>Hull losses · crew deaths</span><strong>${s.stats.destroyedShips || 0} · ${s.stats.crewDeaths || 0}</strong></div>
          <div class="kv"><span>Cash after ${v.horizon} days of fixed bills</span><strong class="${netClass}">${money(v.cash.closingCash)}</strong></div>
          <div class="kv"><span>Ship payroll</span><strong>${money(s.dailyWages + s.fleetWages)}/day</strong></div>
          <div class="kv"><span>Company loan</span><strong>${s.loan.balance > 0 ? money(s.loan.weeklyPayment) + '/week · day ' + s.loan.nextDueDay : 'Paid off'}</strong></div>
        </div>
        ${s.isOver ? '' : this.commandReserveLine(s)}
        ${s.stats.captainRepairs ? `<p class="subtext">Captain repairs to date · ${s.stats.captainRepairs} bookings · ${money(s.stats.captainRepairCost)}</p>` : ''}
        ${watch.runway !== null ? '<p class="subtext">Recent cash change includes purchases and asset sales. Use fixed bills above for recurring expenses.</p>' : ''}
        ${watch.short ? `<p class="bad">Short ${watch.short} fit crew to launch. Check injuries and transfers before paying another signing bonus.</p>` : ''}
        <div class="controls"><button type="button" data-action="room-switch" data-arg="quarters">Personal terminal</button>
          ${lease&&lease.port===s.ship.location&&!s.ship.travelPlan?'<button type="button" data-action="room-switch" data-arg="office">Enter HQ</button>':''}${v.command.groups.length ? jump('hq-command', 'Commander authority') : ''}${jump('hq-watch','Delegate jobs')}${jump('hq-standing', 'Combat orders')}${jump('dispatch-desk','✉ Dispatch office')}${jump('field-office','◉ Recon & raids')}${jump('hq-roster', 'Ship roster')}${s.fleet.length?jump('hq-batches','Processing dispatch'):''}${jump('hq-mines', 'Cash and mining')}${v.resources.claims.length||v.resources.sites.length?jump('hq-materials','Materials'):''}${jump('hq-business', 'Work and earnings')}${s.fleet.length?jump('hq-markets','Underserved markets'):''}${jump('hq-acquisition', 'Assess the next ship')}${jump('hq-office', 'Office and dispatch')}${jump('hq-project', 'Company project')}
          <button type="button" class="link-btn" data-action="hq-personnel" data-arg="personnel-panel">Personnel and promotions</button>
          <button type="button" class="link-btn" data-action="hq-personnel" data-arg="forge-desk">◆ The Forge · crew ventures</button>
          ${s.campaignPace !== 'long' ? `<button type="button" class="link-btn" data-action="campaign-pace" ${disabled ? 'disabled' : ''}
            title="Apply the long calendar to future orbital and settlement approvals">Adopt long campaign rules</button>` : ''}
          ${s.getCrewDepartures().length ? '<button type="button" class="link-btn" data-action="hq-personnel" data-arg="crew-departures">Find former crew</button>' : ''}
          ${Object.keys(s.outposts.projects).length ? jump('hq-colony-supply', 'Colony supply') : ''}</div>
      </section>
      <section class="panel" id="hq-roster" aria-labelledby="hq-roster-title" tabindex="-1">
        <div class="panel-head"><h2 id="hq-roster-title">Ship roster</h2><span class="subtext">Operating accounts · days ${v.clockStart}–${s.day}</span></div>
        <div class="hq-roster">${v.ships.map(row => {
          if (v.ships.length <= 2) return this.headquartersShip(s,row,disabled);
          const open=this.selectedAccounts===row.id;
          const {days,net}=row.operating;
          return `<div id="account-panel-${esc(row.id)}"><button class="ops-row" aria-expanded="${open}" data-action="inspect-accounts" data-arg="${esc(row.id)}">
            <strong>${esc(row.ship.name)} ${row.issues?.length?'⚠':''}</strong>
            <span>${esc(row.activity)} · ${esc(row.status.text)}</span>
            <b class="${days && net<0?'bad':''}">${days?signed(net):'No entries'} ${open?'▾':'›'}</b></button>
            ${open?this.headquartersShip(s,row,disabled):''}</div>`;
        }).join('')}</div>
        ${v.formations.length ? `<h3>Shared formation receipts</h3><ul class="fleet-reports">${v.formations.map(({ name, operating }) =>
          `<li>${esc(name)} · ${money(operating.income)} received since day ${operating.from}</li>`).join('')}</ul>` : ''}
        <p class="subtext">Ship accounts show direct receipts and costs charged to each hull, including wages owed. Formation pay is shared. Hull purchases, sales, loan payments and shore overhead sit in company finances.</p>
      </section>
      ${statements.length ? `<section class="panel" aria-label="Settlement accounts"><h3>Settlement accounts</h3>
        <p>Operating results exclude construction and financing. A sample return load of up to 48 units is quoted before freight costs. No goods are reserved.</p>
        ${statements.map(({name, book, health, arrears, advice, offer, cargo}) => `<details class="watch-row" ${arrears || health !== null && health < 75 ? 'open' : ''}>
          <summary><strong>${esc(name)}</strong> · <b class="${book.net < 0 ? 'bad' : 'good'}">${signed(book.net)}</b> · days ${book.day}–${book.today}
          ${health === null ? '' : ' · health ' + health + '%'}${arrears ? ' · overdue ' + money(arrears) : ''}</summary>
          <p>${money(book.sales)} delivered sales · ${money(book.costs)} operating costs · ${money(book.freight + book.watch)} of that for shipping and defence.</p>
          ${offer ? `<p>Available return · ${esc(cargo)} · ${money(offer)} gross</p>` : ''}
          <p>${esc(advice)}</p></details>`).join('')}
        <button type="button" class="btn-secondary" data-action="yard-frontier">Manage frontier sites</button>
      </section>` : ''}
      <details class="desk-fold" id="hq-materials" ${this.el('hq-materials')?.open??(false)?'open':''}><summary>Mining, reserves and industry</summary>
      ${this.mineDashboard(s,v)}
        ${resourcePanel(s,v.resources,esc)}
      </details>
      <details class="desk-fold" id="hq-schedule" ${this.el('hq-schedule')?.open??(!!s.resumableWatch()||s.getContestedRenewals().length>0)?'open':''}><summary>Calendar and long orders</summary>
      <section class="panel" aria-label="Campaign calendar"><h3>${careerDateLabel(s.day)}</h3>
        ${s.campaignPace === 'long' ? `
        <p class="subtext">Orbit licences from year ${ORBITAL_YEAR + 1}. Permanent settlement from year ${SETTLEMENT_YEAR + 1} after a supported orbital watch.</p>
        <p class="subtext">Run a 30-, 90- or 365-day schedule from the command strip. Ships keep working and paying operating bills. Unanswered offers can expire.</p>` : ''}
        ${s.resumableWatch()?`<button class="btn-primary" data-action="resume-watch">Resume ${esc(s.scheduleReview.role)} watch to day ${s.scheduleReview.until} · ${s.scheduleReview.until-s.day} days left</button>`:''}
        <details class="watch-row" id="hq-watch" ${this.el('hq-watch')?.open ? 'open' : ''}>
          <summary>Delegate flagship jobs · up to ${s.watchOrders.days} days</summary>
          ${watchControls(s.watchOrders)}
          ${['freight','survey','security','salvage','relief'].map(role=>{
            const q = s.watchQuote(role);
            return `<div class="watch-offer"><strong>${titleCase(role)}</strong>
             ${q.issue ? `<p class="subtext">${esc(q.issue)}</p>` : `<p>${q.repair ? esc(q.repair.label) + ' first · ' + money(q.repair.cost) + ' · ' + q.days + ' day(s), then review available work' : (q.alternate?'Alternate · ':'') + esc(q.job.type) + ' → ' + esc(systemById[q.job.destination].short) + ' · ' + q.chance + '% · ' + money(Math.round(q.margin)) + ' expected after voyage costs · ' + money(q.spend) + ' against limit'}</p>
             <button type="button" data-action="work-watch" data-arg="${role}" class="btn-secondary">Start ${role} watch</button>`}</div>`;
          }).join('')}
        </details>
        ${s.scheduleReview ? `<h4>Last scheduled advance</h4><p>Days ${s.scheduleReview.start}–${s.scheduleReview.end} · ${signed(s.scheduleReview.cashChange)} cash change</p>
          <p class="subtext">${money(s.scheduleReview.receipts)} in receipts · ${money(s.scheduleReview.expenses)} paid in recorded expenses · ${esc(s.scheduleReview.stop)}</p>` : ''}
        ${s.getContestedRenewals().map(({ lane, name, fee, port, expiry }) => `<p class="warning">${esc(name)} is offering ${money(fee)} for ${esc(lane)}. Review by day ${expiry}.
          <button type="button" class="link-btn" data-action="company-port" data-arg="${esc(port)}">Open lane on chart</button></p>`).join('')}</section>
      </details>
      <details class="desk-fold" id="hq-standing" ${this.el('hq-standing')?.open??(false)?'open':''}><summary>Standing orders and command</summary>
      ${standingPanel(s)}
      ${this.headquartersCommand(v.command, disabled)}
      </details>
      <details class="desk-fold" id="hq-work-log" ${this.el('hq-work-log')?.open??(false)?'open':''}><summary>Contract earnings · 28 days</summary>
      <section class="panel" id="hq-business" aria-labelledby="hq-business-title" tabindex="-1">
        <div class="panel-head"><h2 id="hq-business-title">Work and earnings</h2><span class="subtext">Days ${v.work.from}–${s.day}</span></div>
        ${v.work.accounts.length ? `<ul class="fleet-reports">${v.work.accounts.map(({ label, receipts, full, partial, failed }) =>
          `<li><strong>${esc(label)}</strong> · ${money(receipts)} from settled contracts · ${full} completed · ${partial} partial · ${failed} failed</li>`).join('')}</ul>`
          : '<p>Contract earnings appear here when jobs settle.</p>'}
        <p class="subtext">Use each hull’s operating net to judge its costs. Use Work focus on an independent ship to try a new job mix while the others keep their orders. Review lender deductions, crew transfers and payroll under Sale and dismantling before selling.</p>
        <div class="controls">${jump('hq-roster', 'Review ship orders and sales')}
          <button type="button" class="link-btn" data-action="goto-tab" data-arg="contracts">Find work for the flagship</button></div>
      </section>
      </details>
      <details class="desk-fold" id="hq-growth" ${this.el('hq-growth')?.open??(false)?'open':''}><summary>Next ship · price, crew and reserves</summary>
      ${this.fleetAcquisitionPanel(s, 'hq')}
      </details>
      <details class="desk-fold" id="hq-assign" ${this.el('hq-assign')?.open??(false)?'open':''}><summary>Captain dispatch and spending limits</summary>
      ${s.fleet.length?dispatchPanel(s,esc,disabled):''}
      </details>
      <details class="desk-fold" id="hq-communications" ${this.el('hq-communications')?.open??(false)?'open':''}><summary>Signals, mail contracts and security</summary>
      ${dispatchDesk(s,esc)}
      </details>
      ${relief ? `<details class="panel" id="hq-relief" tabindex="-1"><summary>Fuel relief calls</summary>${relief}</details>` : ''}
      ${radio ? `<details class="panel" id="hq-radio" tabindex="-1" ${radioOpen ? 'open' : ''}><summary>Fleet radio and patrol requests</summary>${radio}</details>` : ''}
      ${recovery ? `<details class="panel" id="hq-recovery" tabindex="-1"><summary>Ship recovery cases</summary>${recovery}</details>` : ''}
      ${crewEmergenciesPanel(s, 'hq-crew-emergencies')}
      ${requests ? `<details class="panel" id="hq-requests" tabindex="-1"><summary>Captain authority requests</summary>${requests}</details>` : ''}
      ${Object.keys(s.outposts.projects).length ? `<details class="panel" id="hq-colony-supply" tabindex="-1" ${s.colonySupply.routes.length ? 'open' : ''}>
        <summary>Colony supply</summary>${this.colonySupplyPanel(s, disabled, v.colonies)}</details>` : ''}
      <details class="panel" id="hq-office" tabindex="-1"><summary>Office and dispatch</summary>${this.companyOfficePanel(s, 'hq-company-office')}</details>
      ${salvageDeskPanel(s)}
      <details class="panel" id="hq-project" tabindex="-1"><summary>Company project</summary>${this.companyDevelopmentPanel(s)}</details>`;
    for (const card of hqPanel.querySelectorAll?.('.material-card[id]')??[]) {
      if (expanded.has(card.id)) card.open=true;
    }
  }

  colonySupplyPanel(s, disabled, view) {
    const signed = (amount) => amount < 0 ? '−' + money(-amount) : money(amount);
    const goodsLabel = (good) => good === 'fuel' ? 'Fuel drums' : GOODS[good].short;
    const guard = disabled ? 'disabled' : '';
    const options = (list, selected) => list.map(({ id, name }) =>
      `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(name)}</option>`).join('');
    const button = (action, id, label) => `<button type="button" class="btn-secondary btn-small"
      data-action="colony-supply" data-arg="${esc(action + '|' + id)}" ${guard}>${esc(label)}</button>`;
    const transfer = (action, amount, label) => `<button type="button" class="btn-secondary btn-small" data-action="frontier-freight"
      data-arg="${esc(action + '|' + amount)}" ${guard}>${esc(label)}</button>`;
    const form = (row = {}) => `<form data-colony-supply class="dispatch-fields" aria-label="${row.id ? 'Edit supply route ' + row.id : 'New regular supply route'}">
      ${row.id ? `<input type="hidden" name="id" value="${row.id}">` : ''}
      <label>Pickup <select name="from" required>${options(view.sources, row.from ?? view.sites[1]?.id ?? view.sources.find(({ owned }) => !owned)?.id)}</select></label>
      <label>Destination <select name="to" required>${options(view.sites, row.to ?? view.sites[0]?.id)}</select></label>
      <label>Cargo <select name="good" required>${options(view.goods.map((id) => ({ id, name: goodsLabel(id) })), row.good ?? 'food')}</select></label>
      <label>Orbital stock target <input type="number" min="1" max="150" name="target" value="${row.target ?? 36}" required></label>
      <label>Max units per load <input type="number" min="1" max="${view.limit}" name="lot" value="${row.lot ?? 24}" required></label>
      <label>Days between bookings <input type="number" min="1" max="14" name="interval" value="${row.interval ?? 3}" required></label>
      <label>Company ship <select name="ship"><option value="">None selected</option>
        ${options(s.fleet.map(({ id, ship }) => ({ id, name: ship.name })), row.ship)}</select></label>
      <label>Outside bid ceiling (GT) <input type="number" min="0" max="${view.maxBudget}" name="maxBid" value="${row.maxBid ?? 0}" required></label>
      <label><span><input type="checkbox" name="fallback" ${row.fallback ? 'checked' : ''}> Buy from destination staging port if pickup runs short</span></label>
      <label><span><input type="checkbox" name="returnEnabled" ${row.returnEnabled ? 'checked' : ''}> Sell available surplus on the return leg</span></label>
      <label><span><input type="checkbox" name="emergency" ${row.emergency ? 'checked' : ''}> Allow emergency reserve for an imminent shortage</span></label>
      <button type="submit" class="btn-secondary btn-small" ${guard}>${row.id ? 'Save route changes' : 'Add regular supply route'}</button>
    </form>`;
    const stockLine = (stock) => ['food', 'water', 'medicine', 'parts', 'metals', 'fuel']
      .filter((good) => Object.hasOwn(stock, good)).map((good) => `${stock[good]} ${goodsLabel(good).toLowerCase()}`).join(' · ');
    const { maintenance, nextBillDay, due, runway } = view.upkeep;
    const forecastLines = ({ projected, aboard, arrivals }) => {
      if (!projected) return '';
      const risks = Object.entries({ ...projected.shortages, ...(projected.fuel ? { fuel: projected.fuel } : {}) }).sort((a, b) => a[1] - b[1]);
      const aboardRisk = Object.entries(aboard.shortages).find(([good, day]) => day < (projected.shortages[good] ?? Infinity));
      return `${risks.length ? `<p class="warning">Projected shortages · ${risks.map(([good, day]) => `${goodsLabel(good)} day ${day}`).join(' · ')}</p>`
        : `<p class="subtext">Supplies projected to hold through day ${projected.through}.</p>`}
        ${aboardRisk ? `<p class="subtext">Depends on booked cargo still awaiting pickup. With only cargo already aboard, ${goodsLabel(aboardRisk[0]).toLowerCase()} could run short on day ${aboardRisk[1]}.</p>` : ''}
        ${projected.week?.length?`<details class="forecast-week"><summary>Next seven days · ${projected.week.filter(d=>d.online).length}/7 in service</summary>
          <p class="subtext">Booked cargo and settler flights included. No new purchases, repairs or random events.</p>
          ${projected.week.map(d=>`<div><strong class="${d.online?'good':'bad'}">Day ${d.day} · ${d.online?'Online':'Offline · '+esc(d.cause)}</strong>
            <small>${d.population} people · ${d.food} food · ${d.water} water · ${d.medicine} medicine</small>
            ${d.shortages.length?`<small class="bad">Short · ${esc(d.shortages.join(', '))}</small>`:''}</div>`).join('')}
        </details>`:''}
        ${projected.offline ? `<p class="subtext">Orbital shutdown could ground the shuttle on day ${projected.offline}.</p>` : ''}
        ${arrivals.length ? `<details><summary>Estimated inbound arrivals</summary><ul>${arrivals.map((item) =>
          `<li>${item.units} ${goodsLabel(item.good).toLowerCase()} · orbit day ${item.day} · ${item.loaded ? 'aboard' : 'awaiting pickup'}</li>`).join('')}</ul></details>` : ''}`;
    };
    const budget = view.budget;
    return `<section aria-label="Regular colony supply routes">
      <h2>Regular colony supply routes</h2>
      <p>${view.officer ? esc(view.officer) + ' is on the logistics desk.' : 'Post an available logistics officer in Office and dispatch to run these routes.'}</p>
      <p class="subtext">HQ counts cargo already inbound. It hires within your bid ceiling if the selected ship is busy, or chooses a faster bid when supplies are urgent. A ceiling of 0 uses company ships only.</p>
      <p class="subtext">If enabled, return loads use the destination colony’s funded supply agreement. Outside carriers keep 20% of the sale. The buyer pays for cargo that arrives by the deadline.</p>
      <p>${money(view.cash)} routine freight funds · ${money(view.emergencyCash)} emergency reserve · ${money(view.held)} in escrow</p>
      ${s.companyHq.active ? `<details ${budget.ceiling !== null || budget.floor ? 'open' : ''}><summary>HQ logistics spending limits</summary>
        <p class="${budget.protectedCash ? 'warning' : 'subtext'}">${money(budget.minimumCash)} working-cash floor · ${money(budget.paid)} paid over seven days
          · ${money(budget.escrow)} routine escrow · ${money(budget.own)} estimated commitments to company ships</p>
        <p>${budget.ceiling === null ? 'Weekly ceiling unset' : money(budget.room) + ' of ' + money(budget.ceiling) + ' available for new routine bookings'}</p>
        <form data-colony-supply-budget class="dispatch-fields" aria-label="HQ logistics spending limits">
          <label>Working-cash floor (GT) <input type="number" name="floor" min="0" max="${view.maximumBudget}" value="${budget.floor}" required></label>
          <label>Seven-day spending ceiling (GT) <input type="number" name="ceiling" min="0" max="${view.maximumBudget}" value="${budget.ceiling ?? ''}" placeholder="No ceiling"></label>
          <button type="submit" class="btn-secondary btn-small" ${guard}>Save spending limits</button>
        </form>
        <p class="subtext">Limits govern new HQ bookings. Existing trips settle normally. An authorized emergency booking uses only the separately funded reserve and still respects its per-bid ceiling.</p>
        <div class="controls">${view.funds.map((amount) => transfer('fund-emergency', amount, 'Fund emergency reserve · ' + money(amount))).join('')}
          ${view.emergencyCash ? transfer('withdraw-emergency', 0, 'Withdraw uncommitted emergency funds') : ''}</div>
      </details>` : ''}
      ${this.freightCashSummary(view.cashReport)}
      ${nextBillDay ? `<p class="${maintenance < due ? 'warning' : 'subtext'}">${money(maintenance)} company cash above reserve · ${money(due)} due through day ${nextBillDay}
        · about ${runway} days of site upkeep before other spending</p>` : ''}
      <div class="controls">${view.funds.map((amount) => transfer('fund', amount, 'Transfer ' + money(amount))).join('')}
        ${view.cash ? transfer('withdraw', 0, 'Withdraw uncommitted funds') : ''}</div>
      ${view.sites.length ? `<ul class="fleet-reports" aria-label="Colony operating accounts">${view.sites.map(({ id, name, health, online, integrity, shortages, bills, arrears, forecast, projected, buyer }) =>
        `<li id="hq-colony-${esc(id)}" tabindex="-1"><strong>${esc(name)}</strong> · ${health !== null ? 'Health ' + health + '% · ' : ''}${online ? 'Depot online' : 'Depot on standby'}${integrity !== undefined ? ' · station ' + integrity + '%' : ''}
          ${shortages.length ? `<p class="warning">Short on ${esc(shortages.map(goodsLabel).join(', ').toLowerCase())}</p>` : ''}
          <p class="subtext">Days ${bills.day}–${s.day} · ${money(bills.sales)} sales · ${money(bills.costs)} operating costs · ${signed(bills.net)} net</p>
          <p>Upkeep ${money(forecast.bill)} due day ${forecast.due} · ${money(arrears)} overdue
            ${bills.upkeepSince ? ` · ${money(bills.upkeepPaid)} paid since day ${Math.max(bills.day, bills.upkeepSince)}` : ''}</p>
          <p class="subtext">Orbit · ${esc(stockLine(forecast.orbit))}</p>
          ${forecast.surface ? `<p class="subtext">Surface · ${esc(stockLine(forecast.surface))}</p>
            ${forecastLines(projected)}${this.freightBuyer(buyer)}` : ''}
          <button type="button" class="link-btn" data-action="hq-colony-operations" data-arg="${esc(id)}" ${guard}>Open colony operations</button></li>`).join('')}</ul>` : ''}
      ${s.companyHq.active && view.sites.length ? `<details><summary>Add a regular supply route</summary>${form()}</details>` : ''}
      ${view.routes.length ? `<ul class="fleet-reports">${view.routes.map((row) => `<li>
        <strong>${esc(row.fromName)} → ${esc(row.toName)} · ${esc(goodsLabel(row.good))}</strong>
        <p>${row.paused ? 'Paused' : !view.officer ? 'Waiting for logistics officer' : row.urgent ? 'Urgent resupply' : 'Active'} · ${row.current ?? 0}/${row.effectiveTarget ?? row.target} in orbit · ${row.inbound ?? 0} inbound</p>
        ${row.firstShort ? `<p class="${row.atRisk ? 'warning' : 'subtext'}">Projected shortage day ${row.firstShort}${row.landingDay ? ` · next booked load reaches orbit day ${row.landingDay}` : ' · no dated arrival'}
          ${row.shuttleDay ? ` · next projected surface transfer day ${row.shuttleDay}` : ''}</p>` : ''}
        ${row.note ? `<p class="subtext">${esc(row.note)}</p>` : ''}
        <p class="subtext">${row.delivered} delivered${row.stagingDelivered ? ' · ' + row.stagingDelivered + ' from alternate staging' : ''} · ${esc(row.costLabel)} spent · ${row.own} company bookings · ${row.hired} outside awards</p>
        ${row.returnEnabled || row.returnSales || row.failedReturns ? `<p>Return sales ${money(row.returnSales)} · ${signed(row.returnSales - row.cost)} route net${row.failedReturns ? ` · ${row.failedReturns} failed return${row.failedReturns === 1 ? '' : 's'}` : ''}</p>` : ''}
        ${row.jobs.length ? `<ul>${row.jobs.map((job) => `<li>Order ${job.id} · ${job.units} units · ${esc(job.carrier ?? 'Awaiting award')} · ${esc({ open: 'Open', pickup: 'Preparing pickup', transit: 'En route', return: 'Returning to harbor' }[job.phase])}${job.emergency ? ' · emergency reserve' : ''}
          ${this.freightQuote(job.quote, true)}
          ${job.returnLoad ? `<p class="subtext">${esc(job.returnText)} for ${esc(systemById[job.returnLoad.depot].short)} · ${esc(job.returnLoad.result)} · due day ${job.returnLoad.due}</p>` : ''}</li>`).join('')}</ul>` : ''}
        <div class="controls">${button(row.paused ? 'resume' : 'pause', row.id, row.paused ? 'Resume route' : 'Pause route')}
          ${button('remove', row.id, 'Remove route')}</div>
        ${s.companyHq.active ? `<details><summary>Edit route</summary>${form(row)}</details>` : ''}
        </li>`).join('')}</ul>` : ''}
    </section>`;
  }

  renderFleet(s, m) {
    const { ship } = s;
    const fleetIncome = s.fleet.reduce((a, e) => a + e.totals.income - e.quarterStart.income, 0);
    const fleetCosts = s.fleet.reduce((a, e) => a + e.totals.costs - e.quarterStart.costs, 0);
    const hullCap = operatorHullLimit(s.fleetCommand.chartered);
    const flagship = `<li class="fleet-card fleet-card--flag" data-search="Flagship ${esc(s.ship.name)} ${esc(s.ship.classId)}">
      ${shipProfile(shipLook(ship), { condition: ship.integrity, label: ship.name, seed: ship.registry ?? ship.name })}
      <div class="fleet-card__head"><div><strong>${esc(ship.name)}</strong> <span class="chip chip--you">You</span></div><span class="subtext">${esc(ship.hullClass ?? '')}</span></div>
      <p class="subtext">${esc(m.headline)}${m.eta ? ` · ${esc(m.eta)}` : ''}</p>
      <div class="ship-facts ship-facts--compact">
        <div><span>Hull</span><strong>${pct(ship.integrity)}</strong></div>
        <div><span>Fuel</span><strong>${ship.fuel}/${m.fuelCapacity}</strong></div>
        <div><span>Crew</span><strong>${s.company.crew.length}/${ship.maxCrew}</strong></div>
      </div>
    </li>`;
    const cards = s.fleet.map(e => {
      if (s.fleet.length === 1 || this.selectedOrder === e.id) return this.fleetCard(s,e);
      const {ship,totals,quarterStart}=e;
      const net=totals.income-quarterStart.income-totals.costs+quarterStart.costs;
      const status=s.fleetStatus(e).text;
      return `<li id="fleet-entry-${esc(e.id)}" tabindex="-1" data-search="${esc([ship.name,ship.classId,ship.captain?.name,ship.activeContract?.type,ship.location,e.orders?.role,status].join(' '))}">
        <button class="ops-row" data-action="hq-ship-orders" data-arg="${esc(e.id)}">
        <strong>${esc(ship.name)}<small>${esc(ship.captain?.name || 'Needs captain')} · ${Math.round(ship.integrity)}%</small></strong>
        <span>${esc(status)}</span><b class="${net<0?'bad':''}">${signed(net)}<small>Quarter · Orders ›</small></b></button></li>`;
    }).join('');
    const earnedRoutes = s.getDemandView().filter((route) => route.assignment.current || route.assignment.previous);
    this.el('panel-fleet').innerHTML = `
      ${this.fleetCombatPanel(s, true)}
      ${this.fleetReliefPanel(s)}
      ${this.captainRequestsPanel(s)}
      ${this.shipRecoveryPanel(s, true)}
      ${this.pirateProtectionPanel(s)}
      <nav class="controls ops-links" aria-label="Fleet sections"><button class="btn-secondary" data-action="hq-jump" data-arg="fleet-find">Find a ship</button><button class="btn-secondary" data-action="goto-tab" data-arg="headquarters">HQ and earnings</button></nav>
      ${this.fleetCommandPanel(s)}
      <div class="panel">
        <div class="panel-head"><h2>${icon('ship')} Ships</h2><span class="subtext">${s.fleet.length + 1} of ${hullCap} ships your operator licence allows</span></div>
        <div class="kv-grid">
          <div class="kv"><span>Fleet payroll</span><strong>${money(m.fleetWages)}/day</strong></div>
          <div class="kv"><span>Fleet this quarter</span><strong class="${fleetIncome - fleetCosts >= 0 ? 'good' : 'bad'}">${signed(fleetIncome - fleetCosts)}</strong></div>
          <div class="kv"><span>Fleet contracts</span><strong>${s.stats.fleetJobs ? `${s.stats.fleetJobs.succeeded} ✓ · ${s.stats.fleetJobs.partial} ½ · ${s.stats.fleetJobs.failed} ✗` : '–'}</strong></div>
        </div>
        <p class="subtext">You fly your own ship. Each fleet ship has a captain you appoint, who finds work, buys fuel and repairs on the company account and follows your standing orders. Fleet jobs count for half as much reputation as yours. Their wages and running costs come out of the same account, and anything financed is added to your loan.</p>
        <div class="controls"><button type="button" class="link-btn" data-action="goto-tab" data-arg="headquarters">Open HQ overview</button>
        <button type="button" class="link-btn" data-action="map-region" data-arg="${CINDER_CHAIN.region}">Manage the Cinder Ore Run on the map ▸</button></div>
        ${s.fleet.length ? '' : '<p>No fleet ships yet. At New Canaan or Arclight Yard, open the <button type="button" class="link-btn" data-action="goto-tab" data-arg="shipyard">Shipyard</button> and choose <em>Add to fleet</em> on a used ship or a finished build.</p>'}
      </div>
      <label id="fleet-find" tabindex="-1" class="roster-tools">Find a ship <input type="search" data-roster="fleet" placeholder="Name, role or assignment"><span aria-live="polite"></span></label>
        <ul class="fleet-list">${flagship}${cards}</ul>
      ${this.servicePanel(s)}
      ${earnedRoutes.length ? `<div class="panel"><h2>Earned freight routes</h2>${earnedRoutes.map((route) => `<h3>${esc(systemById[route.from].short)} → ${esc(systemById[route.to].short)}</h3>${this.earnedFreight(route, Boolean(s.guard()))}`).join('')}</div>` : ''}`;
  }

  fleetCard(s, e) {
    const { ship, orders } = e;
    const status = s.fleetStatus(e);
    const view = s.fleetView(e);
    const repair = s.fleetRepairPlan(e);
    const meet = s.canMeetFleetShip(e);
    const docked = !ship.travelPlan;
    const quarter = (e.totals.income - e.quarterStart.income) - (e.totals.costs - e.quarterStart.costs);
    const life = e.totals.income - e.totals.costs;
    const morale = e.crew.length ? Math.round(e.crew.reduce((a, c) => a + c.morale, 0) / e.crew.length) : 0;
    const mine = s.getMiningAssignment(e.id);
    const survey = s.getSurveyAssignment(e.id);
    const onService = s.serviceBook.active?.entryId === e.id;
    const onOreRoute = s.supplyChain.oreRouteEntryId === e.id;
    const onEarnedRoute = fleetAssignment(s, e);
    const group = s.taskFleetFor(e.id);
    const locksOrder = (field) => (e.mill && ['focus','sendTo'].includes(field)) || ((mine || onService || onOreRoute || onEarnedRoute || group) && ['focus', 'sendTo'].includes(field)) || ((onService || onEarnedRoute) && field === 'risk');
    const select = (field, options, current) => `<select data-action="fleet-order" data-ship="${esc(e.id)}" data-field="${field}" ${s.isOver || locksOrder(field) ? 'disabled' : ''}>${options.map(([v, label]) => `<option value="${esc(v)}" ${String(current) === String(v) ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`;
    const compact = smallCraftOf(ship);
    const destinations = [['', 'Nowhere: keep working'], ...systems.filter((sys) => chartKnown(s, sys.region) && (compact
      ? sys.region === systemById[ship.location].region : sys.region === 'reach' || s.hasGateLicence())).map((sys) => [sys.id, `${sys.name} · ${REGIONS[sys.region].short}`])];
    const transferTargets = s.crewTransferDestinations(e.id);
    const crewRows = e.crew.map((c, i) => `<li class="fleet-crew">
      ${avatar(c, 36)}
      <div><strong>${esc(c.name)}</strong>${c.characterId ? ' <span class="tag tag--star" title="Their story waits until they serve on your own ship">&#9733;</span>' : ''}${ship.captain === c ? ' <span class="chip">Captain</span>' : ''}${postOf(c) ? ` <span class="chip">${esc(rankOf(c).name)} ${esc(postOf(c).name)}</span>` : ''}${!c.isFit ? ' <span class="chip chip--bad">Injured</span>' : ''}
        <div class="subtext">${esc(c.archetype)} · Lv ${c.level}<br>On duty · CMD ${c.effectiveSkill('command')} · NAV ${c.effectiveSkill('navigation')} · ENG ${c.effectiveSkill('engineering')} · TAC ${c.effectiveSkill('tactical')}<br>${money(s.crewDailyPay(c, e))}/day · morale ${Math.round(c.morale)} · fatigue ${Math.round(c.fatigue)}</div>
        ${jobBoundary(c) ? `<p class="subtext">${esc(jobBoundary(c))}</p><details class="crew-record"><summary>Their story so far</summary><ul>${(s.characters[c.characterId]?.story ?? (c.rescueMemory ? [...survivorBondNotes(c), rescueMemoryLine(c)] : [])).map((note) => `<li>${esc(note)}</li>`).join('')}</ul></details>` : ''}
        ${crewFileLink(c,esc)}
        ${this.crewSafetyPanel(s, c, e)}
        ${this.crewJobs(c)}
        ${this.crewExperience(c)}
        ${this.careerProgress(s, c, ship, e.id, i)}
        ${personalEquipment(s,c,i,e,esc)}
        ${this.officerRow(s, c, i, e)}
        ${crewPayRequest(s, c, i, e)}</div>
      <div class="controls">
        ${this.crewRenameForm(s, c, e.id, i)}
        ${ship.captain !== c ? `<button type="button" class="btn-ghost" data-action="fleet-captain" data-arg="${esc(e.id)}|${i}" ${!c.isFit || s.isOver ? 'disabled' : ''}>${commandReadiness(c).ready ? 'Appoint captain' : 'Appoint trial captain'}</button>` : ''}
        ${meet ? `<button type="button" class="btn-ghost" data-action="fleet-transfer-out" data-arg="${esc(e.id)}|${i}" ${s.company.crew.length >= s.ship.maxCrew ? 'disabled title="No free bunk on your ship"' : ''}>To your ship</button>` : ''}
        ${transferTargets.length ? `<div class="crew-transfer"><label><span>Transfer to</span><select aria-label="Transfer ${esc(c.name)} to">
          <option value="">Choose ship</option>${transferTargets.map(({ id, name, berths }) => `<option value="${esc(id)}" ${!berths ? 'disabled' : ''}>${esc(name)} · ${berths ? berths + ' free' : 'full'}</option>`).join('')}</select></label>
          <button type="button" class="btn-secondary" data-action="fleet-transfer-between" data-ship="${esc(e.id)}" data-index="${i}" ${s.guard() || !transferTargets.some(({ berths }) => berths) ? 'disabled' : ''}>Transfer ${esc(c.name)}</button>
        </div>` : ''}
      </div>
    </li>`).join('');
    const full = e.crew.length >= ship.maxCrew;
    const fromFlagship = meet ? s.company.crew.map((c, i) => (c.isFounder ? '' : `<button type="button" class="chip-btn" data-action="fleet-transfer-in" data-arg="${esc(e.id)}|${i}" ${full ? 'disabled' : ''}>${esc(c.name)} <small>CMD ${Math.round(c.effectiveSkill('command'))}</small></button>`)).join('') : '';
    const recruitsHere = meet && s.recruitSystem === ship.location ? s.company.availableCrew.map((c, i) => `<div class="fleet-applicant">${this.recruitForecast(s, c, e)}<button type="button" class="chip-btn" data-action="fleet-hire" data-arg="${esc(e.id)}|${i}" ${full || s.company.cash < s.crewDailyPay(c, e) ? 'disabled' : ''} ${jobBoundary(c) ? `title="${esc(jobBoundary(c))}"` : ''}>${esc(c.name)} <small>${jobBoundary(c) ? 'Work restrictions · ' : ''}${esc(c.archetype)} · CMD ${c.attributes.command} · ${money(s.crewDailyPay(c, e))}/day</small></button></div>`).join('') : '';
    const sale = s.getFleetSaleQuote(e);
    const vital = ['hull', 'engines', 'lifeSupport', 'reactor'].filter((k) => typeof ship.compartments[k] === 'number');
    return `<li class="fleet-card" data-search="${esc([e.ship.name,e.ship.classId,e.ship.captain?.name,e.ship.activeContract?.type,e.ship.location,e.orders?.role].join(' '))}" id="fleet-entry-${esc(e.id)}" tabindex="-1">
      ${s.fleet.length>1?`<button class="btn-secondary" data-action="close-orders" data-arg="${esc(e.id)}">Close ${esc(ship.name)} orders</button>`:''}
      ${compact ? smallCraftProfile(compact, ship.name, ship.integrity) : shipProfile(shipLook(ship), { condition: ship.integrity, label: ship.name, seed: ship.registry ?? ship.name })}
      <div class="fleet-card__head"><strong>${esc(ship.name)}</strong>${this.assetButton('ship/' + e.id)}<span class="subtext">${esc(ship.hullClass ?? '')}${ship.prizeTitle ? ` · ${ship.prizeTitle === 'off-book' ? 'Off-book title' : 'Registered salvage'}` : ''}</span></div>
      <p class="fleet-status fleet-status--${status.code}">${esc(status.text)}</p>
      ${ship.travelPlan ? bar(((ship.travelPlan.totalDays - ship.travelPlan.daysRemaining) / ship.travelPlan.totalDays) * 100, { cls: 'bar--progress' }) : ''}
      <div class="ship-facts ship-facts--compact">
        <div><span>${compact ? 'Pilot' : 'Captain'}</span><strong>${ship.captain ? esc(ship.captain.name) : '<span class="bad">None</span>'}</strong></div>
        <div><span>Named crew</span><strong>${e.crew.length} (min ${ship.minCrew}, max ${ship.maxCrew})</strong></div>
        <div><span>Morale</span><strong>${e.crew.length ? morale : '–'}</strong></div>
        <div><span>Fuel</span><strong>${ship.fuel}/${view.getFuelCapacity()}</strong></div>
        <div><span>Payroll</span><strong>${money(view.dailyWages)}/day</strong></div>
        <div><span>Jobs</span><strong>${e.jobs.succeeded} ✓ · ${e.jobs.partial} ½ · ${e.jobs.failed} ✗</strong></div>
        <div><span>This quarter</span><strong class="${quarter >= 0 ? 'good' : 'bad'}">${signed(quarter)}</strong></div>
        <div><span>Since joining</span><strong class="${life >= 0 ? 'good' : 'bad'}">${signed(life)}</strong></div>
        <div><span>Worth at a yard</span><strong>${money(sale.value)}</strong></div>
        ${e.totals.initialOutlay ? `<div class="spx-return"><span>After hull &amp; first fitting</span><strong class="${life>=e.totals.initialOutlay?'good':'bad'}">${signed(life-e.totals.initialOutlay)}</strong></div>`:''}
      </div>
      ${e.totals.initialOutlay ? `<p class="subtext">Receipts ${money(e.totals.income)} less ship costs ${money(e.totals.costs)} including signing, then ${money(e.totals.initialOutlay)} for the hull and first fitting. Excludes later refits and resale value.</p>`:''}
      <div class="fleet-systems">${vital.map((k) => `<div><span>${esc(COMPARTMENT_LABELS[k] ?? titleCase(k))}</span>${bar(ship.compartments[k], { color: conditionColor(ship.compartments[k]) })}<b>${ship.compartments[k]}%</b></div>`).join('')}</div>

      ${compact?'':installedView(ship)}
      <details class="service-candidate"><summary>Fittings · ${ship.modules?.length ?? 0} / ${ship.utilitySlots} slots</summary>
        ${meet ? '' : '<p class="subtext">Dock alongside to refit this ship.</p>'}
        <div class="modules">${this.fittingCards(s, e)}</div></details>
      ${this.flightStores(s, ship, e.id)}
      ${this.shipRecord(s, ship, e.id)}
      ${this.shipCompanyPanel(s, e.id)}
      ${this.flightDeckPanel(s, e.id)}
      <h3>Standing orders</h3>
      ${s.comms.packets.filter(p=>!p.cancelled&&p.action==='fleet-order'&&p.target===e.id).map(p=>
        `<p class="subtext">Order in transit · ${esc(p.message)}. Current orders remain in effect until delivery.</p>`).join('')}
      ${millControls(s,e,select,esc)}
      ${s.fleetTheftRisk(e) ? '<p class="warning">This captain has lost confidence in you, and enough hands side with them to take the ship. Change the captain or reduce their authority before they leave.</p>' : ''}
      ${survey==='deep-survey'?'<p class="subtext">Deep survey team · orders and findings under Region map on the Bridge.</p>':survey ? '<p class="subtext">Assigned to a survey expedition. Orders and recall are under Survey leads on the Bridge.</p>' : ''}
      ${mine ? `<p class="subtext">${s.isMiningEscort(e.id) ? 'Escorting' : 'Mining'} <button type="button" class="link-btn" data-action="map-region" data-arg="${esc(regionOf(ORE_FIELDS[mine].port))}">${esc(ORE_FIELDS[mine].name)}</button>.</p>` : ''}
      ${onService ? '<p class="subtext">The scheduled route sets this ship’s work and destination. Staffing, maintenance, and radio orders still apply.</p>' : ''}
      ${onEarnedRoute ? `<p class="subtext">Assigned to <button type="button" class="link-btn" data-action="map-region" data-arg="${esc(regionOf(onEarnedRoute.from))}">${esc(systemById[onEarnedRoute.to].short)} freight</button>.</p>` : ''}
      ${onOreRoute ? '<p class="subtext">The Cinder Ore Run sets this ship’s work and destination. Risk, staffing, maintenance, and radio orders still apply.</p>' : ''}
      <div class="fleet-orders">
        <label>Captain’s authority${select('authority', Object.entries(COMMAND_AUTHORITY).map(([key, item]) => [key, item.label]), orders.authority)}</label>
        <label>Daily spending limit${select('spendLimit', captainSpendOptions(), orders.spendLimit ?? '')}</label>
        <label>Minimum broker net${select('minimumNet', [0,100,250,500,1000].map(n=>[n,n?money(n)+'/day':'Any positive trip']), orders.minimumNet)}
          <small>Set a minimum to include a day alongside and stop empty searches. Crew and berth bills continue while waiting.</small></label>
        <label>Dispute dismissals${select('dismissals', [['owner','Owner only'],['captain','Allow within budget']], orders.dismissals)}
          <small>Includes severance. Losing a hand can prevent departure.</small></label>
        <label>Watch debriefs${select('debrief', [['owner','Ask me'],['listen','Hear the crew'],['relief','Fund relief if affordable']], orders.debrief)}
          <small>Relief costs one day of pay per person, at least 60 GT. Over budget, the captain listens. You handle their own case and any change in pay.</small></label>
        <label>Work${select('focus', focusOptionsFor(ship).map((f) => [f, focusLabel(f)]), orders.focus)}</label>
        ${onWayControl(e, s.isOver || locksOrder('backload'))}
        <label>Job search${select('search', [['local','Free listings'],['civilian','Civilian fallback'],['broker','Broker · '+money(FLEET_RULES.brokerFee)+' per search']], orders.search)}
          <small>${orders.search==='civilian'?'After an empty board, check regional depots, passengers and survey work within your limits. No search fee.':FLEET_RULES.extraOffers+' extra broker leads, charged even if none fit.'} Free listings only on approval orders. ${money(e.totals.brokerFees ?? 0)} paid to date.</small></label>
        <label>Risk${select('risk', Object.entries(RISK_POLICIES).map(([k, p]) => [k, `${p.label} (${p.minChance}%+ odds)`]), orders.risk)}</label>
        <label>Repair below${select('repairBelow', REPAIR_THRESHOLDS.map((n) => [n, `${n}%`]), orders.repairBelow)}</label>
        <label>Crew${select('staffing', Object.entries(STAFFING).map(([k, p]) => [k, p.label]), orders.staffing)}
          ${orders.staffing!=='manual'&&s.companyHq.active&&orders.authority!=='approval'&&orders.spendLimit&&!orders.hold?
            '<small>HQ can replace a departing last watch at port. Signing must fit today’s limit with 28 days of new wages in reserve. Manual staffing disables handover.</small>':''}
          ${orders.staffing !== 'manual' && s.getWageArrears().total ? '<small class="warn">Automatic hiring paused. Pay outstanding wages to resume or hire by hand.</small>' :
            orders.staffing !== 'manual' && recruitmentCash(s) ? '<small>For 90 days after a wage walkout, automatic hiring requires 28 days of payroll. Allow ' + money(recruitmentCash(s)) + ' plus 29 days of the new hire’s pay. You can still hire directly.</small>' : ''}</label>
        ${e.crew.some((person) => person !== ship.captain) ? `<label>Training lead${select('trainee',
          [['', 'Usual job lead'], ...e.crew.filter((person) => person !== ship.captain).map((person) => [person.name, person.name])], orders.trainee ?? '')}</label>` : ''}
        ${orders.trainee ? `<label>Minimum trainee odds${select('trainingOdds', TRAINING_ODDS_FLOORS.map((value) => [value, value + '%']), orders.trainingOdds)}</label>` : ''}
        ${orders.trainee?`<label>Apprenticeship${select('subject',[['','Lead only'],['command','Command'],['engineering','Engineering'],['navigation','Navigation'],['tactical','Tactical']],orders.subject??'')}</label>`:''}
        <label>Fly to${select('sendTo', destinations, orders.sendTo ?? '')}</label>
        <label>Radio calls${select('calls', Object.entries(CALL_POLICIES).map(([k, p]) => [k, p.label]), orders.calls ?? 'ask')}</label>
      </div>
      ${repair ? `<p class="subtext">${esc(repair.label)} · ${esc(COMPARTMENT_LABELS[repair.system] ?? repair.system)} ${repair.condition}% · ${repair.points ? money(repair.cost) + ' for ' + repair.points + ' points over ' + repair.days + ' day(s) at current rates' : 'Need ' + money(repair.rate) + ' per point above the reserve and within the daily limit'}.</p>` : ''}
      ${trainingNote(e,esc)}
      ${orders.trainee ? '<p class="subtext">The captain supervises the trainee on solo jobs and scheduled freight when the job meets both odds limits.</p>' : ''}
      ${orders.spendLimit === null ? '' : '<p class="subtext">The cap covers routine fuel, gate tolls, hiring, repairs, and leave. Payroll, dock fees, and emergencies are booked separately.</p>'}
      <div class="controls">
        <button type="button" class="btn-secondary" data-action="fleet-hold" data-arg="${esc(e.id)}|${orders.hold ? 'false' : 'true'}" ${s.isOver || onService || onOreRoute || onEarnedRoute || group ? 'disabled' : ''}>${orders.hold ? 'Back to work' : 'Hold position'}</button>
        ${group || onEarnedRoute ? '' : `<button type="button" class="btn-secondary" data-action="show-on-chart" data-arg="${esc(e.id)}" data-region="${esc(systemById[ship.travelPlan?.to ?? ship.location].region)}">Send from chart</button>`}
        <button type="button" class="btn-ghost btn-ghost--danger" data-action="hq-review-sale" data-arg="${esc(e.id)}" ${sale.blocker ? `disabled title="${esc(sale.blocker)}"` : ''}>Review sale (${money(sale.value)})</button>
      </div>
      ${sale.audit?`<p class="warning">False title · day ${sale.audit.expires} expiry · ${sale.audit.chance}% rejection risk.</p>`:''}
      ${sale.blocker && docked ? `<p class="subtext">${esc(sale.blocker)}</p>` : ''}
      ${this.shipWorkOffers(s, e)}

      ${this.captainHtml(s, e)}
      ${e.crew.some((person) => person !== ship.captain) ? `<label class="post-pick">Next in command <select data-action="fleet-successor" data-ship="${esc(e.id)}" aria-label="Next in command of ${esc(ship.name)}" ${s.guard() ? 'disabled' : ''}>
        <option value="">Use ordinary succession</option>
        ${e.crew.map((person, index) => person === ship.captain ? '' : `<option value="${index}" ${e.successor === person.name ? 'selected' : ''}>${esc(person.name)}${commandReadiness(person).ready ? ' · qualified' : ' · trial'}</option>`).join('')}
      </select></label>` : ''}

      <h3>Crew</h3>
      ${captainPlan(s,e.crew,ship,e.id,esc)}
      ${crewRows ? `<ul class="fleet-crew-list">${crewRows}</ul>` : '<p class="subtext">Nobody aboard.</p>'}
      ${meet ? `<div class="fleet-swap">
        ${fromFlagship ? `<p class="subtext">Send across from the ${esc(s.ship.name)}:</p><div class="chip-row">${fromFlagship}</div>` : ''}
        ${recruitsHere ? `<p class="subtext">Hire at ${esc(s.currentSystem.short)} (signing bonus is one day's wage):</p><div class="chip-row">${recruitsHere}</div>` : ''}
      </div>` : `<p class="subtext">Crew can change ships, and you can hire for her, when both ships are docked at the same station. ${orders.staffing === 'manual' ? '' : 'Her captain hires local hands to the crew level you set.'}</p>`}

      <h3>Reports</h3>
      <ul class="fleet-reports">${(liveReport(s,ship)?e.reports:s.cabin.letters.filter(m=>m.vessel===e.id).map(m=>'Received day '+Math.floor(m.received/1440)+' · '+m.message)).slice(0, 6).map((r) => `<li>${esc(r)}</li>`).join('') || '<li class="subtext">Nothing yet.</li>'}</ul>
    </li>`;
  }

  captainHtml(s, e) {
    const c = e.ship.captain;
    if (!c) return '';
    const rec = c.captainRecord;
    const review = availableCommandReview(s, e);
    const temper = TEMPERAMENTS[temperamentOf(c)];
    const trust = Math.round(rec?.trust ?? FLEET_RULES.trustStart);
    const trustColor = trust >= FLEET_RULES.trustedAt ? 'var(--good)' : trust > FLEET_RULES.resignAt + 10 ? 'var(--accent)' : 'var(--bad)';
    return `<h3>Captain ${esc(c.name)}</h3>
      <div class="captain-record">
        <p class="subtext"><strong>${esc(temper.label)}.</strong> ${esc(temper.blurb)}</p>
        <div class="trust-row"><span>Trust in you</span>${bar(trust, { color: trustColor })}<b>${trust}</b></div>
        <p class="subtext">${esc(trustLabel(trust))}${trust >= FLEET_RULES.trustedAt ? ': +3% job odds on this ship' : ''}${c.resigning ? ' · <strong class="bad">resigning at the next port</strong>' : ''}</p>
        ${rec ? `<p class="subtext">In command since day ${rec.since} · ${rec.jobs} job(s) delivered · ${rec.calls} radio call(s): ${rec.backed} backed, ${rec.overruled} overruled${rec.delegated ? `, ${rec.delegated} left to them` : ''}</p>` : ''}
        ${review ? `<p class="subtext">Review day ${review.day} · ${esc(review.work)} · ${esc(review.result.toLowerCase())}</p>
          <div class="controls">
            <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="captain-review|${esc(e.id)}|backed" ${s.guard() ? 'disabled' : ''}>Back their judgement</button>
            <button type="button" class="btn-secondary" data-action="fleet-command" data-arg="captain-review|${esc(e.id)}|coached" ${s.guard() ? 'disabled' : ''}>Review what to improve</button>
          </div>` : ''}
        ${rec?.memories?.length ? `<ul class="fleet-reports">${rec.memories.slice(0, 4).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
      </div>`;
  }

  // -------------------------------------------------------------- reach

  companyRegistry(s) {
    const companies = COMPANIES.filter(({ home }) => chartKnown(s, regionOf(home)))
      .map((company) => ({ ...company, operation: carrierOperation(s, company.id) }));
    const tiers = Object.entries(COMPANY_TIERS).map(([tier, detail]) => {
      const local = companies.filter((company) => (company.operation?.tier ?? company.tier) === tier);
      return `<details class="firm-tier"><summary>${esc(detail.label)}s · ${local.length}</summary>
        <ul class="company-registry-list">${local.map((company) => {
          const home = systemById[company.home];
          const account = s.getCompanyAccounts(company.id);
          return `<li>
            ${companyMark(company)}
            <div>${profileLink('company', company.id, company.name)}<small>${esc(company.industry)} · ${esc(home.short)}${company.operation?.model === 'closed' ? ' · Closed' : company.operation?.holdsRoute ? ' · Holds first call' : company.operation?.model === 'escort' ? ' · Convoy escorts' : ''}</small>
            ${account && account.units ? `<small>${money(account.cash)} free · ${account.suspended ? 'Work suspended' : account.due ? 'Service due' : account.ready ? 'Expanding by day ' + account.ready : account.wear + '% wear'}</small>` : ''}
            ${carrierBranches(s, company.id).filter((port) => chartKnown(s, regionOf(port))).map((port) =>
              `<small><button type="button" class="link-btn" data-action="company-port" data-arg="${esc(port)}">${esc(systemById[port].short)} branch</button></small>`).join('')}
            <button type="button" class="link-btn" data-action="company-port" data-arg="${esc(home.id)}">Show port</button></div></li>`;
        }).join('')}</ul></details>`;
    }).join('');
    return `<section class="panel company-registry"><div class="panel-head"><h2>Company registry</h2><span class="subtext">${companies.length} firms on your charts</span></div>${tiers}</section>`;
  }

  longRoadPanel(s, region, overview) {
    if (!overview && !['quiet-meridian', 'longward'].includes(region)) return '';
    const report = s.getLongRoadView();
    if (!report) return '';
    const disabled = s.guard() ? 'disabled' : '';
    const charts = (from, to) => `<button type="button" class="link-btn" data-action="company-port" data-arg="${esc(from)}">
      ${esc(systemById[from].short)}${to ? ' → ' + esc(systemById[to].short) : ''}</button>`;
    const open = this.el('long-road-report')?.open || report.canOpen || (report.ready && !report.resolution);
    return `<details class="contact-dispatch" id="long-road-report" ${open ? 'open' : ''}>
      <summary>Long Road signal</summary>
      ${report.canOpen ? `<p>Two receiver records share a Free Fleet call sign. The archive desk can mark their listening lanes on your chart.</p>
        <button type="button" class="btn-secondary" data-action="long-road" data-arg="open" ${disabled}>Open the archive notebook</button>` : ''}
      ${report.signals.length ? `<p class="subtext">Compare one archived handshake with one present-day reply. Sweep the listening points in flight or complete survey work on those lanes.</p>
        <ul class="fleet-reports">${report.signals.filter((signal) => signal.needed || signal.sample).map((signal) =>
          `<li><strong>${esc(signal.name)}</strong> · ${signal.band === 'archive' ? 'Historic band' : 'Live band'} · ${charts(signal.from, signal.to)}
          ${signal.sample ? `<br><small class="subtext">Day ${signal.sample.day} · ${esc(signal.sample.observer)} aboard ${esc(signal.sample.ship)}. ${esc(signal.detail)}</small>` : ''}</li>`).join('')}</ul>` : ''}
      ${report.ready && !report.reply ? `<p class="subtext">Reserve a circuit at ${charts(report.relay)} for ${money(report.fee)}.</p>
        ${report.ships.length ? `<div class="controls">${report.ships.map(({ id, ship, observer }) =>
          `<button type="button" class="btn-secondary" data-action="long-road" data-arg="reply|${esc(id)}" ${disabled || s.company.cash < report.fee ? 'disabled' : ''}>
            Send the hail from ${esc(ship)} · ${esc(observer)}</button>`).join('')}</div>` : '<p class="subtext">Dock a company ship with a fit observer at the relay.</p>'}` : ''}
      ${report.reply ? `<div class="contact-dispatch__reply">
        <div class="intel-person">${avatar({ name: LONG_ROAD_CALL.keeper }, 56)}<h4>${esc(LONG_ROAD_CALL.keeper)} · Ninefold watch</h4></div>
        <p class="subtext">Day ${report.reply.day} · received by ${esc(report.reply.observer)} aboard ${esc(report.reply.ship)}</p>
        <p>“${esc(LONG_ROAD_CALL.hail)}”</p><p>“${esc(LONG_ROAD_CALL.reply)}”</p><p>${esc(LONG_ROAD_CALL.history)}</p>
        ${report.resolution ? `<p class="subtext">Day ${report.resolution.day} · ${esc(LONG_ROAD_RESOLUTIONS[report.resolution.choice].label)}</p>`
        : `<div class="controls">${Object.entries(LONG_ROAD_RESOLUTIONS).map(([key, action]) =>
          `<button type="button" class="btn-secondary" data-action="long-road" data-arg="resolve|${key}" ${disabled}>
            ${esc(action.label)}<small>${esc(action.detail)}</small></button>`).join('')}</div>`}
        </div>` : ''}
    </details>`;
  }

  patrolSafetyNote(s, region) {
    const record = s.getPatrolSafety(region);
    if (!record) return '';
    const security = Math.round(record.security * 10) / 10;
    return `<p class="subtext">Patrol record · ${record.rescues} public ${record.rescues === 1 ? 'rescue' : 'rescues'}${security ? ' · +' + security + ' sector security' : ''}</p>`;
  }

  renderReach(s) {
    const r = s.reach.rival;
    const stationCard = (sys) => {
      const sec = s.securityOf(sys.id);
      const delta = sec - sys.security;
      const standing = Math.round(s.standingAt(sys.id));
      const share = Math.round(s.rivalShareAt(sys.id) * 100);
      const here = !s.ship.travelPlan && s.ship.location === sys.id;
      return `<li class="reach-station${here ? ' reach-station--here' : ''}">
        <div class="reach-station__head"><strong>${esc(sys.name)}</strong>${factionChip(s.factionOf(sys.id))}${here ? ' <span class="chip chip--you">You</span>' : ''}${sys.yard ? ' <span class="chip">Shipyard</span>' : ''}${sys.id === RIVAL.home && r.status !== 'gone' ? ` <span class="chip chip--bad">${esc(RIVAL.name)} home</span>` : ''}</div>
        <div class="reach-row"><span>Security</span>${bar(sec, { color: securityColor(sec) })}<b>${sec}</b></div>
        <p class="subtext">${delta === 0 ? `Normal for ${esc(sys.short)}.` : `${delta > 0 ? '+' : ''}${delta} from normal (${sys.security}).`}${sys.security < REACH_RULES.pirateLine ? ' Pirates press here; Escort work pushes them back.' : ''}</p>
        <div class="reach-row"><span>Your standing</span>${bar(standing, { color: standing >= REACH_RULES.preferredAt ? 'var(--good)' : standing < REACH_RULES.distrustedBelow ? 'var(--bad)' : 'var(--accent)' })}<b>${standing}</b></div>
        <p class="subtext">${esc(standingLabel(standing))} · pay ${signedPct((standing - 50) * REACH_RULES.payPerPoint)}${standing >= REACH_RULES.preferredAt ? ' · an extra job posted, and the best one held for you' : standing < REACH_RULES.distrustedBelow ? ' · one fewer job posted' : ''}</p>
        <div class="kv"><span>${esc(RIVAL.name)}'s share</span><strong>${r.status === 'gone' ? '–' : `${share}%`}</strong></div>
        <div class="kv"><span>Fuel</span><strong>${money(s.fuelPriceAt(sys.id))}/unit</strong></div>
        ${conditionChips(s, sys.id)}
      </li>`;
    };
    const laneCount = (list) => new Set(list.flatMap((x) => x.connectedSystems.filter((n) => systemById[n].region === x.region).map((n) => [x.id, n].sort().join('|')))).size;
    const charted = Object.values(REGIONS).filter((reg) => chartKnown(s, reg.id))
      .sort((a, b) => Number(b.id === s.region) - Number(a.id === s.region) || a.short.localeCompare(b.short));
    const select = this.regionDirectory ?? s.region;
    const knownSystems = charted.flatMap(({ id }) => systemsIn(id));
    const regionBlocks = (select ? charted.filter(({ id }) => id === select) : charted).map((reg) => {
      const list = systemsIn(reg.id);
      const locked = reg.id !== 'reach' && !s.hasGateLicence() && !reg.wild;
      const here = reg.id === s.region;
      return `<section class="region-block panel" style="--sector-color:${reg.nebula[1]}">
        <div class="panel-head region-head"><h2>${regionMark(reg)}${esc(reg.name)}</h2><span class="subtext">${list.length} ${reg.wild ? 'survey sites' : 'ports'} · ${laneCount(list)} local lanes${reg.payMult !== 1 ? ` · pay ${signedPct(reg.payMult - 1)}` : ''}${here ? ' · <span class="chip chip--you">You are here</span>' : ''}</span></div>
        <p class="subtext">${esc(reg.description)}</p>
        ${this.patrolSafetyNote(s, reg.id)}
        <button type="button" class="link-btn" data-action="map-region" data-arg="${reg.id}">Open sector chart ▸</button>
        ${profileLink('region', reg.id, 'Open region profile')}
        ${populationLink(reg.id)}
        <details class="region-stops" ${select ? 'open' : ''}><summary>${reg.wild ? 'Survey sites' : 'Ports'} ${locked ? '· transit licence required' : ''}</summary>
          <ul class="reach-stations">${list.map(stationCard).join('')}</ul>
        </details>
      </section>`;
    }).join('');
    const lanes = (s.reach.conditions ?? []).filter((c) => c.lane).map((c) => {
      const [a, b] = c.lane.split('|').map((id) => systemById[id].short);
      return `<li><span class="chip chip--${CONDITIONS[c.type].tone}">${esc(CONDITIONS[c.type].label)}</span> ${esc(a)} – ${esc(b)} <span class="subtext">until day ${c.until}</span></li>`;
    }).join('');
    const outcome = { bought: `You bought ${RIVAL.full}'s client book on day ${r.goneDay}.`, hired: `${RIVAL.full} closed on day ${r.goneDay}. ${RIVAL.owner} flies for you now.`, folded: `${RIVAL.full} folded on day ${r.goneDay}.` };
    const rel = Math.round(r.relation);
    const rival = `<div class="panel rival">
      <div class="panel-head"><h2>${icon('warning')} ${esc(RIVAL.full)}</h2><span class="subtext">${r.status === 'gone' ? 'Out of business' : esc(rivalMood(r.strength))}</span></div>
      <p class="subtext">${esc(RIVAL.founded)}</p>
      ${r.status === 'gone' ? `<p><strong>${esc(outcome[r.outcome] ?? outcome.folded)}</strong></p>` : `
      <div class="reach-row"><span>Strength</span>${bar(r.strength, { color: r.strength >= 70 ? 'var(--bad)' : r.strength >= 40 ? 'var(--accent)' : 'var(--good)' })}<b>${Math.round(r.strength)}</b></div>
      <div class="kv-grid">
        <div class="kv"><span>Ships</span><strong>${r.ships}</strong></div>
        <div class="kv"><span>${esc(RIVAL.owner)}</span><strong>${esc(relationLabel(rel))} (${rel > 0 ? '+' : ''}${rel})</strong></div>
        <div class="kv"><span>Jobs they've taken from you</span><strong>${s.stats.rivalSnipes ?? 0}</strong></div>
      </div>
      <p class="subtext">${esc(RIVAL.name)} competes for work in proportion to their strength against your standing at each station, strongest around ${esc(systemById[RIVAL.home].short)}. Every job you deliver where they compete weakens them; every job you fail helps them. Below ${REACH_RULES.strugglingBelow} they start to go under${r.status === 'struggling' ? ', <strong>and they are going under now</strong>' : ''}.</p>`}
      <p class="subtext">Regular supply bids: ${s.serviceBook.bidsWon} won · ${s.serviceBook.bidsLost} declined. <button type="button" class="link-btn" data-action="goto-tab" data-arg="fleet">Arclight Supply Run ▸</button></p>
      ${r.history.length ? `<ul class="fleet-reports">${r.history.slice(0, 5).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
    </div>`;
    const newsHtml = (s.reach.news ?? []).slice(0, 12).map((n) => `<li class="news news--${n.tone}"><span class="subtext">Day ${n.day}</span> ${esc(n.text)}</li>`).join('');
    const pages = {profiles:'Profiles',atlas:'Cluster atlas',ports:'Ports',powers:'Local powers',news:'News',firms:'Companies'};
    const page = this.reachView ?? 'profiles';
    const nav = Object.entries(pages).map(([key,label]) =>
      `<button type="button" data-action="reach-view" data-arg="${key}" aria-pressed="${key===page}">${label}</button>`).join('');
    this.el('panel-reach').innerHTML = `
      <nav class="reach-switch" aria-label="Regional intelligence">${nav}</nav>
      ${page==='atlas'?atlas(s,this.atlasPage,this.atlasKey):page==='profiles' ? profilesPanel(s, this.intelProfile) : page==='ports' ? `
      <div class="panel">
        <div class="panel-head"><h2>${icon('route')} Charted regions</h2>
          <label>Region <select data-action="region-directory"><option value="" ${select ? '' : 'selected'}>All charted regions</option>
            ${charted.map((reg) => `<option value="${esc(reg.id)}" ${reg.id === select ? 'selected' : ''}>${esc(reg.name)}${reg.id === s.region ? ' · your ship' : ''}</option>`).join('')}</select></label></div>
        <p class="subtext">${knownSystems.filter((port) => !port.wild).length} ports and ${knownSystems.filter((port) => port.wild).length} survey sites across ${charted.length} charted regions · ${laneCount(knownSystems)} local lanes · ${GATES.filter((gate) => gateOnChart(s, gate)).length} charted jump gates</p>
        ${lanes ? `<h3>Lanes</h3><ul class="reach-lanes">${lanes}</ul>` : ''}
      </div>
      <div class="region-directory">${regionBlocks}</div>` :
      page==='powers' ? this.factionsHtml(s) : page==='news' ? `
      <div class="reach-grid">
        <div class="panel"><h3>News</h3><ul class="reach-news">${newsHtml || '<li class="subtext">Quiet so far.</li>'}</ul></div>
        ${rival}
      </div>
      ` : this.companyRegistry(s)}`;
  }

  // ------------------------------------------------------------ finances

  // Factions (v3.5): standing with each power and the conflicts between them.
  factionsHtml(s) {
    const industry = s.getIndustrialView();
    const copperhead = s.getCopperheadAccess();
    const cards = s.getFactionView().map((f) => {
      const effects = [
        f.pay ? `jobs from their stations pay ${f.pay > 0 ? '+' : ''}${f.pay}%` : 'jobs pay the going rate',
        f.trade ? `${f.trade > 0 ? 'better' : 'worse'} prices in their markets (${f.trade > 0 ? '+' : ''}${f.trade}%)` : null,
        f.hostile ? '<span class="bad">double dock fees and fewer jobs</span>' : f.ally ? '<span class="good">an extra job posted at each station</span>' : null,
        f.id === 'union' ? `customs search ${Math.round(s.getCustomsMult() * 100)}% as often` : null
      ].filter(Boolean).join(' · ');
      return `<li class="faction" style="--fc:${f.color}">
        <div class="faction__head">${mark(factionMarks[f.id], f.color)}<strong>${esc(f.name)}</strong><span class="chip">${esc(f.label)}</span></div>
        <div class="reach-row"><span>Standing</span>${bar(f.standing, { color: f.color })}<b>${Math.round(f.standing)}</b></div>
        <p class="subtext">${esc(f.blurb)}</p>
        <p class="subtext">${effects}</p>
        ${powerCard(s,industry,f,esc)}
        ${profileLink('faction', f.id, 'Open faction profile')}
        <details><summary>${f.stations.length} stations</summary><div class="faction__stations">${f.stations.map((id) => `<span class="chip">${esc(systemById[id].short)}</span>`).join('')}</div></details>
      </li>`;
    }).join('');
    const crises = s.getCrisisView().filter((c) => c.status !== 'waiting').map((c) => {
      const [a, b] = c.sides;
      const lean = (c.balance + 100) / 2;
      const isCopperhead = c.id === 'copperhead';
      const invitation = isCopperhead && copperhead.hasDispatch ? 'a dispatch is waiting in the Reach' : `go to the ${c.region === 'shoals' ? 'Shoals' : 'Reach'} to get involved`;
      const role = c.withdrawn ? `you withdrew support for ${esc(FACTIONS[c.side].short)}` : c.side ? `you back ${esc(FACTIONS[c.side].short)}` : c.offered ? 'you stayed out' : invitation;
      const status = c.status === 'open'
        ? `${c.daysLeft} days left · ${role}`
        : `Over: ${esc(FACTIONS[c.winner].short)} won${c.withdrawn ? ` · ${role}` : c.side ? `, and you backed ${c.side === c.winner ? 'them' : esc(FACTIONS[c.side].short)}` : ''}`;
      const dispatch = isCopperhead && copperhead.hasDispatch && !s.pendingEvent
        ? '<button type="button" class="btn-secondary" data-action="copperhead-dispatch">Read Copperhead dispatch</button>' : '';
      const aid = isCopperhead && copperhead.aidOffered ? `<p class="subtext">Send refinery spares through a Kejik broker to bolster Copperhead before the vote.${copperhead.aidBlocker ? ` ${esc(copperhead.aidBlocker)}` : ''}</p>
        <button type="button" class="btn-secondary" data-action="copperhead-aid" ${copperhead.aidBlocker ? 'disabled' : ''}>Forward relief from Kejik Gate (${money(copperhead.aidCost)})</button>` : '';
      const withdraw = c.status === 'open' && c.side && !c.withdrawn && !s.isOver ? `<details><summary>Withdraw support</summary>
        <p class="subtext">Lose up to ${FACTION_RULES.withdrawStanding} standing with ${esc(FACTIONS[c.side].short)} and forfeit any reward from the outcome.</p>
        <button type="button" class="btn-ghost btn-ghost--danger" data-action="withdraw-crisis" data-arg="${c.id}">Confirm withdrawal</button></details>` : '';
      return `<li class="crisis${c.status === 'over' ? ' crisis--over' : ''}">
        <div class="faction__head"><strong>${esc(c.title)}</strong> <span class="chip ${c.status === 'open' ? 'chip--warn' : ''}">${c.status === 'open' ? 'Under way' : 'Settled'}</span></div>
        <div class="crisis__tug"><span style="color:${FACTIONS[b].color}">${esc(FACTIONS[b].label)}</span>
          <span class="crisis__bar" style="background:linear-gradient(90deg, ${FACTIONS[b].color}66, rgba(148,163,184,.15) 50%, ${FACTIONS[a].color}66)"><span class="crisis__mark" style="left:${lean.toFixed(1)}%"></span></span>
          <span style="color:${FACTIONS[a].color}">${esc(FACTIONS[a].label)}</span></div>
        <p class="subtext">${status}</p>
        ${dispatch}${aid}${withdraw}
        ${isCopperhead && copperhead.aidForwarded ? '<p class="subtext">Your relief shipment was booked at Kejik Gate.</p>' : ''}
      </li>`;
    }).join('');
    return `<div class="panel">
        <div class="panel-head"><h2>${icon('star')} Factions</h2><span class="subtext">${s.getFactionView().length} known powers</span></div>
        ${industrialDesk(s,industry,esc)}
        <ul class="faction-list">${cards}</ul>
        ${crises ? `<h3>Conflicts</h3><ul class="faction-list">${crises}</ul>` : '<p class="subtext">The powers are quiet, for now. It won\'t last.</p>'}
      </div>`;
  }

  // Trade goods (v3.4): live prices where you're docked, remembered prices
  // everywhere else, and what's in the hold.
  renderMarket(s) {
    const v = s.getMarketView();
    const here = systemById[v.station];
    const tagChip = (g) => (g.tag === 'makes' ? '<span class="chip chip--good">Made here</span>' : g.tag === 'needs' ? '<span class="chip chip--warn">Needed here</span>' : '');
    const vsUsual = (price, usual) => {
      const d = Math.round((price / usual - 1) * 100);
      return Math.abs(d) < 4 ? '' : `<span class="subtext ${d > 0 ? 'bad' : 'good'}">${d > 0 ? '+' : ''}${d}%</span>`;
    };
    const rows = v.goods.filter((g) => !v.spotGood || g.id === v.spotGood).map((g) => {
      const known = g.known ? `${money(g.known.price)} at ${esc(systemById[g.known.id].short)}<span class="subtext"> · ${g.known.age ? `${g.known.age}d ago` : 'today'}</span>` : '<span class="subtext">Not seen yet</span>';
      const held = g.held ? `<strong>${g.held}</strong><span class="subtext"> @ ${money(g.avgCost)}</span>` : '<span class="subtext">–</span>';
      const trade = !v.open ? '' : !g.legal ? '<span class="subtext">Not traded openly here</span>' : `
        <div class="mk-actions">
          ${v.spotGood ? '' : `<button class="btn-secondary btn-small" data-action="trade-buy" data-arg="${g.id}|10" ${g.maxBuy >= 10 ? '' : 'disabled'}>Buy 10</button>
          <button class="btn-secondary btn-small" data-action="trade-buy" data-arg="${g.id}|max" ${g.maxBuy > 0 ? '' : 'disabled'} title="Buy ${g.maxBuy}">Max${g.maxBuy ? ` (${g.maxBuy})` : ''}</button>`}
          <button class="btn-secondary btn-small" data-action="trade-sell" data-arg="${g.id}|10" ${g.maxSell >= 10 ? '' : 'disabled'}>Sell 10</button>
          <button class="btn-primary btn-small" data-action="trade-sell" data-arg="${g.id}|max" ${g.maxSell ? '' : 'disabled'}>${g.maxSell > 0 && g.maxSell < g.held ? `Sell ${g.maxSell}` : 'Sell all'}</button>
        </div>`;
      return `<tr class="${g.held ? 'mk-held' : ''}">
        <td><strong class="cargo-title">${stamp(g.id)}${esc(g.short)}</strong>${g.illegal ? ' <span class="chip chip--bad">Illegal</span>' : ''} ${tagChip(g)}<div class="subtext">${esc(g.blurb)}</div></td>
        <td data-label="Buy">${g.buy != null ? `${money(g.buy)} ${vsUsual(g.buy, g.usual)}<div class="subtext">${g.stock} in stock${g.offered < g.stock ? ` · ${g.offered} for sale` : ''}</div>` : '–'}</td>
        <td data-label="Sell">${g.sell != null ? `${money(g.sell)}${g.buyerFunds != null ? `<div class="subtext">${money(g.buyerFunds)} buyer funds</div>` : ''}${g.factoryOrder != null ? `<div class="subtext">Factory takes up to ${g.factoryOrder} units</div>` : ''}` : '–'}</td>
        <td data-label="Aboard">${held}</td>
        <td data-label="Best known">${known}</td>
        <td class="mk-act">${trade}</td>
      </tr>`;
    }).join('');
    const seen = Object.entries(s.market.seen).filter(([id, row]) => !systemById[id].wild && Object.keys(row.prices).length).sort((a, b) => b[1].day - a[1].day);
    const book = seen.length ? `<div class="table-wrap"><table class="ledger mk-book"><thead><tr><th>Station</th><th>Seen</th>${Object.entries(GOODS).map(([id,g]) => `<th>${stamp(id)}${esc(g.short)}</th>`).join('')}</tr></thead><tbody>
      ${seen.map(([id, b]) => `<tr><td>${esc(systemById[id].short)}</td><td>${s.day - b.day ? `${s.day - b.day}d ago` : 'Today'}</td>${Object.keys(GOODS).map((g) => `<td>${b.prices[g] ? money(b.prices[g]) : '–'}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>` : '<p class="subtext">Dock somewhere to see its prices.</p>';
    const st = v.stats;
    const fillPct = v.capacity ? (v.used / v.capacity) * 100 : 0;
    this.el('panel-market').innerHTML = `
      ${accordsPanel(s,id=>this.el(id)?.open,esc,companyMark,factionChip)}
      ${counter(this,s,v,esc)}
      ${brokerPanel(s,this.brokerGood,this.el('broker-desk')?.open,esc)}
      ${diplomacyPanel(s,id=>this.el(id)?.open,esc)}
      ${streetPanel(s,this.el('street-desk')?.open,esc)}
      ${ringPanel(s,this.el('ring-desk')?.open,esc)}
      ${processingPanel(s,esc,id=>this.el(id)?.open)}
      ${this.industryPanel(s)}
      ${s.getMiningCargo() ? this.miningPanel(s, s.region, true) || '<p class="panel">Your assayed ore has a buyer in the region where you mined it.</p>' : ''}
      <div class="panel">
        <div class="panel-head"><h2>${icon('cash')} ${v.spotGood ? 'Pivot Research Station supply desk' : v.open ? `Market at ${esc(here.name)}` : 'Trade goods'}</h2>
          <span class="subtext">${v.spotGood ? 'Parts purchases' : v.open ? `Makes ${v.makes.map((g) => GOODS[g].short.toLowerCase()).join(', ') || 'nothing much'} · needs ${v.needs.map((g) => GOODS[g].short.toLowerCase()).join(', ') || 'nothing much'}` : here.wild && !s.ship.travelPlan ? 'There is no trading desk at this approach.' : 'In transit. You trade in port, or with a convoy at an action point.'}</span></div>
        ${dockTender(s,esc)}
        <div class="mk-hold">
          <span>Hold</span>${bar(fillPct, { color: 'var(--accent)' })}
          <b>${v.used} / ${v.capacity}</b>
          <span class="subtext">${v.reserved ? `${v.reserved} kept for the cargo job · ` : ''}${v.free} free</span>
        </div>
        <p class="subtext">${v.spotGood ? 'The lab buys parts from its operating budget when there is room in its stores. Keep enough aboard for your return.' : `Buy where a thing is made, sell where it's needed. Large trades move prices. Cargo jobs need ${Math.round(TRADE_RULES.freightNeedsFree * 100)}% of the hold empty.`}${s.hasIllegalGoods() ? ' <strong class="bad">Unlicensed cargo aboard. Port inspections and Patrol checkpoints can seize it.</strong>' : ''}</p>
        <div class="table-wrap"><table class="ledger mk-table"><thead><tr><th>Goods</th><th>Buy</th><th>Sell</th><th>Aboard</th><th>Best price you know</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>${icon('route')} Price book</h2><span class="subtext">What things cost when you last docked. Prices drift; old numbers lie.</span></div>
        ${book}
        <div class="kv-grid">
          <div class="kv"><span>Bought</span><strong>${money(st.bought ?? 0)}</strong></div>
          <div class="kv"><span>Sold</span><strong>${money(st.sold ?? 0)}</strong></div>
          <div class="kv"><span>Trade profit</span><strong class="${(st.profit ?? 0) >= 0 ? 'good' : 'bad'}">${signed(st.profit ?? 0)}</strong></div>
          <div class="kv"><span>Best single sale</span><strong>${money(st.best ?? 0)}</strong></div>
        </div>
      </div>`;
  }

  officeDeskPanel(s) {
    const desk = s.getOfficeDesk();
    if (!desk) return '';
    const disabled = Boolean(s.guard());
    const flag = disabled ? 'disabled' : '';
    const field = (label, fieldId, values, selected, describe) => `<label>${label}<select data-action="office-desk" ${flag}>
      ${values.map((value) => `<option value="${fieldId}|${value}" ${value === selected ? 'selected' : ''}>${describe(value)}</option>`).join('')}</select></label>`;
    const teams = s.fleetCommand.groups.filter((group) => group.members.length && !group.run && formationPoints(s, group) < formationLimit(s));
    const groups = teams.flatMap(({ id, name }) => desk.fillRoles.map((role) =>
      `<option value="fill|${esc(id)}|${role}">${esc(name)} · ${role}</option>`));
    return `<section class="panel" aria-label="Operations desk">
      <h3>Operations desk</h3>
      <div class="dispatch-fields">${desk.roles.map(({ id, name, crew, active, minimum, skill }) => `<label>${name}
        <select data-action="office-desk" ${flag}><option value="post|${id}|">Vacant</option>
          ${crew.map((member) => `<option value="post|${id}|${esc(encodeURIComponent(member.name))}" ${desk[id] === member.name ? 'selected' : ''}
            ${member.blocker && desk[id] !== member.name ? 'disabled' : ''}>${esc(member.name)}${member.blocker ? ' · ' + esc(member.blocker) : ''}</option>`).join('')}
        </select><small class="subtext">${active ? esc(active) + ' on duty' : desk[id] ? 'Off duty' : skill + ' ' + minimum + ' required'}</small></label>`).join('')}</div>
      <details  ${desk.targets.some(({ covered }) => covered) || desk.fill ? 'open' : ''}><summary>Dispatch authority</summary>
        <p class="subtext">Each dispatcher can book one qualifying job or fill one requested fleet seat per day. Keep captains on Ask before taking work and select the ships or formations the dispatcher covers. The desk protects ${money(desk.reserve)} for scheduled bills.</p>
        <div class="dispatch-fields">${field('Minimum job odds', 'chance', desk.odds, desk.chance, (n) => n + '%')}
          ${field('Expected margin per day', 'margin', desk.floors, desk.margin, money)}</div>
        ${desk.targets.length ? `<ul class="fleet-reports">${desk.targets.map(({ id, name, note, covered }) => `<li>
          <button type="button" data-action="office-desk" data-arg="target|${esc(id)}" aria-pressed="${covered}" ${flag}>${covered ? 'Release' : 'Cover'} ${esc(name)}</button>
          <span class="subtext">${esc(note)}</span></li>`).join('')}</ul>` : '<p class="subtext">Add a company ship to delegate its work.</p>'}
        ${desk.fill ? `<p>Looking for a ${esc(desk.fill.role)} at its fleet’s berth.
          <button type="button" data-action="office-desk" data-arg="fill|cancel" ${flag}>Cancel reinforcement</button></p>`
        : groups.length ? `<label>Request a fleet reinforcement <select data-action="office-desk" ${flag}><option value="">Choose fleet and role</option>
          ${groups.join('')}</select></label>` : ''}
      </details>
      ${desk.lane ? `<p>Contract agent · ${esc(desk.lane.broker ?? 'Charted supply lane')} · ${esc(desk.lane.hull ?? 'Assigned hull unavailable')}.
        ${desk.lane.blocker ? esc(desk.lane.blocker) : `Quoted ${money(desk.lane.fee)} per load · expected ${signed(desk.lane.marginPerDay)}/day.`}
        <button type="button" data-action="office-desk" data-arg="lane|release" ${flag}>Cancel bidding instructions</button></p>`
      : desk.lanes.length && s.fleet.length ? `<details><summary>Delegate a regular route bid</summary>
        <p class="subtext">The agent uses your delivery record, waits for the bid window, and assigns the nominated ship if the terms beat the margin and odds you set.</p>
        <div class="dispatch-fields" data-office-route>
        <label>Route <select data-lane>${desk.lanes.map(({ id, broker }) => `<option value="${esc(id)}">${esc(broker)}</option>`).join('')}</select></label>
        <label>Freighter <select data-hull>${s.fleet.map(({ id, ship }) => `<option value="${esc(id)}">${esc(ship.name)}</option>`).join('')}</select></label>
        <button type="button" data-action="office-route-plan" ${flag}>Authorize best qualifying bid</button></div></details>` : ''}
      ${desk.reports.length ? `<details><summary>Dispatch reports</summary><ul class="fleet-reports">${desk.reports.map(({ day, text }) =>
        `<li>Day ${day} · ${esc(text)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  companyDevelopmentPanel(s) {
    const view = s.getCompanyDevelopment();
    const disabled = Boolean(s.guard());
    const stage = view.stages[view.stage];
    const act = (key, label, why) => `<button type="button" class="btn-secondary" data-action="company-development"
      data-arg="${esc(key)}" ${disabled || why ? 'disabled' : ''} ${why ? `title="${esc(why)}"` : ''}>${esc(label)}</button>`;
    const supplier = view.supply && s.getFleetShip(view.supply.id);
    return `<section class="panel" aria-label="Kiln Anchorage company project">
      <div class="panel-head"><h2>Kiln Anchorage</h2><span>${view.filed ? view.stages[view.stage - 1]?.name ?? 'Project berth leased' : 'Company project'}</span></div>
      <button type="button" class="link-btn" data-action="company-port" data-arg="${esc(view.port)}">Show Kiln Anchorage on the chart</button>
      ${view.complement ? `<p>Station watch · ${view.staff}/${view.complement} workers. Upkeep covers contracted posts. Below 80%, services stop.</p>
        ${view.staff < view.complement ? act('hire-watch', 'Sign replacements · ' + money((view.complement - view.staff) * view.signing), view.arrears ? 'Pay overdue upkeep first.' : null) : ''}
        ${view.arrears && stage ? act('pay-upkeep', 'Clear arrears · ' + money(view.arrears)) : ''}` : ''}
      ${!view.filed ? `<p>Lease a construction berth and build a company depot. Expand it into a station with a permanent headquarters and company berthing.</p>
        ${act('file', 'Lease project berth · ' + money(view.filingFee), view.fileBlocker)}${view.fileBlocker ? `<p class="subtext">${esc(view.fileBlocker)}</p>` : ''}`
      : stage ? `<h3>${esc(stage.name)}</h3>
        ${view.work ? `<p>Assembly · ${view.work.elapsed} of ${stage.days} workdays finished</p>` : `<ul class="fleet-reports">${Object.entries(stage.needs).map(([good, qty]) =>
          `<li>${esc(GOODS[good].short)} · ${view.stores[good]}/${qty} on site · supplied from ${esc(systemById[view.suppliers[good]].short)}</li>`).join('')}</ul>
        <div class="controls">${view.cargo.filter(({ quantity }) => quantity).map(({ good, quantity }) =>
          act('deliver|' + good, 'Unload ' + quantity + ' ' + GOODS[good].short.toLowerCase())).join('')}
          ${act('start', 'Start assembly · ' + money(stage.fee), view.buildBlocker)}</div>
        ${view.buildBlocker ? `<p class="subtext">${esc(view.buildBlocker)}</p>` : ''}`}
        ${supplier ? `<p>${esc(supplier.ship.name)} supplies the site. ${view.supply.shipment ? `Aboard · ${view.supply.shipment.units} ${esc(GOODS[view.supply.shipment.good].short.toLowerCase())}` : ''}</p>
          ${act('supply|stop', view.supply.stop ? 'Release pending' : 'Release supply ship', view.supply.stop)}`
        : view.logistics && view.candidates.length ? `<details><summary>Assign a supply ship</summary><ul class="fleet-reports">${view.candidates.map(({ id, name, blocker }) =>
          `<li>${act('supply|' + id, name, blocker)} ${blocker ? `<span class="subtext">${esc(blocker)}</span>` : ''}</li>`).join('')}</ul></details>`
        : '<p class="subtext">Post a logistics officer and assign a company ship to buy and haul materials while you work elsewhere.</p>'}`
      : `<p>${view.arrears || view.staff < view.complement * 0.8 ? 'Station services on standby. Outstanding maintenance ' + money(view.arrears) + '.' : 'Company berthing is covered by station upkeep.'}
        Next upkeep ${money(view.upkeep)} on day ${view.due}.</p>
        ${view.arrears ? act('pay-upkeep', 'Clear station upkeep · ' + money(view.arrears), s.company.cash < view.arrears ? 'The account cannot cover the arrears.' : null) : ''}`}
      ${view.yardOnline ? '<button type="button" class="link-btn" data-action="goto-tab" data-arg="shipyard">Open company shipyard</button>' : ''}
      ${view.yardOnline ? `<div class="controls">${act('reclaim', 'Strip 4 salvage into parts and metal · 180 GT', view.reclaimBlocker)}</div>${view.reclaimBlocker && view.stand ? `<p class="subtext">${esc(view.reclaimBlocker)}</p>` : ''}` : ''}
      ${view.filed ? `<p class="subtext">Recorded project spend ${money(view.spent)}. Fleet voyage costs remain on the ship’s books.</p>` : ''}
      ${view.receipts.length ? `<details><summary>Project reports</summary><ul class="fleet-reports">${view.receipts.map(({ day, text }) =>
        `<li>Day ${day} · ${esc(text)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  companyOfficePanel(s, sectionId = 'company-office') {
    const { active, sites, here, history } = s.getCompanyOffice();
    const disabled = Boolean(s.guard());
    if (!active) return `<section class="panel" id="${sectionId}">
      <div class="panel-head"><h2>Company headquarters</h2></div>
      ${here ? `<div class="kv-grid">
        <div class="kv"><span>Local office</span><strong>${esc(here.name)}</strong></div>
        <div class="kv"><span>Shore berths</span><strong>${here.berths}</strong></div>
        <div class="kv"><span>Weekly rent</span><strong>${money(here.weeklyRent)}</strong></div>
        <div class="kv"><span>Deposit and first week</span><strong>${money(here.due)}</strong></div>
      </div>
      <button type="button" class="btn-secondary" data-action="lease-company-office" data-arg="${esc(here.port)}"
        ${disabled || here.blocker ? 'disabled' : ''}>Lease this office</button>
      ${here.blocker ? `<p class="subtext">${esc(here.blocker)}</p>` : ''}` : ''}
      <details ${here ? '' : 'open'}><summary>Office locations</summary><ul class="chart-stations">
        ${sites.map((site) => `<li><button type="button" class="link-btn" data-action="company-port" data-arg="${esc(site.port)}">${esc(site.name)}</button>
          <span class="subtext"> · ${money(site.weeklyRent)}/week · ${site.berths} shore berths</span></li>`).join('')}
      </ul></details>
      ${history.length ? this.officeHistory(history) : ''}
    </section>`;

    const port = systemById[active.port];
    const officeShip = s.officeRoster().ship;
    const ships = [{ id: FLAGSHIP, ship: s.ship, crew: s.company.crew }, ...s.fleet].filter(({ ship }) =>
      !ship.travelPlan && ship.location === active.port);
    const berths = ships.filter(({ ship, crew }) => crew.length < ship.maxCrew);
    const shoreFree = active.berths - active.crew.length;
    const available = ships.flatMap(({ id, ship, crew }) => crew.map((person, index) => person.isFounder || person.isPartner ? ''
      : `<option value="${esc(id)}|${index}">${esc(person.name)} · ${esc(ship.name)}</option>`)).join('');
    return `<section class="panel" id="${sectionId}">
      <div class="panel-head"><h2>Company office</h2><strong>${esc(active.name)}</strong>${this.assetButton('Office/' + active.port)}</div>
      <div class="kv-grid">
        <div class="kv"><span>Shore berths</span><strong>${active.crew.length}/${active.berths}</strong></div>
        <div class="kv"><span>Shore payroll</span><strong>${money(active.payrollDay)}/day</strong></div>
        <div class="kv"><span>${active.owned ? 'Station office rent' : 'Rent due day ' + active.nextRent}</span><strong>${money(active.weeklyRent + active.arrears)}</strong></div>
        <div class="kv"><span>Deposit held</span><strong>${money(active.deposit)}</strong></div>
      </div>
      ${active.missed ? `<p class="warning">${money(active.arrears)} rent overdue. A second unpaid bill ends the lease.</p>`
        : '<p class="subtext">Crews stationed ashore recover faster. Courses here receive 20% off tuition while rent is current.</p>'}
      ${available ? `<div class="crew-transfer office-transfer"><label><span>Post crew ashore</span>
        <select aria-label="Crew to post ashore">${available}</select></label>
        <button type="button" class="btn-secondary" data-action="office-transfer" data-arg="to-office"
          ${disabled || shoreFree <= 0 ? 'disabled' : ''}>Post ashore</button></div>`
        : `<button type="button" class="btn-secondary" data-action="company-port" data-arg="${esc(port.id)}">Show ${esc(port.short)} on chart</button>`}
      ${!s.ship.travelPlan && s.ship.location === active.port && s.recruitSystem === active.port && shoreFree > 0 ? `<details><summary>Hire shore staff</summary><ul class="fleet-reports">${s.company.availableCrew.map((person, index) => `<li>
        <button type="button" data-action="hire-office-staff" data-arg="${index}" ${disabled ? 'disabled' : ''}>Hire ${esc(person.name)} ashore</button>
        <span class="subtext">${money(s.crewDailyPay(person))}/day · command ${Math.round(person.effectiveSkill('command'))} · engineering ${Math.round(person.effectiveSkill('engineering'))}</span></li>`).join('')}</ul></details>` : ''}
      ${this.officeDeskPanel(s)}
      ${active.instructorOptions.length ? `<div class="crew-transfer office-transfer"><label><span>Shore instructor</span>
        <select data-action="office-instructor" ${disabled ? 'disabled' : ''}>
          <option value="">Use regular classes</option>${active.instructorOptions.map(({ name, blocker }) => `<option value="${esc(name)}"
            ${active.instructor === name ? 'selected' : ''} ${blocker && active.instructor !== name ? 'disabled' : ''}>${esc(name)}${blocker ? ` · ${esc(blocker)}` : ''}</option>`).join('')}
        </select></label>
        <span class="subtext">${money(active.lessonPay)} per day teaching · ${active.lessons} teaching day(s) this lease</span></div>` : ''}
      ${active.crew.length ? `<ul class="recruits">${active.crew.map((person, index) => `<li class="recruit">
        ${avatar(person, 46)}
        <div class="crew-body"><strong>${esc(person.name)}</strong><p class="subtext">${money(s.crewDailyPay(person))}/day · fatigue ${Math.round(person.fatigue)}</p>
          ${this.crewExperience(person)}
          ${this.careerProgress(s, person, officeShip, 'office', index)}
          ${this.crewRenameForm(s, person, 'office', index)}
        </div>
        ${berths.length ? `<div class="crew-transfer office-transfer"><label><span>Ship assignment</span>
          <select aria-label="Ship for ${esc(person.name)}">${berths.map(({ id, ship }) => `<option value="${esc(id)}">${esc(ship.name)}</option>`).join('')}</select></label>
          <button type="button" class="btn-secondary" data-action="office-transfer" data-arg="${index}"
            ${disabled ? 'disabled' : ''}>Return ${esc(person.name)} to ship</button></div>` : ''}
      </li>`).join('')}</ul>` : ''}
      ${history.length ? this.officeHistory(history) : ''}
      <div class="controls">${!active.owned && active.port === s.ship.location && !s.ship.travelPlan && s.companyStationOnline(active.port) ? `<button type="button" data-action="move-office-into-station" ${disabled || active.missed ? 'disabled' : ''}>Move headquarters into the station</button>` : ''}
        <button type="button" class="btn-ghost" data-action="close-company-office"
        data-staff="${active.crew.length}" data-refund="${active.closeRefund}" data-severance="${active.closeSeverance}"
        ${disabled ? 'disabled' : ''}>Close lease${active.crew.length ? ' and release shore crew' : ''}</button></div>
    </section>`;
  }

  officeHistory(history) {
    return `<details><summary>Office lease history</summary><ul class="fleet-reports">${history.map((record) =>
      `<li>${esc(systemById[record.port].short)} · days ${record.opened}–${record.day} · ${record.reason === 'evicted' ? 'lease ended for unpaid rent' : 'lease closed'} ·
        ${money(record.rentPaid)} rent · ${money(record.payroll)} wages · ${money(record.refund)} refunded${record.severance ? ` · ${money(record.severance)} severance` : ''}</li>`).join('')}</ul></details>`;
  }

  cashProjectionPanel(s) {
    const outlook = s.getCashProjection();
    const renewal = insolvencyView(s);
    const { rows, total, closingCash, earliestGap } = outlook;
    const reserve = s.cashReserveDays ? s.getCashProjection(s.cashReserveDays).total : 0;
    return `<section class="panel" aria-label="Company cash outlook">
      <div class="panel-head"><h2>Cash outlook</h2><span class="subtext">Next 14 days</span></div>
      <div class="kv-grid">
        <div class="kv"><span>Cash today</span><strong>${money(s.company.cash)}</strong></div>
        <div class="kv"><span>Scheduled costs</span><strong>${money(total)}</strong></div>
        <div class="kv"><span>Cash after scheduled costs</span><strong class="${closingCash < 0 ? 'bad' : ''}">${money(closingCash)}</strong></div>
      </div>
      ${earliestGap ? `<p class="warning">The balance drops below zero ${earliestGap === s.day ? 'today' : 'on day ' + earliestGap} at this rate.</p>` : ''}
      <p class="subtext">Based on current payroll and berth rates, with loans, rent and station upkeep on their due dates. Contract revenue, concession spending, fuel purchases and unscheduled repairs change the actual balance.</p>
      <div class="dispatch-fields"><label>Reserve for new autonomous work
        <select data-action="cash-reserve" ${s.guard() ? 'disabled' : ''}>
          ${CASH_RESERVE_DAYS.map((days) => `<option value="${days}" ${days === s.cashReserveDays ? 'selected' : ''}>${days ? days + ' days of costs' : 'Off'}</option>`).join('')}
        </select></label>
        ${reserve ? `<span class="subtext">${money(reserve)} reserved · ${money(Math.max(0, s.company.cash - reserve))} above reserve</span>` : ''}
      </div>
       ${s.powers.concession?`<p>HQ settlement · up to ${money(s.powers.concession.limit)} on day ${s.powers.round*28+29}. This variable cost is outside the fixed bills below.</p>`:''}
      ${s.powers.offer?`<p>Bid escrow · ${money(s.powers.offer.amount)} held outside cash until day ${s.powers.offer.due}.</p>`:''}
      <p class="subtext">Hull service every 28 days after two years in service. Age raises the bill. An overhaul restarts coverage. Laid-up hulls are exempt. Next cycle · day ${renewal.next} · ${money(renewal.service)}.</p>
      <details><summary>Daily bills</summary><div class="table-wrap"><table class="ledger"><thead>
        <tr><th>Day</th><th>Crew pay</th><th>Berths</th><th>Service</th><th>Loan</th><th>Rent</th>${s.development.due ? '<th>Station</th>' : ''}<th>Cash left</th></tr></thead>
        <tbody>${rows.map((row) => `<tr><td>${row.day}</td><td>${money(row.wages)}</td><td>${money(row.dockFees)}</td><td>${money(row.service||0)}</td>
          <td>${money(row.loan)}</td><td>${money(row.rent)}</td>${s.development.due ? `<td>${money(row.station)}</td>` : ''}<td class="${row.cash < 0 ? 'bad' : ''}">${money(row.cash)}</td></tr>`).join('')}</tbody>
      </table></div></details>
    </section>`;
  }


  debtRecoveryPanel(s) {
    const view = s.getDebtRecovery();
    const wages = s.getWageArrears();
    const petition=insolvencyView(s,wages);
    if (!view.active && !wages.total) return '';
    const disabled = Boolean(s.guard());
    const assetOptions = view.active ? s.fleet.map((entry) => ({ entry, quote: s.getFleetSaleQuote(entry, { surrender: true }) }))
      .filter(({ entry }) => !entry.ship.travelPlan && RECOVERY_PORTS[entry.ship.location]) : [];
    const flagship = view.active && s.getFlagshipSurrenderQuote();
    const available = Math.min(wages.total, Math.max(0, Math.floor(s.company.cash)));
    return `<section class="panel" aria-label="Debt recovery">
      <div class="panel-head"><h2>Debt recovery</h2>${view.active ? '<span class="tag tag--bad">Loan in default</span>' : ''}</div>
      ${view.active ? `<p>${esc(s.loan.lender)} opened the case on day ${view.opened}. Listed recovery ports enforce it from day ${view.enforceOn}. Interest accrues until the case is settled.</p>
        <p class="${view.window.warning?'warning':'subtext'}">${esc(view.window.warning || 'While in default, the bank closes an operating company after 28 consecutive days below −'+money(view.window.limit)+'.')} Personal savings count once deposited.</p>
        <button type="button" class="btn-secondary" data-action="debt-action" data-arg="settle" ${disabled || s.company.cash < view.cure ? 'disabled' : ''}>Reinstate loan · ${money(view.cure)}</button>
        <p class="subtext">Reinstating applies that payment to principal, releases every held ship, and resumes weekly installments.</p>
        ${s.dockedForWork() || s.flagshipHeld() ? '<button type="button" class="btn-secondary" data-action="recovery-office">Compare captain work, release and surrender</button>' : ''}
        ${s.fleet.map(entry => {
          const q = s.getFleetSaleQuote(entry);
          if (q.blocker) return '';
          return `<p><strong>Sell ${esc(entry.ship.name)}</strong> · ${signed(q.cash)} now after severance · ${money(q.toLender)} to the bank · ${money(q.forWages)} to unpaid crew.
            Payroll falls by ${money(7*q.payrollSaving)} per week. ${q.keep} transfer and ${q.laidOff} sign off.
            <button type="button" class="btn-secondary" data-action="hq-review-sale" data-arg="${esc(entry.id)}" ${disabled?'disabled':''}>Review sale</button></p>`;
        }).join('')}
        ${view.holds.length ? `<h3>Impounded ships</h3><ul class="fleet-reports">${view.holds.map((hold) => `<li><strong>${esc(hold.name)}</strong>
          <p class="subtext">${esc(systemById[hold.port].name)} · ${esc(hold.counter)}</p>
          ${hold.bribe ? `<p class="subtext">A dock contact offers a short clearance. Paying raises Patrol heat. The lender’s claim stays active.</p>
          <button type="button" class="btn-secondary" data-action="debt-action" data-arg="bribe|${esc(hold.id)}" ${disabled || s.company.cash < hold.bribe ? 'disabled' : ''}>Bribe for release · ${money(hold.bribe)}</button>`
          : '<p class="subtext">The recovery desk refuses bribes.</p>'}</li>`).join('')}</ul>` : ''}
        ${assetOptions.length || flagship ? `<details><summary>Surrender a ship</summary>
          <p class="subtext">The lender credits 85% of the hull’s yard appraisal. You hand over the hull at its current port.</p>
          ${assetOptions.map(({ entry, quote }) => `<div class="controls"><span>${esc(entry.ship.name)} · ${money(quote.toLender)} loan credit</span>
            <button type="button" class="btn-ghost btn-ghost--danger" data-action="debt-action" data-arg="surrender|${esc(entry.id)}" ${disabled || quote.blocker ? 'disabled' : ''}>Surrender ${esc(entry.ship.name)}</button>
            ${quote.blocker ? `<small>${esc(quote.blocker)}</small>` : ''}</div>`).join('')}
          ${flagship ? `<p>${esc(s.ship.name)} · ${money(flagship.toLender)} loan credit · ${money(flagship.cash)} to company · ${money(Math.ceil(s.loan.balance)-flagship.toLender)} debt left. Outstanding wages remain due.</p>
            ${flagship.blocker ? `<p class="subtext">${esc(flagship.blocker)}</p>` : flagship.replacements.length
              ? flagship.replacements.map(({ id, ship }) => `<button type="button" class="btn-ghost btn-ghost--danger" data-action="debt-action" data-arg="surrender|flagship|${esc(id)}" ${disabled ? 'disabled' : ''}>Surrender flagship and take ${esc(ship.name)}</button>`).join('')
              : `<button type="button" class="btn-ghost btn-ghost--danger" data-action="debt-action" data-arg="surrender|flagship" ${disabled ? 'disabled' : ''}>Surrender ship and go ashore</button>`}` : ''}
          </details>` : ''}
        <details><summary>Ports during default</summary>
          <p class="subtext">Recovery ports may hold company ships. Shadow brokers post work for carriers in default.</p>
          <ul class="fleet-reports">${[...Object.keys(RECOVERY_PORTS), ...Object.keys(SHADOW_PORTS)].map((port) =>
            `<li><button type="button" class="link-btn" data-action="recovery-chart" data-arg="${esc(port)}">${esc(systemById[port].name)}</button>
            · ${RECOVERY_PORTS[port] ? 'Recovery port' : esc(SHADOW_PORTS[port].broker)}</li>`).join('')}</ul></details>` : ''}
      ${wages.total ? `<h3>Outstanding wages · ${money(wages.total)}</h3>
        <p class="warning">${petition.warning?esc(petition.warning):money(petition.aged)+' aged 28 days or more. At 5,000 GT, creditors can force closure after 42 days.'}</p>
        ${petition.notice && !petition.notice.extended?`<button class="btn-secondary" type="button" data-action="debt-action" data-arg="extension" ${disabled || available<petition.instalment?'disabled':''}>Pay ${money(petition.instalment)} for 28 more days · once only</button>`:''}
        <p class="subtext">The company pays its oldest wage and severance claims first. A yard sale during default can reserve up to 20% of its price for the crew.</p>
        <button type="button" class="btn-secondary" data-action="debt-action" data-arg="wages" ${disabled || !available ? 'disabled' : ''}>Pay ${money(available)} in back wages</button>
        <details><summary>Crew wage claims</summary><ul class="fleet-reports">${wages.claims.map((row) => `<li>${esc(row.name)} · ${money(row.owed)} since day ${row.since}${row.former ? ' · former crew' : row.notice ? ' · gave notice' : ''}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  renderFinances(s, m) {
    const { loan, company } = s;
    const paidPct = ((loan.principal - loan.balance) / loan.principal) * 100;
    const dueIn = loan.nextDueDay - s.day;
    // Keep two loan payments and a week of wages back before paying extra.
    const reserve = Math.max(reserveBalance(s), loan.weeklyPayment * 2 + (s.dailyWages + s.fleetWages + s.officeDailyCosts) * 7);
    const spare = Math.max(0, Math.floor((company.cash - reserve) / 1000) * 1000);
    const canPay = loan.balance > 0 && company.cash > 0 && !s.isOver;
    const deferral = s.getLoanDeferral();
    const rows = [];
    for (let d = s.day; d > Math.max(0, s.day - 10); d -= 1) {
      const r = s.ledger[d];
      if (!r) continue;
      const spend = r.wages + r.fuel + r.repair + r.loan + r.fees + r.otherExpense;
      const trade = (r.tradeSell ?? 0) - (r.tradeBuy ?? 0);
      const net = r.income - spend + trade;
      rows.push(`<tr><td>${d}</td><td class="good">${r.income ? money(r.income) : '-'}</td><td>${money(r.wages)}</td><td>${r.fuel ? money(r.fuel) : '-'}</td><td>${r.repair ? money(r.repair) : '-'}</td><td>${r.loan ? money(r.loan) : '-'}</td><td>${money(r.fees + r.otherExpense)}</td><td class="${trade > 0 ? 'good' : ''}">${trade ? signed(trade) : '-'}</td><td class="${net >= 0 ? 'good' : 'bad'}">${signed(net)}</td></tr>`);
    }
    const career = s.getCareer();
    const st = s.stats;
    this.el('panel-finances').innerHTML = `
      ${recordPanel(s)}
      ${s.fleetCommand.chartered ? `<section class="panel" id="pay-scales">
        <div class="panel-head"><h2>Company pay scales</h2><span class="subtext">${money(s.dailyWages + s.fleetWages)}/day on ship payroll</span></div>
        <p class="subtext">Set daily minimums by role. 0 GT uses the crew member’s contract. A higher contract rate still applies.</p>
        <div class="dispatch-fields">${Object.entries(PAY_GRADES).map(([key, label]) => `<label>${esc(label)} · ${CURRENCY_CODE}/day
          <input type="number" min="0" max="${MAX_DAILY_PAY_RATE}" step="1" data-pay-grade="${key}" value="${s.payScales[key]}" ${s.isOver ? 'disabled' : ''}></label>`).join('')}
          <button type="button" class="btn-primary" data-action="pay-scales" ${s.isOver ? 'disabled' : ''}>Set pay scales</button>
        </div></section>` : ''}
      ${this.debtRecoveryPanel(s)}
      ${this.lenderPursuitPanel(s, true)}
      ${this.cashProjectionPanel(s)}${manifestPanel(s)}
      ${this.companyOfficePanel(s)}
      ${this.companyDevelopmentPanel(s)}
      <div class="fin-grid">
        ${loan.principal === 0 ? `<div class="panel loan-card"><div class="panel-head"><h2>${icon('loan')} No loan</h2></div><p>Your ship is owned outright.</p></div>` : ''}
        <div class="panel loan-card" ${loan.principal === 0 ? 'hidden' : ''}>
          <div class="panel-head"><h2>${icon('loan')} Ship loan: ${esc(loan.lender)}</h2><span class="subtext">${(loan.apr * 100).toFixed(0)}% APR · weekly installments</span></div>
          <div class="loan-progress">${bar(paidPct, { color: 'var(--good)', cls: 'bar--big' })}<span>${pct(paidPct)} paid</span></div>
          <div class="kv-grid">
            <div class="kv"><span>Balance</span><strong>${money(loan.balance)}</strong></div>
            <div class="kv"><span>Borrowed</span><strong>${money(loan.principal)}</strong></div>
            <div class="kv"><span>Weekly payment</span><strong>${money(loan.weeklyPayment)}</strong></div>
            <div class="kv"><span>${s.debtRecovery.opened ? 'Next interest charge' : 'Next due'}</span><strong>${loan.balance > 0 ? `day ${loan.nextDueDay} (${dueIn <= 0 ? 'today' : `in ${dueIn}d`})` : '-'}</strong></div>
            <div class="kv"><span>Missed payments</span><strong class="${loan.strikes ? 'bad' : ''}">${loan.strikes}/${m.strikeLimit} strikes</strong></div>
            <div class="kv"><span>On-time streak</span><strong>${loan.onTimeStreak}${loan.strikes ? ' (6 clears a strike)' : ''}</strong></div>
            <div class="kv"><span>Weeks left at this rate</span><strong>${Number.isFinite(m.loanWeeksLeft) ? m.loanWeeksLeft : '∞'}</strong></div>
            <div class="kv"><span>Interest charged</span><strong>${money(loan.interestTotal)}</strong></div>
          </div>
          ${loan.deferral ? `<p class="subtext">Day ${loan.deferral.day} · You used the one-time deferral. ${money(loan.deferral.fee + loan.deferral.interest)} was added to the loan balance.</p>` : ''}
          ${deferral && !deferral.blocker ? `<h3>Move one payment</h3>
            <p>The day ${deferral.nextDue} bill of ${money(deferral.payment)} moves to day ${deferral.resumedOn}. The lender will add ${money(deferral.fee)} in fees and ${money(deferral.interest)} in interest to your balance. Existing strikes still count.</p>
            <button type="button" class="btn-secondary" data-action="defer-loan-payment" ${s.guard() ? 'disabled' : ''}>Defer to day ${deferral.resumedOn}</button>` : ''}
          <h3>Pay extra</h3>
          <p class="subtext">Extra payments go straight to the balance and cut future interest. The weekly payment stays the same, so you finish sooner rather than paying less each week. Keep enough for the next payments and payroll.</p>
          <div class="controls">
            ${[5000, 10000, 25000].map((a) => `<button type="button" data-action="pay-loan" data-arg="${a}" ${!canPay || company.cash < a ? 'disabled' : ''}>Pay ${money(a)}</button>`).join('')}
            <button type="button" class="btn-secondary" data-action="pay-loan" data-arg="${spare}" ${!canPay || spare <= 0 ? 'disabled' : ''} title="Cash available above the operating reserve">Pay ${money(spare)} (spare cash)</button>
            ${loan.balance > 0 && company.cash >= loan.balance ? `<button type="button" class="btn-primary" data-action="pay-loan" data-arg="${Math.ceil(loan.balance)}">Pay it off!</button>` : ''}
          </div>
          <div class="controls"><input id="pay-extra-amount" type="number" min="0" step="1000" placeholder="Custom amount" /><button type="button" data-action="pay-custom" ${!canPay ? 'disabled' : ''}>Pay</button></div>
        </div>
        <div class="panel">
          <h2>Running costs</h2>
          <div class="kv-grid">
            ${m.partyWages ? `<div class="kv"><span>Wreck work party</span><strong>${money(m.partyWages)}/day</strong></div>` : ''}
            <div class="kv"><span>Crew wages</span><strong>${money(m.dailyWages)}/day</strong></div>
            <div class="kv"><span>Dock fee</span><strong>${s.ship.travelPlan ? 'in transit' : `${money(m.dockFee)}/day`}</strong></div>
            <div class="kv"><span>Loan (per day)</span><strong>${money(m.loanDaily)}/day</strong></div>
            <div class="kv"><span>Fuel in flight</span><strong>${m.dailyFuelBurn} units/day</strong></div>
            <div class="kv"><span>Fixed burn</span><strong class="bad">${money(m.dailyBurn)}/day</strong></div>
            ${m.officeCosts ? `<div class="kv"><span>Office running costs</span><strong>${money(m.officeCosts)}/day</strong></div>` : ''}
            <div class="kv"><span>Overdraft limit</span><strong>${money(-m.creditLimit)}</strong></div>
          </div>
          <h3>Last 10 days</h3>
          <div class="kv-grid">
            <div class="kv"><span>Income</span><strong class="good">${money(m.income10)}</strong></div>
            <div class="kv"><span>Spending</span><strong>${money(m.spend10)}</strong></div>
            <div class="kv"><span>Net</span><strong class="${m.net10 >= 0 ? 'good' : 'bad'}">${signed(m.net10)}</strong></div>
          </div>
          <div class="table-wrap"><table class="ledger"><thead><tr><th>Day</th><th>Income</th><th>Wages</th><th>Fuel</th><th>Repair</th><th>Loan</th><th>Other</th><th>Trade</th><th>Net</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
        </div>
      </div>
      <div class="fin-grid">
        <div class="panel">
          <h2>Financial and service score</h2>
          ${s.derelict?.stableDay ? `<p>First funded four weeks · day ${s.derelict.stableDay}</p>` : ''}
          ${st.payoffCareer ? `<p class="subtext">${st.payoffCareer.rescue ? 'Prologue completed' : 'Loan paid off'} (day ${st.payoffCareer.day}): <strong>${esc(st.payoffCareer.grade)} · ${esc(st.payoffCareer.title)}</strong> (${st.payoffCareer.score}). Free-play earnings keep adding to the running total below.</p>` : ''}
          ${this.careerHtml(career)}
        </div>
        <div class="panel">
          <h2>Record</h2>
          <div class="kv-grid">
            <div class="kv"><span>Contracts</span><strong>${st.missionsSucceeded} ✓ · ${st.missionsPartial} ½ · ${st.missionsFailed} ✗</strong></div>
            <div class="kv"><span>Events handled</span><strong>${st.eventsResolved}</strong></div>
            <div class="kv"><span>Jumps flown</span><strong>${st.jumps}</strong></div>
            <div class="kv"><span>Injuries</span><strong>${st.injuries}</strong></div>
            <div class="kv"><span>Crew who quit</span><strong>${st.crewQuit}</strong></div>
            <div class="kv"><span>Peak cash</span><strong>${money(st.peakCash)}</strong></div>
            <div class="kv"><span>Lifetime income</span><strong>${money(st.lifetime.income ?? 0)}</strong></div>
            <div class="kv"><span>Days in the red</span><strong>${st.daysInDebt}</strong></div>
          </div>
          <div class="controls"><button type="button" class="btn-secondary" data-action="export-report">Export game report</button></div>
        </div>
      </div>`;
  }

  careerHtml(career) {
    return `<div class="career">
      <div class="grade grade--${career.grade}"><span>${career.grade}</span><small>${esc(career.title)}</small></div>
      <div class="career-lines">
        ${career.lines.map((l) => `<div class="kv"><span>${esc(l.label)}</span><strong class="${l.value < 0 ? 'bad' : ''}">${l.value >= 0 ? '+' : ''}${l.value}</strong></div>`).join('')}
        ${career.weight !== 1 ? `<div class="kv"><span>Difficulty ×${career.weight}</span><strong></strong></div>` : ''}
        <div class="kv kv--total"><span>Score</span><strong>${career.score}</strong></div>
      </div>
    </div>`;
  }

  // ----------------------------------------------------------------- log

  renderLog(s) {
    const byDay = new Map();
    s.company.eventLog.slice(0, 300).forEach((line) => {
      const match = line.match(/^Day (\d+): (.*)$/);
      const day = match ? match[1] : '?';
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push(match ? match[2] : line);
    });
    const html = [...byDay.entries()].map(([day, lines]) => `<li class="log-day"><strong>Day ${esc(day)}</strong><ul>${lines.map((l) => `<li class="${/MISSED|failed|quit|repossessed|closed|bounced|injured/i.test(l) ? 'bad' : /complete|PAID|paid in full|back on duty|Loan payment/i.test(l) ? 'good' : ''}">${esc(l)}</li>`).join('')}</ul></li>`).join('');
    this.el('panel-log').innerHTML = `<div class="panel"><h2>Captain's Log</h2><ul class="log">${html}</ul></div>`;
  }

  // -------------------------------------------------------------- modals

  renderModal(s) {
    const root = this.el('modal-root');
    let html = '';
    if (s.status === 'lost') html = this.endModalClosed ? '' : this.gameOverModal(s);
    else if (s.status === 'won') html = this.victoryModal(s);
    else if (s.pendingCombat) html = this.combatModal(s);
    else if (boardingAlert(s, esc)) html = boardingAlert(s, esc);
    else if (s.pendingEvent && (s.hasBlockingEvent || this.reviewedOpportunity === s.pendingEvent)) {
      const onDeck = canVisitDeck(s) && this.activeTab === 'deck' && s.pendingEvent.id === MARROW_GREETING;
      if (!onDeck || this.deckGreetingShown) html = this.eventModal(s);
    }
    else if (s.lastEventResult) html = this.resultModal(s.lastEventResult, s);
    else if (s.pendingFleetCall) html = this.fleetCallModal(s);
    else if (s.pendingReport) html = this.reportModal(s.pendingReport);
    root.hidden = !html;
    // Compare with what we last rendered (not root.innerHTML, which the
    // browser re-serializes) so an open dialog isn't rebuilt on every render.
    if (this.modalHtml !== html) {
      this.modalHtml = html;
      const orderFocus = document.activeElement?.dataset.action === 'battle-order' ? document.activeElement.dataset.ship : null;
      const settingsOpen = root.querySelector('[data-contact-options]')?.open;
      const exchange = lastExchange(s.pendingCombat ?? s.lastEventResult);
      const fresh = exchange && this.shownExchange !== exchange;
      this.shownExchange = exchange;
      const scroll = fresh || s.tacticalPlayback ? 0 : root.querySelector('.modal--combat')?.scrollTop;
      root.innerHTML = html;
      if (fresh) root.querySelector('.salvo')?.classList.add('play-salvo');
      if (s.tacticalPlayback) {
        playTurn(root, s.tacticalPlayback);
        s.tacticalPlayback = null;
      }
      if (html) {
        const selected = orderFocus && Array.from(root.querySelectorAll('[data-action="battle-order"]')).find((el) => el.dataset.ship === orderFocus);
        (selected || root.querySelector('button:not([disabled])'))?.focus({ preventScroll: true });
        const settings = root.querySelector('[data-contact-options]');
        if (settings && settingsOpen) settings.open = true;
        if (scroll) {
          const battle = root.querySelector('.modal--combat');
          if (battle && !battle.querySelector('.on-watch')) battle.scrollTop = scroll;
        }
      }
      else if (this.activeTab === 'deck') this.stationDeck.focus();
    }
  }

  battleFormationPanel(battle) {
    if (!battle) return '';
    const rows = battle.ships.map((ship) => {
      const options = ship.options.flatMap(({ id, label, blocker, targeted, targets }) => targeted
        ? targets.filter((target) => !(id === 'screen' && target.id === ship.id)).map((target) => ({ id, value: id + '|' + target.id, label: label + ' · ' + target.name, blocker: blocker || target.issue }))
        : [{ id, value: id, label, blocker }]);
      const selected = ship.target ? ship.order + '|' + ship.target : ship.order;
      const select = options.map((option) => `<option value="${esc(option.value)}" ${selected === option.value ? 'selected' : ''} ${option.blocker ? 'disabled' : ''}>${esc(option.label)}${option.blocker ? ` · ${esc(option.blocker)}` : ''}</option>`).join('');
      return `<li><div><strong>${esc(ship.name)}</strong><p class="subtext">${esc(FLEET_ROLES[ship.role])} · ${ship.hull}% hull${ship.missiles ? ` · ${ship.missiles} missile volleys` : ''}${ship.drones ? ` · ${ship.drones} drone sorties` : ''}${ship.disabled ? ' · Disabled' : ''}</p></div>
        ${ship.id === FLAGSHIP ? '<span class="subtext">Flagship tactics below</span>' : `<label>Orders for ${esc(ship.name)} <select data-action="battle-order" data-ship="${esc(ship.id)}" ${ship.disabled ? 'disabled' : ''}>${select}</select></label>`}
        ${ship.issue ? `<p class="subtext">${esc(ship.issue)}</p>` : ''}</li>`;
    }).join('');
    return `<section class="cm-formation" aria-label="Formation orders"><h3>Formation orders</h3>
      <p>Enemy target <strong>${esc(battle.intended)}</strong>${battle.guard ? ` · <strong>${esc(battle.guard)}</strong> intercepting incoming fire` : ''}</p>
      <ul class="command-members">${rows}</ul><p class="subtext">Choose the ship orders, then select the flagship’s tactic to resolve the round. Drone launches use one sortie each.</p></section>`;
  }

  // A fight, one round at a time.
  commandReserveLine(s) {
    const next = s.commandReserve();
    if (!next) return '<p class="bad">No reserve. If the hull breaks up, you’ll be ashore looking for another command. Other crew may need rescue.</p>';
    return `<p class="subtext">If the flagship breaks up now, command passes to <strong>${esc(next.ship.name)}</strong> ${next.skiff ? 'in the launch bay' : 'at ' + esc(systemById[next.ship.location].short)}. Other crew may need rescue.</p>`;
  }

  combatModal(s) {
    const v = s.getCombatView();
    if(v.boarding)return convoyBoardingModal(s,v,battleScene(s,esc));
    if (this.plotContact !== s.pendingCombat) {
      this.plotContact = s.pendingCombat;
      this.previousTurn = null;
    }
    if (s.tacticalPlayback) this.previousTurn = s.tacticalPlayback;
    const captives = v.rescueCase ? s.getCrewRescueBattleNames(v.rescueCase) : [];
    const meter = (label, value, max = 100, cls = '') => `<div class="cm-meter"><span>${esc(label)}</span><div class="bar ${cls}"><span style="width:${Math.max(0, Math.min(100, (value / max) * 100)).toFixed(0)}%"></span></div><b>${Math.round(value)}</b></div>`;
    const stakes = captives.length ? 'Force a surrender to open a boarding window. If the cutter escapes, it takes the surviving captives with it. Heavy hull damage risks killing them.'
      : v.enemyInfo.win.cash === 'bounty' ? `Win: about ${money(v.stakes.bounty)} in bounty (more if they surrender).`
      : v.enemyInfo.win.cash === 'plunder' ? `Win: about ${money(v.stakes.plunder)} in cargo, and a mark on your record.`
      : v.enemyInfo.win.contractAdj ? 'Win: the job is as good as done. Lose them and it gets harder.' : '';
    const tactics = v.tactics.map((t) => {
      const odds = [];
      if(t.driveLoss)odds.push(esc(t.weapon)+' · '+t.hit+'% hit · Drive −'+t.driveLoss.join('–'));
      else if (t.hit !== null) odds.push(`${esc(t.weapon)} <b class="${chanceClass(t.hit)}">${t.hit}%</b> for ${t.damage[0]}–${t.damage[1]}`);
      if (t.chance !== null) odds.push(`Chance <b class="${chanceClass(t.chance)}">${t.chance}%</b>`);
      for (const shot of t.wingShots) odds.push(`${esc(shot.name)} <b class="${chanceClass(shot.hit)}">${shot.hit}%</b> for ${shot.low}–${shot.high}`);
      if (t.usesMissile) odds.push('Uses one missile');
      if (t.breakup) odds.push('<b class="bad">Breakup risk</b>');
      if (t.incoming) odds.push(`${esc(t.incomingWeapon)} → ${esc(t.targetName)}  ${t.incoming}% for ${t.incomingDamage[0]}–${t.incomingDamage[1]}${t.id === 'hail' || t.id === 'run' ? ' if it fails' : ''}`);
      return `<button type="button" class="event-option cm-tactic" data-action="combat" data-arg="${t.id}" ${t.disabled ? 'disabled' : ''} title="${esc(t.blurb)}">
        <span class="event-option__label">${esc(t.label)}</span>
        <span class="event-option__hint">${esc(t.blurb)}</span>
        <span class="cm-odds">${odds.join(' · ')}</span>
        ${t.disabled ? `<span class="event-option__why">${esc(t.disabled)}</span>` : ''}
      </button>`;
    }).join('');
    const sorties = v.wing.map((craft) => `<li>
      <div><strong>${esc(craft.name)}</strong>${v.battle && craft.host ? ` <span class="subtext">· ${esc(craft.host)}</span>` : ''}
        <p class="subtext">${craft.status === 'lost' ? 'Lost · crew recovered' : `${craft.status === 'out'
          ? craft.mission === 'intercept' ? 'Intercepting' : 'Flying' : craft.status === 'landed' ? 'Recovered' : 'In its rack'} · ${craft.hull}% hull · ${craft.fuel} fuel`}</p>
        ${craft.crew.length ? `<p class="subtext">${esc(craft.crew.join(' · '))}</p>` : ''}</div>
      ${craft.status === 'ready' ? `<button type="button" class="btn-secondary" data-action="combat-sortie" data-arg="${esc(craft.id)}|screen|${esc(craft.carrier)}" ${craft.blocker ? 'disabled' : ''}>${craft.airframe === 'flint' ? 'Launch to screen' : `Launch ${esc(craft.name)}`}</button>
        ${craft.airframe === 'flint' ? `<button type="button" class="btn-ghost" title="Better attack odds. Less protection for the carrier, more risk to the Flint." data-action="combat-sortie" data-arg="${esc(craft.id)}|intercept|${esc(craft.carrier)}" ${craft.blocker ? 'disabled' : ''}>Launch to intercept</button>` : ''}`
        : craft.status === 'out' ? `<button type="button" class="btn-ghost" data-action="combat-recall" data-arg="${esc(craft.id)}|${esc(craft.carrier)}">Recall ${esc(craft.name)}</button>` : ''}
      ${craft.status === 'ready' && craft.blocker ? `<p class="subtext">${esc(craft.blocker)}</p>` : ''}
    </li>`).join('');
    return `<div class="modal modal--wide modal--combat ${v.plot ? 'tp-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('route')} Fight · round ${v.round} of 8 · ${v.range === 'close' ? 'close range' : 'long range'}</div>
      <div class="salvo-title"><h2 id="modal-title">${esc(v.name)} <span class="subtext">${esc(v.ships)} · threat ${v.threat}</span></h2>
      <button type="button" class="salvo-orders" data-action="combat-jump">${v.plot ? 'Plot orders' : 'Choose tactic'} ↓</button></div>
      ${captives.length ? `<p class="warning">Crew aboard the cutter: ${esc(captives.join(' · '))}</p>` : ''}
      ${tacticalBrief(v,esc)}
      ${battleScene(s,esc)}
      ${v.raid?`<section class="raid-contact"><strong>${esc(v.manifest)}</strong>
        ${screenPanel(v,esc)}
        <p>${v.escort?(v.aim==='escort'?'Escort':'Hauler')+' · ':''}Drive ${v.aim==='escort'?v.escort.enemyDrive:v.enemyDrive}% · Target ${v.stopAt}% or lower, or demand surrender. Disarm to protect your boarders. Hold space · ${v.room}.</p>
        <div class="controls">${v.plot?'':v.tactics.filter(t=>['drive','guns','hail'].includes(t.id)).map(t=>
          `<button type="button" class="btn-secondary" data-action="combat" data-arg="${t.id}" ${t.disabled?'disabled':''} title="${esc(t.blurb)}">${t.id==='drive'?'Hit drive':t.id==='guns'?'Hit guns':'Hail'} · ${t.hit??t.chance??0}%</button>`).join('')}
        <button type="button" class="btn-secondary" data-action="combat" data-arg="run">Call off attack</button>
        <small>${v.committed?'Witness drone away · damage stands':'First combat order alerts witnesses · pursuit fee spent'}</small></div></section>`:''}
      ${helm(s, v, esc)}
      ${v.plot ? plotConsole(s,v,sorties,esc,this.previousTurn) : `<button type="button" class="tp-open" data-action="tp-open">
        <svg aria-hidden="true" viewBox="0 0 64 42"><g stroke="currentColor" fill="none"><circle cx="27" cy="21" r="19"/><circle cx="27" cy="21" r="12"/><path d="M27 21L46 5L44 24Z" fill="currentColor" opacity=".4"/><path d="M4 21H52M27 0V42"/></g><circle fill="#ff896b" cx="38" cy="14" r="3"/></svg>
        <span><b>Plot tactical battle</b><small>Set courses, check firing arcs and resolve simultaneous volleys for this fight.</small></span><b>›</b></button>`}
      <div class="cm-sides">
        <div class="cm-side"><h3>${esc(s.ship.name)}</h3>
          ${lastExchange(s.pendingCombat)?.ship && lastExchange(s.pendingCombat).ship!==s.ship ? meter('Hull',v.me.hull,100,v.me.hull<=40?'bar--bad':'') : ''}${meter('Guns', v.me.guns, 75)}${meter('Drive', v.me.drive)}
          <p class="subtext">Gunner ${esc(v.me.gunnerName)} (${Math.round(v.me.gunner)}) · pilot ${esc(v.me.pilotName)} (${Math.round(v.me.pilot)}) · ${esc(v.me.platingName)}${v.me.jamming ? ' · Guidance jammer active' : ''}</p>
          ${this.flightStores(s, s.ship, FLAGSHIP)}</div>
        <div class="cm-side cm-side--them"><h3>Them</h3>
          ${meter('Guns', v.enemyGuns, 75)}${meter('Drive', v.enemyDrive)}
          <p class="subtext">${esc(v.enemyInfo.blurb)}</p></div>
      </div>
      ${v.plot ? '' : `${this.battleFormationPanel(v.battle)}
      <p class="${s.ship.integrity <= 40 ? 'bad' : 'subtext'}">A hit leaving 25% hull or less disables a ship. At 12% or less it breaks apart. Cargo is lost and crew can die. Surviving pods signal for five days.</p>
      <div class="cm-log">${v.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>
      ${sorties ? `<section class="combat-flight-deck" aria-label="Flight deck">
        <h3>Flight deck</h3><ul>${sorties}</ul>
        ${v.me.wingCover || v.me.wingSensors ? `<p class="subtext">${[
          v.wing.some((craft) => craft.airframe === 'flint' && craft.status === 'out' && craft.mission === 'screen') ? 'Flint screening the carrier' : '',
          v.wing.some((craft) => craft.airframe === 'flint' && craft.status === 'out' && craft.mission === 'intercept') ? 'Flint attacking ahead of the carrier' : '',
          v.me.wingSensors ? 'Gull improving targeting and escape odds' : ''
        ].filter(Boolean).join(' · ')}</p>` : ''}
      </section>` : ''}
      `}
      ${!v.raid && s.ship.integrity <= 50 ? '<p class="bad">A failed retreat can still draw fire.</p>' : ''}
      ${this.commandReserveLine(s)}
      ${stakes ? `<p class="subtext">${esc(stakes)}</p>` : ''}
      ${v.plot ? '' : `<div class="event-options cm-tactics">${tactics}</div>`}
    </div>`;
  }

  eventModal(s) {
    const e = s.pendingEvent;
    const options = s.getEventOptions().map((o, i) => `<button type="button" class="event-option" data-action="event-choice" data-arg="${i}" ${o.disabledReason ? 'disabled' : ''}>
      <span class="event-option__label">${esc(o.label)}</span>
      ${o.hint && !(o.check && /check$/i.test(o.hint)) ? `<span class="event-option__hint">${esc(o.hint)}</span>` : ''}
      ${o.check ? `<span class="event-option__check">${icon('dice')} ${esc(titleCase(o.check.skill))} check · ${esc(o.check.who)} · <b class="${chanceClass(o.check.chance)}">${o.check.chance}%</b></span>` : ''}
      ${o.disabledReason ? `<span class="event-option__why">${esc(o.disabledReason)}</span>` : ''}
    </button>`).join('');
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon(s.ship.travelPlan ? 'route' : 'ship')} Day ${e.day} · ${s.ship.travelPlan ? `en route to ${esc(systemById[s.ship.travelPlan.to].short)}` : `docked at ${esc(s.currentSystem.short)}`}</div>
      <h2 id="modal-title">${esc(e.title)}</h2>
      ${String(e.text).split(/\n\n+/).map((para) => `<p class="modal-text">${esc(para)}</p>`).join('')}
      <div class="event-options">${options}</div>
      ${e.id === MARROW_GREETING && canVisitDeck(s) && this.activeTab !== 'deck' ? '<div class="modal-actions"><button type="button" class="btn-secondary" data-action="meet-on-deck">Meet Dessa on the deck</button></div>' : ''}
      ${s.opportunity ? `<p class="subtext">${esc(s.opportunity.hint)}</p><div class="modal-actions">
        <button type="button" class="btn-secondary" data-action="close-opportunity">Back to ship</button>
        <button type="button" class="btn-ghost" data-action="pass-opportunity">Let it pass</button></div>` : ''}
    </div>`;
  }

  fleetCallModal(s) {
    const c = s.pendingFleetCall;
    const entry = s.getFleetShip(c.entryId);
    const captain = entry?.crew.find((m) => m.name === c.captain);
    const temper = TEMPERAMENTS[c.temperament];
    const rec = captain?.captainRecord;
    const budget = c.id === 'fleet-distress' ? distressFuel(s, entry) : null;
    const options = c.options.map((o, i) => `<button type="button" class="event-option${o.recommended ? ' event-option--rec' : ''}" data-action="fleet-call-choice" data-arg="${i}" ${o.disabledReason ? 'disabled' : ''}>
      <span class="event-option__label">${esc(o.label)}${o.recommended ? ` <span class="chip chip--rec">${esc(c.captain.split(' ')[0])}'s call</span>` : ''}</span>
      ${i === 0 && budget ? `<span class="event-option__hint ${budget.margin < 0 ? 'bad' : ''}">${esc(budget.hint)}</span>` : o.hint && !(o.check && /check$/i.test(o.hint)) ? `<span class="event-option__hint">${esc(o.hint)}</span>` : ''}
      ${o.check ? `<span class="event-option__check">${icon('dice')} ${esc(titleCase(o.check.skill))} check · ${esc(o.check.who)}${o.check.owner ? ' (you)' : ''} · <b class="${chanceClass(o.check.chance)}">${o.check.chance}%</b></span>` : ''}
      ${o.disabledReason ? `<span class="event-option__why">${esc(o.disabledReason)}</span>` : ''}
    </button>`).join('');
    return `<div class="modal modal--radio" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('radio')} Radio · Day ${c.day} · ${esc(c.ship)} ${esc(c.where)}</div>
      <h2 id="modal-title">${esc(c.title)}</h2>
      <div class="radio-from">${captain ? avatar(captain, 40) : ''}<div><strong>Captain ${esc(c.captain)}</strong><span class="subtext">${esc(temper?.label ?? '')}${rec ? ` · ${esc(trustLabel(rec.trust))} (trust ${Math.round(rec.trust)})` : ''}</span></div></div>
      <p class="modal-text">${esc(c.text)}</p>
      <div class="event-options">${options}</div>
      <div class="modal-actions"><button type="button" class="btn-secondary" data-action="delegate-fleet-call">Let the captain handle it</button></div>
      <p class="subtext">Backing your captain's call builds trust. Overruling costs some, and more if it goes wrong. A trusted captain (${FLEET_RULES.trustedAt}+) runs the ship better; one who stops trusting you (${FLEET_RULES.resignAt} or less) quits.</p>
    </div>`;
  }

  resultModal(r, s) {
    const cutter = s?.crewDisasters?.cases.find(row => row.phase === 'boarding' && row.boarding?.port === s.ship.location);
    const outcome = r.outcome ? `<span class="outcome outcome--${r.outcome}">${r.outcome === 'success' ? icon('check') : icon('x')} ${r.outcome === 'success' ? 'Success' : 'Failed'}</span>` : '';
    return `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${esc(r.title)}</div>
      <h2 id="modal-title">${esc(r.choice)} ${outcome}</h2>
      ${s ? battleScene(s,esc,r) : ''}
      <p class="modal-text">${esc(r.text)}</p>
      ${r.changes.length ? `<div class="changes">${r.changes.map((c) => `<span class="change ${/^-|-\d| -|injured|delay|grounded|destroyed|Confirmed lost|recovered nobody|None of the missing crew/.test(c) ? 'change--bad' : 'change--good'}">${esc(c)}</span>`).join('')}</div>` : ''}
      ${r.transport&&s?.fieldOps?.capture?.key===r.transport?recoveryPanel(s,esc,true):''}
      <div class="modal-actions">${cutter ? `<button type="button" class="btn-secondary" data-action="review-cutter" data-arg="${cutter.id}">${cutter.boarding.stage === 'custody' ? 'Decide custody' : 'Review boarding'}</button>` : ''}<button type="button" class="btn-primary" data-action="dismiss-result">Continue</button></div>
    </div>`;
  }

  reportModal(r) {
    const net = r.income - r.expenses;
    const rows = Object.entries(r.breakdown).filter(([, v]) => v).map(([k, v]) => `<div class="kv"><span>${esc(k === 'otherExpense' ? 'Other (hiring, upgrades, events)' : k === 'fees' ? 'Dock fees' : titleCase(k))}</span><strong>${money(v)}</strong></div>`).join('');
    return `<div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">Days ${r.fromDay}–${r.toDay}</div>
      <h2 id="modal-title">Quarter ${r.quarter} report</h2>
      <div class="report-grid">
        <div><h3>Money</h3>
          <div class="kv"><span>Income</span><strong class="good">${money(r.income)}</strong></div>
          ${rows}
          <div class="kv kv--total"><span>Net for the quarter</span><strong class="${net >= 0 ? 'good' : 'bad'}">${signed(net)}</strong></div>
          <div class="kv"><span>Cash</span><strong>${money(r.cash.from)} → ${money(r.cash.to)}</strong></div>
          <div class="kv"><span>Loan balance</span><strong>${money(r.loan.from)} → ${money(r.loan.to)}</strong></div></div>
        <div><h3>Operations</h3>
          <div class="kv"><span>Contracts</span><strong>${r.missions.succeeded} ✓ · ${r.missions.partial} ½ · ${r.missions.failed} ✗</strong></div>
          ${(r.fleet ?? []).map((f) => `<div class="kv"><span>${esc(f.name)} (fleet)</span><strong class="${f.income - f.costs >= 0 ? 'good' : 'bad'}">${signed(f.income - f.costs)}</strong></div>`).join('')}
          <div class="kv"><span>Reputation</span><strong>${r.reputation.from} → ${r.reputation.to}</strong></div>
          ${r.joined.length ? `<div class="kv"><span>Joined</span><strong>${esc(r.joined.join(', '))}</strong></div>` : ''}
          ${r.left.length ? `<div class="kv"><span>Left</span><strong class="bad">${esc(r.left.join(', '))}</strong></div>` : ''}
        </div>
      </div>
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="dismiss-report">Back to work</button></div>
    </div>`;
  }

  victoryModal(s) {
    if (s.scenario === 'derelict' && s.derelict?.status === 'rescued') {
      const d = s.derelict;
      const friend = s.company.crew.find((c) => c.isPartner);
      return `<div class="modal modal--wide modal--win" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('star')} Day ${d.endedDay} · ${Math.max(0, d.deorbitDay - d.endedDay)} days to spare</div>
      <h2 id="modal-title">She flies</h2>
      <p class="modal-text">The old reactor takes the load, the thrusters answer, and the ${esc(DERELICT_LORE.shipClass)} ship climbs out of ${esc(DERELICT_LORE.moon)}'s orbit for the first time in two hundred years. ${esc(s.company.crew.length)} of you are aboard${friend ? `, and ${esc(friend.name.split(' ')[0])} hasn't stopped grinning` : ''}. The ${esc(d.skiffName)} rides home in her hangar. Rename her on the Ship tab, refit her bays at a shipyard, and decide what kind of company you want to be.</p>
      <h3>Prologue complete · Keep the company afloat</h3>
      <p>${money(s.company.cash)} available · ${money(s.dailyWages)}/day in wages · ${Math.max(0, Math.floor(s.company.cash / Math.max(1, s.getMetrics().dailyBurn)))} full days docked at current costs.</p>
      <p class="subtext">Your company record on the Bridge tracks eight careers. You can pursue any combination. Aim for four weeks of positive cash flow. Compare leads on the contract board. The skiff needs two fit people and the Petrel needs six.</p>
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="free-play">Take her out</button><button type="button" class="btn-secondary" data-action="new-game">New career</button></div>
    </div>`;
    }
    return `<div class="modal modal--wide modal--win" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('star')} Day ${s.loan.paidOffDay}</div>
      <h2 id="modal-title">The ${esc(s.ship.name)} is yours</h2>
      <p class="modal-text">The last payment clears. Somewhere on the New Canaan concourse a loan officer stamps a file closed, and for the first time the ship, every dented plate of it, belongs to ${esc(s.company.name)}.</p>
      ${this.careerHtml(s.getCareer())}
      <p class="subtext">Next company goal: put a second ship on the Arclight Supply Run.</p>
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="free-play">Keep flying</button><button type="button" class="btn-secondary" data-action="new-game">New career</button></div>
    </div>`;
  }

  gameOverModal(s) {
    const headline = s.endReason === 'destroyed' ? 'Flagship destroyed' : s.endReason === 'repossessed' ? 'The bank took the ship' : s.endReason === 'stranded' ? 'Stranded beyond the maintained routes' : 'The company is closed';
    return `<div class="modal modal--wide modal--lose" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-kicker">${icon('warning')} Day ${s.day}</div>
      <h2 id="modal-title">${headline}</h2>
      <p class="modal-text">${esc(s.lastMessage || s.company.eventLog[0] || '')}</p>
      ${this.careerHtml(s.getCareer())}
      <div class="modal-actions"><button type="button" class="btn-primary" data-action="new-game">Start a new career</button><button type="button" class="btn-secondary" data-action="close-modal">Look around</button><button type="button" class="btn-secondary" data-action="download">Download save</button></div>
    </div>`;
  }

  // -------------------------------------------------- start-up screens

  renderContinueScreen(rootEl, info, { onContinue, onNewGame, onDownload, notice }) {
    const saved = info.savedAt ? new Date(info.savedAt).toLocaleString() : 'unknown time';
    const status = info.status === 'lost' ? ' · company closed' : info.scenario === 'derelict' ? (info.derelict ? ` · derelict ${info.derelict}` : '') : info.status === 'won' || info.status === 'freeplay' ? ' · ship paid off' : '';
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>Welcome back, Captain</h2>
      ${notice ? `<p class="warning" role="status">${esc(notice)}</p>` : ''}
      <div class="save-card">
        <p class="save-card__ship">${esc(info.companyName)}: ${esc(info.shipName)}</p>
        <p>Captain ${esc(info.captainName)} · Day ${esc(info.day)} · ${money(info.cash)}${info.loanBalance != null ? ` · loan ${money(info.loanBalance)}` : ''}${status}</p>
        <p class="subtext">${esc(DIFFICULTIES[info.difficulty]?.label ?? '')} · last saved ${esc(saved)}</p>
      </div>
      <div class="controls">
        <button id="continue-session" type="button" class="btn-primary">Continue</button>
        <button id="download-old-save" type="button" class="btn-secondary">Download save</button>
        <button id="reset-session" type="button" class="btn-ghost btn-ghost--danger">New game</button>
      </div>
    </section>`;
    rootEl.querySelector('#continue-session').addEventListener('click', onContinue);
    rootEl.querySelector('#download-old-save').addEventListener('click', onDownload);
    rootEl.querySelector('#reset-session').addEventListener('click', onNewGame);
  }

  renderLoadError(rootEl, message, { onNewGame, onImport }) {
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>Couldn't load your saved game</h2>
      <p class="warning">${esc(message)}</p>
      <p>Your save is still in browser storage until you start a new game. You can also import a save file.</p>
      <div class="controls"><button id="error-import" type="button" class="btn-secondary">Import save file</button><button id="error-new" type="button" class="btn-ghost btn-ghost--danger">Start new game</button></div>
    </section>`;
    rootEl.querySelector('#error-import').addEventListener('click', onImport);
    rootEl.querySelector('#error-new').addEventListener('click', onNewGame);
  }

  renderNotice(rootEl, title, message, buttonLabel, onClick) {
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>${esc(title)}</h2>
      <p class="warning">${esc(message)}</p>
      <div class="controls"><button id="notice-action" type="button" class="btn-primary">${esc(buttonLabel)}</button></div>
    </section>`;
    rootEl.querySelector('#notice-action').addEventListener('click', onClick);
  }

  setBotReport(report) {
    const el = this.el('bot-summary');
    el.innerHTML = `
      <div class="kv-grid">
        <div class="kv"><span>Result</span><strong>${esc(report.stopReason)}</strong></div>
        <div class="kv"><span>Days simulated</span><strong>${report.daysCompleted}/${report.daysRequested}</strong></div>
        <div class="kv"><span>Cash</span><strong>${money(report.startCash)} → ${money(report.finalCash)} (low ${money(report.lowestCash)})</strong></div>
        <div class="kv"><span>Loan</span><strong>${money(report.loanBalance)}${report.paidOffDay ? ` (paid off day ${report.paidOffDay})` : ''}</strong></div>
        <div class="kv"><span>Contracts</span><strong>${report.missionsSucceeded} ✓ · ${report.missionsPartial} ½ · ${report.missionsFailed} ✗</strong></div>
        <div class="kv"><span>Events</span><strong>${report.eventsResolved}</strong></div>
        <div class="kv"><span>Upkeep</span><strong>${report.refuelsPerformed} refuels · ${report.repairsPerformed} repairs · ${report.restsPerformed} rests · ${report.modulesBought} upgrades</strong></div>
        <div class="kv"><span>Career</span><strong>${esc(report.grade)} (${report.score})</strong></div>
        <div class="kv"><span>Scheduled service</span><strong>${report.service.firstProvenDay ? `First proven day ${report.service.firstProvenDay} · ${report.service.termsProven} terms` : `${report.service.bidsWon} bids won`}</strong></div>
        <div class="kv"><span>Rule failures</span><strong class="${report.invariantFailures.length ? 'bad' : 'good'}">${esc(report.invariantFailures[0]?.reasons.join(' | ') || 'none')}</strong></div>
      </div>`;
  }
}

// v3.0: what's different about this kind of work.
function workNotes(s, c, q) {
  const rules = CONTRACT_TYPES[c.type] ?? {};
  const notes = [];
  if (q.combat) {
    const edge = q.combat.rating - q.combat.threat;
    notes.push(`<span class="tag ${edge >= 0 ? 'tag--good' : 'tag--bad'}" title="Your combat rating against the expected opposition. Each point of difference moves the odds.">Combat ${q.combat.rating} vs threat ${q.combat.threat}</span>`);
  }
  const lead = s.company.crew.find(p=>p.name===q.actor);
  const kit = equipmentOf(lead,'kit');
  if (kit && (kit.skill===q.skill || kit.penalty===q.skill)) {
    const raw = lead.projectedSkill(q.skill, { ...lead, equipment: {} });
    const equipped = lead.effectiveSkill(q.skill);
    notes.push(`<span class="tag ${equipped<raw?'tag--bad':'tag--good'}">${esc(lead.name)} · ${esc(kit.name)} · ${esc(SKILL_SHORT[q.skill] ?? q.skill)} ${raw} → ${equipped}</span>`);
  }
  if (q.illegal && q.heat) notes.push(`<span class="tag tag--illegal" title="Heat added to your record">Heat +${q.heat.SUCCESS} success · +${q.heat.PARTIAL} partial · +${q.heat.FAILURE} failure</span>`);
  if (rules.standingHit) notes.push(`<span class="tag tag--bad">Standing here ${rules.standingHit}</span>`);
  if (rules.strike && q.outcomes?.upside) notes.push(`<span class="tag tag--world">${Math.round(rules.strike.chance * 100)}% chance of a strike: +${Math.round(rules.strike.bonus * 100)}% pay</span>`);
  if (rules.requiresModule) notes.push(`<span class="tag ${s.hasModule(rules.requiresModule) ? '' : 'tag--bad'}">Needs ${esc(MODULES[rules.requiresModule]?.name ?? rules.requiresModule)}</span>`);
  if (rules.wear) notes.push('<span class="tag" title="Hard work wears the ship whatever the result">Wears the ship</span>');
  return notes.length ? `<div class="contract-reqs">${notes.join('')}</div>` : '';
}

function lawCard(s) {
  const heat = Math.round(s.heat ?? 0);
  if (heat < 1) return '';
  const st = s.legalStatus;
  const blocker = s.getSettleBlocker();
  const cost = s.getSettleCost();
  const what = { clean: 'A few marks on file. They fade on their own.', suspect: 'Patrol cutters look twice at you. It fades with time.', wanted: `Respectable clients won't hire you, and high-security stations (${LAW.highSecurity}+) fine you on arrival.`, notorious: 'Every Patrol cutter in the Reach knows your hull. Respectable work is closed to you.' }[st.id];
  return `<div class="law-card law--${st.id}"><strong>Patrol record: ${esc(st.label)}</strong> <span class="subtext">heat ${heat}/100, fading ${LAW.decayPerDay}/day</span>
    <p class="subtext">${esc(what)}</p>
    <button type="button" data-action="settle-patrol" ${blocker || s.isOver ? 'disabled' : ''}>Settle with the Patrol (${money(cost)})</button>${blocker ? ` <span class="subtext">${esc(blocker)}</span>` : ''}</div>`;
}

function combatTitle(s) {
  const p = s.getCombatParts();
  return `Guns ${p.guns} · armour ${p.armour} · best tactical hand ${p.gunner}. Matters for bounty hunts, piracy and escorts.`;
}

// v3.1: the HUD's loan cell in the derelict start.
function derelictHud(s) {
  const d = s.derelict;
  if (d?.status === 'adrift') {
    const left = s.derelictDaysLeft;
    const todo = Derelict.requiredLeft(s).length;
    return `<span class="hud-value ${left <= 10 ? 'bad' : ''}">${left} days</span><span class="hud-sub">${todo ? `${todo} system${todo === 1 ? '' : 's'} to fix` : s.derelictReadyForLaunch ? 'ready to fly' : Derelict.totalCrew(s) < DERELICT_RULES.crewToFly ? 'needs crew' : 'check launch'}</span>`;
  }
  return `<span class="hud-value good">No loan</span><span class="hud-sub">${d?.status === 'rescued' ? `The ${esc(s.ship.name)} is yours` : 'You owe nobody'}</span>`;
}

// ------------------------------------------------------------- courses (v3.2)

const pc = (p) => `${Math.round(p * 100)}%`;
const TONE_CLASS = { good: 'fc--good', bad: 'fc--bad', neutral: 'fc--neutral' };

// A probability scale: one bar split by what might be there, and the top few named.
function forecastBar(list, { top = 3 } = {}) {
  const shown = list.filter((f) => f.p >= 0.005);
  const segs = shown.map((f) => `<span class="fc-seg ${TONE_CLASS[ENCOUNTERS[f.type]?.tone] ?? ''} fc-${f.type}" style="width:${(f.p * 100).toFixed(1)}%" title="${esc(ENCOUNTERS[f.type]?.label ?? f.type)} ${pc(f.p)}"></span>`).join('');
  const names = shown.slice(0, top).map((f) => `<span class="fc-name ${TONE_CLASS[ENCOUNTERS[f.type]?.tone] ?? ''}">${esc(ENCOUNTERS[f.type]?.short ?? f.type)} ${pc(f.p)}</span>`).join('');
  return `<div class="fc"><div class="fc-bar">${segs}</div><div class="fc-names">${names}</div></div>`;
}

const priorOf = (s, place, from, to) => Course.forecast({ weights: Course.placeWeights(s, place, from, to), readings: [] });

function lanePreview(s, from, to) {
  const places = Course.lanePlaces(from, to);
  return `<div class="lane-preview"><p class="subtext">Encounters can delay arrival. These odds apply before sensor checks.</p>
    ${places.map((id) => `<div class="lane-place"><span class="place-kind" title="${esc(PLACE_KINDS[PLACES[id]?.kind]?.blurb ?? '')}">${esc(Course.kindOf(id).icon)}</span><strong>${esc(capFirst(Course.placeName(id)))}</strong> <span class="subtext">${esc(Course.kindOf(id).label)}</span>${forecastBar(priorOf(s, id, from, to))}</div>`).join('')}</div>`;
}

function coursePanel(s, toId) {
  const to = systemById[toId];
  const plot = s.plotCourse(toId);
  if (!plot.ok) return `<div class="map-travel"><div><strong>${esc(to.name)}</strong><p class="warning">${esc(plot.message)}</p></div><div class="map-travel__btns"><button type="button" class="btn-ghost" data-action="map-clear">Cancel</button></div></div>`;
  const blocker = s.ship.activeContract ? 'On a contract.' : plot.maxLegFuel > s.getFuelCapacity() ? `One leg needs ${plot.maxLegFuel} fuel; the tanks hold ${s.getFuelCapacity()}.` : null;
  let fuelCost = 0;
  let tank = s.ship.fuel;
  const capacity = s.getFuelCapacity();
  for (const leg of plot.legs) {
    if (tank < Math.min(capacity, leg.fuel + s.getDailyFuelBurn() * 2)) {
      fuelCost += (capacity - tank) * s.fuelPriceAt(leg.from);
      tank = capacity;
    }
    tank -= leg.fuel;
  }
  const legs = plot.legs.map((l) => `<li><strong>${esc(systemById[l.from].short)} → ${esc(systemById[l.to].short)}</strong> <span class="subtext">${l.days}d · ${l.fuel} fuel${l.toll ? ` · ${money(l.toll)} toll` : ''}</span>
    <div class="course-places">${l.places.map((id) => {
      const danger = priorOf(s, id, l.from, l.to).filter((f) => ENCOUNTERS[f.type]?.tone === 'bad').reduce((a, f) => a + f.p, 0);
      return `<span class="chip ${danger >= 0.3 ? 'chip--bad' : danger >= 0.15 ? 'chip--warn' : ''}" title="${esc(Course.kindOf(id).label)}: trouble about ${pc(danger)}">${esc(Course.kindOf(id).icon)} ${esc(capFirst(Course.placeName(id)))}</span>`;
    }).join('')}</div></li>`).join('');
  return `<div class="map-travel map-travel--course">
    <div><strong>Course to ${esc(to.name)}</strong> <span class="subtext">${plot.stops.length} hops · about ${plot.days} days · ${plot.fuel} fuel${plot.toll ? ` · ${money(plot.toll)} in tolls` : ''} · ${money((s.dailyWages + Derelict.partyWages(s)) * plot.days)} in wages</span>
      <ol class="course-legs">${legs}</ol>
      <p class="subtext">The ship docks at each stop for the night and leaves the next morning. You can take a contract or change course at any stop.${fuelCost > 0 ? ` You'll need about ${money(fuelCost)} more fuel on the way.` : ''}</p>
      <label class="check"><input type="checkbox" id="course-topup" checked /> Top up fuel at each stop</label></div>
    <div class="map-travel__btns"><button type="button" class="btn-primary" data-action="set-course" data-arg="${toId}" ${blocker ? 'disabled' : ''}>Set course</button>
      <button type="button" class="btn-ghost" data-action="map-clear">Cancel</button>${blocker ? `<p class="warning">${esc(blocker)}</p>` : ''}</div>
  </div>`;
}

function routeCard(s) {
  const plan = s.ship.travelPlan;
  if (!plan?.points?.length) return '';
  const prof = s.getSensorProfile();
  const p = Course.progressDay(plan);
  const rows = plan.points.map((pt, i) => {
    const name = capFirst(Course.placeName(pt.place));
    const kind = Course.kindOf(pt.place);
    const ahead = pt.day - p + 1;
    if (pt.done) {
      const out = pt.outcome === 'avoided' ? 'Slipped past it' : ENCOUNTERS[pt.outcome]?.label ?? 'Passed';
      return `<li class="rp rp--done"><span class="place-kind">${esc(kind.icon)}</span><div><strong>${esc(name)}</strong> <span class="subtext">${esc(kind.label)} · ${esc(out)}</span></div></li>`;
    }
    const scanned = pt.readings.length;
    const scout = Course.gullScoutQuote(s, i);
    const btns = Object.entries(APPROACHES).map(([id, a]) => `<button type="button" class="seg-btn ${pt.approach === id ? 'active' : ''}" data-action="approach" data-arg="${i}|${id}" aria-pressed="${pt.approach === id}" title="${esc(a.blurb)}">${esc(a.label)}</button>`).join('');
    return `<li class="rp"><span class="place-kind">${esc(kind.icon)}</span><div>
      <strong>${esc(name)}</strong> <span class="subtext">${esc(kind.label)} · ${ahead <= 1 ? 'next' : `in ${ahead} days`} · ${scanned ? `${scanned} sensor contact${scanned > 1 ? 's' : ''}` : 'not scanned yet'}</span>
      ${forecastBar(Course.forecast(pt))}
      <div class="seg" role="group" aria-label="How to take ${esc(name)}">${btns}</div>
      ${scout ? pt.scouted ? '<p class="subtext">Gull survey received</p>' : `<div class="controls">
        <button type="button" class="btn-secondary" data-action="gull-scout" data-arg="${i}" ${scout.blocker ? 'disabled' : ''}>Send ${esc(scout.gull.name)} · ${scout.fuel} fuel</button>
        <span class="subtext">${scout.blocker ? esc(scout.blocker) : `${pc(scout.accuracy)} contact accuracy`}</span></div>` : ''}</div></li>`;
  }).join('');
  const course = s.course ? `<p class="subtext">Course: ${[plan.to, ...s.course.stops].filter((v, i, a) => a.indexOf(v) === i).map((id) => esc(systemById[id].short)).join(' → ')} <button type="button" class="link-btn" data-action="cancel-course">Stop at ${esc(systemById[plan.to].short)}</button></p>` : '';
  return `<div class="route"><h4>On the way</h4>
    <p class="subtext">Sensors ${prof.score}: they see ${prof.range} day${prof.range > 1 ? 's' : ''} ahead, and a contact is right about ${pc(prof.accuracyFar)} of the time (${pc(prof.accuracyNear)} up close). Go around: ${pc(Course.aroundChance(s))} to miss it. Run dark: ${pc(Course.darkChance(s))} that ships miss you.</p>
    <ol class="route-points">${rows}</ol>${course}</div>`;
}

// Lanes of the course you're on or looking at, for the map.
function routeLanes(s, selected) {
  const keys = [];
  const add = (a, b) => keys.push([a, b].sort().join('|'));
  if (s.ship.travelPlan) add(s.ship.travelPlan.from, s.ship.travelPlan.to);
  if (s.course) {
    let at = s.ship.travelPlan?.to ?? s.ship.location;
    s.course.stops.forEach((id) => { if (id !== at) { add(at, id); at = id; } });
  }
  if (selected && !s.ship.travelPlan) {
    if (s.currentSystem.connectedSystems.includes(selected)) add(s.ship.location, selected);
    else {
      const plot = s.plotCourse(selected);
      if (plot.ok) plot.legs.forEach((l) => add(l.from, l.to));
    }
  }
  return keys;
}

// Action points on the lane you're flying, as dots on the map.
function pointMarks(s) {
  const plan = s.ship.travelPlan;
  if (!plan?.points?.length) return [];
  return plan.points.map((pt) => {
    const danger = Course.dangerOf(pt);
    return { t: Math.min(0.92, 0.05 + (pt.day / plan.totalDays) * 0.85), tone: pt.done ? 'done' : danger >= 0.35 ? 'bad' : danger >= 0.15 ? 'warn' : 'good', label: `${capFirst(Course.placeName(pt.place))}${pt.done ? ' (passed)' : ` · trouble ${pc(danger)}`}` };
  });
}
const capFirst = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
