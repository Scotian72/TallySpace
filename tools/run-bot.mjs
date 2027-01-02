import { finishCraftOrders } from './helpers.mjs';
// Usage: node tools/run-bot.mjs [days=730] [runsPerShip=5] [style=careful|reckless] [difficulty=normal] [start=classic|derelict]
// Plays sandboxed games with the autoplay bot and prints a balance summary.
import { CURRENCY_PLURAL, CURRENCY_CODE, formatTallies } from '../src/currency.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { UNCHARTED_BY_REGION } from '../src/data/uncharted.js';
import { ASHFALL } from '../src/data/ashfall.js';
import { starterShips } from '../src/data/starterShips.js';
import { newTestGame, newDerelictGame, newFleetCommandGame, newHangarGame, newFlightDeckGame, newCarrierGame, newCarrierCommandGame, newRecoveryGame, newContactGame, newDemandGame, newMiningEscortGame, newMiningPatrolGame, newSurveyExpeditionGame, newTerritoryGame, orderTestFleets } from './helpers.mjs';
import { startCombat } from '../src/engine/Combat.js';
import { destroyTowShip } from '../src/engine/CrewDisasters.js';
import RNG from '../src/engine/RNG.js';
import { CINDER_CHAIN } from '../src/data/supplyChain.js';
import { contractWorld } from '../src/engine/Reach.js';
import { BORDER, EXCHANGE } from '../src/data/contact.js';
import { CARRIER_RULES } from '../src/data/demand.js';
import { OUTER_WORK } from '../src/data/outerWork.js';
import { TRAINING_PORTS } from '../src/data/crewCareer.js';

const days = Number(process.argv[2] ?? 730);
const runs = Number(process.argv[3] ?? 5);
const style = process.argv[4] ?? 'careful';
const difficulty = process.argv[5] ?? 'normal';
const start = process.argv[6] ?? 'classic';
const ignoreWreck = process.env.BOT_IGNORE_WRECK === '1';
if (ignoreWreck && start !== 'derelict') throw new Error('BOT_IGNORE_WRECK uses the Derelict opening.');

function carrierFixture(seed, difficulty) {
  const { game, posts } = newCarrierGame({ seed, difficulty });
  if (game.status === 'won') game.continueFreePlay();
  const must = (...args) => {
    const order = game.fleetCommandAction(...args);
    if (!order.ok) throw new Error(order.message);
  };
  must('deck-post', 'chief', posts[0]);
  must('deck-post', 'technician', posts[1]);
  must('buy-craft', 'flint');
  must('buy-craft', 'gull');
  must('buy-craft', 'gull');
  finishCraftOrders(game);
  for (const [index, id] of ['RC-1', 'RC-2', 'RC-3'].entries()) {
    must('craft-seat', id, 'pilot', posts[2 + index * 2]);
    if (index) must('craft-seat', id, 'specialist', posts[3 + index * 2]);
  }
  destroyTowShip(game, game.fleet[0], 'arclight-yard', 'hollow-drift');
  return game;
}

function commandFixture(seed, difficulty) {
  const { game, group } = newCarrierCommandGame({ seed, difficulty });
  for (const args of [
    ['order', group.id, 'authority', 'limits'],
    ['order', group.id, 'battle-policy', 'engage'],
    ['group-job', group.id, 'hollow-drift']
  ]) {
    const result = game.fleetCommandAction(...args);
    if (!result.ok) throw new Error(result.message);
  }
  group.run.contact = { opens: game.day + 1, threat: 68, enemy: 'raiders', rng: new RNG(seed).getState(),
    fight: null, date: null, callDay: null, reply: null, helped: null };
  return game;
}

const pacing = process.env.BOT_LONG_CAMPAIGN === '1' ? 'long' : 'compact';
const copperheadSide = process.env.BOT_COPPERHEAD ?? null;
const passOpportunities = process.env.BOT_PASS_OPPORTUNITIES === '1';
const fullFleets = process.env.BOT_FLEETS === '1';
const patrols = process.env.BOT_PATROLS === '1';
if (patrols && !fullFleets) throw new Error('BOT_PATROLS requires BOT_FLEETS=1.');
const recovery = process.env.BOT_RECOVERY === '1';
const hangar = process.env.BOT_HANGAR === '1';
const flightDeck = process.env.BOT_FLIGHT_DECK === '1';
const carrier = process.env.BOT_CARRIER === '1';
const carrierCommand = process.env.BOT_CARRIER_COMMAND === '1';
const robotics = process.env.BOT_ROBOTICS === '1';
const cinder = process.env.BOT_CINDER ?? null;
const survey = process.env.BOT_SURVEY === '1';
const territory = process.env.BOT_TERRITORY ?? (process.env.BOT_ASHFALL === '1' ? ASHFALL.region : null);
const colonyTrade = process.env.BOT_COLONY_TRADE === '1';
const colony = colonyTrade || process.env.BOT_COLONY === '1';
const exerciseYard = process.env.BOT_YARD === '1';
const yardCapital = Number(process.env.BOT_YARD_CAPITAL ?? 1000000);
if (exerciseYard && (!Number.isSafeInteger(yardCapital) || yardCapital < 0 || yardCapital > 10000000))
  throw new RangeError('BOT_YARD_CAPITAL must be between 0 and 10000000.');
const station = exerciseYard || colony || process.env.BOT_STATION === '1';
const outpost = station || process.env.BOT_OUTPOST === '1';
if (outpost && !territory) throw new Error('Choose BOT_TERRITORY to stage an outpost bot run.');
if (territory && !Object.hasOwn(UNCHARTED_BY_REGION, territory)) throw new Error('Choose an uncharted region for BOT_TERRITORY.');
const mining = process.env.BOT_MINING ?? null;
const miningWatch = mining === 'watch' || mining === 'watch-hire';
const miners = Number(process.env.BOT_MINERS ?? 2);
const contact = process.env.BOT_CONTACT ?? null;
const demand = process.env.BOT_DEMAND ?? null;
const frontier = process.env.BOT_FRONTIER ?? null;
if (territory && survey) throw new Error('Choose one expedition test mode.');
if ((survey || territory) && (start !== 'classic' || mining || cinder || fullFleets || recovery || contact || demand || frontier || hangar || flightDeck || robotics)) {
  throw new Error('Expedition sweeps use their own Classic fixture.');
}
const frontierSchools = Object.keys(TRAINING_PORTS).filter((id) => Object.hasOwn(OUTER_WORK, id));
if (mining && (!['escort', 'bare', 'solo', 'own', 'watch', 'watch-hire', 'flex','mill'].includes(mining) || start !== 'classic' || cinder || fullFleets || recovery || demand || contact || frontier || robotics)) {
  throw new Error('BOT_MINING takes flex, own, escort, bare, solo, watch, or watch-hire and uses a separate Classic fixture.');
}
if (miningWatch && ![1, 2, 3].includes(miners)) throw new Error('BOT_MINERS takes 1, 2, or 3.');
if (frontier && (start !== 'classic' || cinder || fullFleets || recovery || demand || contact || hangar || flightDeck
  || (frontier !== 'all' && !Object.hasOwn(OUTER_WORK, frontier)))) {
  throw new Error('BOT_FRONTIER takes all or an outer port ID and uses a separate Classic fixture.');
}
if (demand && (!['haul', 'hired', 'own', 'escort', 'pass', 'wait', 'unfunded', 'bid', 'distress'].includes(demand)
  || start !== 'classic' || cinder || fullFleets || recovery || robotics || contact)) {
  throw new Error('BOT_DEMAND takes haul, hired, own, escort, pass, wait, unfunded, bid, or distress and uses a separate Classic fixture.');
}
if (contact && (!['trade', 'pass', 'relief', 'courier', 'wait'].includes(contact)
  || start !== 'classic' || cinder || fullFleets || recovery || robotics)) {
  throw new Error('BOT_CONTACT takes trade, pass, relief, courier, or wait and uses a separate Classic fixture.');
}
if (recovery && (start !== 'classic' || cinder || fullFleets)) throw new Error('BOT_RECOVERY uses a separate Classic fixture.');
if (hangar && (start !== 'derelict' || cinder || fullFleets || recovery)) throw new Error('BOT_HANGAR uses a separate Derelict fixture.');
if (flightDeck && (start !== 'derelict' || cinder || fullFleets || recovery || hangar)) throw new Error('BOT_FLIGHT_DECK uses a separate Derelict fixture.');
if ((carrier || carrierCommand) && (carrier && carrierCommand || start !== 'classic' || cinder || fullFleets || recovery || hangar || flightDeck
  || survey || territory || mining || contact || demand || frontier || robotics)) {
  throw new Error('BOT_CARRIER and BOT_CARRIER_COMMAND each use their own Classic fixture.');
}
if (robotics && (start !== 'classic' || cinder || fullFleets || recovery)) throw new Error('BOT_ROBOTICS uses a separate Classic fixture.');
if (fullFleets && (start !== 'classic' || cinder)) throw new Error('BOT_FLEETS uses a separate Classic fixture.');
if (cinder && (!['haul', 'pass', 'route'].includes(cinder) || start !== 'classic')) {
  throw new Error('BOT_CINDER must be haul, pass, or route and uses a Classic fixture.');
}
if (copperheadSide && !['freeholds', 'consortium'].includes(copperheadSide)) {
  throw new Error('BOT_COPPERHEAD must be freeholds or consortium.');
}
let failures = 0;
console.log(`${style} bot, ${difficulty}, ${days} days × ${runs} runs per ship${copperheadSide ? ` · Copperhead ${copperheadSide}` : ''}${passOpportunities ? ' · lets opportunities pass' : ''}\nAmounts in ${CURRENCY_PLURAL} (${CURRENCY_CODE})\n`);
const specialties = ['engineer', 'pilot', 'security'];
for (const ship of carrier || carrierCommand ? [{ id: 'mothlight', name: 'Mothlight carrier' }] : start === 'derelict' ? specialties.map((sp) => ({ id: sp, name: `Skiff + ${sp}` })) : starterShips) {
  const rows = [];
  for (let i = 0; i < runs; i += 1) {
    const deckSetup = { seed: 1000 + i, difficulty, specialty: ship.id };
    const game = carrierCommand ? commandFixture(6302 + i, difficulty) : carrier ? carrierFixture(6302 + i, difficulty) : territory ? newTerritoryGame({ territory, seed: 1000 + i, difficulty, shipId: ship.id, suppliers: colony ? 4 : station ? 3 : outpost ? 1 : 0,
      supplierHulls: colony ? ['mule', 'mule', 'mule', 'warden'] : station ? ['mule', 'mule', 'warden'] : undefined,
      capital: exerciseYard ? yardCapital : colony ? 540000 : undefined })
      : survey ? newSurveyExpeditionGame({ seed: 1000 + i, difficulty, shipId: ship.id })
      : miningWatch ? newMiningPatrolGame({ seed: 1000 + i, difficulty, shipId: ship.id, miners, patrol: mining === 'watch' })
      : mining === 'own' ? newMiningEscortGame({ seed: 1000 + i, difficulty, shipId: ship.id })
      : mining && mining !== 'solo' ? newFleetCommandGame({ seed: 1000 + i, difficulty, shipId: ship.id, shipCount: 2 }) : demand ? newDemandGame({ seed: 1000 + i, difficulty, shipId: ship.id, danger: ['hired', 'own', 'escort'].includes(demand), ownEscort: demand === 'own', underfunded: demand === 'unfunded' })
      : contact ? newContactGame({ seed: 1000 + i, difficulty, shipId: ship.id, place: ['trade', 'pass'].includes(contact) ? EXCHANGE.staging : BORDER.staging })
      : flightDeck ? newFlightDeckGame({ ...deckSetup, prepared: true }) : hangar ? newHangarGame(deckSetup) : start === 'derelict'
      ? newDerelictGame({ seed: 1000 + i, difficulty, pacing, tiered: true, friend: { name: 'Juniper Vale', pronouns: 'she', specialty: ship.id } })
      : recovery ? newRecoveryGame({ seed: 1000 + i, shipId: ship.id, difficulty }).game
        : process.env.BOT_DEEP==='1' ? newFleetCommandGame({seed:1000+i,shipId:ship.id,difficulty,shipCount:2,hulls:['pathfinder']})
        : fullFleets ? newFleetCommandGame({ seed: 1000 + i, shipId: ship.id, difficulty }) : newTestGame({ seed: 1000 + i, shipId: ship.id, difficulty, pacing });
    if (survey) {
      const order = game.fleetCommandAction('survey-expedition', 'start', 'bellows-spur', 'cinder-belt', game.fleet[0].id);
      if (!order.ok) throw new Error(order.message);
    }
    if (miningWatch) {
      const ids = ['ember', 'cinders', 'hook'].slice(0, miners);
      const requireOrder = (result) => { if (!result.ok) throw new Error(result.message); };
      ids.forEach((id, index) => {
        requireOrder(game.miningAction('assign', id, game.fleet[index].id));
        if (id !== 'ember') requireOrder(game.miningAction('buyer', id, 'tern-kilns'));
        if (mining === 'watch-hire') requireOrder(game.miningAction('fleet-cover', id));
      });
      if (mining === 'watch') requireOrder(game.fleetCommandAction('mining-watch', 'assign', 'cinder-belt', game.fleetCommand.groups[0].id));
    }
    if (mining && mining !== 'own' && !miningWatch) {
      game.day = 8;
      game.ship.location = 'ember-wells';
      game.ship.modules = ['mining-rig'];
      game.ship.fuel = game.getFuelCapacity();
      game.company.cash = 70000;
      game.loan.balance = 0;
      game.status = 'freeplay';
      game.introductions.push('intro-marrow');
      const miner = game.fleet[0];
      if (miner) {
        miner.ship.location = 'ember-wells';
        miner.ship.modules = ['mining-rig'];
        miner.orders.calls = 'captain';
      }
    }
    if (frontier) {
      game.ship.location = frontier === 'all' ? frontierSchools[i % frontierSchools.length] : frontier;
      game.company.cash = 165000;
      game.reputation = 45;
      game.gateLicence = { day: game.day };
      game.ship.fuel = game.getFuelCapacity();
      game.generateRecruitmentPool();
      game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation, world: contractWorld(game) });
    }
    if (flightDeck) startCombat(game, 'raiders', { threat: 40 + (i % 4) * 10 });
    if (demand === 'bid') {
      game.demand.vesta.competition.record = Array(CARRIER_RULES.establishedRecord).fill(true);
      game.demand.vesta.competition.bidDay = game.day;
    }
    if (demand === 'distress') {
      game.demand.vesta.accounts.primary = 3500;
      game.demand.vesta.competition.firms.primary.review = game.day + 1;
    }
    if (robotics) game.company.cash += 90000;
    if (fullFleets) {
      orderTestFleets(game);
      if (patrols) {
        const group = game.fleetCommand.groups[2];
        const order = game.fleetCommandAction('group-dispatch', group.id, game.ship.location, 'patrol');
        if (!order.ok) throw new Error(order.message);
      }
      game.setCompanyPayScales({ crew: 135, officer: 175, pilot: 190, captain: 255, commander: 285 });
      for (const entry of game.fleet) game.setFleetOrder(entry.id, 'spendLimit', 5000);
    }
    if (cinder) {
      if (cinder === 'route') {
        game.company.cash += 250000;
        const listing = game.getShipMarket().slice().sort((a, b) => a.price - b.price)[0];
        const bought = game.buyUsedForFleet(listing.id, false);
        if (!bought.ok) throw new Error(bought.message);
        const [entry] = game.fleet;
        const best = game.company.availableCrew.reduce((best, crew, index, pool) => crew.attributes.command > pool[best].attributes.command ? index : best, 0);
        const hired = game.hireToFleet(entry.id, best);
        if (!hired.ok) throw new Error(hired.message);
        game.setFleetOrder(entry.id, 'calls', 'captain');
      }
      game.ship.location = CINDER_CHAIN.legs.ore.from;
      game.gateLicence = { day: game.day };
      game.contractBoard.refreshContracts(game.day, game.ship.location, { reputation: game.reputation, world: contractWorld(game) });
      game.generateRecruitmentPool();
    }
    const bot = new AutoplayBot({ snapshot: game.toSave(), seed: 5000 + i, style, trade: !process.env.BOT_NO_TRADE, copperheadSide, passOpportunities, cinder, contact, territory, mining: miningWatch ? null : mining,
      demand: ['wait', 'unfunded', 'distress'].includes(demand) ? null : demand, exerciseDeep:process.env.BOT_DEEP==='1', exerciseBodies: process.env.BOT_BODIES==='1', exerciseOutpost: outpost, exerciseYard, exerciseStation: station, exerciseColony: colony,
      exerciseColonyTrade: colonyTrade,
      exerciseHangar: hangar, exerciseRobotics: robotics, exerciseCareer: Boolean(frontier), exerciseAcademy:process.env.BOT_ACADEMY==='1', exerciseFamily:process.env.BOT_FAMILY==='1', exercisePursuit:process.env.BOT_PURSUIT==='1', exerciseRecon:process.env.BOT_RECON==='1', exerciseSecurity:process.env.BOT_SECURITY==='1', exerciseCabin:process.env.BOT_CABIN==='1', exerciseMail:process.env.BOT_MAIL==='1', exerciseForge:process.env.BOT_FORGE==='1', releaseOffers:process.env.BOT_RELEASE_OFFERS==='1', exerciseFleetRadio: carrierCommand, ignoreWreck });
    const r = bot.run(days);
    if (r.invariantFailures.length) failures += 1;
    rows.push(r);
    if (copperheadSide) {
      const { side, aid, winner, balance } = r.copperhead;
      console.log(`  Copperhead #${i} · pledged ${side ?? 'none'} · relief ${aid ? 'sent' : 'none'} · winner ${winner ?? 'pending'} · balance ${balance}`);
    }
    const pad = (v, n = 8) => String(v).padStart(n);
    if(r.education?.studying||r.education?.onWatch||r.education?.recentPasses)
      console.log('  Personnel · posted',r.education.onWatch,'· studying',r.education.studying,'· recent passes',r.education.recentPasses);
    if (r.processingRuns?.assigned || r.processingRuns?.costs || r.processingRuns?.apprentices)
      console.log('  Processing ships',r.processingRuns.assigned,'· dispatch',r.dispatchMode,'· closed net',formatTallies(r.processingRuns.income-r.processingRuns.costs),'· apprentices',r.processingRuns.apprentices,'· moving',r.processingRuns.moving,'· relocated',r.processingRuns.relocated);
    if(r.fieldOps.surveys||process.env.BOT_RECON==='1')console.log('  Recon',JSON.stringify(r.fieldOps));
    if(r.security.copies||process.env.BOT_SECURITY==='1')console.log('  Security',JSON.stringify(r.security));
    if(process.env.BOT_CABIN==='1')console.log('  Command deck',JSON.stringify(r.cabin));
    if(r.mail.delivered||process.env.BOT_MAIL==='1')console.log('  Mail',JSON.stringify(r.mail));
    if(r.ownership.share!==100||r.ownership.handovers||r.ownership.divisions)console.log('  Ownership',JSON.stringify(r.ownership));
    if(r.flora)console.log('  Flora',JSON.stringify(r.flora));
    if(r.deep.searches)console.log('  Deep surveys',JSON.stringify(r.deep));
    if(r.bodySurveys)console.log('  Orbital surveys',r.bodySurveys,'· samples recovered',r.bodySamples);
    if(r.forge.breakawayShips||r.forge.shipsBought)console.log('  Breakaway hulls · active',r.forge.breakawayShips,'purchased',r.forge.shipsBought,'sold',r.forge.shipsSold,'return fees',r.forge.returnFees,'exclusive wins',r.forge.exclusives);
    if(r.forge.started||process.env.BOT_FORGE==='1')console.log('  Forge',JSON.stringify(r.forge));
    if(Object.values(r.responses).some(Boolean))console.log('  Requests',JSON.stringify(r.responses));
    if(r.familyHires||r.referrals||r.followed)console.log("  Ties · family hires",r.familyHires,"referrals",r.referrals,"followed",r.followed);
    if(r.retained||r.releasedToRivals||r.signedStaff)console.log("  Competing bids · retained",r.retained,"released",r.releasedToRivals,"under contract",r.signedStaff,"joined rivals",r.movedToRivals);
    console.log(`${ship.name.padEnd(18)} #${i} ${r.stopReason.padEnd(16)} day ${pad(r.startDay + r.daysCompleted, 4)} cash ${pad(r.finalCash)} low ${pad(r.lowestCash)} loan ${pad(r.loanBalance, 7)} paid@${pad(r.paidOffDay ?? '-', 4)}${r.loanDeferralDay ? ` defer@${r.loanDeferralDay}` : ''}${r.defaults ? ` defaults:${r.defaults}${r.loanInDefault ? ' (open)' : ''} bribes:${r.portBribes} back wages:${r.wageArrears} shadow jobs:${r.shadowJobs ?? 0}` : ''} commercial decisions ${r.commercialDecisions} supply deliveries/paid returns/spare loads ${r.supplyDeliveries}/${r.supplyReturns}/${r.spareLoads} relief/hired ${r.reliefDeliveries}/${r.hiredDeliveries} extra GT/routes lost ${r.agreementExtra}/${r.agreementsLost} replacement jobs/gross ${r.replacementJobs}/${r.replacementIncome} hires/returns/pay ${r.captainHires}/${r.bookedReturns}/${r.bookedReturnPay} depot ${r.depotUnits} units floor ${r.captainRateFloor} GT/day network decisions ${r.networkDecisions} crew XP ${r.careerXP} bonds ${r.closeBonds} jobs ${r.missionsSucceeded}/${r.missionsPartial}/${r.missionsFailed} rep ${pad(r.reputation, 3)} mods ${r.modulesBought} flagship replacements ${r.shipsBought ?? 0} fleet purchases ${r.fleetBought} active auxiliaries ${r.fleetSize}${r.fleetSize ? ` (${r.fleetJobs.succeeded}/${r.fleetJobs.partial}/${r.fleetJobs.failed}, ${Math.round(r.fleetProfit / 1000)}k, ${r.brokerFees} GT search fees, ${r.fleetCalls} calls)` : ''} rival ${r.rival} (took ${r.rivalSnipes}) gate ${r.licensed ? r.gateJumps : '-'} quits ${r.crewQuit} ppl [${r.characters}] off [${r.officers}] crew Lv${r.maxCrewLevel} · ${r.commandQualified} command-qualified · ${r.trainingCompleted} courses${r.endorsements ? ` · ${r.endorsements} endorsements` : ''}${frontier ? ` · ${r.delegatedJobLeads} job leads · ${r.localCommissions} local commissions · ${r.surveyFixes} survey fixes · ${r.surveyCrossings} crossings` : ''}${Object.values(r.hiringPlacements).some(Boolean) ? ` exchange[${r.hiringPlacements.hired} hired/${r.hiringPlacements.placed} rivals/${r.hiringPlacements.left} left]` : ''}${r.outerFreight.npcDeliveries ? ` outer[${r.outerFreight.npcDeliveries} loads/${r.outerFreight.closures} closed/${r.outerFreight.pivots} escort]` : ''} work [${r.kindsLine}]${r.derelict ? ` derelict ${r.derelict}` : ''} fights[${r.fightLine ?? ''}] lost[${r.destroyedShips} ships/${r.crewDeaths} crew] recovery[${r.reliefJobs} relief/${r.heldJobs} held/${r.portJobs} docked/${r.rebuilt} rebuilt] yard[${r.captainRepairs} captain bookings/${r.captainRepairCost} GT]${r.droneSorties || r.flightRestocks ? ` drones ${r.droneSorties} · restocks ${r.flightRestocks}` : ''}${r.formationBattles ? ` formations ${r.formationBattles} · screened rounds ${r.escortedRounds}` : ''}${r.remoteBattles || r.remoteDistress ? ` remote battles ${r.remoteBattles} · calls ${r.remoteDistress} · relief ${r.remoteRelief} · dispatched ${r.remoteSupport}` : ''}${patrols || r.publicRescues ? ` public rescues ${r.publicRescues}` : ''} customs[${r.publicDeliveryGT}/${r.surveyRightsGT} GT] trade[${r.tradeLine ?? ''}] fac[${r.factionLine ?? ''}] industry[${r.industrial.active} powers, ${r.industrial.surveys} surveys/${r.industrial.failedSurveys} failed, ${r.industrial.settlements} settlements, ${r.industrial.takeovers} takeovers, ${r.industrial.closures} abandoned, ${r.industrial.shortMonths} shortage months, ${r.industrial.partner}, ${r.industrial.supplied} delivered, ${r.industrial.sold} hulls, ${r.industrial.supplyTrips} town deliveries (${r.industrial.supplyNet} GT)] route[${r.service.bidsWon}w/${r.service.bidsLost}l ${r.service.termsProven} terms ${r.service.trials.full}/${r.service.trials.total} trials${r.service.firstProvenDay ? ` first@${r.service.firstProvenDay}` : ''}${r.service.lastAccounts ? ` net ${r.service.lastAccounts.margin} GT` : ''}]${r.shadowFittings ? ` shadow fittings ${r.shadowFittings}` : ''} pts ${r.points}${r.approachLine ? `[${r.approachLine}]` : ''} law ${r.heat}/${r.shadowJobs}/${formatTallies(r.fines)} ${r.grade}${pad(r.score, 5)}${r.payoffGrade ? ` (at payoff ${r.payoffGrade} ${r.payoffScore})` : ''}`);
    if (r.invariantFailures.length) console.log('   ↳', r.invariantFailures[0].reasons.join(' | '));
    if (carrierCommand) console.log(`   Carrier formation · ${r.radioOrders} direct radio orders · ${r.remoteBattles} engagements settled`);
    if (carrier) {
      const { screen, scout, rescue } = r.carrierLaunches;
      console.log(`   Carrier launches · ${screen} screen · ${scout} scout · ${rescue} rescue · ${r.flightDeck.losses} craft lost · ${r.supportCrew} supporting · ${r.watchDepartures} quit`);
    }
  }
  const avg = (k) => Math.round(rows.reduce((s, r) => s + (r[k] ?? 0), 0) / rows.length);
  const employed = rows.reduce((sum, row) => sum + row.formerCrewEmployed, 0);
  if (employed) console.log(`  Former crew · ${employed} employed by other carriers at the end of these runs`);
  console.log('  Children / adults · '+rows.reduce((n,r)=>n+r.children,0)+' / '+rows.reduce((n,r)=>n+r.graduates,0));
  const retirements = rows.reduce((sum, row) => sum + row.crewRetired, 0);
  if (pacing === 'long') console.log(`  Career retirements · ${retirements} employees retired from the player companies`);
  const paid = rows.filter((r) => r.paidOffDay);
  const openingWins = rows.filter((r) => r.openingVictoryDay).length;
  const lost = rows.filter((r) => r.status === 'lost');
  const openDefaults = rows.filter((r) => r.loanInDefault).length;
  const reopened = rows.filter((r) => r.defaults && !r.loanInDefault).length;
  if (openDefaults || reopened) console.log(`  Loan recovery · ${openDefaults}/${runs} cases still open · ${reopened}/${runs} companies closed a case and ended current`);
  const proven = rows.filter((r) => r.service.firstProvenDay);
  const margins = rows.map((r) => r.service.lastAccounts).filter((a) => a?.complete).map((a) => a.margin);
  const firms = key => rows.reduce((n,row) => n + row.business[key],0);
  console.log(`  Companies · ${firms('service')} services for ${formatTallies(firms('spent'))} · ${firms('bought')} expansions · ${firms('sold')} disposals · ${formatTallies(firms('ore'))} ore premiums · ${formatTallies(firms('recovered'))} salvage · ${formatTallies(firms('raided'))} raiding losses`);
  const kits = key => rows.reduce((n, row) => n + row.industry[key], 0);
  console.log(`  Industry · ${kits('made')} kits built · ${kits('hull')} in hulls · ${kits('service')} fitted in service · ${kits('stock')} on racks`);
  if (mining) {
    const total = (key) => rows.reduce((sum, row) => sum + row.mining[key], 0);
    console.log(`  Captain decisions · ${total('switches')} buyer changes · ${total('holds')} holds · ${total('localJobs')} local jobs · ${formatTallies(total('localCash'))} local voyage net`);
    console.log('  Claim ore to kits',total('converted'),'· net with side jobs and standby before patrol',formatTallies(total('receipts')-total('costs')+total('localCash')-total('standby')));
    console.log('  Processing batches',total('processed'),'· company metals sent',total('metalSent'),'· standby',formatTallies(total('standby')));
    console.log(`  Mining ${mining} · ${total('sold')} ore sold · ${total('lost')} lost · ${formatTallies(total('receipts'))} sales · ${formatTallies(total('costs'))} expenses (${formatTallies(total('hired'))} hired protection) · ${formatTallies(total('receipts') - total('costs'))} net`);
  }
  if (territory) {
    const outcomes = rows.map(({ uncharted }) => uncharted[territory]);
    console.log(`  ${UNCHARTED_BY_REGION[territory].name} · ${outcomes.filter(({ reached }) => reached).length}/${runs} reached · ${outcomes.filter(({ base }) => base).length} marked a site · ${outcomes.filter(({ returned }) => returned).length} returned · ${outcomes.reduce((sum, result) => sum + result.shortageDays, 0)} days short on supplies`);
    if (outpost) {
      const builds = rows.map((row) => row.outpost);
      console.log(`  Outpost · ${builds.filter(({ opened }) => opened).length}/${runs} opened · ${builds.reduce((sum, row) => sum + row.deliveries, 0)} deliveries · ${builds.reduce((sum, row) => sum + row.workDays, 0)} operating days · ${builds.reduce((sum, row) => sum + row.rivalClaims, 0)} rival claims`);
    }
    if (exerciseYard) {
      for (const { yard } of rows) console.log(`  Design office · ${yard.built} built · ${yard.studies} studies · ${yard.drawings} drawings · ${yard.launched} commissioned · ${yard.slips} slipways · ${yard.sold} sold · ${yard.collected} GT received · ${yard.status}`);
    }
    if (station) {
      const sites = rows.map((row) => row.frontierStation);
      const total = (key) => sites.reduce((sum, site) => sum + site[key], 0);
      console.log(`  Station · ${sites.filter(({ opened }) => opened).length}/${runs} opened · ${total('made')} parts made · ${total('sales')} sold · ${formatTallies(total('income'))} export receipts · ${total('repelled')} repelled · ${total('breaches')} breaches`);
    }
    if (colony) {
      const sites = rows.map((row) => row.frontierColony);
      const settled = sites.filter(({ opened }) => opened);
      const total = (key) => sites.reduce((sum, site) => sum + site[key], 0);
      console.log(`  Colony · ${settled.length}/${runs} founded · ${total('population')} residents · ${total('shortageDays')} shortage days · ${total('fuelMade')} drums refined · ${total('protected')} reserves protected · ${total('passage')} passage agreements · ${total('sold')} ore sold · ${formatTallies(total('income'))} received`);
    }
    if (colonyTrade) {
      const sites = rows.map((row) => row.frontierCommerce);
      const total = (key) => sites.reduce((sum, site) => sum + site[key], 0);
      console.log(`  Cooperative · ${total('food')} food · ${total('water')} water · ${total('parts')} factory parts · ${formatTallies(total('sales'))} recent fleet sales · ${formatTallies(total('net'))} recent net`);
    }
  }
  if (survey) {
    const runs = rows.flatMap(({ surveyExpeditions }) => surveyExpeditions);
    const filed = runs.filter(({ outcome }) => outcome === 'filed');
    const cost = filed.reduce((sum, result) => sum + result.cost, 0);
    console.log(`  Survey expedition · ${filed.length}/${runs.length} filed · ${formatTallies(filed.length ? Math.round(cost / filed.length) : 0)} average operating cost for completed runs`);
  }
  if (miningWatch && mining === 'watch') {
    const total = (key) => rows.reduce((sum, row) => sum + row.miningWatch[key], 0);
    const mineNet = rows.reduce((sum, row) => sum + row.mining.receipts - row.mining.costs, 0);
    console.log(`  Mining watch with ${miners} miners · ${total('covered')}/${total('eligible')} crossings covered · ${total('repelled')}/${total('raids')} raids repelled · ${formatTallies(total('cost'))} watch cost · ${formatTallies(total('quotes'))} comparable hire quotes · ${formatTallies(mineNet - total('cost'))} mines net after watch`);
  }
  if (cinder) {
    const total = (key) => rows.reduce((sum, row) => sum + row.cinder[key], 0);
    console.log(`  Cinder receipts · company ${total('playerDeliveries')} · regular ore run ${total('oreRouteDeliveries')} · Windlass ${total('carrierDeliveries')} · full yard orders ${total('yardOrdersFilled')}`);
  }
  if (fullFleets) {
    const fleets = rows.flatMap((row) => row.fleetCommand);
    const delivered = fleets.reduce((sum, fleet) => sum + fleet.delivered, 0);
    console.log(`  Charter fleets · ${fleets.length} groups · ${delivered} full or partial deliveries · ${fleets.filter((fleet) => fleet.income > fleet.costs).length} with a positive operating balance`);
  }
  if (recovery) console.log(`  Hull recovery · ${rows.reduce((sum, row) => sum + row.fleetRecovered, 0)} recovered from ${rows.reduce((sum, row) => sum + row.fleetThefts, 0)} thefts`);
  if (hangar) console.log(`  Hangar · ${rows.filter((row) => row.hangarCycles).length}/${rows.length} carried, unberthed and recovered a skiff`);
  if (flightDeck) {
    const totals = rows.reduce((sum, row) => {
      for (const key of Object.keys(sum)) sum[key] += row.flightDeck[key];
      return sum;
    }, { sorties: 0, scouts: 0, losses: 0 });
    console.log(`  Flight deck · ${totals.sorties} combat sorties · ${totals.scouts} scouts · ${totals.losses} lost craft`);
  }
  if (robotics) {
    const totals = rows.reduce((sum, row) => {
      for (const key of Object.keys(sum)) sum[key] += row.robotics[key];
      return sum;
    }, { units: 0, dutyDays: 0, repairs: 0, crewProtected: 0, specialists: 0 });
    console.log(`  Robotics · ${totals.units} owned units · ${totals.dutyDays} unit-days on duty · ${totals.repairs} field repairs · ${totals.crewProtected} injuries prevented · ${totals.specialists} specialist contracts`);
  }
  if (contact) {
    const status = (field, value) => rows.filter((row) => row.contacts[field] === value).length;
    console.log(`  First contact · ${status('verge', 'held')} civilian berths held · ${status('verge', 'occupied')} occupied · ${status('tender', 'player')} player deliveries · ${status('tender', 'rival')} rival deliveries · ${rows.filter((row) => row.contacts.permit).length} company permits`);
  }
  if (demand) {
    const count = (status) => rows.filter((row) => row.demand.vesta.receipt?.result === status).length;
    const units = rows.reduce((sum, row) => sum + (row.demand.vesta.receipt?.units ?? 0), 0);
    console.log(`  Vesta ${demand} · ${rows.filter((row) => row.demandAction).length} acted · ${count('delivered')} full · ${count('partial')} partial · ${count('lost')} lost cargo · ${count('missed')} missed pickup · ${rows.filter((row) => !row.demand.vesta.receipt).length} without receipts · ${units} units`);
    const accounts = rows.map(({ demand }) => demand.vesta);
    const brokerAverage = Math.round(accounts.reduce((sum, route) => sum + route.accounts.cash, 0) / accounts.length);
    console.log(`  Vesta finance · average ${brokerAverage} available · ${accounts.filter(({ underfunded }) => underfunded).length} funding stalls at end`);
    if (demand === 'bid' || demand === 'distress' || demand === 'wait') {
      console.log(`  Vesta competition · ${rows.filter(({ demandBid }) => demandBid === 'won').length} player bids won · ${accounts.filter(({ owner }) => owner === 'company').length} company terms active at end · Marrow Line ${accounts.filter(({ carrierModel }) => carrierModel === 'freight').length} hauling / ${accounts.filter(({ carrierModel }) => carrierModel === 'escort').length} escorting / ${accounts.filter(({ carrierModel }) => carrierModel === 'closed').length} closed · ${accounts.reduce((total, { escortJobs }) => total + escortJobs, 0)} paid escort trips`);
    }
  }
  if (passOpportunities) console.log(`  Passed opportunities ${rows.reduce((sum, r) => sum + r.opportunitiesPassed, 0)} · abandoned contracts ${rows.reduce((sum, r) => sum + r.missionsAbandoned, 0)}`);
  console.log(`  avg cash ${avg('finalCash')} · opening victories ${openingWins}/${runs} · first payoff or rescue ${paid.length}/${runs}${paid.length ? ` (avg day ${Math.round(paid.reduce((s, r) => s + r.paidOffDay, 0) / paid.length)})` : ''} · lost ${lost.length}/${runs} · avg score ${avg('score')} · route proven ${proven.length}/${runs}\n`);
  const work = {};
  const decoys = rows.reduce((sum, row) => sum + row.decoysUsed, 0);
  if (decoys) console.log(`  Countermeasures · ${decoys} decoys deployed`);
  for (const row of rows) for (const { label, receipts } of row.workAccounts) work[label] = (work[label] ?? 0) + receipts;
  if (Object.keys(work).length) console.log(`  Last 28 days of contract settlements · ${Object.entries(work).map(([label, value]) => `${label}: ${formatTallies(value)}`).join(' · ')}`);
  if (margins.length) console.log(`  Latest completed route margins · ${margins.filter((v) => v > 0).length}/${margins.length} profitable · average ${formatTallies(Math.round(margins.reduce((sum, value) => sum + value, 0) / margins.length))}\n`);
}
process.exit(failures ? 1 : 0);
